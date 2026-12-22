#!/usr/bin/env node

/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

/**
 * Validates the packed gen2 packages (core, swc, icons) the way consumers get
 * them. Run `yarn build:gen2` first. `yarn test:packages` runs this script.
 *
 * Each package is packed with `yarn pack`, which runs the same `prepack` step
 * as `npm publish`, and the tarball is checked:
 *
 * - manifest: the `source` export condition doesn't ship;
 * - build entries: every library build entry (`build.lib.entry` in the
 *   package's Vite config) that an export pattern covers ships the runtime
 *   and declaration files its export resolves to;
 * - publint: `exports` and the other entry fields point at files that ship;
 * - attw (`--profile esm-only`): TypeScript resolves types for each entry;
 * - CSS: every shipped `.css` file parses with Lightning CSS, and every
 *   `@import` in it resolves to a shipped file;
 * - dev code: no shipped JavaScript references `process.env`; the
 *   production files of core and swc contain no dev-mode warning text and no
 *   warning codes (`SWC-...`), and their `*.dev.js` files (the `development`
 *   export condition) do;
 * - browser smoke test: the tarballs are installed into a fixture with
 *   `npm install` (no aliases), every exported JavaScript entry is imported in
 *   Chromium through an import map built from the packages' `exports` maps,
 *   with no bundler and no `process` global. Any import or evaluation error
 *   fails, including a duplicate `customElements.define`. It runs once with
 *   production conditions and once with the `development` condition.
 *
 * Usage:
 *   node scripts/check-packed-packages.js [--skip-browser] [--keep]
 *
 * --skip-browser  Skip the fixture install and browser smoke test.
 * --keep          Keep the work folder (node_modules/.cache/swc-package-check).
 *
 * Adapted from the pre-release checks in adobe/spectrum-web-components#6931.
 */

