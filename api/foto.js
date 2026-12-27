import { decodificarFoto, idDe, leerProducto } from './_producto.js';

export async function GET(request) {
  const p = await leerProducto(idDe(request)).catch(() => null);
  const foto = decodificarFoto(p?.thumb);
  if (!foto) {
    const ruta = /^\/img\/[\w.-]+$/.test(p?.image || '') ? p.image : '/img/compartir.jpg';
    return new Response(null, { status: 302, headers: { location: ruta, 'cache-control': 'public, max-age=300' } });
  }
  return new Response(foto.bytes, {
    headers: {
      'content-type': foto.tipo,
      'cache-control': 'public, max-age=3600, s-maxage=86400',
      'x-content-type-options': 'nosniff',
    },
  });
}
