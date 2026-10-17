import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const opciones = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 }
const derivar = (password: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) => {
  scrypt(password, salt, 64, opciones, (error, key) => error ? reject(error) : resolve(key))
})
export const formatoHashValido = (hash: string) => /^scrypt-v1:[A-Za-z0-9_-]{22}:[A-Za-z0-9_-]{86}$/.test(hash)

export async function crearHash(password: string) {
  if (password.length < 16 || Buffer.byteLength(password) > 256) throw new Error('Usa al menos 16 caracteres y como máximo 256 bytes.')
  const salt = randomBytes(16)
  return `scrypt-v1:${salt.toString('base64url')}:${(await derivar(password, salt)).toString('base64url')}`
}
export async function comprobarPassword(hash: string, password: string) {
  if (!formatoHashValido(hash) || !password || Buffer.byteLength(password) > 256) return false
  const [, salt, esperado] = hash.split(':') as [string, string, string]
  const resultado = await derivar(password, Buffer.from(salt, 'base64url'))
  return timingSafeEqual(resultado, Buffer.from(esperado, 'base64url'))
}
