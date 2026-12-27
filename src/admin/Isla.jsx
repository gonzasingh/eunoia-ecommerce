import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  BellRinging,
  CheckCircle,
  Diamond,
  ImageSquare,
  Money,
  Package,
  PencilSimple,
  ShoppingBag,
  Storefront,
  Wallet,
  WarningCircle,
  WhatsappLogo,
  X,
  XCircle,
} from '@phosphor-icons/react';
import './isla.css';

const ICONOS = {
  pedido: ShoppingBag,
  confirmado: CheckCircle,
  cancelado: XCircle,
  venta: Storefront,
  cobro: Money,
  edicion: PencilSimple,
  agotado: Package,
  ultima: WarningCircle,
  joya: Diamond,
  caja: Wallet,
  banner: ImageSquare,
  prueba: BellRinging,
};

const TOPE = 14;
const EN_PANTALLA_MS = 8000;
const DESLIZAR_PX = 22;
const SUAVE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const resorte = () => {
  const curva = getComputedStyle(document.documentElement).getPropertyValue('--resorte').trim();
  return CSS.supports('transition-timing-function', curva) ? curva : SUAVE;
};

export function IconoAviso({ tipo }) {
  const Icono = ICONOS[tipo] || BellRinging;
  return (
    <span className={`aviso-icono aviso-icono--${tipo}`}>
      <Icono aria-hidden="true" />
    </span>
  );
}

function useVisible() {
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const mirar = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', mirar);
    return () => document.removeEventListener('visibilitychange', mirar);
  }, []);
  return visible;
}

