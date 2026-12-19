let pendingPrompt;
let installed = false;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pendingPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installed = true;
  pendingPrompt = undefined;
});

export function registerWebApp() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js', { scope: '/' }).catch(() => {});
  }
}

export async function installWebApp() {
  if (installed || matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    return 'The web app is already installed.';
  }
  if (pendingPrompt) {
    const event = pendingPrompt;
    pendingPrompt = undefined;
    try {
      await event.prompt();
      return (await event.userChoice).outcome === 'accepted' ? 'Installation accepted.' : 'Installation dismissed.';
    } catch {
      // Some browsers only offer installation from their menu.
    }
  }
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) {
    return 'In Safari, tap Share, then Add to Home Screen.';
  }
  return 'Open this page in Chrome or Edge and choose Install app from the address bar or browser menu. On Mac Safari, choose File → Add to Dock.';
}
