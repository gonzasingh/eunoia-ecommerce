import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';

const SALIDA_MS = 160;
const DialogContext = createContext({ close: () => {} });
export const useDialog = () => useContext(DialogContext);

export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const saliendo = useRef(false);
  const presionoFondo = useRef(false);
  const [cerrando, setCerrando] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
  }, []);

  const close = useCallback(() => {
    if (saliendo.current) return;
    saliendo.current = true;
    setCerrando(true);
    window.setTimeout(() => {
      ref.current?.close();
      onClose();
    }, SALIDA_MS);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className={cerrando ? 'dialogo dialogo--saliendo' : 'dialogo'}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => {
        presionoFondo.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (presionoFondo.current && e.target === e.currentTarget) close();
        presionoFondo.current = false;
      }}
    >
      <DialogContext.Provider value={{ close }}>
        <div className="dialogo__panel">
          <header className="dialogo__cabecera">
            <h2 id={titleId} className="dialogo__titulo">{title}</h2>
            <button type="button" className="icono-boton" onClick={close} aria-label="Cerrar">
              <X aria-hidden="true" />
            </button>
          </header>
          <div className="dialogo__cuerpo">{children}</div>
        </div>
      </DialogContext.Provider>
    </dialog>
  );
}
