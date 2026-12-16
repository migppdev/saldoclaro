import test from 'node:test'
import assert from 'node:assert/strict'
import { demo } from '../src/finance.ts'
import { encrypt, decrypt } from '../src/backup.ts'
test('La copia está cifrada y verifica integridad y contraseña', async () => {
  const d = demo('2026-03-16')
  const password = 'contraseña de ejemplo'
  const backup = await encrypt(d, password)
  assert.ok(!backup.includes(d.profile.name))
  assert.deepEqual(await decrypt(backup, password), d)
  await assert.rejects(decrypt(backup, 'incorrecta'))
  const damaged = JSON.parse(backup)
  damaged.data = damaged.data.slice(4)
  await assert.rejects(decrypt(JSON.stringify(damaged), password))
})
