import { BellRinging, DownloadSimple } from '@phosphor-icons/react';
import { GRUPOS } from '../utils/avisos';
import { formatDate, formatTime } from '../utils/format';
import { esApple, instalada, useInstalar } from '../utils/instalar';
import { IconoAviso } from './Isla';
import { SOPORTE } from './useNotificaciones';

const RECIENTES = 12;
const enCelular = esApple || /android/i.test(navigator.userAgent);
const cuando = (ts) => (formatDate(ts) === formatDate(Date.now()) ? `${formatTime(ts)} hs` : formatDate(ts));

function Interruptor({ nombre, detalle, ...input }) {
  return (
    <label className="interruptor interruptor--fila">
      <span>
        <b>{nombre}</b>
        <small>{detalle}</small>
      </span>
      <input type="checkbox" role="switch" {...input} />
    </label>
  );
}

function estadoDe({ activo, conectado, falla, permiso }) {
  if (SOPORTE === 'instalar') return 'En iPhone y iPad funcionan con la app instalada. Los pasos están acá abajo.';
  if (SOPORTE === 'no') return 'Este navegador no las permite. Probá con Chrome, Edge, Firefox o Safari al día.';
  if (permiso === 'denied') return 'Están bloqueadas en el navegador. Tocá el ícono al lado de la dirección, permití las notificaciones y volvé a prenderlas.';
  if (!activo) return 'Prendelas para enterarte aunque estés en otra pestaña o con la app cerrada.';
  if (conectado) return 'Te llegan aunque tengas la app cerrada.';
  return falla === 'servidor'
    ? 'Por ahora te llegan mientras el panel esté abierto, aunque estés en otra pestaña. Para recibirlas con todo cerrado falta cargar la clave de Firebase en Vercel.'
    : 'Por ahora te llegan mientras el panel esté abierto. El navegador no pudo conectarse para avisarte con todo cerrado: se reintenta solo cuando vuelvas a entrar.';
}

function Instalar() {
  const instalar = useInstalar();
  if (instalada()) return null;
  const pasos = esApple
    ? 'En Safari, tocá Compartir y después «Agregar a inicio».'
    : enCelular
      ? 'En Chrome, abrí el menú de los tres puntos y elegí «Instalar app» o «Agregar a la pantalla principal».'
      : 'En Chrome o Edge, tocá el ícono de instalar que aparece en la barra de direcciones.';
  return (
    <section className="tarjeta ajuste">
      <span className="aviso-icono">
        <DownloadSimple aria-hidden="true" />
      </span>
      <div className="ajuste__texto">
        <h2 className="tarjeta__titulo">Instalá el panel como app</h2>
        <p className="tarjeta__texto">{instalar ? 'Queda con el logo de eunoia entre tus aplicaciones y abre directo en Ventas.' : pasos}</p>
      </div>
      {instalar && <button type="button" className="btn" onClick={instalar}>Instalar</button>}
    </section>
  );
}

export default function Notificaciones({ avisos, lista, alProbar }) {
  const { activo, conectado, permiso, tipos, ocupado, error, prender, apagar, ajustar, probar } = avisos;
  const recientes = lista.slice(0, RECIENTES);

  const mostrarPrueba = () => {
    alProbar();
    if (conectado) probar();
  };

  return (
    <>
      <section className="tarjeta">
        <Interruptor
          nombre={`Notificaciones en ${enCelular ? 'este celular' : 'esta computadora'}`}
          detalle={estadoDe(avisos)}
          checked={activo}
          disabled={ocupado || SOPORTE !== 'si' || permiso === 'denied'}
          onChange={(e) => (e.target.checked ? prender() : apagar())}
        />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="acciones">
          <button type="button" className="btn o" onClick={mostrarPrueba}>
            <BellRinging aria-hidden="true" />
            Ver cómo llegan
          </button>
        </div>
      </section>

      <Instalar />

      <section className="seccion">
        <h2 className="seccion__titulo">Qué te avisamos</h2>
        <p className="cuenta">Se elige en cada dispositivo. Lo que hacés vos no se avisa: solo lo que hacen los clientes y la otra persona del panel.</p>
        <div className="ajustes">
          {GRUPOS.map(([grupo, opciones], i) => (
            <div className="tarjeta ajustes__grupo" role="group" aria-labelledby={`grupo-${i}`} key={grupo}>
              <h3 className="tarjeta__titulo" id={`grupo-${i}`}>{grupo}</h3>
              {Object.entries(opciones).map(([tipo, [nombre, detalle]]) => (
                <Interruptor key={tipo} nombre={nombre} detalle={detalle} checked={tipos[tipo]} onChange={(e) => ajustar(tipo, e.target.checked)} />
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="seccion">
        <h2 className="seccion__titulo">Lo último que pasó</h2>
        {recientes.length === 0 ? (
          <p className="vacio">Todavía no hay novedades.</p>
        ) : (
          <ul className="tarjeta tarjeta--lista novedades">
            {recientes.map((a) => (
              <li className="novedad" key={a.id}>
                <IconoAviso tipo={a.tipo} />
                <p className="novedad__texto">
                  <b>{a.titulo}</b>
                  <small>{a.detalle}</small>
                </p>
                <time className="novedad__hora">{cuando(a.en)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
