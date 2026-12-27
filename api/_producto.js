const PROYECTO = process.env.VITE_FIREBASE_PROJECT_ID;
const BASE = process.env.FIRESTORE_URL || 'https://firestore.googleapis.com';

export function idDe(request) {
  const id = new URL(request.url, 'https://eunoia').searchParams.get('id') || '';
  return /^[\w-]{1,64}$/.test(id) ? id : null;
}

export async function leerProducto(id) {
  if (!id || !PROYECTO) return null;
  const url = `${BASE}/v1/projects/${PROYECTO}/databases/(default)/documents/products/${id}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return null;
  const { fields = {} } = await res.json();
  const v = (k) => Object.values(fields[k] || {})[0] ?? null;
  return {
    name: String(v('name') || ''),
    description: String(v('description') || ''),
    price: Number(v('price')) || 0,
    stock: Number(v('stock')) || 0,
    thumb: v('thumb'),
    image: v('image'),
  };
}

export function decodificarFoto(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  return m ? { tipo: m[1], bytes: Buffer.from(m[2], 'base64') } : null;
}

export function medidasJpeg(bytes) {
  let i = 2;
  while (i + 9 < bytes.length && bytes[i] === 0xff) {
    const marca = bytes[i + 1];
    if (marca >= 0xc0 && marca <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marca)) {
      return { alto: bytes.readUInt16BE(i + 5), ancho: bytes.readUInt16BE(i + 7) };
    }
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  return null;
}
