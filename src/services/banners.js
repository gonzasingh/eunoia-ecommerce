
const BANNERS_URL = import.meta.env.VITE_BANNERS_URL || '/banners.json';
const MAX_SLIDES = 10;

const THEMES = ['arena', 'niebla', 'grafito'];
const FITS = ['contain', 'cover'];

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
  },
];

const isSafeLink = (v) =>
  typeof v === 'string' && (/^\/(?!\/)/.test(v) || /^#[\w-]+$/.test(v) || /^https:\/\//i.test(v));

const isSafeImage = (v) => typeof v === 'string' && (/^\/(?!\/)/.test(v) || /^https:\/\//i.test(v));

const isCurrent = (slide, now = new Date()) => {
  const from = slide.from ? new Date(`${slide.from}T00:00:00`) : null;
  const to = slide.to ? new Date(`${slide.to}T23:59:59`) : null;
  if (from && !Number.isNaN(from.getTime()) && now < from) return false;
  if (to && !Number.isNaN(to.getTime()) && now > to) return false;
  return true;
};

export const normalizeSlides = (data) => {
  const list = Array.isArray(data) ? data : data?.slides;
  if (!Array.isArray(list)) return [];

  return list
    .filter((s) => s && typeof s.title === 'string' && s.title.trim() !== '')
    .filter((s) => s.active !== false && isCurrent(s))
    .slice(0, MAX_SLIDES)
    .map((s, i) => ({
      id: String(s.id ?? `slide-${i}`),
      title: s.title.trim(),
      text: typeof s.text === 'string' ? s.text : '',
      buttonText: typeof s.buttonText === 'string' ? s.buttonText : '',
      link: isSafeLink(s.link) ? s.link : '',
      image: isSafeImage(s.image) ? s.image : '',
      imageAlt: typeof s.imageAlt === 'string' ? s.imageAlt : '',
      imageFit: FITS.includes(s.imageFit) ? s.imageFit : 'cover',
      theme: THEMES.includes(s.theme) ? s.theme : 'arena',
    }));
};

export const getBanners = async (signal) => {
  try {
    const res = await fetch(BANNERS_URL, { signal, cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return normalizeSlides(await res.json());
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return FALLBACK;
  }
};
