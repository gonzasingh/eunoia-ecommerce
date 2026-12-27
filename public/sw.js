const PANEL = '/socios';
const ESPERA_MS = 400;

function preguntar(ventana) {
  return new Promise((listo) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => listo(true);
    setTimeout(listo, ESPERA_MS, false);
    ventana.postMessage({ enPanel: true }, [port2]);
  });
}

async function paneles() {
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const respuestas = await Promise.all(ventanas.map(preguntar));
  return ventanas.filter((_, i) => respuestas[i]);
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function mostrar(aviso) {
  const aLaVista = (await paneles()).some((v) => v.visibilityState === 'visible');
  if (aLaVista && aviso.tipo !== 'prueba') return;
  await self.registration.showNotification(aviso.titulo, {
    body: aviso.detalle,
    icon: '/icono-192.png',
    badge: '/insignia.png',
    tag: aviso.id,
    renotify: true,
    timestamp: Date.now(),
    vibrate: [90, 60, 90],
    lang: 'es-AR',
    data: { url: aviso.url || PANEL, whatsapp: aviso.whatsapp },
    actions: aviso.whatsapp
      ? [
          { action: 'ver', title: 'Ver pedido' },
          { action: 'whatsapp', title: 'Escribirle' },
        ]
      : [],
  });
  if (!aLaVista) await self.navigator.setAppBadge?.().catch(() => {});
}

self.addEventListener('push', (e) => {
  if (e.data) e.waitUntil(mostrar(e.data.json()));
});

self.addEventListener('message', (e) => {
  if (e.data?.mostrar) e.waitUntil(mostrar(e.data.mostrar));
});

async function abrir({ url, whatsapp }, accion) {
  if (accion === 'whatsapp') return self.clients.openWindow(whatsapp);
  const [abierta] = await paneles();
  if (!abierta) return self.clients.openWindow(url);
  abierta.postMessage({ irA: url });
  return abierta.focus();
}

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(abrir(e.notification.data, e.action));
});
