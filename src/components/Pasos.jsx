import { Diamond, Moped, ShoppingBag, WhatsappLogo } from '@phosphor-icons/react';

const PASOS = [
  [Diamond, 'Elegí tus piezas', 'Mirá el catálogo completo'],
  [ShoppingBag, 'Sumalas al carrito', 'Sin crear una cuenta'],
  [Moped, 'Coordiná el retiro o envío', 'A domicilio con Uber en San Fernando del Valle'],
  [WhatsappLogo, 'Pagá y avisanos', 'Mandás el comprobante por WhatsApp'],
];

export default function Pasos() {
  return (
    <section className="pasos" aria-labelledby="pasos-titulo">
      <h2 id="pasos-titulo" className="sr-only">Cómo comprar</h2>
      <ol className="pasos__lista">
        {PASOS.map(([Icono, titulo, detalle]) => (
          <li className="paso" key={titulo}>
            <span className="paso__icono">
              <Icono size={30} weight="light" aria-hidden="true" />
            </span>
            <strong className="paso__titulo">{titulo}</strong>
            <span className="paso__detalle">{detalle}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
