/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

export const unknown = Symbol('nonliteral');

export function quotedEnd(source, start) {
  for (let i = start + 1; i < source.length; i++) {
    if (source[i] === '\\') {
      i++;
    } else if (source[i] === source[start]) {
      return i + 1;
    }
  }
  return source.length;
}

/** Skip strings, comments and nested templates while balancing source delimiters. */
export function balancedEnd(source, start) {
  const closing = { '{': '}', '[': ']', '(': ')' }[source[start]];
  for (let i = start + 1; i < source.length; ) {
    if (source[i] === closing) {
      return i + 1;
    }
    const end = skipToken(source, i);
    i = end > i ? end : i + 1;
  }
  return source.length;
}

function skipToken(source, start) {
  const char = source[start];
  if (char === "'" || char === '"') {
    return quotedEnd(source, start);
  }
  if (char === '`') {
    return templateParts(source, start).end;
  }
  if ('{[('.includes(char)) {
    return balancedEnd(source, start);
  }
  if (source.startsWith('//', start)) {
    const end = source.indexOf('\n', start);
    return end < 0 ? source.length : end;
  }
  if (source.startsWith('/*', start)) {
    const end = source.indexOf('*/', start + 2);
    return end < 0 ? source.length : end + 2;
  }
  return start;
}

export function templateParts(source, start) {
  const parts = [];
  let textStart = start + 1;
  for (let i = textStart; i < source.length; i++) {
    if (source[i] === '\\') {
      i++;
    } else if (source[i] === '`') {
      parts.push({ text: source.slice(textStart, i) });
      return { parts, end: i + 1 };
    } else if (source.startsWith('${', i)) {
      parts.push({ text: source.slice(textStart, i) });
      const end = balancedEnd(source, i + 1);
      parts.push({ expression: source.slice(i + 2, end - 1) });
      i = end - 1;
      textStart = end;
    }
  }
  return { parts: [], end: source.length };
}

export function splitTopLevel(source, delimiter = ',') {
  const parts = [];
  let start = 0;
  for (let i = 0; i < source.length; ) {
    if (source[i] === delimiter) {
      parts.push(source.slice(start, i));
      start = ++i;
    } else {
      const end = skipToken(source, i);
      i = end > i ? end : i + 1;
    }
  }
  parts.push(source.slice(start));
  return parts;
}

export function objectProperties(source) {
  const result = new Map();
  for (const part of splitTopLevel(source.trim().slice(1, -1))) {
    const colon = splitTopLevel(part, ':');
    if (colon.length < 2) {
      continue;
    }
    const key = colon
      .shift()
      .replace(/^\s*(?:(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/)\s*)*/, '')
      .trim()
      .replace(/^['"]|['"]$/g, '');
    result.set(key, colon.join(':').trim());
  }
  return result;
}

export function* topLevelMatches(source, pattern) {
  const matcher = new RegExp(
    pattern.source,
    pattern.flags.replace(/[gy]/g, '') + 'y'
  );
  for (let i = 0; i < source.length; ) {
    matcher.lastIndex = i;
    const match = matcher.exec(source);
    if (match) {
      yield match;
    }
    const end = skipToken(source, i);
    i = end > i ? end : i + 1;
  }
}

export function literal(source, context = {}) {
  const value = source.trim();
  if (Object.hasOwn(context, value)) {
    return context[value];
  }
  if (/^(?:true|false|null|undefined)$/.test(value)) {
    return { true: true, false: false, null: null, undefined: undefined }[
      value
    ];
  }
  if (/^-?\d+(?:\.\d+)?$/.test(value)) {
    return Number(value);
  }
  if (/^['"]/.test(value) && quotedEnd(value, 0) === value.length) {
    return value
      .slice(1, -1)
      .replace(
        /\\(?:u([a-f\d]{4})|x([a-f\d]{2})|([\s\S]))/gi,
        (_, unicode, hex, char) =>
          unicode || hex
            ? String.fromCharCode(parseInt(unicode ?? hex, 16))
            : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[char] ?? char)
      );
  }
  if (value.startsWith('[') && balancedEnd(value, 0) === value.length) {
    const items = splitTopLevel(value.slice(1, -1))
      .filter((item) => item.trim())
      .map((item) => literal(item, context));
    return items.includes(unknown) ? unknown : items;
  }
  if (value.startsWith('{') && balancedEnd(value, 0) === value.length) {
    const result = Object.create(null);
    for (const item of splitTopLevel(value.slice(1, -1))) {
      if (!item.trim()) {
        continue;
      }
      if (item.trim().startsWith('...')) {
        const spread = literal(item.trim().slice(3), context);
        if (!spread || typeof spread !== 'object' || spread === unknown) {
          return unknown;
        }
        Object.assign(result, spread);
      } else {
        const properties = objectProperties(`{${item}}`);
        if (!properties.size) {
          return unknown;
        }
        for (const [key, raw] of properties) {
          const parsed = literal(raw, context);
          if (parsed === unknown) {
            return unknown;
          }
          result[key] = parsed;
        }
      }
    }
    return result;
  }
  const access = value.match(/^args(?:\.(\w+)|\[['"]([^'"]+)['"]\])$/);
  if (access) {
    const key = access[1] ?? access[2];
    return Object.hasOwn(context.args ?? {}, key) ? context.args[key] : unknown;
  }
  return unknown;
}
