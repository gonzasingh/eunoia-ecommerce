import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useAbrirConFoto(fotoRef) {
  const navigate = useNavigate();

  return (e) => {
    const conTeclado = e.detail === 0;
    const otraPestania = e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
    if (!document.startViewTransition || conTeclado || otraPestania || reducido()) return;

    e.preventDefault();
    const destino = e.currentTarget.getAttribute('href');
    const foto = fotoRef.current;
    const raiz = document.documentElement;
    raiz.classList.add('en-transicion');
    foto.style.viewTransitionName = 'joya';
    const transicion = document.startViewTransition(() => {
      foto.style.viewTransitionName = '';
      flushSync(() => navigate(destino));
    });
    transicion.finished.finally(() => raiz.classList.remove('en-transicion'));
  };
}
