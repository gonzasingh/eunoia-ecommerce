import { useSyncExternalStore } from 'react';

const oyentes = new Set();
let invitacion = null;

function poner(evento) {
  invitacion = evento;
  oyentes.forEach((f) => f());
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  poner(e);
});
window.addEventListener('appinstalled', () => poner(null));

const suscribir = (f) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};

export const instalada = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const esApple = /iphone|ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function useInstalar() {
  const lista = useSyncExternalStore(suscribir, () => invitacion);
  if (!lista) return null;
  return async () => {
    await lista.prompt();
    await lista.userChoice;
    poner(null);
  };
}

export function usarManifiesto(href) {
  let link = document.querySelector('link[rel="manifest"]');
  if (link?.getAttribute('href') === href) return;
  if (link) poner(null);
  else {
    link = document.createElement('link');
    link.rel = 'manifest';
  }
  link.href = href;
  document.head.append(link);
}
