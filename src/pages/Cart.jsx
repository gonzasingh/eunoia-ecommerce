import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from '@phosphor-icons/react';
import Estado from '../components/Estado';
import { useCart } from '../context/CartContext';
import { createWebOrder } from '../services/orders';
import { CARD_FACTOR, CHECKOUT_METHODS, DELIVERY, WHATSAPP } from '../utils/constants';
import { buildMessage, missingFields, newOrderNumber } from '../utils/checkout';
import { money } from '../utils/format';
import { PROVINCES, shippingCost } from '../utils/shipping';

const EMPTY = { nm: '', cp: '', pv: '', lo: '', di: '', pm: '' };

export default function Cart() {
  const { lines, subtotal, setQty, remove, clear } = useCart();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const tituloRef = useRef(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const has = lines.length > 0;
  const complete = has && missingFields(form).length === 0;
  const factor = form.pm === 'tarjeta' ? CARD_FACTOR : 1;
  const shipping = form.pv ? shippingCost(form.pv) : null;
  const subtotalShown = subtotal * factor;
  const total = subtotalShown + (shipping || 0);

  useEffect(() => {
    if (!done) return;
    window.scrollTo(0, 0);
    tituloRef.current?.focus({ preventScroll: true });
  }, [done]);

  async function finalize() {
    if (!complete || busy) return;
    setBusy(true);
    setError('');
    const win = window.open('', '_blank');
    try {
      const number = newOrderNumber();
      await createWebOrder({
        number,
        source: 'web',
        status: 'pendiente',
        customer: {
          name: form.nm.trim(),
          cp: form.cp.trim().toUpperCase(),
          province: form.pv,
          city: form.lo.trim(),
          address: form.di.trim(),
        },
        items: lines.map((l) => ({ productId: l.id, name: l.name, qty: l.qty, price: l.price })),
        paymentMethod: form.pm,
        subtotal,
        shipping,
        total: subtotal + shipping,
        customerTotal: total,
        pays: [],
      });
      const text = buildMessage({ number, lines, form, subtotalShown, shipping, total });
      const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
      if (win) win.location.href = url;
      else window.location.href = url;
      clear();
      setForm(EMPTY);
      setDone({ number, url });
    } catch (e) {
      if (win) win.close();
      setError('No pudimos guardar tu pedido. Probá de nuevo en un momento.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Estado
        image="/img/pedido-enviado.webp"
        width="736"
        height="672"
        title="¡Pedido Enviado!"
        titleRef={tituloRef}
        nota={
          <>
            Pedido <strong>#{done.number}</strong>
          </>
        }
        actions={
          <Link className="btn o" to="/">
            Seguir comprando
          </Link>
        }
      >
        Continuá por{' '}
        <a href={done.url} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>{' '}
        para confirmar el pago y el envío.
      </Estado>
    );
  }

  if (!has) {
    return (
      <Estado
        image="/img/joyero-vacio.webp"
        width="714"
        height="707"
        title="Tu joyero está vacío"
        actions={
          <Link className="btn" to="/">
            Explorar catálogo
          </Link>
        }
      >
        Todavía no elegiste nada, pero hay muchos productos, joyas y accesorios esperándote. ¡Encontrá el que más te
        guste!
      </Estado>
    );
  }

  return (
    <>
      <h1 className="ct">Tu carrito</h1>
      <div className="cg">
        <div>
          {lines.map((l) => (
            <article className="ci" key={l.id}>
              <img src={l.image} alt={l.name} width="120" height="120" />
              <div className="cm">
                <strong>{l.name}</strong>
                <div className="qty">
                  <button type="button" aria-label="Quitar uno" onClick={() => setQty(l.id, l.qty - 1)} disabled={l.qty <= 1}>
                    <Minus aria-hidden="true" />
                  </button>
                  <span>{l.qty}</span>
                  <button type="button" aria-label="Sumar uno" onClick={() => setQty(l.id, l.qty + 1)} disabled={l.qty >= l.stock}>
                    <Plus aria-hidden="true" />
                  </button>
                  <small>× {money(l.price)}</small>
                </div>
              </div>
              <div className="cr">
                <strong>{money(l.price * l.qty)}</strong>
                <button className="lnk" onClick={() => remove(l.id)}>Eliminar</button>
              </div>
            </article>
          ))}
          <button className="lnk" onClick={clear}>Vaciar carrito</button>
        </div>

        <aside className="cs" aria-label="Resumen del pedido">
          <h2>Resumen</h2>
          <form id="ship" onSubmit={(e) => e.preventDefault()}>
            <h3>Datos de envío</h3>
            <input value={form.nm} onChange={set('nm')} placeholder="Nombre y apellido" aria-label="Nombre y apellido" autoComplete="name" />
            <div className="row2">
              <input value={form.cp} onChange={set('cp')} placeholder="Código postal" aria-label="Código postal" autoComplete="postal-code" />
              <select value={form.pv} onChange={set('pv')} aria-label="Provincia">
                <option value="">Provincia</option>
                {PROVINCES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <input value={form.lo} onChange={set('lo')} placeholder="Localidad" aria-label="Localidad" />
            <input value={form.di} onChange={set('di')} placeholder="Calle, número, piso o depto." aria-label="Dirección" autoComplete="street-address" />
            <h3>Método de pago</h3>
            <select value={form.pm} onChange={set('pm')} aria-label="Método de pago">
              <option value="">Seleccioná una opción</option>
              {Object.entries(CHECKOUT_METHODS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </form>
          <div className="ln"><span>Subtotal</span><span>{form.pm ? money(subtotalShown) : '–'}</span></div>
          <div className="ln"><span>Envío a domicilio (Andreani)*</span><span>{shipping != null ? money(shipping) : '–'}</span></div>
          {complete && (
            <div className="tot"><span>Total</span><span>{money(total)}</span></div>
          )}
          <p className="mute sm">* Entrega estimada: {DELIVERY}.</p>
          {!complete && (
            <p className="hint" role="status">Completá los datos de envío y seleccioná un método de pago para finalizar</p>
          )}
          {error && <p className="hint hint--error" role="alert">{error}</p>}
          <button className="btn wa" disabled={!complete || busy} onClick={finalize}>
            {busy ? 'Guardando pedido…' : 'Finalizar compra'}
          </button>
          <Link className="btn o wa" to="/">Seguir comprando</Link>
        </aside>
      </div>
    </>
  );
}
