import { useEffect, useMemo, useRef, useState } from 'react';
import { SESION, pedirAlServidor } from '../services/avisos';
import { DE_STOCK, TIPOS, avisoDePedido, rutaDe } from '../utils/avisos';
import { esApple, instalada } from '../utils/instalar';
import { useDocument } from '../hooks/useCollection';

const MEDIO_DIA_MS = 12 * 60 * 60 * 1000;
const ESPERA_AJUSTE_MS = 700;
const compatible = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const permisoActual = () => (compatible ? Notification.permission : 'denied');
const claveDe = (uid) => `eunoia-avisos-${uid}`;

export const SOPORTE = esApple && !instalada() ? 'instalar' : compatible ? 'si' : 'no';

function leer(uid) {
  try {
    return JSON.parse(localStorage.getItem(claveDe(uid))) || {};
  } catch {
    return {};
  }
}

function guardar(uid, datos) {
  try {
    localStorage.setItem(claveDe(uid), JSON.stringify(datos));
  } catch {}
}

const aBytes = (texto) => Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const iguales = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

async function suscribirse(registro, clave) {
  const publica = aBytes(clave);
  const anterior = await registro.pushManager.getSubscription();
  if (anterior) {
    const suya = anterior.options.applicationServerKey;
    if (suya && iguales(new Uint8Array(suya), publica)) return anterior;
    await anterior.unsubscribe();
  }
  return registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publica });
}

async function conectar(tipos) {
  await navigator.serviceWorker.register('/sw.js');
  const registro = await navigator.serviceWorker.ready;
  try {
    const { clave } = await pedirAlServidor('clave');
    const suscripcion = await suscribirse(registro, clave);
    await pedirAlServidor('guardar', { endpoint: suscripcion.endpoint, claves: suscripcion.toJSON().keys, tipos });
    return { conectado: true, falla: null, sincronizado: Date.now() };
  } catch (e) {
    return { conectado: false, falla: e.sinServidor ? 'servidor' : 'navegador', sincronizado: 0 };
  }
}

async function suscripcionActual() {
  const registro = await navigator.serviceWorker.getRegistration('/');
  return registro?.pushManager.getSubscription();
}

async function desconectar() {
  const suscripcion = await suscripcionActual();
  if (suscripcion) await pedirAlServidor('quitar', { endpoint: suscripcion.endpoint });
}

export async function soltarDispositivo(uid) {
  const guardado = leer(uid);
  if (!guardado.conectado) return;
  await desconectar();
  guardar(uid, { ...guardado, conectado: false, sincronizado: 0 });
}

export function useNotificaciones(uid) {
  const [guardado, setGuardado] = useState(() => leer(uid));
  const actual = useRef(guardado);
  const reloj = useRef(0);
  const [permiso, setPermiso] = useState(permisoActual);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');

  const tipos = useMemo(() => Object.fromEntries(TIPOS.map((t) => [t, guardado.tipos?.[t] !== false])), [guardado.tipos]);
  const activo = Boolean(guardado.activo) && permiso === 'granted';

  const anotar = (cambios) => {
    actual.current = { ...actual.current, ...cambios };
    guardar(uid, actual.current);
    setGuardado(actual.current);
  };

  const intentar = async (hacer) => {
    setOcupado(true);
    setError('');
    try {
      await hacer();
    } catch (e) {
      setError(e.message || 'No se pudo completar. Probá de nuevo.');
    } finally {
      setOcupado(false);
    }
  };

  useEffect(() => {
    if (!compatible) return undefined;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
    if (activo && Date.now() - (guardado.sincronizado || 0) > MEDIO_DIA_MS) conectar(tipos).then(anotar, () => {});

    let estado = null;
    const mirar = () => setPermiso(permisoActual());
    navigator.permissions
      ?.query({ name: 'notifications' })
      .then((e) => {
        estado = e;
        e.addEventListener('change', mirar);
      })
      .catch(() => {});
    return () => {
      estado?.removeEventListener('change', mirar);
      clearTimeout(reloj.current);
    };
  }, []);

  const prender = () =>
    intentar(async () => {
      const respuesta = await Notification.requestPermission();
      setPermiso(respuesta);
      if (respuesta !== 'granted') return;
      anotar({ activo: true, ...(await conectar(tipos)) });
    });

  const apagar = () =>
    intentar(async () => {
      if (guardado.conectado) await desconectar();
      anotar({ activo: false, conectado: false, falla: null, sincronizado: 0 });
    });

  const ajustar = (tipo, si) => {
    const nuevos = { ...tipos, [tipo]: si };
    anotar({ tipos: nuevos, sincronizado: 0 });
    if (!activo) return;
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => conectar(nuevos).then(anotar, () => {}), ESPERA_AJUSTE_MS);
  };

  const probar = () =>
    intentar(async () => {
      const suscripcion = await suscripcionActual();
      await pedirAlServidor('probar', { endpoint: suscripcion?.endpoint });
    });

  return { activo, permiso, tipos, ocupado, error, conectado: Boolean(guardado.conectado), falla: guardado.falla, prender, apagar, ajustar, probar };
}

export function useNovedades({ orders, cargando, uid, tipos, enSegundoPlano }) {
  const { data, loading } = useDocument('settings', 'avisos');
  const [cola, setCola] = useState([]);
  const vistos = useRef(null);

  const lista = useMemo(() => {
    const pedidos = orders.filter((o) => o.source === 'web').map(avisoDePedido);
    return [...pedidos, ...(data?.lista || [])].map((a) => ({ ...a, url: rutaDe(a.tipo) })).sort((a, b) => b.en - a.en);
  }, [orders, data]);

  useEffect(() => {
    if (cargando || loading) return;
    const primera = vistos.current === null;
    vistos.current ??= new Set();
    const nuevos = lista.filter((a) => !vistos.current.has(a.id));
    nuevos.forEach((a) => vistos.current.add(a.id));
    if (primera) return;

    const mostrar = nuevos
      .filter((a) => tipos[a.tipo] && (a.por !== uid || (DE_STOCK.includes(a.tipo) && a.sesion === SESION)))
      .reverse();
    if (!mostrar.length) return;
    setCola((c) => [...c, ...mostrar]);
    if (enSegundoPlano && document.hidden) {
      navigator.serviceWorker.ready.then((r) => mostrar.forEach((a) => r.active.postMessage({ mostrar: a })));
    }
  }, [lista, cargando, loading]);

  return { cola, setCola, lista };
}
