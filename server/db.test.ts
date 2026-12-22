import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { DEFAULT_DB_PATH, resolveDatabasePath } from './db.ts';

test('resolveDatabasePath defaults to data/fellow.sqlite when unset or empty', () => {
  const res = resolveDatabasePath(undefined);
  assert.equal(res.dbPath, DEFAULT_DB_PATH);
  assert.equal(res.isDefault, true);
  assert.equal(res.storageLabel, 'data/fellow.sqlite');
  assert.equal(res.usedFallback, false);

  const blank = resolveDatabasePath('   ');
  assert.equal(blank.dbPath, DEFAULT_DB_PATH);
  assert.equal(blank.usedFallback, false);
});

test('resolveDatabasePath accepts explicit data/fellow.sqlite and custom valid paths', () => {
  const def = resolveDatabasePath('data/fellow.sqlite');
  assert.equal(def.dbPath, DEFAULT_DB_PATH);
  assert.equal(def.isDefault, true);
  assert.equal(def.usedFallback, false);

  const custom = resolveDatabasePath('/var/lib/fellow/store.sqlite');
  assert.equal(custom.dbPath, path.resolve('/var/lib/fellow/store.sqlite'));
  assert.equal(custom.isDefault, false);
  assert.equal(custom.storageLabel, 'custom-sqlite');
  assert.equal(custom.usedFallback, false);

  const relDb = resolveDatabasePath('custom.db');
  assert.equal(relDb.dbPath, path.resolve('custom.db'));
  assert.equal(relDb.usedFallback, false);
});

test('resolveDatabasePath rejects bare non-SQLite filenames and falls back safely', () => {
  const origWarn = console.warn;
  let warned = '';
  console.warn = (msg?: unknown) => {
    warned = String(msg ?? '');
  };
  try {
    const res = resolveDatabasePath('NotAPathOrDatabaseName');
    assert.equal(res.dbPath, DEFAULT_DB_PATH);
    assert.equal(res.isDefault, true);
    assert.equal(res.usedFallback, true);
    assert.ok(warned.includes('Ignoring invalid SQLITE_DB_PATH'));
    assert.ok(!warned.includes('NotAPathOrDatabaseName'));
  } finally {
    console.warn = origWarn;
  }
});
