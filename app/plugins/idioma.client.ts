export default defineNuxtPlugin(() => {
  const { cambiarIdioma } = useIdioma()
  try {
    cambiarIdioma(localStorage.getItem('angostura-idioma-v1') ?? 'es')
  } catch { /* Español por defecto. */ }
})
