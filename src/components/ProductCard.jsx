import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from '@phosphor-icons/react';
import { useCart } from '../context/CartContext';
import { useAbrirConFoto } from '../hooks/useAbrirConFoto';
import { CARD_FACTOR } from '../utils/constants';
import { money } from '../utils/format';
import { photoOf } from '../utils/image';

export default function ProductCard({ p }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  const foto = useRef(null);
  const abrir = useAbrirConFoto(foto);
  useEffect(() => () => clearTimeout(timer.current), []);

  const buy = () => {
    if (add(p, 1).ok) {
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1600);
    }
  };

  return (
    <article className="card">
      <Link className="card__foto" to={`/item/${p.id}`} onClick={abrir}>
        <img ref={foto} src={photoOf(p)} alt={p.name} width="720" height="720" loading="lazy" />
      </Link>
      <div className="cb">
        <h3><Link to={`/item/${p.id}`} onClick={abrir}>{p.name}</Link></h3>
        <p>{p.description}</p>
        <div className="pr">{money(p.price)}</div>
        <small className="mute">{money(p.price * CARD_FACTOR)} con tarjeta</small>
        {p.stock === 1 && <small className="last">Última unidad</small>}
        <div className="acts">
          <button className={`btn add${done ? ' ok' : ''}`} onClick={buy}>{done ? <><Check weight="bold" aria-hidden="true" />Agregado</> : 'Comprar'}</button>
          <Link className="btn o" to={`/item/${p.id}`} onClick={abrir}>Ver</Link>
        </div>
      </div>
    </article>
  );
}
