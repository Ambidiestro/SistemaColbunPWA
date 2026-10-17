export default defineNuxtRouteMiddleware(async () => {
  try {
    await $fetch('/api/admin/session', { cache: 'no-store', retry: 0 })
  } catch { return navigateTo('/admin/login') }
})
