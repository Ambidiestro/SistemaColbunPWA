import { traducir, type Idioma } from '~~/shared/idiomas'

export function useIdioma() {
  const idioma = useState<Idioma>('idioma', () => 'es')
  function cambiarIdioma(valor: string) {
    idioma.value = valor === 'en' ? 'en' : 'es'
    if (import.meta.client) {
      try {
        localStorage.setItem('angostura-idioma-v1', idioma.value)
      } catch { /* La elección sigue activa en esta sesión. */ }
    }
  }
  return { idioma, cambiarIdioma, t: (texto: unknown) => traducir(texto, idioma.value) }
}
