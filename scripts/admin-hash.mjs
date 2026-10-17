import { emitKeypressEvents } from 'node:readline'
import { randomBytes } from 'node:crypto'
import { crearHash } from '../server/security/password.ts'

if (!process.stdin.isTTY) throw new Error('Ejecuta pnpm admin:hash en un terminal interactivo.')
emitKeypressEvents(process.stdin)
process.stdin.setRawMode(true)
process.stdin.resume()
const preguntar = texto => new Promise((resolve, reject) => {
  process.stdout.write(texto)
  let entrada = ''
  const listener = (caracter, key) => {
    if (key?.ctrl && key.name === 'c') {
      finalizar()
      reject(new Error('Cancelado'))
      return
    }
    if (key?.name === 'return') {
      finalizar()
      resolve(entrada)
      return
    }
    if (key?.name === 'backspace') entrada = Array.from(entrada).slice(0, -1).join('')
    else if (!key?.ctrl && !key?.meta && caracter && Array.from(caracter).every(c => c.codePointAt(0) >= 32 && c.codePointAt(0) !== 127)) entrada += caracter
  }
  const finalizar = () => {
    process.stdin.off('keypress', listener)
    process.stdout.write('\n')
  }
  process.stdin.on('keypress', listener)
})
try {
  const password = await preguntar('Contraseña administrativa (no se mostrará): ')
  if (password !== await preguntar('Repetir contraseña: ')) throw new Error('Las contraseñas no coinciden.')
  const hash = await crearHash(password)
  console.log(`\nADMIN_PASSWORD_HASH="${hash}"\nADMIN_SESSION_SECRET="${randomBytes(48).toString('base64url')}"`)
  console.log('\nConfigura estos secretos en .env/Coolify. No los subas a Git ni los compartas.')
} finally {
  process.stdin.setRawMode(false)
  process.stdin.pause()
}
