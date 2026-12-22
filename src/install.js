let pendingPrompt;
let installed = false;
const subscribers = new Set();

function notifyInstallChange() {
  subscribers.forEach(callback => callback());
}

export function subscribeToInstall(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

export function installMethod() {
  if (installed || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return null;
  if (pendingPrompt) return 'native';
  const userAgent = navigator.userAgent;
  const appleMobile = /iPhone|iPad|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
  const safari = /Version\/[\d.]+.*Safari\//.test(userAgent);
  return appleMobile && safari ? 'home-screen' : null;
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pendingPrompt = event;
  notifyInstallChange();
});
window.addEventListener('appinstalled', () => {
  installed = true;
  pendingPrompt = undefined;
  notifyInstallChange();
});

export function registerWebApp() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js', { scope: '/' }).catch(() => {});
  }
}

export async function installWebApp() {
  if (!pendingPrompt) return false;
  const event = pendingPrompt;
  pendingPrompt = undefined;
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === 'accepted' || outcome === 'dismissed';
  } finally {
    notifyInstallChange();
  }
}
