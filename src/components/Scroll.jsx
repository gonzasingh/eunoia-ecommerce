import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

export default function Scroll() {
  const { pathname, key } = useLocation();
  const tipo = useNavigationType();
  const posiciones = useRef(new Map());
  const actual = useRef(key);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    const guardar = () => posiciones.current.set(actual.current, window.scrollY);
    window.addEventListener('scroll', guardar, { passive: true });
    return () => window.removeEventListener('scroll', guardar);
  }, []);

  useLayoutEffect(() => {
    actual.current = key;
    const top = tipo === 'POP' ? posiciones.current.get(key) || 0 : 0;
    window.scrollTo({ top, behavior: 'instant' });
  }, [pathname]);

  return null;
}
