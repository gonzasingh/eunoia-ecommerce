import { collection, deleteDoc, doc, getDocs, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { banner as avisoDeBanner } from '../utils/avisos';
import { registrar } from './avisos';
import { THEMES, isHexColor } from '../utils/bannerTheme';

// Los banners viven en la colección "banners" de Firestore y se editan desde el panel de socios.
// Mientras esa colección esté vacía (o no se pueda leer) se usa la fuente anterior: public/banners.json
// o la URL de VITE_BANNERS_URL. Así el inicio nunca queda sin banner.
const LEGACY_URL = import.meta.env.VITE_BANNERS_URL || '/banners.json';

export const MAX_SLIDES = 10;

const FITS = ['contain', 'cover'];
const CACHE_MS = 10 * 60 * 1000;

const FALLBACK = [
  {
    id: 'respaldo',
    title: 'Joyas en plata que acompañan todos los días',
    text: 'Anillos, aros, collares, pulseras y charms en Plata 925.',
    buttonText: 'Ver productos',
    link: '#productos',
    image: '/img/cat-27.jpg',
    imageAlt: 'Aros de plata sobre una tarjeta de eunoia',
    imageFit: 'cover',
    theme: 'arena',
    color: '',
  },
];

export const isSafeLink = (v) =>
  typeof v === 'string' && (/^\/(?!\/)/.test(v) || /^#[\w-]+$/.test(v) || /^https:\/\//i.test(v));

const IMAGE_DATA = /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i;
const isSafeImage = (v) =>
  typeof v === 'string' && (/^\/(?!\/)/.test(v) || /^https:\/\//i.test(v) || IMAGE_DATA.test(v));

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// "visible" es lo único que se muestra en la tienda; el resto se ve en el panel como estado.
export const slideState = (slide, now = new Date()) => {
  if (!slide.active) return 'oculto';
  if (slide.from && now < new Date(`${slide.from}T00:00:00`)) return 'programado';
  if (slide.to && now > new Date(`${slide.to}T23:59:59`)) return 'vencido';
  return 'visible';
};

export const cleanSlide = (s, i) => {
  const otro = s.theme === 'otro' && isHexColor(s.color);
  return {
    id: String(s.id ?? `slide-${i}`),
    title: typeof s.title === 'string' ? s.title.trim() : '',
    text: typeof s.text === 'string' ? s.text : '',
    buttonText: typeof s.buttonText === 'string' ? s.buttonText : '',
    link: isSafeLink(s.link) ? s.link : '',
    image: isSafeImage(s.image) ? s.image : '',
    imageAlt: typeof s.imageAlt === 'string' ? s.imageAlt : '',
    imageFit: FITS.includes(s.imageFit) ? s.imageFit : 'cover',
    theme: otro ? 'otro' : THEMES.includes(s.theme) ? s.theme : 'arena',
    color: otro ? s.color.toLowerCase() : '',
    active: s.active !== false,
    from: typeof s.from === 'string' && DAY.test(s.from) ? s.from : '',
    to: typeof s.to === 'string' && DAY.test(s.to) ? s.to : '',
  };
};

// Todas las diapositivas con título, ocultas o no (es lo que ve y edita el panel).
export const parseSlides = (data) => {
  const list = Array.isArray(data) ? data : data?.slides;
  if (!Array.isArray(list)) return [];
  return list
    .filter((s) => s && typeof s === 'object')
    .map(cleanSlide)
    .filter((s) => s.title !== '');
};

// Solo las que hoy se muestran en la tienda.
export const visibleSlides = (slides, now = new Date()) =>
  slides.filter((s) => slideState(s, now) === 'visible').slice(0, MAX_SLIDES);

export const normalizeSlides = (data) => visibleSlides(parseSlides(data));

const byOrder = (a, b) => (a.order || 0) - (b.order || 0);

let cache = null;
export const clearBannersCache = () => {
  cache = null;
};

const abortError = () => new DOMException('Aborted', 'AbortError');

async function readLegacy(signal) {
  try {
    const res = await fetch(LEGACY_URL, { signal, cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return null;
  }
}

export const getBanners = async (signal) => {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.slides;

  let slides = null;
  let readOk = true;
  try {
    const snap = await getDocs(collection(db, 'banners'));
    if (!snap.empty) {
      const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byOrder);
      slides = visibleSlides(parseSlides(docs));
    }
  } catch {
    readOk = false; // sin permiso o sin conexión: se usa la fuente anterior
  }
  if (signal?.aborted) throw abortError();

  if (slides === null) {
    const legacy = await readLegacy(signal);
    slides = legacy === null ? FALLBACK : normalizeSlides(legacy);
  }

  // Un respaldo por falla no se guarda: en la próxima visita se vuelve a intentar con Firestore.
  if (readOk) cache = { at: Date.now(), slides };
  return slides;
};

// ---- Panel de socios -------------------------------------------------------------------------

const fieldsOf = (b) => {
  const otro = b.theme === 'otro' && isHexColor(b.color);
  return {
    title: b.title.trim(),
    text: b.text.trim(),
    buttonText: b.buttonText.trim(),
    link: b.link,
    image: b.image,
    imageAlt: b.image ? b.imageAlt.trim() : '',
    imageFit: b.imageFit,
    theme: otro ? 'otro' : THEMES.includes(b.theme) ? b.theme : 'arena',
    color: otro ? b.color.toLowerCase() : '',
    active: b.active,
    from: b.from,
    to: b.to,
  };
};

async function write(promise, titulo, detalle) {
  try {
    await promise;
    registrar(avisoDeBanner(titulo, detalle));
  } finally {
    clearBannersCache();
  }
}

export const createBanner = (banner) =>
  write(setDoc(doc(collection(db, 'banners')), { ...fieldsOf(banner), order: Date.now(), createdAt: Date.now(), updatedAt: Date.now() }), 'Banner nuevo', banner.title);

export const updateBanner = (id, banner) =>
  write(updateDoc(doc(db, 'banners', id), { ...fieldsOf(banner), updatedAt: Date.now() }), 'Banner editado', banner.title);

export const deleteBanner = (banner) => write(deleteDoc(doc(db, 'banners', banner.id)), 'Banner eliminado', banner.title);

// Guarda el orden del carrusel: recibe los ids en el orden en que tienen que aparecer.
export function reorderBanners(ids) {
  const batch = writeBatch(db);
  ids.forEach((id, i) => batch.update(doc(db, 'banners', id), { order: i }));
  return write(batch.commit(), 'Banners en otro orden', 'Cambió el orden del carrusel');
}

// Copia a Firestore los banners que hoy muestra la tienda (banners.json o VITE_BANNERS_URL),
// incluidos los ocultos, para poder editarlos desde el panel.
export async function importLegacyBanners() {
  const snap = await getDocs(collection(db, 'banners'));
  if (!snap.empty) throw new Error('Ya hay banners cargados.');
  const legacy = await readLegacy();
  const slides = parseSlides(legacy).slice(0, MAX_SLIDES);
  if (!slides.length) throw new Error('No se encontraron banners para cargar.');

  const batch = writeBatch(db);
  const now = Date.now();
  slides.forEach((s, i) => {
    batch.set(doc(collection(db, 'banners')), { ...fieldsOf(s), order: now + i, createdAt: now, updatedAt: now });
  });
  await write(batch.commit(), 'Banners cargados', `Se copiaron ${slides.length} al panel`);
  return slides.length;
}
