import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CaretRight, MapPin, Minus, Moped, Plus, WhatsappLogo } from '@phosphor-icons/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { CARD_FACTOR, CATEGORIES, LOCAL } from '../utils/constants';
import { money } from '../utils/format';
import { photoOf } from '../utils/image';
import { enlaceWhatsapp } from '../utils/whatsapp';

function useBigPhoto(p) {
  const [full, setFull] = useState(null);
  const id = p && p.id;
  const hasFull = p && p.photoFull;
  useEffect(() => {
    setFull(null);
    if (!id || !hasFull || !db) return undefined;
    let off = false;
    getDoc(doc(db, 'productImages', id))
      .then((s) => {
        if (!off && s.exists()) setFull(s.data().data);
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [id, hasFull]);
  return full || photoOf(p);
}

export default function ProductDetail() {
  const { id } = useParams();
  const { byId, loading } = useProducts();
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const p = byId[id];
  const photo = useBigPhoto(p);

  if (!p && loading) return <p className="empty">Cargando…</p>;
  if (!p) {
    return (
      <div className="empty">
        <h2>Esta joya no está disponible</h2>
        <p>Puede que se haya agotado. <Link to="/">Volver a la tienda</Link></p>
      </div>
    );
  }

  const cat = CATEGORIES[p.category] ? p.category : 'otros';
  const hay = p.stock > 0;
  const enlace = `${window.location.origin}/item/${p.id}`;
  const consulta = enlaceWhatsapp(
    hay ? `Hola eunoia! Quiero consultar por esta joya: ${p.name}\n${enlace}` : `Hola eunoia! ¿Vuelve a entrar esta joya? ${p.name}\n${enlace}`
  );

  return (
    <>
      <nav className="bc" aria-label="Ubicación">
        <Link to="/">Inicio</Link>
        <CaretRight aria-hidden="true" />
        <Link to={`/category/${cat}`}>{CATEGORIES[cat]}</Link>
        <CaretRight aria-hidden="true" />
        <span aria-current="page">{p.name}</span>
      </nav>
      <div className="pd">
        <img className="pd__foto" src={photo} alt={p.name} width="720" height="720" />
        <div>
          <h1>{p.name}</h1>
          <p className="mute">{p.description}</p>
          <div className="pr">{money(p.price)}</div>
          <small className="mute">{money(p.price * CARD_FACTOR)} con tarjeta</small>
          {p.stock === 1 && <p className="last">Última unidad disponible</p>}
          {hay ? (
            <div className="qrow">
              <div className="qty">
                <button type="button" aria-label="Menos" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
                  <Minus aria-hidden="true" />
                </button>
                <span>{qty}</span>
                <button type="button" aria-label="Más" onClick={() => setQty((q) => Math.min(p.stock, q + 1))} disabled={qty >= p.stock}>
                  <Plus aria-hidden="true" />
                </button>
              </div>
              <button className="btn add" onClick={() => add(p, qty)}>Agregar al carrito</button>
            </div>
          ) : (
            <p className="pd__agotada">Se agotó. Preguntanos si vuelve a entrar.</p>
          )}
          <a className="btn o pd__consulta" href={consulta} target="_blank" rel="noopener noreferrer">
            <WhatsappLogo aria-hidden="true" />
            {hay ? 'Consultar por esta joya' : 'Preguntar si vuelve'}
          </a>
          {hay && (
            <ul className="pd__entrega">
              <li>
                <MapPin aria-hidden="true" />
                <span>Retiro gratis en {LOCAL.direccion}</span>
              </li>
              <li>
                <Moped aria-hidden="true" />
                <span>Uber envíos en San Fernando del Valle</span>
              </li>
            </ul>
          )}
          <p>
            <Link className="volver" to={hay ? '/' : `/category/${cat}`}>
              <ArrowLeft aria-hidden="true" />
              {hay ? 'Seguir comprando' : `Ver ${CATEGORIES[cat].toLowerCase()}`}
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
