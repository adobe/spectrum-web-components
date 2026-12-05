/**
 * Copyright 2026 Adobe. All rights reserved.
 * Licensed under the Apache License, Version 2.0.
 * You may obtain a copy at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed
 * under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR
 * CONDITIONS OF ANY KIND, either express or implied.
 */

export function tokenize(value) {
  return (
    String(value ?? '')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .replace(/([a-z\d])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .match(/[a-z\d]+/g) ?? []
  );
}

function isOneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) {
    return false;
  }
  let i = 0;
  while (i < a.length && a[i] === b[i]) {
    i++;
  }
  if (i === a.length || i === b.length) {
    return true;
  }
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) {
      return true;
    }
    return (
      a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2)
    );
  }
  return a.length > b.length
    ? a.slice(i + 1) === b.slice(i)
    : a.slice(i) === b.slice(i + 1);
}

const fields = {
  tagName: 14,
  className: 12,
  name: 12,
  componentTag: 10,
  description: 1,
  summary: 2,
  category: 3,
  tags: 3,
  attributes: 2,
  slots: 1,
  events: 1,
};
const text = (value) =>
  typeof value === 'string'
    ? value
    : Array.isArray(value)
      ? value.map(text).join(' ')
      : value && typeof value === 'object'
        ? Object.values(value).map(text).join(' ')
        : '';
const identity = (value) =>
  tokenize(value)
    .filter((part) => !['swc', 'sp'].includes(part))
    .join('');

/** Build once, then return original records ordered by weighted relevance. */
export function createSearchIndex(records, weights = fields) {
  const postings = new Map();
  const identities = records.map((record) =>
    [record.tagName, record.className, record.name]
      .filter(Boolean)
      .map(identity)
  );
  records.forEach((record, id) => {
    for (const [field, weight] of Object.entries(weights)) {
      for (const token of new Set(tokenize(text(record[field])))) {
        if (!postings.has(token)) {
          postings.set(token, new Map());
        }
        const posting = postings.get(token);
        posting.set(id, (posting.get(id) ?? 0) + weight);
      }
    }
  });
  return {
    search(query, limit = 20) {
      if (!Number.isInteger(limit) || limit <= 0) {
        return [];
      }
      const terms = [...new Set(tokenize(query))];
      if (!terms.length) {
        return [];
      }
      const scores = new Map();
      const hits = new Map();
      for (const term of terms) {
        const termScores = new Map();
        for (const [word, posting] of postings) {
          const factor =
            word === term
              ? 1
              : word.startsWith(term)
                ? 0.65
                : term.length >= 4 && isOneEdit(term, word)
                  ? 0.4
                  : 0;
          if (!factor) {
            continue;
          }
          for (const [id, weight] of posting) {
            termScores.set(
              id,
              Math.max(termScores.get(id) ?? 0, weight * factor)
            );
          }
        }
        for (const [id, score] of termScores) {
          scores.set(id, (scores.get(id) ?? 0) + score);
          hits.set(id, (hits.get(id) ?? 0) + 1);
        }
      }
      const key = identity(query);
      return [...scores]
        .filter(([id]) => hits.get(id) === terms.length)
        .map(([id, score]) => ({
          id,
          score:
            score +
            Math.max(
              0,
              ...identities[id].map((name) =>
                name === key
                  ? 100
                  : name.startsWith(key)
                    ? 30
                    : key.length >= 4 && isOneEdit(name, key)
                      ? 20
                      : 0
              )
            ),
        }))
        .sort((a, b) => b.score - a.score || a.id - b.id)
        .slice(0, limit)
        .map(({ id }) => records[id]);
    },
  };
}

export function searchMetadata(metadata, query, limit = 20) {
  const records = ['components', 'tokens', 'icons', 'examples'].flatMap(
    (kind) => (metadata[kind] ?? []).map((record) => ({ ...record, kind }))
  );
  return createSearchIndex(records).search(query, limit);
}
