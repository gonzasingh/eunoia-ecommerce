export const PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="#ececec"/><text x="2" y="1.72" font-size=".34" text-anchor="middle" fill="#b5b5b5" font-family="Georgia,serif">eunoia</text></svg>'
  );

export const photoOf = (p) => (p && (p.thumb || p.image)) || PLACEHOLDER;

function imageFromSrc(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.onload = () => imageFromSrc(reader.result).then(resolve, reject);
    reader.readAsDataURL(file);
  });
}

function scale(img, maxWidth, quality) {
  const k = Math.min(1, maxWidth / img.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

// La miniatura del catálogo se ve casi a ancho completo en el celular (hasta ~800 px en pantallas 3×),
// así que tiene que ser bastante más grande que la tarjeta para no verse borrosa.
// Subir THUMB_VERSION cuando se cambien estos tamaños: el panel ofrece rehacer las miniaturas viejas.
export const THUMB_VERSION = 2;
const THUMB_WIDTH = 600;
const FULL_WIDTH = 1000;

export async function makePhoto(file) {
  const img = await loadImage(file);
  return { full: scale(img, FULL_WIDTH, 0.8), thumb: scale(img, THUMB_WIDTH, 0.78) };
}

// Rehace solo la miniatura a partir de la foto grande que ya está guardada.
export async function makeThumbFrom(dataUrl) {
  return scale(await imageFromSrc(dataUrl), THUMB_WIDTH, 0.8);
}

// Una foto de banner viaja dentro del documento (Firestore admite 1 MB por documento).
const BANNER_MAX_CHARS = 600_000;
const BANNER_WIDTHS = [1000, 800, 640, 512, 400];

function hasTransparency(ctx, width, height) {
  const { data } = ctx.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
}

function encodeBanner(img, maxWidth, mayHaveAlpha) {
  const k = Math.min(1, maxWidth / img.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * k));
  canvas.height = Math.max(1, Math.round(img.height * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: mayHaveAlpha });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  if (mayHaveAlpha && hasTransparency(ctx, canvas.width, canvas.height)) {
    const webp = canvas.toDataURL('image/webp', 0.85);
    return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png');
  }
  return canvas.toDataURL('image/jpeg', 0.82);
}

export async function makeBannerImage(file) {
  const img = await loadImage(file);
  if (!img.width || !img.height) throw new Error('El archivo no es una imagen válida.');
  const mayHaveAlpha = file.type !== 'image/jpeg';
  for (const width of BANNER_WIDTHS) {
    const url = encodeBanner(img, width, mayHaveAlpha);
    if (url.length <= BANNER_MAX_CHARS) return url;
  }
  throw new Error('La foto pesa demasiado aun achicada. Probá con otra.');
}
