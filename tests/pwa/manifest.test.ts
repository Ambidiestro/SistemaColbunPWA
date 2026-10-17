import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('manifest instalable referencia PNG reales con dimensiones correctas', async () => {
  const manifest = JSON.parse(await readFile(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'))
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.scope, '/')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.prefer_related_applications, false)
  assert.ok(manifest.icons.some((icon: { sizes: string }) => icon.sizes === '192x192'))
  assert.ok(manifest.icons.some((icon: { sizes: string }) => icon.sizes === '512x512'))
  for (const icon of manifest.icons) {
    const png = await readFile(new URL(`../../public${icon.src}`, import.meta.url))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes)
  }
})
