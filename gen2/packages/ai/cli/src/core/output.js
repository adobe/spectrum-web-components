/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/** @template T @typedef {{status: 'complete' | 'error', message?: string, result: T}} ToolOutput */

export function complete(result, message) {
  return { status: 'complete', ...(message ? { message } : {}), result };
}

export function failure(message, result = {}) {
  return { status: 'error', message, result };
}

function markdown(value, depth = 2) {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value !== 'object') {
    return String(value);
  }
  if (Array.isArray(value)) {
    if (
      value.length &&
      value.every(
        (item) =>
          item &&
          typeof item === 'object' &&
          !Array.isArray(item) &&
          Object.values(item).every(
            (cell) => cell === null || typeof cell !== 'object'
          )
      )
    ) {
      const columns = [...new Set(value.flatMap(Object.keys))];
      const cell = (item) =>
        String(item ?? '')
          .replaceAll('|', '\\|')
          .replaceAll('\n', '<br>');
      const row = (cells) => `| ${cells.map(cell).join(' | ')} |`;
      return [
        row(columns),
        row(columns.map(() => '---')),
        ...value.map((item) => row(columns.map((key) => item[key]))),
      ].join('\n');
    }
    return value
      .map((item) =>
        typeof item === 'object' ? markdown(item, depth) : `- ${String(item)}`
      )
      .join('\n\n');
  }
  return Object.entries(value)
    .map(([key, item]) => {
      if (typeof item !== 'object' && !String(item).includes('\n')) {
        return `**${key}:** ${item}`;
      }
      return `${'#'.repeat(Math.min(depth, 6))} ${key}\n\n${markdown(item, depth + 1)}`;
    })
    .join('\n\n');
}

export function formatOutput(output, format = 'markdown') {
  if (format === 'json') {
    return JSON.stringify(output, null, 2);
  }
  if (format !== 'markdown') {
    throw new Error(`Unknown format: ${format}`);
  }
  return [output.message, markdown(output.result)].filter(Boolean).join('\n\n');
}