import { spawn, spawnSync } from 'child_process';
import { init, parse } from 'es-module-lexer';
import {
  appendFileSync,
  closeSync,
  existsSync,
  globSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { transform } from 'lightningcss';
import { dirname, join, posix, relative, resolve, sep } from 'path';
import { publint } from 'publint';
import { formatMessage } from 'publint/utils';
import { pathToFileURL } from 'url';

import {
  GEN2_PACKAGES,
  matchExportKey,
  repoRoot,
  resolveExport,
  SOURCE_CONDITION,
} from './gen2-packages.js';

const args = process.argv.slice(2);
const skipBrowser = args.includes('--skip-browser');
const keep = args.includes('--keep');

const workDir = join(repoRoot, 'node_modules/.cache/swc-package-check');
const attwBin = join(repoRoot, 'node_modules/.bin/attw');

/**
 * Text that only dev-mode code contains, per package: the dev-mode notice and
 * the messages built by the `utils/dev-validation.ts` helpers in core, and
 * messages that swc components pass to the helpers. Production files must
 * not contain any of it; the development build must contain all of it.
 */
const DEV_ONLY_TEXT = {
  '@adobe/spectrum-wc-core': [
    'Spectrum Web Components is in dev mode',
    'to be one of: ',
    'requires content in the',
    'slot received a <',
    'requires an accessible name',
  ],
  '@adobe/spectrum-wc': [
    'only supports "fill-style=outline"',
    'requires an accessible name describing the upload purpose',
  ],
};

const DEV_MODE_NOTICE = DEV_ONLY_TEXT['@adobe/spectrum-wc-core'][0];

/**
 * A dev-mode warning code, such as `SWC-ENUM-INVALID`. Every warning call
 * passes one, so a production file that contains a code still ships a
 * warning call site.
 */
const WARNING_CODE = /\bSWC-[A-Z]+(?:-[A-Z]+)+\b/;

const PROD_CONDITIONS = ['browser', 'import', 'default'];
const DEV_CONDITIONS = ['development', ...PROD_CONDITIONS];

function slug(name) {
  return name.replace(/^@/, '').replace('/', '-');
}

function toPosix(path) {
  return path.split(sep).join(posix.sep);
}

function run(command, commandArgs, options) {
  const result = spawnSync(command, commandArgs, {
    encoding: 'utf-8',
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${commandArgs.join(' ')} failed:\n${result.stdout}\n${result.stderr}`
    );
  }
  return result.stdout;
}

function listFiles(dir) {
  return globSync('**/*', { cwd: dir, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(relative(dir, join(entry.parentPath, entry.name))));
}

function pack(name, dir) {
  const tarball = join(workDir, `${slug(name)}.tgz`);
  run('yarn', ['pack', '--out', tarball], { cwd: join(repoRoot, dir) });
  const extracted = join(workDir, 'extracted', slug(name));
  mkdirSync(extracted, { recursive: true });
  run('tar', ['-xzf', tarball, '-C', extracted]);
  const root = join(extracted, 'package');
  return {
    name,
    tarball,
    root,
    pkg: JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')),
    files: listFiles(root),
  };
}

function checkManifest({ pkg }) {
  return JSON.stringify(pkg.exports ?? {}).includes(`"${SOURCE_CONDITION}"`)
    ? [
        `The packed package.json still has the \`${SOURCE_CONDITION}\` export condition, which points at files that don't ship. Check the \`prepack\` script.`,
      ]
    : [];
}

async function runPublint({ tarball, pkg }) {
  const data = readFileSync(tarball);
  const { messages } = await publint({
    // Copy into a standalone ArrayBuffer: small Buffers can share a pooled one.
    pack: {
      tarball: data.buffer.slice(
        data.byteOffset,
        data.byteOffset + data.byteLength
      ),
    },
    level: 'warning',
  });
  return messages.map(
    (message) =>
      `publint ${message.type}: ${formatMessage(message, pkg, { color: false })}`
  );
}

// Export subpaths that only point at CSS or JSON, which have no types.
function assetEntrypoints(pkg) {
  const targets = (value) =>
    typeof value === 'string'
      ? [value]
      : Object.values(value ?? {}).flatMap(targets);
  return Object.entries(pkg.exports ?? {})
    .filter(([, value]) => {
      const paths = targets(value).filter((path) => !path.endsWith('.d.ts'));
      return paths.length && paths.every((path) => /\.(css|json)$/.test(path));
    })
    .map(([subpath]) => subpath);
}

// Resolution modes that the `esm-only` profile ignores.
const IGNORED_RESOLUTIONS = new Set(['node10', 'node16-cjs']);

async function runAttw({ name, tarball, pkg, root }, expected) {
  const exclude = assetEntrypoints(pkg);
  // attw only checks exact subpaths, so expand the `*` patterns.
  const include = listEntrySpecifiers(
    name,
    root,
    pkg,
    PROD_CONDITIONS,
    expected
  )
    .map((specifier) => `.${specifier.slice(name.length)}`)
    .filter((subpath) => !Object.hasOwn(pkg.exports ?? {}, subpath));
  const outputPath = `${tarball}.attw.json`;
  // attw calls process.exit() after printing, which can truncate large piped
  // output, so write it to a file.
  const output = openSync(outputPath, 'w');
  let stderr = '';
  try {
    await new Promise((resolvePromise, reject) => {
      const child = spawn(
        attwBin,
        [
          tarball,
          '--profile',
          'esm-only',
          '--format',
          'json',
          ...(exclude.length ? ['--exclude-entrypoints', ...exclude] : []),
          ...(include.length ? ['--include-entrypoints', ...include] : []),
        ],
        { stdio: ['ignore', output, 'pipe'] }
      );
      child.stderr.on('data', (chunk) => (stderr += chunk));
      child.on('error', reject);
      // attw exits non-zero when it finds problems, and still writes JSON.
      child.on('close', resolvePromise);
    });
  } finally {
    closeSync(output);
  }
  let json;
  try {
    json = JSON.parse(readFileSync(outputPath, 'utf-8'));
  } catch (error) {
    throw new Error(
      `attw wrote no JSON (${error.message})${stderr ? `: ${stderr.trim()}` : ''}`
    );
  }
  return Object.values(json.problems ?? {})
    .flat()
    .filter(({ resolutionKind }) => !IGNORED_RESOLUTIONS.has(resolutionKind))
    .map(
      ({ kind, entrypoint, resolutionKind }) =>
        `attw ${kind}: ${entrypoint ?? '(package)'}${resolutionKind ? ` (${resolutionKind})` : ''}`
    );
}

/**
 * Returns the index of the `}` that closes the block opened at `open`,
 * skipping braces in comments and strings, or -1.
 */
function findBlockEnd(css, open) {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    const char = css[i];
    if (char === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      if (close === -1) {
        return -1;
      }
      i = close + 1;
    } else if (char === '"' || char === "'") {
      for (i++; i < css.length && css[i] !== char; i++) {
        if (css[i] === '\\') {
          i++;
        }
      }
    } else if (char === '{') {
      depth++;
    } else if (char === '}' && --depth === 0) {
      return i;
    }
  }
  return -1;
}

/**
 * Lightning CSS doesn't parse `@property` nested in `@media` or `@supports`,
 * and warns "Unknown at rule" whether or not the rule is valid. Parse the
 * nested rule on its own, where its descriptors are checked. Returns the
 * error, or `null` when the rule is valid.
 */
function checkNestedProperty(css, { line, column }) {
  const lineStart = css
    .split('\n', line - 1)
    .reduce((offset, text) => offset + text.length + 1, 0);
  const start = css.lastIndexOf('@property', lineStart + column - 1);
  const open = start < lineStart ? -1 : css.indexOf('{', start);
  const end = open === -1 ? -1 : findBlockEnd(css, open);
  if (end === -1) {
    return 'Unknown at rule: @property';
  }
  try {
    const { warnings } = transform({
      filename: 'property.css',
      code: Buffer.from(css.slice(start, end + 1)),
      errorRecovery: false,
    });
    return warnings[0]?.message ?? null;
  } catch (error) {
    return error.message;
  }
}

/**
 * Resolves a bare specifier to a file in the installed packages, or `null`.
 * Handles `exports` (with conditions and patterns) and the `module`/`main`
 * fallbacks.
 */
function resolvePackageFile(packageRoot, pkg, subpath, conditions) {
  if (pkg.exports !== undefined) {
    const isConditionMap =
      typeof pkg.exports === 'string' ||
      Array.isArray(pkg.exports) ||
      !Object.keys(pkg.exports).some((key) => key.startsWith('.'));
    const exportsMap = isConditionMap ? { '.': pkg.exports } : pkg.exports;
    const target = resolveExport(exportsMap, subpath, conditions);
    return target ? join(packageRoot, target) : null;
  }
  if (subpath === '.') {
    return join(packageRoot, pkg.module ?? pkg.main ?? 'index.js');
  }
  return join(packageRoot, subpath);
}

function splitBareSpecifier(specifier) {
  const parts = specifier.split('/');
  const nameLength = specifier.startsWith('@') ? 2 : 1;
  const name = parts.slice(0, nameLength).join('/');
  const rest = parts.slice(nameLength).join('/');
  return { name, subpath: rest ? `./${rest}` : '.' };
}

function checkCss({ name, root, files }, packed) {
  const problems = [];
  for (const path of files.filter((file) => file.endsWith('.css'))) {
    const code = readFileSync(join(root, path));
    try {
      const { warnings } = transform({
        filename: path,
        code,
        minify: true,
        errorRecovery: false,
      });
      for (const { message, loc } of warnings) {
        const problem =
          message === 'Unknown at rule: @property'
            ? checkNestedProperty(code.toString(), loc)
            : message;
        if (problem) {
          problems.push(`CSS ${path}:${loc.line}: ${problem}`);
        }
      }
    } catch (error) {
      const line = error.loc ? `:${error.loc.line}` : '';
      problems.push(`CSS ${path}${line}: ${error.message}`);
      continue;
    }

    const { dependencies = [] } = transform({
      filename: path,
      code,
      analyzeDependencies: true,
      errorRecovery: true,
    });
    for (const { type, url } of dependencies) {
      if (type !== 'import' || /^(?:[a-z]+:)?\/\//i.test(url)) {
        continue;
      }
      let found;
      if (url.startsWith('.') || url.startsWith('/')) {
        const target = posix.normalize(
          url.startsWith('/')
            ? url.slice(1)
            : posix.join(posix.dirname(path), url)
        );
        found = files.includes(target);
      } else {
        const { name: importName, subpath } = splitBareSpecifier(url);
        const target = packed.find((entry) => entry.name === importName);
        const file =
          target &&
          resolvePackageFile(target.root, target.pkg, subpath, [
            'style',
            'default',
          ]);
        found = Boolean(file && existsSync(file));
      }
      if (!found) {
        problems.push(
          `CSS ${path}: @import "${url}" doesn't resolve to a shipped file.`
        );
      }
    }
  }
  return problems.map((problem) => `${problem} (${name})`);
}

function checkDevCode(entries) {
  const problems = [];
  for (const { name, root, files } of entries) {
    const devOnlyText = DEV_ONLY_TEXT[name];
    const devText = new Set();
    let devCodes = 0;
    for (const path of files.filter((file) => file.endsWith('.js'))) {
      const code = readFileSync(join(root, path), 'utf-8');
      if (/\bprocess\s*\.\s*env\b/.test(code)) {
        problems.push(
          `${name}: ${path} references process.env, which throws "process is not defined" in browsers without a bundler.`
        );
      }
      if (!devOnlyText) {
        continue;
      }
      const isDev = path.endsWith('.dev.js');
      const warningCode = code.match(WARNING_CODE)?.[0];
      if (warningCode && isDev) {
        devCodes += 1;
      } else if (warningCode) {
        problems.push(
          `${name}: production file ${path} contains the warning code "${warningCode}". Wrap the warning call in \`if (process.env.NODE_ENV !== 'production')\`.`
        );
      }
      for (const text of devOnlyText) {
        if (!code.includes(text)) {
          continue;
        }
        if (isDev) {
          devText.add(text);
        } else {
          problems.push(
            `${name}: production file ${path} contains dev-mode text "${text}".`
          );
        }
      }
    }
    if (!devOnlyText) {
      continue;
    }
    for (const text of devOnlyText) {
      if (!devText.has(text)) {
        problems.push(
          `${name}: no *.dev.js file contains "${text}", so the development build lost its dev-mode warnings.`
        );
      }
    }
    if (devCodes === 0) {
      problems.push(
        `${name}: no *.dev.js file contains a warning code, so the development build lost its dev-mode warnings.`
      );
    }
  }
  return problems;
}

/**
 * Returns the library build entries of a package as source paths relative to
 * the package folder: `build.lib.entry` from its Vite config, loaded the way
 * `vite build` loads it.
 *
 * @param {string} dir - Package folder, relative to the repository root.
 * @returns {Promise<string[]>} The entry source files.
 */
export async function buildEntries(dir) {
  const packageDir = join(repoRoot, dir);
  const configFile = ['vite.config.ts', 'vite.config.js']
    .map((file) => join(packageDir, file))
    .find((file) => existsSync(file));
  if (!configFile) {
    return [];
  }
  const { loadConfigFromFile } = await import('vite');
  const loaded = await loadConfigFromFile(
    { command: 'build', mode: 'production' },
    configFile,
    packageDir,
    'silent'
  );
  const entry = loaded?.config.build?.lib?.entry ?? [];
  const files =
    typeof entry === 'string'
      ? [entry]
      : Array.isArray(entry)
        ? entry
        : Object.values(entry);
  return files
    .map((file) => toPosix(relative(packageDir, resolve(packageDir, file))))
    .filter((file) => !file.endsWith('.d.ts'))
    .sort();
}

/**
 * Maps a package's build entries to the bare specifiers consumers import
 * them by, through the wildcard keys of its repository `exports` (whose
 * `source` condition points at the entry). The list comes from the source
 * tree before packing, so an entry that the build or the tarball dropped is
 * still checked.
 *
 * @param {string} name - Package name.
 * @returns {Promise<string[]>} The bare specifiers.
 */
export async function expectedEntrySpecifiers(name) {
  const dir = GEN2_PACKAGES[name];
  const exportsMap = JSON.parse(
    readFileSync(join(repoRoot, dir, 'package.json'), 'utf-8')
  ).exports;
  const specifiers = new Set();
  for (const file of await buildEntries(dir)) {
    for (const [key, target] of Object.entries(exportsMap ?? {})) {
      const source = target?.[SOURCE_CONDITION];
      if (!key.includes('*') || typeof source !== 'string') {
        continue;
      }
      const [prefix, suffix] = source.slice(2).split('*');
      if (
        !file.startsWith(prefix) ||
        !file.endsWith(suffix) ||
        file.length <= prefix.length + suffix.length
      ) {
        continue;
      }
      const match = file.slice(prefix.length, file.length - suffix.length);
      const [keyPrefix, keySuffix] = key.split('*');
      const subpath = `${keyPrefix}${match}${keySuffix}`;
      if (matchExportKey(exportsMap, subpath)?.key === key) {
        specifiers.add(`${name}/${subpath.slice(2)}`);
      }
    }
  }
  return [...specifiers].sort();
}

/**
 * Checks that every expected entry ships its runtime file, for production and
 * development conditions, and its declaration file.
 *
 * @param {{ name: string, pkg: object, files: string[] }} entry - A packed package.
 * @param {string[]} expected - From `expectedEntrySpecifiers`.
 */
export function checkBuildEntries({ name, pkg, files }, expected) {
  const shipped = new Set(files);
  const problems = [];
  for (const specifier of expected) {
    const subpath = `.${specifier.slice(name.length)}`;
    for (const [label, conditions] of [
      ['production', PROD_CONDITIONS],
      ['development', DEV_CONDITIONS],
      ['types', ['types']],
    ]) {
      const target = resolveExport(pkg.exports, subpath, conditions);
      if (!target || !shipped.has(target.slice(2))) {
        problems.push(
          `${specifier}: the ${label} target ${target ?? '(none)'} doesn't ship, but the build entry exists.`
        );
      }
    }
  }
  return problems;
}

/**
 * Lists every JavaScript entry a consumer can import, as bare specifiers.
 * Pattern exports are expanded against the installed files.
 */
function listEntrySpecifiers(name, packageRoot, pkg, conditions, expected) {
  const specifiers = new Set(
    expected.filter((specifier) =>
      resolveExport(pkg.exports, `.${specifier.slice(name.length)}`, conditions)
    )
  );
  const files = listFiles(packageRoot);
  for (const key of Object.keys(pkg.exports ?? {})) {
    if (!key.includes('*')) {
      const target = resolveExport(pkg.exports, key, conditions);
      if (target?.endsWith('.js')) {
        specifiers.add(key === '.' ? name : `${name}/${key.slice(2)}`);
      }
      continue;
    }
    const target = resolveExport(pkg.exports, key, conditions);
    if (!target?.endsWith('.js')) {
      continue;
    }
    const [prefix, suffix] = target.slice(2).split('*');
    const [keyPrefix, keySuffix] = key.split('*');
    for (const file of files) {
      if (
        !file.startsWith(prefix) ||
        !file.endsWith(suffix) ||
        file.length <= prefix.length + suffix.length ||
        // A production pattern such as `*.js` also matches `*.dev.js`.
        (file.endsWith('.dev.js') && !suffix.endsWith('.dev.js'))
      ) {
        continue;
      }
      const match = file.slice(prefix.length, file.length - suffix.length);
      const subpath = `${keyPrefix}${match}${keySuffix}`;
      // Only count the file if this key is the one that wins for the subpath.
      if (matchExportKey(pkg.exports, subpath)?.key === key) {
        specifiers.add(`${name}/${subpath.slice(2)}`);
      }
    }
  }
  return [...specifiers].sort();
}

function findPackageRoot(fromDir, packageName, fixtureRoot) {
  let dir = fromDir;
  while (dir.startsWith(fixtureRoot)) {
    const candidate = join(dir, 'node_modules', packageName);
    if (existsSync(join(candidate, 'package.json'))) {
      return candidate;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return null;
}

// The package folder that contains a file, used as the import map scope.
function owningPackageRoot(file, fixtureRoot) {
  const rel = toPosix(relative(fixtureRoot, file)).split('/');
  const index = rel.lastIndexOf('node_modules');
  if (index === -1) {
    return fixtureRoot;
  }
  const length = rel[index + 1].startsWith('@') ? 2 : 1;
  return join(fixtureRoot, ...rel.slice(0, index + 1 + length));
}

/**
 * Builds an import map for the entries by following every import, resolving
 * bare specifiers through each package's `exports` with `conditions`, the way
 * a browser consumer without a bundler would set it up.
 */
async function buildImportMap(fixtureRoot, entries, conditions) {
  await init;
  const toUrl = (file) => `/${toPosix(relative(fixtureRoot, file))}`;
  const importMap = { imports: {}, scopes: {} };
  const problems = [];
  const queue = [];
  const seen = new Set();

  const resolveBare = (specifier, fromFile) => {
    const { name, subpath } = splitBareSpecifier(specifier);
    const packageRoot = findPackageRoot(dirname(fromFile), name, fixtureRoot);
    if (!packageRoot) {
      return null;
    }
    const pkg = JSON.parse(
      readFileSync(join(packageRoot, 'package.json'), 'utf-8')
    );
    const file = resolvePackageFile(packageRoot, pkg, subpath, conditions);
    return file && existsSync(file) ? file : null;
  };

  for (const specifier of entries) {
    const file = resolveBare(specifier, join(fixtureRoot, 'index.js'));
    if (!file) {
      problems.push(`${specifier} doesn't resolve through \`exports\`.`);
      continue;
    }
    importMap.imports[specifier] = toUrl(file);
    queue.push(file);
  }

  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) {
      continue;
    }
    seen.add(file);
    const [imports] = parse(readFileSync(file, 'utf-8'), file);
    for (const { n: specifier } of imports) {
      if (!specifier || specifier.startsWith('data:')) {
        continue;
      }
      if (/^(?:\.{1,2}\/|\/)/.test(specifier)) {
        const target = resolve(dirname(file), specifier);
        if (!existsSync(target)) {
          problems.push(
            `${toUrl(file)} imports ${specifier}, which doesn't exist.`
          );
          continue;
        }
        queue.push(target);
        continue;
      }
      const target = resolveBare(specifier, file);
      if (!target) {
        problems.push(
          `${toUrl(file)} imports "${specifier}", which doesn't resolve in the installed packages.`
        );
        continue;
      }
      const scope = `${toUrl(owningPackageRoot(file, fixtureRoot))}/`;
      importMap.scopes[scope] ??= {};
      importMap.scopes[scope][specifier] = toUrl(target);
      queue.push(target);
    }
  }
  return { importMap, problems };
}

const CONTENT_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
};

