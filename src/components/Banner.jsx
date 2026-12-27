import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CaretLeft, CaretRight, Pause, Play } from '@phosphor-icons/react';
import { getBanners } from '../services/banners';
import { themeClasses, themeStyle } from '../utils/bannerTheme';

const INTERVAL_MS = 6000;
const SWIPE_THRESHOLD_PX = 50;

let ultimos = null;

export function SlideLink({ href, className, children }) {
  if (href.startsWith('/')) {
    return (
      <Link className={className} to={href}>
        {children}
      </Link>
    );
  }
  if (href.startsWith('#')) {
    return (
      <a className={className} href={href}>
        {children}
      </a>
    );
  }
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
}

export function Slide({ slide, label, active = true, eager = false }) {
  const classes = [
    'banner__slide',
    ...themeClasses(slide),
    slide.image && slide.imageFit === 'cover' ? 'banner__slide--foto' : '',
    slide.image ? '' : 'banner__slide--solo-texto',
    active ? 'banner__slide--activa' : '',
  ];

  return (
    <div
      className={classes.filter(Boolean).join(' ')}
      style={themeStyle(slide)}
      role="group"
      aria-roledescription="slide"
      aria-label={label}
      inert={active ? undefined : ''}
    >
      <div className="banner__texto">
        <h2 className="banner__titulo">{slide.title}</h2>
        {slide.text && <p className="banner__descripcion">{slide.text}</p>}
        {slide.buttonText && slide.link && (
          <SlideLink className="banner__boton" href={slide.link}>
            {slide.buttonText}
          </SlideLink>
        )}
      </div>

      {slide.image && (
        <img
          className="banner__imagen"
          src={slide.image}
          alt={slide.imageAlt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable="false"
        />
      )}
    </div>
  );
}

export default function Banner() {
  const [slides, setSlides] = useState(ultimos);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [interacting, setInteracting] = useState(false);
  const startX = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    getBanners(controller.signal)
      .then((nuevos) => {
        ultimos = nuevos;
        setSlides(nuevos);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setSlides((previos) => previos ?? []);
      });
    return () => controller.abort();
  }, []);

  const total = slides?.length ?? 0;

  useEffect(() => {
    if (total < 2 || paused || interacting) return undefined;
    const t = setTimeout(() => setIndex((i) => (i + 1) % total), INTERVAL_MS);
    return () => clearTimeout(t);
  }, [index, total, paused, interacting]);

  const next = () => setIndex((i) => (i + 1) % total);
  const prev = () => setIndex((i) => (i - 1 + total) % total);

  const onPointerDown = (e) => {
    startX.current = e.clientX;
  };
  const onPointerUp = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > SWIPE_THRESHOLD_PX) {
      if (dx < 0) next();
      else prev();
    }
  };

  const onKeyDown = (e) => {
    if (total < 2) return;
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  };

  if (slides === null) return <div className="banner banner--cargando" aria-hidden="true" />;

  if (total === 0) return null;

  const playing = !paused && !interacting;

  return (
    <section
      className="banner"
      aria-roledescription="carousel"
      aria-label="Novedades y promociones"
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setInteracting(true)}
      onPointerLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false);
      }}
    >
      <div
        className="banner__slides"
        aria-live={playing ? 'off' : 'polite'}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          startX.current = null;
        }}
      >
        {slides.map((slide, i) => (
          <Slide
            key={slide.id}
            slide={slide}
            label={`${i + 1} de ${total}`}
            active={i === index}
            eager={i === 0}
          />
        ))}
      </div>

      {total > 1 && (
        <div className="banner__controles">
          <button type="button" className="banner__flecha" onClick={prev} aria-label="Diapositiva anterior">
            <CaretLeft size={20} weight="bold" aria-hidden="true" />
          </button>

          <div className="banner__puntos" role="group" aria-label="Elegir diapositiva">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                className="banner__punto"
                onClick={() => setIndex(i)}
                aria-label={`Ir a la diapositiva ${i + 1}`}
                aria-current={i === index}
              />
            ))}
          </div>

          <button type="button" className="banner__flecha" onClick={next} aria-label="Diapositiva siguiente">
            <CaretRight size={20} weight="bold" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="banner__flecha banner__pausa"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Reanudar el avance automático' : 'Pausar el avance automático'}
          >
            {paused ? <Play size={18} weight="fill" aria-hidden="true" /> : <Pause size={18} weight="fill" aria-hidden="true" />}
          </button>
        </div>
      )}
    </section>
  );
}
