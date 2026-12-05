// Bewaar de eenmalige browservraag al bij het laden van de pagina. De uitleg kan later openen.
// Chrome/Edge bieden dit aan; Safari en andere browsers krijgen de gewone stappen.
(() => {
  let vraag = null
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    vraag = e
    window.dispatchEvent(new Event('stekky-install-beschikbaar'))
  })
  window.addEventListener('appinstalled', () => {
    vraag = null
    window.dispatchEvent(new Event('stekky-app-geinstalleerd'))
  })
  window.StekkyInstall = {
    beschikbaar: () => !!vraag,
    async open() {
      if (!vraag) return false
      const nu = vraag
      vraag = null // een browserprompt mag maar één keer worden gebruikt
      await nu.prompt()
      const uitkomst = await nu.userChoice
      return uitkomst?.outcome === 'accepted'
    },
  }
})()
