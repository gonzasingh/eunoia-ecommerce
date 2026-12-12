export const THEMES = ['arena', 'niebla', 'grafito'];
export const THEME_LABELS = { arena: 'Arena', niebla: 'Niebla', grafito: 'Grafito', otro: 'Otro color' };
export const DEFAULT_COLOR = '#e9d8c4';

const THEME_COLORS = { arena: 'var(--sand)', niebla: 'var(--mist)', grafito: 'var(--acc)' };

const HEX = /^#[0-9a-f]{6}$/i;
export const isHexColor = (v) => typeof v === 'string' && HEX.test(v);

const INK = '#151515';

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Con un color propio no podemos usar las variables del tema (cambian en modo oscuro),
// así que se elige texto claro u oscuro según cuál contraste más con el fondo.
export function isDarkColor(hex) {
  const l = luminance(hex);
  return 1.05 / (l + 0.05) > (l + 0.05) / (luminance(INK) + 0.05);
}

export const cardColor = (slide) => (slide.theme === 'otro' ? slide.color : THEME_COLORS[slide.theme] || THEME_COLORS.arena);

export const themeClasses = (slide) =>
  slide.theme === 'otro'
    ? ['banner__slide--otro', isDarkColor(slide.color) ? 'banner__slide--otro-oscuro' : 'banner__slide--otro-claro']
    : [`banner__slide--${slide.theme}`];

export const themeStyle = (slide) => (slide.theme === 'otro' ? { '--banner-fondo': slide.color } : undefined);
