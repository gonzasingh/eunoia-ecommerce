import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Minus, Moped, Plus, Storefront } from '@phosphor-icons/react';
import Campo from '../components/Campo';
import Desplegable from '../components/Desplegable';
import Estado from '../components/Estado';
import Selector from '../components/Selector';
import { useCart } from '../context/CartContext';
import { createWebOrder } from '../services/orders';
import { buildMessage, datosCliente, newOrderNumber, validar } from '../utils/checkout';
import { CARD_FACTOR, LOCAL } from '../utils/constants';
import { money } from '../utils/format';
import { guardarPedido, leerPedido } from '../utils/ultimoPedido';
import { enlaceWhatsapp } from '../utils/whatsapp';

const EMPTY = { en: 'retiro', nm: '', te: '', di: '', re: '', pm: 'transferencia' };
const SALIDA_MS = 240;
const ESPERA_MS = 12000;

const ENTREGA = [
  { value: 'retiro', nombre: 'Retiro en el local', detalle: 'Gratis', Icono: Storefront },
  { value: 'uber', nombre: 'Uber moto', detalle: 'A tu casa, lo coordinamos', Icono: Moped },
];
const PAGO = [
  { value: 'transferencia', nombre: 'Transferencia', detalle: 'Sin recargo' },
  { value: 'tarjeta', nombre: 'Tarjeta', detalle: '15% de recargo' },
];

const conLimite = (promesa) =>
  Promise.race([promesa, new Promise((_, no) => setTimeout(() => no(new Error('Sin respuesta')), ESPERA_MS))]);

function Linea({ l, setQty, remove }) {
  const [saliendo, setSaliendo] = useState(false);
  const quitar = () => {
    setSaliendo(true);
    setTimeout(() => remove(l.id), SALIDA_MS);
  };
  return (
    <li className={saliendo ? 'linea-carrito linea-carrito--saliendo' : 'linea-carrito'}>
      <article className="ci">
        <Link to={`/item/${l.id}`}>
          <img src={l.image} alt={l.name} width="120" height="120" />
        </Link>
        <div className="cm">
          <strong>{l.name}</strong>
          <div className="qty">
            <button type="button" aria-label={`Quitar una unidad de ${l.name}`} onClick={() => setQty(l.id, l.qty - 1)} disabled={l.qty <= 1}>
              <Minus aria-hidden="true" />
            </button>
            <span>{l.qty}</span>
            <button type="button" aria-label={`Sumar una unidad de ${l.name}`} onClick={() => setQty(l.id, l.qty + 1)} disabled={l.qty >= l.stock}>
              <Plus aria-hidden="true" />
            </button>
            {l.qty > 1 && <small>× {money(l.price)}</small>}
          </div>
        </div>
        <div className="cr">
          <strong>{money(l.price * l.qty)}</strong>
          <button type="button" className="lnk" onClick={quitar} disabled={saliendo} aria-label={`Eliminar ${l.name}`}>Eliminar</button>
        </div>
      </article>
    </li>
  );
}

