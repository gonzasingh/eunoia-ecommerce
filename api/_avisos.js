import { createHash } from 'node:crypto';
import { TIPOS, avisoDePedido, rutaDe } from '../src/utils/avisos.js';

const SERVICIOS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)$/;
const CLAVE = /^[A-Za-z0-9_-]{16,200}$/;
const MAX_DISPOSITIVOS = 20;
const MAX_AVISOS = 12;
const RECIENTE_MS = 15 * 60 * 1000;
const UN_DIA = 24 * 3600;
const DADO_DE_BAJA = [404, 410];

const recortar = (v, largo) => String(v ?? '').slice(0, largo);
export const fallar = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });

export function crearAvisos({ db, webpush, contacto }) {
  const dispositivos = db.collection('pushDevices');
  let claves = null;

  async function leerClaves() {
    const ref = db.doc('pushKeys/vapid');
    return db.runTransaction(async (tx) => {
      const guardadas = (await tx.get(ref)).data();
      if (guardadas) return guardadas;
      const { publicKey, privateKey } = webpush.generateVAPIDKeys();
      tx.set(ref, { publicKey, privateKey, createdAt: Date.now() });
      return { publicKey, privateKey };
    });
  }

  function pedirClaves() {
    claves ??= leerClaves().catch((e) => {
      claves = null;
      throw e;
    });
    return claves;
  }

  function refDe(endpoint) {
    const url = URL.parse(String(endpoint ?? ''));
    if (url?.protocol !== 'https:' || !SERVICIOS.test(url.hostname) || url.href.length > 1000) {
      throw fallar(400, 'Este navegador no puede recibir notificaciones.');
    }
    return dispositivos.doc(createHash('sha256').update(url.href).digest('hex').slice(0, 40));
  }

  async function mandar(ref, { endpoint, keys }, aviso) {
    const { publicKey, privateKey } = await pedirClaves();
    try {
      await webpush.sendNotification({ endpoint, keys }, JSON.stringify(aviso), {
        vapidDetails: { subject: contacto, publicKey, privateKey },
        TTL: UN_DIA,
        urgency: 'high',
        timeout: 5000,
      });
      return true;
    } catch (e) {
      if (DADO_DE_BAJA.includes(e.statusCode)) await ref.delete();
      else console.error('push', e.statusCode ?? '', recortar(e.message, 200));
      return false;
    }
  }

  async function repartir(avisos, autor) {
    const { docs } = await dispositivos.get();
    const envios = docs
      .filter((d) => d.data().uid !== autor)
      .flatMap((d) => avisos.filter((a) => d.data().types?.[a.tipo] !== false).map((a) => mandar(d.ref, d.data(), a)));
    return { enviados: (await Promise.all(envios)).filter(Boolean).length };
  }

  return {
    async pedido({ id }) {
      if (!/^[\w-]{1,64}$/.test(id ?? '')) throw fallar(400, 'Pedido inválido.');
      const ref = db.collection('orders').doc(id);
      const pedido = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const o = snap.data();
        if (o?.source !== 'web' || o.status !== 'pendiente' || o.notifiedAt) return null;
        if (Date.now() - snap.createTime.toMillis() > RECIENTE_MS) return null;
        tx.update(ref, { notifiedAt: Date.now() });
        return { ...o, id };
      });
      if (!pedido) return { enviados: 0 };
      const aviso = avisoDePedido(pedido);
      const { enviados } = await repartir([{ ...aviso, titulo: recortar(aviso.titulo, 140), detalle: recortar(aviso.detalle, 300), url: rutaDe('pedido') }]);
      return { enviados };
    },

    async clave() {
      return { clave: (await pedirClaves()).publicKey };
    },

    async guardar({ endpoint, claves: { p256dh, auth } = {}, tipos }, uid) {
      const ref = refDe(endpoint);
      if (!CLAVE.test(p256dh ?? '') || !CLAVE.test(auth ?? '')) throw fallar(400, 'Este navegador no puede recibir notificaciones.');
      if (!(await ref.get()).exists && (await dispositivos.count().get()).data().count >= MAX_DISPOSITIVOS) {
        throw fallar(429, `Ya hay ${MAX_DISPOSITIVOS} dispositivos con notificaciones. Apagalas en alguno para sumar este.`);
      }
      await ref.set({
        uid,
        endpoint,
        keys: { p256dh, auth },
        types: Object.fromEntries(TIPOS.map((t) => [t, tipos?.[t] !== false])),
        updatedAt: Date.now(),
      });
      return { ok: true };
    },

    async quitar({ endpoint }) {
      await refDe(endpoint).delete();
      return { ok: true };
    },

    async probar({ endpoint }) {
      const ref = refDe(endpoint);
      const dispositivo = (await ref.get()).data();
      const llego = dispositivo && (await mandar(ref, dispositivo, { id: 'prueba', tipo: 'prueba', titulo: 'Las notificaciones funcionan', detalle: 'Así te va a llegar cada pedido.', url: '/socios/notificaciones' }));
      if (!llego) throw fallar(409, 'No se pudo mandar la prueba. Apagá las notificaciones, volvé a prenderlas y probá otra vez.');
      return { ok: true };
    },

    async avisar({ avisos }, uid) {
      const lista = (Array.isArray(avisos) ? avisos : [])
        .filter((a) => TIPOS.includes(a?.tipo) && a.tipo !== 'pedido')
        .slice(0, MAX_AVISOS)
        .map((a) => ({ id: recortar(a.id, 40), tipo: a.tipo, titulo: recortar(a.titulo, 140), detalle: recortar(a.detalle, 300), url: rutaDe(a.tipo) }));
      return repartir(lista, uid);
    },
  };
}
