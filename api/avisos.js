import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';
import { crearAvisos, fallar } from './_avisos.js';

const PROYECTO = process.env.VITE_FIREBASE_PROJECT_ID;
const BASE = process.env.FIRESTORE_URL || 'https://firestore.googleapis.com';
const DOMINIO = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'eunoiajoyas.vercel.app';

function iniciar() {
  const cuenta = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!cuenta && !process.env.FIRESTORE_EMULATOR_HOST) return null;
  try {
    initializeApp(cuenta ? { credential: cert(JSON.parse(cuenta)) } : { projectId: PROYECTO });
    return crearAvisos({ db: getFirestore(), webpush, contacto: `https://${DOMINIO}` });
  } catch (e) {
    console.error('FIREBASE_SERVICE_ACCOUNT no es válida:', e.name);
    return null;
  }
}

const avisos = iniciar();

async function socio(request) {
  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') || '')?.[1];
  const { uid } = (token && (await getAuth().verifyIdToken(token).catch(() => null))) || {};
  if (!uid) throw fallar(401, 'Volvé a ingresar.');
  const res = await fetch(`${BASE}/v1/projects/${PROYECTO}/databases/(default)/documents/settings/avisos?mask.fieldPaths=_`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok && res.status !== 404) throw fallar(403, 'Tu usuario no tiene acceso de socio.');
  return uid;
}

export async function POST(request) {
  if (!avisos) return Response.json({ error: 'Falta cargar FIREBASE_SERVICE_ACCOUNT en Vercel.' }, { status: 503 });
  try {
    const { accion, ...datos } = await request.json().catch(() => ({}));
    if (!Object.hasOwn(avisos, accion ?? '')) throw fallar(404, 'No existe esa acción.');
    const uid = accion === 'pedido' ? null : await socio(request);
    return Response.json(await avisos[accion](datos, uid));
  } catch (e) {
    if (!e.estado) console.error('avisos', e);
    return Response.json({ error: e.estado ? e.message : 'No se pudo completar. Probá de nuevo.' }, { status: e.estado || 500 });
  }
}
