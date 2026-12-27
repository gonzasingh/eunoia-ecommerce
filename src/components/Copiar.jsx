import { useEffect, useRef, useState } from 'react';
import { Check, CopySimple } from '@phosphor-icons/react';

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.readOnly = true;
    campo.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.append(campo);
    campo.select();
    const ok = document.execCommand('copy');
    campo.remove();
    return ok;
  }
}

export default function Copiar({ texto, que }) {
  const [copiado, setCopiado] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    if (!(await copiar(texto))) return;
    setCopiado(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopiado(false), 2200);
  };

  const estado = (visible) => (visible ? 'copiar__estado' : 'copiar__estado copiar__estado--oculto');

  return (
    <button type="button" className="btn o copiar" onClick={onClick} aria-label={`Copiar ${que}`}>
      <span className="copiar__pila" aria-hidden="true">
        <span className={estado(!copiado)}>
          <CopySimple />
          Copiar
        </span>
        <span className={estado(copiado)}>
          <Check weight="bold" />
          Copiado
        </span>
      </span>
      <span className="sr-only" role="status">{copiado ? 'Copiado' : ''}</span>
    </button>
  );
}