async function smokeTest(fixtureRoot, entries, conditions, label) {
  const { chromium } = await import('@playwright/test');
  const { importMap, problems } = await buildImportMap(
    fixtureRoot,
    entries,
    conditions
  );
  writeFileSync(
    join(fixtureRoot, `${label}.html`),
    `<!doctype html>
<html>
  <head>
    <script type="importmap">${JSON.stringify(importMap)}</script>
  </head>
  <body>
    <script type="module">
      const entries = ${JSON.stringify(entries)};
      const results = await Promise.allSettled(entries.map((entry) => import(entry)));
      window.smokeResult = results.flatMap((result, index) =>
        result.status === 'rejected'
          ? [entries[index] + ': ' + (result.reason?.stack || result.reason)]
          : []
      );
    </script>
  </body>
</html>
`
  );

  const browser = await chromium.launch();
  const messages = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', (error) =>
      messages.push(`pageerror: ${error.message}`)
    );
    page.on('console', (message) => {
      messages.push(`console.${message.type()}: ${message.text()}`);
    });
    await page.route('http://fixture.test/**', async (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = join(fixtureRoot, path);
      if (!file.startsWith(fixtureRoot) || !existsSync(file)) {
        await route.fulfill({ status: 404, body: 'Not found' });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType:
          CONTENT_TYPES[posix.extname(path)] ?? 'application/octet-stream',
        body: readFileSync(file),
      });
    });
    await page.goto(`http://fixture.test/${label}.html`);
    await page.waitForFunction(() => window.smokeResult !== undefined, null, {
      timeout: 120_000,
    });
    // Let microtask-batched warnings flush.
    await page.waitForTimeout(100);
    problems.push(...(await page.evaluate(() => window.smokeResult)));
  } finally {
    await browser.close();
  }
  problems.push(
    ...messages.filter(
      (message) =>
        message.startsWith('pageerror') || message.startsWith('console.error')
    )
  );
  return { problems, messages };
}

