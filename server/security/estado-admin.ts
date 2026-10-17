// Una instancia de Nitro. Reiniciar el contenedor revoca las sesiones.
export function crearEstadoAdmin() {
  const sesiones = new Map<string, { expira: number, credencial: string }>()
  let intentos = 0
  let ventana = 0
  let verificando = false
  return {
    comenzarIntento(ahora = Date.now()) {
      if (ahora >= ventana) {
        intentos = 0
        ventana = ahora + 15 * 60_000
      }
      if (verificando || intentos >= 10) return false
      intentos++
      verificando = true
      return true
    },
    terminarIntento() { verificando = false },
    registrar(id: string, credencial: string, ahora = Date.now()) {
      for (const [key, value] of sesiones) if (value.expira <= ahora) sesiones.delete(key)
      if (sesiones.size >= 20) sesiones.delete(sesiones.keys().next().value!)
      sesiones.set(id, { expira: ahora + 3600_000, credencial })
    },
    vigente(id: string, credencial: string, ahora = Date.now()) {
      const sesion = sesiones.get(id)
      if (!sesion || sesion.expira <= ahora || sesion.credencial !== credencial) {
        sesiones.delete(id)
        return false
      }
      return true
    },
    revocar(id: string) { sesiones.delete(id) }
  }
}
export const estadoAdmin = crearEstadoAdmin()
