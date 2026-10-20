import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync, crc32 } from 'node:zlib';
import { createZip } from '../tools/zip.mjs';

// Relecteur ZIP minimal : parcourt le répertoire central.
function lire(zip) {
  const eocd = zip.length - 22;
  assert.equal(zip.readUInt32LE(eocd), 0x06054b50, 'signature fin de répertoire');
  const n = zip.readUInt16LE(eocd + 10);
  let p = zip.readUInt32LE(eocd + 16);
  const files = {};
  for (let i = 0; i < n; i++) {
    assert.equal(zip.readUInt32LE(p), 0x02014b50);
    const crc = zip.readUInt32LE(p + 16);
    const csize = zip.readUInt32LE(p + 20);
    const usize = zip.readUInt32LE(p + 24);
    const nlen = zip.readUInt16LE(p + 28);
    const off = zip.readUInt32LE(p + 42);
    const name = zip.subarray(p + 46, p + 46 + nlen).toString('utf8');
    assert.equal(zip.readUInt32LE(off), 0x04034b50);
    const start = off + 30 + zip.readUInt16LE(off + 26) + zip.readUInt16LE(off + 28);
    const data = inflateRawSync(zip.subarray(start, start + csize));
    assert.equal(data.length, usize);
    assert.equal(crc32(data), crc);
    files[name] = data;
    p += 46 + nlen;
  }
  return files;
}

test('createZip : aller-retour de plusieurs fichiers (texte, binaire, UTF-8)', () => {
  const bin = Buffer.from(Array.from({ length: 5000 }, (_, i) => i % 251));
  const f = lire(
    createZip([
      { name: 'a/index.html', data: '<html>é à ü — ok</html>' },
      { name: 'a/données.bin', data: bin },
      { name: 'a/vide.txt', data: '' }
    ])
  );
  assert.deepEqual(Object.keys(f), ['a/index.html', 'a/données.bin', 'a/vide.txt']);
  assert.equal(f['a/index.html'].toString('utf8'), '<html>é à ü — ok</html>');
  assert.deepEqual(f['a/données.bin'], bin);
  assert.equal(f['a/vide.txt'].length, 0);
});

test('createZip : reproductible (mêmes entrées -> mêmes octets)', () => {
  const e = [{ name: 'x/y.txt', data: 'contenu' }];
  assert.deepEqual(createZip(e), createZip(e));
});

test('createZip : archive vide valide', () => {
  assert.deepEqual(lire(createZip([])), {});
});

test('createZip : refuse les chemins dangereux', () => {
  for (const name of ['', '/abs.txt', '../sortie.txt', 'a/../b.txt', 'a\\b.txt']) {
    assert.throws(() => createZip([{ name, data: 'x' }]), /invalide/, name);
  }
});
