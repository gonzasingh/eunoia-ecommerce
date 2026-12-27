import { decodificarFoto, idDe, leerProducto, medidasJpeg } from './_producto.js';

const escapar = (t) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(request) {
  const id = idDe(request);
  const p = await leerProducto(id).catch(() => null);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const origen = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || host}`;

  const precio = p && `$${p.price.toLocaleString('es-AR')}`;
  const titulo = p ? `${p.name} · ${precio}` : 'eunoia. | Joyas en Plata 925';
  const estado = p && p.stock <= 0 ? 'Sin stock por ahora.' : 'Retiro gratis o Uber envíos en San Fernando del Valle de Catamarca.';
  const texto = [p?.description && `${p.description}.`, estado].filter(Boolean).join(' ');
  const url = p ? `${origen}/item/${id}` : origen;
  const foto = p ? `${origen}/api/foto?id=${id}` : `${origen}/img/compartir.jpg`;
  const datos = decodificarFoto(p?.thumb);
  const medidas = datos?.tipo === 'image/jpeg' && medidasJpeg(datos.bytes);

  const metas = [
    ['og:type', p ? 'product' : 'website'],
    ['og:site_name', 'eunoia.'],
    ['og:locale', 'es_AR'],
    ['og:title', titulo],
    ['og:description', texto],
    ['og:url', url],
    ['og:image', foto],
    ...(medidas ? [['og:image:width', String(medidas.ancho)], ['og:image:height', String(medidas.alto)]] : []),
  ];
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapar(titulo)}</title>
<meta name="description" content="${escapar(texto)}">
<meta name="twitter:card" content="summary_large_image">
${metas.map(([k, v]) => `<meta property="${k}" content="${escapar(v)}">`).join('\n')}
</head>
<body><h1>${escapar(titulo)}</h1><p>${escapar(texto)}</p><a href="${escapar(origen)}">Ver la tienda</a></body>
</html>`;

  return new Response(html, {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' },
  });
}
