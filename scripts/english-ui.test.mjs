import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../src/', import.meta.url));
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : /\.(ts|tsx)$/.test(path) ? [path] : [];
  });
}

test('English UI audit rejects the Roman Urdu vocabulary previously shipped in the game', () => {
  const banned = /\b(?:mubarak|rozana|aaj|karein|rakhein|kholein|jeetein|neeche|kaise|khelein|haasil|milte|hatayein|rahi|abhi|theek|jari|mushkil|lagataar|mukammal|jayenge|chalegi|utha|dekh|turant|todein)\b/i;
  const sourceFiles = files(root);
  assert.ok(sourceFiles.length > 20);
  for (const path of sourceFiles) {
    assert.equal(readFileSync(path, 'utf8').match(banned), null, path);
  }
});
