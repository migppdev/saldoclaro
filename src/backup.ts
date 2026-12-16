import { schema, type Data } from './finance.ts'

const enc = new TextEncoder()
function encode(bytes: Uint8Array) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.slice(i, i + 8192))
  return btoa(s)
}
function decode(s: string) {
  return Uint8Array.from(atob(s), (x) => x.charCodeAt(0))
}
async function derive(salt: Uint8Array<ArrayBuffer>, password: string) {
  if (!crypto.subtle) throw Error('Abre la app desde un entorno seguro (HTTPS o archivo local).')
  const k = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    k,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}
export async function encrypt(d: Data, password: string) {
  if (password.length < 8) throw Error('Usa una contraseña de 8 caracteres como mínimo.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await derive(salt, password)
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(JSON.stringify(schema.parse(d))),
  )
  return JSON.stringify({
    format: 'saldoclaro-1',
    salt: encode(salt),
    iv: encode(iv),
    data: encode(new Uint8Array(data)),
  })
}
export async function decrypt(content: string, password: string) {
  const payload = JSON.parse(content)
  if (payload.format !== 'saldoclaro-1') throw Error('Formato incorrecto')
  const key = await derive(decode(payload.salt), password)
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: decode(payload.iv) },
    key,
    decode(payload.data),
  )
  return schema.parse(JSON.parse(new TextDecoder().decode(plain)))
}