async function checkInstalledFixture(packed, expected) {
  const fixtureRoot = join(workDir, 'fixture');
  mkdirSync(fixtureRoot, { recursive: true });
  writeFileSync(
    join(fixtureRoot, 'package.json'),
    `${JSON.stringify(
      {
        name: 'swc-package-check-fixture',
        private: true,
        type: 'module',
        dependencies: Object.fromEntries(
          packed.map(({ name, tarball }) => [name, `file:${tarball}`])
        ),
      },
      null,
      2
    )}\n`
  );
  run(
    'npm',
    [
      'install',
      '--no-audit',
      '--no-fund',
      '--ignore-scripts',
      '--prefer-offline',
    ],
    { cwd: fixtureRoot }
  );

  const problems = [];
  for (const { name } of packed) {
    const copies = globSync(
      `node_modules/**/node_modules/${name}/package.json`,
      {
        cwd: fixtureRoot,
      }
    );
    if (copies.length) {
      problems.push(
        `npm installed more than one copy of ${name} (${copies.join(', ')}). The packed versions don't satisfy each other's dependency ranges.`
      );
    }
  }

  const entriesFor = (conditions) =>
    packed.flatMap(({ name }) => {
      const packageRoot = join(fixtureRoot, 'node_modules', name);
      const pkg = JSON.parse(
        readFileSync(join(packageRoot, 'package.json'), 'utf-8')
      );
      return listEntrySpecifiers(
        name,
        packageRoot,
        pkg,
        conditions,
        expected[name]
      );
    });

  const prodEntries = entriesFor(PROD_CONDITIONS);
  const prod = await smokeTest(
    fixtureRoot,
    prodEntries,
    PROD_CONDITIONS,
    'production'
  );
  problems.push(...prod.problems.map((problem) => `production: ${problem}`));
  if (prod.messages.some((message) => message.includes(DEV_MODE_NOTICE))) {
    problems.push('production: the dev-mode notice was logged.');
  }

  const devEntries = entriesFor(DEV_CONDITIONS);
  const dev = await smokeTest(
    fixtureRoot,
    devEntries,
    DEV_CONDITIONS,
    'development'
  );
  problems.push(...dev.problems.map((problem) => `development: ${problem}`));
  if (!dev.messages.some((message) => message.includes(DEV_MODE_NOTICE))) {
    problems.push(
      'development: the dev-mode notice was not logged, so the `development` condition did not load the dev build.'
    );
  }

  return {
    problems,
    summary: `imported ${prodEntries.length} production and ${devEntries.length} development entries`,
  };
}

