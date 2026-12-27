import { doc, runTransaction } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { rutaDe } from '../utils/avisos';

const GUARDADOS = 30;
const ESPERA_MS = 2500;

const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
export const SESION = nuevoId();

export async function pedirAlServidor(accion, datos = {}) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch('/api/avisos', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ accion, ...datos }),
    keepalive: true,
  });
  const cuerpo = await res.json().catch(() => null);
  if (res.ok && cuerpo) return cuerpo;
  throw Object.assign(new Error(cuerpo?.error || 'No se pudo hablar con el servidor de avisos.'), { sinServidor: res.status === 503 || !cuerpo });
}

export const avisarPedido = (id) => pedirAlServidor('pedido', { id }).catch(() => {});

export function registrar(...avisos) {
  const usuario = auth.currentUser;
  if (!usuario || !avisos.length) return;
  const en = Date.now();
  const nuevos = avisos.map((a) => ({ ...a, id: nuevoId(), url: rutaDe(a.tipo), por: usuario.uid, sesion: SESION, en }));
  const ref = doc(db, 'settings', 'avisos');
  runTransaction(db, async (tx) => {
    const lista = (await tx.get(ref)).data()?.lista || [];
    tx.set(ref, { lista: [...lista, ...nuevos].slice(-GUARDADOS) });
  }).catch(() => {});
  pedirAlServidor('avisar', { avisos: nuevos.map(({ id, tipo, titulo, detalle }) => ({ id, tipo, titulo, detalle })) }).catch(() => {});
}

const enEspera = new Map();

export function registrarAlTerminar(clave, cambio, armar) {
  const previo = enEspera.get(clave);
  if (previo) clearTimeout(previo.reloj);
  const junto = { ...cambio, antes: previo ? previo.junto.antes : cambio.antes };
  const salir = () => {
    enEspera.delete(clave);
    if (junto.antes !== junto.ahora) registrar(...armar(junto));
  };
  enEspera.set(clave, { junto, salir, reloj: setTimeout(salir, ESPERA_MS) });
}

window.addEventListener('pagehide', () =>
  enEspera.forEach(({ reloj, salir }) => {
    clearTimeout(reloj);
    salir();
  })
);
