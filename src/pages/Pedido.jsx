import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { MapPin, Moped, WhatsappLogo } from '@phosphor-icons/react';
import Copiar from '../components/Copiar';
import { CUENTA, LOCAL } from '../utils/constants';
import { money } from '../utils/format';
import { leerPedido } from '../utils/ultimoPedido';

export default function Pedido() {
  const [pedido] = useState(leerPedido);
  const tituloRef = useRef(null);
  useEffect(() => {
    tituloRef.current?.focus({ preventScroll: true });
  }, []);

  if (!pedido) return <Navigate to="/cart" replace />;

  const transfiere = pedido.pm === 'transferencia';

  return (
    <section className="pedido">
      <img className="pedido__imagen" src="/img/pedido-enviado.webp" alt="" width="736" height="672" />
      <div className="pedido__info">
        <h1 className="pedido__titulo" ref={tituloRef} tabIndex={-1}>¡Pedido recibido!</h1>
        <p className="pedido__texto">
          Es el <strong>#{pedido.number}</strong>.{' '}
          {transfiere ? 'Te falta pagarlo para que lo preparemos.' : 'Seguimos por WhatsApp para que pagues con tarjeta.'}
        </p>

        <div className="pedido__caja vidrio">
          {transfiere && (
            <div className="pedido__paso">
              <h2 className="pedido__subtitulo">Transferí {money(pedido.total)}</h2>
              <div className="alias">
                <p className="alias__datos">
                  <span className="alias__rotulo">Alias</span>
                  <strong className="alias__valor">{CUENTA.alias}</strong>
                </p>
                <Copiar texto={CUENTA.alias} que="el alias" />
                <p className="alias__titular">A nombre de {CUENTA.titular}</p>
              </div>
            </div>
          )}
          <div className="pedido__paso">
            <h2 className="pedido__subtitulo">{transfiere ? 'Mandanos el comprobante' : `Pagá ${money(pedido.total)} con tarjeta`}</h2>
            <p className="mute sm">
              {transfiere
                ? 'Se abre el chat con tu pedido ya escrito. Envialo y adjuntá la captura.'
                : 'Se abre el chat con tu pedido ya escrito. Envialo y te pasamos cómo pagar.'}
            </p>
            <a className="btn pedido__boton" href={pedido.url} target="_blank" rel="noopener noreferrer">
              <WhatsappLogo aria-hidden="true" />
              {transfiere ? 'Enviar comprobante' : 'Seguir por WhatsApp'}
            </a>
          </div>
        </div>

        {pedido.en === 'retiro' ? (
          <p className="compra__nota pedido__entrega">
            <MapPin aria-hidden="true" />
            <span>
              Retirás en {LOCAL.direccion}. Te confirmamos el horario por WhatsApp.{' '}
              <a href={LOCAL.mapa} target="_blank" rel="noopener noreferrer">Ver en el mapa</a>
            </span>
          </p>
        ) : (
          <p className="compra__nota pedido__entrega">
            <Moped aria-hidden="true" />
            <span>
              {transfiere ? 'Tu pedido sale por Uber envíos apenas recibimos el comprobante.' : 'Tu pedido sale por Uber envíos apenas se acredita el pago.'}{' '}
              El viaje lo pagás vos y te pasamos el costo por WhatsApp.
            </span>
          </p>
        )}
        <Link className="btn o" to="/">Seguir comprando</Link>
      </div>
    </section>
  );
}