async function settle(label, check) {
  try {
    return await check();
  } catch (error) {
    return [`${label} crashed: ${error.message}`];
  }
}

async function main() {
  for (const dir of Object.values(GEN2_PACKAGES)) {
    if (!existsSync(join(repoRoot, dir, 'dist'))) {
      console.error(
        `${dir}/dist doesn't exist. Run \`yarn build:gen2\` first.`
      );
      process.exit(1);
    }
  }
  rmSync(workDir, { recursive: true, force: true });
  mkdirSync(workDir, { recursive: true });

  // From the source tree, before `prepack` edits the manifests.
  const expected = {};
  for (const name of Object.keys(GEN2_PACKAGES)) {
    expected[name] = await expectedEntrySpecifiers(name);
  }

  const sections = [];
  try {
    const packed = Object.entries(GEN2_PACKAGES).map(([name, dir]) =>
      pack(name, dir)
    );
    for (const entry of packed) {
      const problems = [
        ...checkManifest(entry),
        ...(await settle('publint', () => runPublint(entry))),
        ...(await settle('attw', () => runAttw(entry, expected[entry.name]))),
        ...(await settle('Lightning CSS', () => checkCss(entry, packed))),
        ...checkBuildEntries(entry, expected[entry.name]),
      ];
      sections.push({
        title: `${entry.name} (${entry.files.length} files)`,
        problems,
      });
    }
    sections.push({
      title: 'Dev-mode code (process.env, dev-only text)',
      problems: checkDevCode(packed),
    });
    if (!skipBrowser) {
      const result = await settle('Browser smoke test', () =>
        checkInstalledFixture(packed, expected)
      );
      sections.push(
        Array.isArray(result)
          ? { title: 'Browser smoke test', problems: result }
          : {
              title: `Browser smoke test: ${result.summary}`,
              problems: result.problems,
            }
      );
    }
  } finally {
    if (!keep) {
      rmSync(workDir, { recursive: true, force: true });
    }
  }

  const failed = sections.filter(({ problems }) => problems.length);
  const lines = ['## Packed package check (gen2)', ''];
  for (const { title, problems } of sections) {
    lines.push(`- ${problems.length ? '❌' : '✅'} ${title}`);
    for (const problem of problems.slice(0, 50)) {
      lines.push(`  - ${problem.replace(/\s+/g, ' ')}`);
    }
    if (problems.length > 50) {
      lines.push(`  - ...and ${problems.length - 50} more`);
    }
  }
  const report = lines.join('\n');
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
  }
  if (failed.length) {
    process.exitCode = 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
