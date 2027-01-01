import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodePath, readFile } from '../src/github.js';

test('repository paths encode #, ?, spaces and unicode per segment', () => {
  assert.equal(encodePath('notes/C# notes?.md'), 'notes/C%23%20notes%3F.md');
  assert.equal(encodePath('目录/naïve.md'), '%E7%9B%AE%E5%BD%95/na%C3%AFve.md');
});

test('readFile requests a safely encoded repository path', async () => {
  const seen = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async (url) => {
    seen.push(url);
    return { ok: true, json: async () => ({ content: Buffer.from('# ok').toString('base64'), sha: 'sha' }) };
  };
  try {
    const result = await readFile('fixture-token', { owner: 'o', repo: 'r' }, 'C# notes?.md');
    assert.equal(result.text, '# ok');
    assert.equal(seen[0], 'https://api.github.com/repos/o/r/contents/C%23%20notes%3F.md');
  } finally {
    globalThis.fetch = previous;
  }
});