export default function Cart() {
  const { lines, subtotal, setQty, remove, clear } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [revisado, setRevisado] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const formRef = useRef(null);

  const poner = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const set = (k) => (e) => poner(k, e.target.value);
  const errores = revisado ? validar(form) : {};
  const total = subtotal * (form.pm === 'tarjeta' ? CARD_FACTOR : 1);

  async function finalizar(e) {
    e.preventDefault();
    if (busy) return;
    const faltan = Object.keys(validar(form));
    setRevisado(true);
    if (faltan.length) {
      const campo = formRef.current.elements[faltan[0]];
      campo.focus({ preventScroll: true });
      campo.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    setBusy(true);
    setError(null);
    const number = newOrderNumber();
    const url = enlaceWhatsapp(buildMessage({ number, lines, form, total }));
    try {
      await conLimite(
        createWebOrder({
          number,
          source: 'web',
          status: 'pendiente',
          customer: datosCliente(form),
          items: lines.map((l) => ({ productId: l.id, name: l.name, qty: l.qty, price: l.price })),
          paymentMethod: form.pm,
          subtotal,
          shipping: 0,
          total: subtotal,
          customerTotal: total,
          pays: [],
        })
      );
      guardarPedido({ number, url, total, pm: form.pm, en: form.en });
      navigate('/pedido', { replace: true });
      clear();
    } catch {
      setError(url);
      setBusy(false);
    }
  }

  if (!lines.length) {
    return (
      <Estado
        image="/img/joyero-vacio.webp"
        width="714"
        height="707"
        title="Tu joyero está vacío"
        actions={
          <>
            <Link className="btn" to="/">Explorar catálogo</Link>
            {leerPedido() && <Link className="btn o" to="/pedido">Ver mi último pedido</Link>}
          </>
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
      <form className="compra" ref={formRef} onSubmit={finalizar} noValidate>
        <div className="compra__cuerpo">
          <ul>
            {lines.map((l) => (
              <Linea key={l.id} l={l} setQty={setQty} remove={remove} />
            ))}
          </ul>

          <section className="compra__bloque">
            <Selector titulo="¿Cómo lo recibís?" value={form.en} onChange={(v) => poner('en', v)} opciones={ENTREGA} />
            <Desplegable abierto={form.en === 'retiro'}>
              <p className="compra__nota">
                <MapPin aria-hidden="true" />
                <span>
                  {LOCAL.direccion}, {LOCAL.ciudad}. Te confirmamos el horario por WhatsApp.{' '}
                  <a href={LOCAL.mapa} target="_blank" rel="noopener noreferrer">Ver en el mapa</a>
                </span>
              </p>
            </Desplegable>
            <Desplegable abierto={form.en === 'uber'}>
              <div className="compra__campos compra__campos--entrega">
                <Campo label="Calle y número" error={form.en === 'uber' && errores.di}>
                  <input name="di" value={form.di} onChange={set('di')} autoComplete="street-address" aria-invalid={Boolean(errores.di)} />
                </Campo>
                <Campo label="Barrio o referencia (opcional)">
                  <input name="re" value={form.re} onChange={set('re')} placeholder="Portón negro, timbre 2" />
                </Campo>
              </div>
              <p className="compra__nota">
                <Moped aria-hidden="true" />
                <span>
                  Sale apenas recibimos tu comprobante. El viaje lo pagás vos y te pasamos el costo por WhatsApp. Solo en San
                  Fernando del Valle.
                </span>
              </p>
            </Desplegable>
          </section>

          <section className="compra__bloque">
            <h2 className="selector__titulo">Tus datos</h2>
            <div className="compra__campos">
              <Campo label="Nombre y apellido" error={errores.nm}>
                <input name="nm" value={form.nm} onChange={set('nm')} autoComplete="name" autoCapitalize="words" aria-invalid={Boolean(errores.nm)} />
              </Campo>
              <Campo label="Tu WhatsApp" error={errores.te}>
                <input name="te" type="tel" inputMode="tel" value={form.te} onChange={set('te')} placeholder="383 4123456" autoComplete="tel" aria-invalid={Boolean(errores.te)} />
              </Campo>
            </div>
          </section>

          <section className="compra__bloque">
            <Selector titulo="¿Cómo pagás?" value={form.pm} onChange={(v) => poner('pm', v)} opciones={PAGO} />
            <p className="compra__nota">
              <span>
                {form.pm === 'transferencia'
                  ? 'Al confirmar te mostramos el alias para transferir.'
                  : 'Te pasamos los pasos para pagar con tarjeta por WhatsApp.'}
              </span>
            </p>
          </section>

          <p className="mute sm">
            ¿Sos de otra localidad?{' '}
            <a href={enlaceWhatsapp('Hola eunoia! Soy de otra localidad y quiero consultar por un envío.')} target="_blank" rel="noopener noreferrer">
              Consultanos el envío
            </a>
          </p>
        </div>

        <aside className="cierre vidrio" aria-label="Resumen del pedido">
          <h2 className="cierre__titulo">Resumen</h2>
          <dl className="cierre__detalle">
            <div className="ln"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
            {form.pm === 'tarjeta' && <div className="ln"><dt>Recargo por tarjeta</dt><dd>{money(total - subtotal)}</dd></div>}
            <div className="ln"><dt>{form.en === 'retiro' ? 'Retiro en el local' : 'Uber moto'}</dt><dd>{form.en === 'retiro' ? 'Gratis' : 'A coordinar'}</dd></div>
          </dl>
          {error && (
            <p className="cierre__error" role="alert">
              No pudimos guardar tu pedido. Probá de nuevo o{' '}
              <a href={error} target="_blank" rel="noopener noreferrer">mandalo por WhatsApp</a>.
            </p>
          )}
          <div className="cierre__pie">
            <p className="cierre__total">
              <span className="cierre__rotulo">
                Total{form.pm === 'tarjeta' && <span className="cierre__aclaracion"> con tarjeta</span>}
                {form.en === 'uber' && <span className="cierre__aclaracion"> + Uber</span>}
              </span>
              <strong key={total} className="cifra">{money(total)}</strong>
            </p>
            <button className="btn cierre__boton" disabled={busy}>{busy ? 'Guardando…' : 'Hacer pedido'}</button>
          </div>
        </aside>
      </form>
    </>
  );
}