export default function Isla({ cola, setCola, alVer, alVerTodos }) {
  const visible = useVisible();
  const ultima = cola.at(-1) || null;
  const [mostrada, setMostrada] = useState(null);
  const [pausa, setPausa] = useState(false);
  const caja = useRef(null);
  const gota = useRef(null);
  const gotita = useRef(null);
  const borde = useRef(null);
  const contenido = useRef(null);
  const saliendo = useRef(false);
  const arrastre = useRef(null);
  const abierta = Boolean(mostrada);

  const pegar = (si) => caja.current?.toggleAttribute('data-goma', si);

  const medir = () => {
    const { offsetWidth: ancho, offsetHeight: alto } = contenido.current;
    caja.current.style.setProperty('--ancho', `${ancho}px`);
    caja.current.style.setProperty('--alto', `${alto}px`);
    return { ancho, alto };
  };

  const caer = () => {
    caja.current.showPopover?.();
    const { ancho, alto } = medir();
    if (quieto()) return;
    pegar(true);
    const caida = gota.current.animate(
      [
        { width: '70px', height: '24px', top: '-30px', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
        { width: '62px', height: '40px', top: '-20px', offset: 0.2, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
        { width: '34px', height: '64px', top: '-6px', offset: 0.4, easing: 'cubic-bezier(0.4, 0, 0.9, 0.7)' },
        { width: '40px', height: '50px', top: `${TOPE + 10}px`, offset: 0.52, easing: 'cubic-bezier(0, 0.4, 0.4, 1)' },
        { width: '66px', height: '36px', top: `${TOPE + 18}px`, offset: 0.6, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
        { width: '52px', height: '46px', top: `${TOPE + 8}px`, offset: 0.67, easing: resorte() },
        { width: `${ancho}px`, height: `${alto}px`, top: `${TOPE}px` },
      ],
      { duration: 1400, fill: 'backwards' }
    );
    borde.current.animate(
      [
        { transform: 'scale(0.3, 0)' },
        { transform: 'scale(1, 1)', offset: 0.2 },
        { transform: 'scale(0.78, 1.5)', offset: 0.4 },
        { transform: 'scale(0.5, 0.8)', offset: 0.54 },
        { transform: 'scale(0.2, 0)', offset: 0.72 },
        { transform: 'scale(0.2, 0)' },
      ],
      { duration: 1400, easing: 'ease-in-out' }
    );
    contenido.current.animate(
      [
        { opacity: 0, filter: 'blur(8px)', transform: 'scale(0.92)' },
        { opacity: 1, filter: 'blur(0)', transform: 'none' },
      ],
      { duration: 340, delay: 1040, fill: 'backwards', easing: SUAVE }
    );
    caida.finished.then(() => pegar(false)).catch(() => {});
  };

  const sumar = async (aviso) => {
    if (quieto()) {
      setMostrada(aviso);
      return;
    }
    pegar(true);
    const alto = contenido.current.offsetHeight;
    const caida = gotita.current.animate(
      [
        { width: '40px', height: '20px', top: '-26px', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
        { width: '26px', height: '42px', top: '-12px', offset: 0.45, easing: 'cubic-bezier(0.5, 0, 1, 0.7)' },
        { width: '26px', height: '32px', top: `${TOPE + alto / 2 - 16}px` },
      ],
      { duration: 500 }
    );
    await caida.finished.catch(() => {});
    if (!gota.current || saliendo.current) return;
    setMostrada(aviso);
    const golpe = gota.current.animate([{ transform: 'translateX(-50%) scale(1.04, 0.94)' }, { transform: 'translateX(-50%)' }], {
      duration: 480,
      easing: resorte(),
    });
    golpe.finished.then(() => pegar(false)).catch(() => {});
  };

  const salir = async () => {
    if (saliendo.current || !gota.current) return;
    saliendo.current = true;
    if (!quieto()) {
      const { width, height, top } = getComputedStyle(gota.current);
      const { opacity } = getComputedStyle(contenido.current);
      [gota, gotita, borde, contenido].forEach((r) => r.current.getAnimations().forEach((a) => a.cancel()));
      pegar(true);
      contenido.current.animate([{ opacity }, { opacity: 0, filter: 'blur(6px)', transform: 'scale(0.95)' }], {
        duration: 150,
        fill: 'forwards',
        easing: 'ease',
      });
      borde.current.animate(
        [
          { transform: 'scale(0.2, 0)' },
          { transform: 'scale(0.6, 1)', offset: 0.6 },
          { transform: 'scale(1, 0.8)', offset: 0.82 },
          { transform: 'scale(0.4, 0)' },
        ],
        { duration: 520, easing: 'ease-in-out' }
      );
      await gota.current
        .animate(
          [
            { width, height, top, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
            { width: '54px', height: '44px', top: `${TOPE + 6}px`, offset: 0.45, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
            { width: '34px', height: '56px', top: '-14px', offset: 0.72 },
            { width: '60px', height: '22px', top: '-34px' },
          ],
          { duration: 520, fill: 'forwards' }
        )
        .finished.catch(() => {});
    }
    saliendo.current = false;
    setCola((c) => c.slice(c.findIndex((a) => a.id === mostrada.id) + 1));
    setMostrada(null);
    setPausa(false);
  };

  useEffect(() => {
    if (!ultima || !visible || saliendo.current || ultima.id === mostrada?.id) return;
    if (mostrada) sumar(ultima);
    else setMostrada(ultima);
  }, [ultima, visible, abierta]);

  useLayoutEffect(() => {
    if (abierta) caer();
  }, [abierta]);

  useLayoutEffect(() => {
    if (mostrada) medir();
  }, [mostrada, cola.length]);

  useEffect(() => {
    if (!mostrada || pausa || !visible) return undefined;
    const reloj = setTimeout(salir, EN_PANTALLA_MS);
    return () => clearTimeout(reloj);
  }, [mostrada, pausa, visible]);

  const irA = (hacer) => () => {
    hacer(mostrada);
    salir();
  };
  const mas = cola.length - 1;

  return (
    <>
      <p className="sr-only" role="status">
        {mostrada ? `${mostrada.titulo}. ${mostrada.detalle}` : ''}
      </p>
      {mostrada && (
        <section
          className="isla"
          popover="manual"
          ref={caja}
          aria-label="Notificación"
          onPointerEnter={(e) => e.pointerType === 'mouse' && setPausa(true)}
          onPointerLeave={() => setPausa(false)}
          onFocus={() => setPausa(true)}
          onBlur={() => setPausa(false)}
          onPointerDown={(e) => {
            arrastre.current = e.clientY;
          }}
          onPointerMove={(e) => {
            if (arrastre.current === null || e.pointerType === 'mouse' || arrastre.current - e.clientY < DESLIZAR_PX) return;
            arrastre.current = null;
            salir();
          }}
          onPointerUp={() => {
            arrastre.current = null;
          }}
          onPointerCancel={() => {
            arrastre.current = null;
          }}
        >
          <svg width="0" height="0" aria-hidden="true">
            <filter id="isla-goma" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="8" />
              <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
            </filter>
          </svg>
          <div className="isla__goma" aria-hidden="true">
            <i className="isla__borde" ref={borde} />
            <i className="isla__gotita" ref={gotita} />
            <i className="isla__gota" ref={gota} />
          </div>
          <div className="isla__contenido" ref={contenido}>
            <IconoAviso key={`i-${mostrada.id}`} tipo={mostrada.tipo} />
            <button type="button" className="isla__texto" key={`t-${mostrada.id}`} onClick={irA(alVer)}>
              <strong>{mostrada.titulo}</strong>
              <span>{mostrada.detalle}</span>
            </button>
            <div className="isla__botones">
              {mostrada.whatsapp && (
                <a className="isla__boton" href={mostrada.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Escribirle por WhatsApp" title="Escribirle por WhatsApp">
                  <WhatsappLogo aria-hidden="true" />
                </a>
              )}
              <button type="button" className="isla__boton" aria-label="Cerrar" title="Cerrar" onClick={salir}>
                <X aria-hidden="true" />
              </button>
            </div>
            {mas > 0 && (
              <button type="button" className="isla__mas" onClick={irA(alVerTodos)}>
                {mas === 1 ? 'Y otra notificación más' : `Y otras ${mas} notificaciones`}
              </button>
            )}
          </div>
        </section>
      )}
    </>
  );
}
