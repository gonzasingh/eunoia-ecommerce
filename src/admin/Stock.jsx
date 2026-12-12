import { useState } from 'react';
import { Minus, PencilSimple, Plus } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, PAY_METHODS } from '../utils/constants';
import { money0, weekRange } from '../utils/format';
import { photoOf } from '../utils/image';
import { addLot, deleteLot, renameLot } from '../services/admin';
import { adjustStock, createProduct, needsNewThumb, rebuildThumbs, saveCost } from '../services/products';
import { createManualSale } from '../services/orders';
import { Campo, Opts, Tag, useAction } from './ui';
import ProductEditor from './ProductEditor';

// Las fotos subidas antes de agrandar las miniaturas se ven borrosas en el celular: se rehacen desde la foto grande.
function PhotoQuality({ products }) {
  const { busy, err, run } = useAction();
  const [progress, setProgress] = useState(null);
  const [done, setDone] = useState(0);
  const pending = products.filter(needsNewThumb);

  async function improve() {
    const list = pending;
    setDone(0);
    setProgress({ n: 0, total: list.length });
    const ok = await run(() => rebuildThumbs(list, (n) => setProgress({ n, total: list.length })));
    if (ok) setDone(list.length);
    setProgress(null);
  }

  if (!pending.length && !done && !progress) return null;
  const count = progress ? progress.total : pending.length;

  return (
    <section className="tarjeta">
      <h2 className="tarjeta__titulo">Nitidez de las fotos del catálogo</h2>
      {count > 0 ? (
        <p className="tarjeta__texto">
          {count} {count === 1 ? 'foto se guardó' : 'fotos se guardaron'} en baja resolución y se{' '}
          {count === 1 ? 've borrosa' : 'ven borrosas'} en el celular. Con un toque se rehacen desde la foto grande: no hace
          falta volver a subirlas.
        </p>
      ) : (
        <p className="exito" role="status">Listo: se mejoraron {done} {done === 1 ? 'foto' : 'fotos'}.</p>
      )}
      {progress && <p className="tarjeta__texto" role="status">Mejorando {progress.n} de {progress.total}…</p>}
      {err && <p className="error" role="alert">{err}</p>}
      {pending.length > 0 && (
        <div className="acciones">
          <button type="button" className="btn" disabled={busy} onClick={improve}>
            {busy ? 'Mejorando…' : `Mejorar ${pending.length} ${pending.length === 1 ? 'foto' : 'fotos'}`}
          </button>
        </div>
      )}
    </section>
  );
}

function LotsCard({ products, lots }) {
  const { busy, err, run } = useAction();
  const [name, setName] = useState('');
  return (
    <section className="tarjeta">
      <h2 className="tarjeta__titulo">Lotes</h2>
      <p className="tarjeta__texto">Cada joya pertenece a un lote. Podés cambiarle el nombre o crear uno nuevo. Un lote solo se puede eliminar si no tiene joyas.</p>
      <ul className="lineas">
        {lots.map((l) => {
          const n = products.filter((p) => p.lot === l.id).length;
          return (
            <li className="lote" key={l.id}>
              <input
                key={l.name}
                defaultValue={l.name}
                aria-label="Nombre del lote"
                onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== l.name && run(() => renameLot(l.id, e.target.value))}
              />
              <span className="lote__cuenta">{n} {n === 1 ? 'joya' : 'joyas'}</span>
              <button
                className="btn o btn--chico"
                disabled={busy || n > 0 || lots.length < 2}
                title={n ? 'Para eliminarlo tiene que estar vacío' : undefined}
                onClick={() => run(() => deleteLot(l.id))}
              >
                Eliminar
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="formulario formulario--fila"
        onSubmit={async (e) => {
          e.preventDefault();
          if (name.trim() && (await run(() => addLot(name)))) setName('');
        }}
      >
        <Campo label="Nuevo lote">
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </Campo>
        <button className="btn" disabled={busy}>Agregar lote</button>
      </form>
      {err && <p className="error" role="alert">{err}</p>}
    </section>
  );
}

function ExternalSale({ products }) {
  const { user } = useAuth();
  const { busy, err, run } = useAction();
  const [f, setF] = useState({ id: '', q: '1', c: '', m: 'efectivo', a: '' });
  const [ok, setOk] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const available = products.filter((p) => p.stock > 0);

  async function submit(e) {
    e.preventDefault();
    const product = products.find((p) => p.id === f.id);
    const qty = Math.max(1, Math.floor(Number(f.q) || 1));
    if (!product) return;
    const total = product.price * qty;
    const paid = f.a === '' ? total : Math.min(Number(f.a), total);
    setOk('');
    if (await run(() => createManualSale({ customer: f.c.trim(), product, qty, method: f.m, paid, by: user.email }))) {
      setOk(`Venta registrada: ${qty}× ${product.name}.`);
      setF({ id: '', q: '1', c: '', m: 'efectivo', a: '' });
    }
  }

  return (
    <section className="tarjeta">
      <h2 className="tarjeta__titulo">Venta fuera de la web</h2>
      <p className="tarjeta__texto">Descuenta el stock online y queda registrada en Ventas.</p>
      <form className="formulario" onSubmit={submit}>
        <div className="campos campos--4">
          <Campo label="Joya vendida" className="campo--ancho">
            <select required value={f.id} onChange={set('id')}>
              <option value="">Elegí una joya</option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.stock})</option>
              ))}
            </select>
          </Campo>
          <Campo label="Cantidad">
            <input type="number" min="1" required value={f.q} onChange={set('q')} />
          </Campo>
          <Campo label="Cliente">
            <input value={f.c} onChange={set('c')} />
          </Campo>
          <Campo label="Medio de pago">
            <select value={f.m} onChange={set('m')}>
              <Opts o={PAY_METHODS} />
            </select>
          </Campo>
          <Campo label="Pagó" hint="Vacío = pagó todo">
            <input type="number" min="0" value={f.a} onChange={set('a')} />
          </Campo>
        </div>
        {ok && <p className="exito" role="status">{ok}</p>}
        {err && <p className="error" role="alert">{err}</p>}
        <div className="acciones">
          <button className="btn" disabled={busy}>Registrar venta</button>
        </div>
      </form>
    </section>
  );
}

function AddProduct({ lots }) {
  const { busy, err, run } = useAction();
  const [key, setKey] = useState(0);

  async function submit(e) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const ok = await run(() =>
      createProduct({
        name: fd.get('name'),
        price: fd.get('price'),
        cost: fd.get('cost'),
        stock: fd.get('stock'),
        category: fd.get('category'),
        lot: fd.get('lot'),
        photoFile: fd.get('photo'),
      })
    );
    if (ok) setKey((k) => k + 1);
  }

  return (
    <section className="tarjeta">
      <h2 className="tarjeta__titulo">Agregar al stock</h2>
      <form className="formulario" key={key} onSubmit={submit}>
        <div className="campos campos--5">
          <Campo label="Joya" className="campo--ancho">
            <input name="name" required />
          </Campo>
          <Campo label="Precio de venta">
            <input name="price" type="number" min="1" required />
          </Campo>
          <Campo label="Costo">
            <input name="cost" type="number" min="0" required />
          </Campo>
          <Campo label="Cantidad">
            <input name="stock" type="number" min="0" required />
          </Campo>
          <Campo label="Categoría">
            <select name="category"><Opts o={CATEGORIES} /></select>
          </Campo>
          <Campo label="Lote">
            <select name="lot">
              {lots.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Foto" className="campo--ancho">
            <input name="photo" type="file" accept="image/*" />
          </Campo>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <div className="acciones">
          <button className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Agregar'}</button>
        </div>
      </form>
    </section>
  );
}

export default function Stock({ products, lots }) {
  const { busy, err, run } = useAction();
  const [fl, setFl] = useState({ lot: '', cat: '', state: '', min: '', max: '' });
  const [editing, setEditing] = useState(null);
  const setF = (k) => (e) => setFl((s) => ({ ...s, [k]: e.target.value }));

  const lotName = (id) => lots.find((l) => l.id === id)?.name || 'Sin lote';
  const valueOf = (id) => products.filter((p) => p.lot === id).reduce((s, p) => s + p.cost * p.stock, 0);
  const list = products.filter(
    (p) =>
      (!fl.lot || p.lot === fl.lot) &&
      (!fl.cat || (CATEGORIES[p.category] ? p.category : 'otros') === fl.cat) &&
      (!fl.state || (fl.state === 'az') === p.stock > 0) &&
      (fl.min === '' || p.price >= Number(fl.min)) &&
      (fl.max === '' || p.price <= Number(fl.max))
  );
  const editingProduct = editing && products.find((p) => p.id === editing);

  return (
    <>
      <div className="resumen">
        {lots.map((l) => (
          <div className="dato" key={l.id}>
            <p className="dato__rotulo">{l.name}, valor a costo</p>
            <p className="dato__valor">{money0(valueOf(l.id))}</p>
          </div>
        ))}
      </div>

      <PhotoQuality products={products} />
      <ExternalSale products={products} />
      <AddProduct lots={lots} />
      <LotsCard products={products} lots={lots} />

      <section className="seccion">
        <h2 className="seccion__titulo">Joyas</h2>
        <div className="filtros">
          <Campo label="Lote">
            <select value={fl.lot} onChange={setF('lot')}>
              <option value="">Todos</option>
              {lots.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Categoría">
            <select value={fl.cat} onChange={setF('cat')}>
              <Opts o={CATEGORIES} blank="Todas" />
            </select>
          </Campo>
          <Campo label="Estado">
            <select value={fl.state} onChange={setF('state')}>
              <Opts o={{ az: 'Disponible', ago: 'Agotado' }} blank="Todos" />
            </select>
          </Campo>
          <Campo label="Precio mínimo">
            <input type="number" min="0" value={fl.min} onChange={setF('min')} />
          </Campo>
          <Campo label="Precio máximo">
            <input type="number" min="0" value={fl.max} onChange={setF('max')} />
          </Campo>
        </div>
        <p className="cuenta">{list.length} de {products.length} joyas</p>

        {err && <p className="error" role="alert">{err}</p>}
        <div className="tarjeta tarjeta--lista">
          {list.map((p) => (
            <article className="fila fila--stock" key={p.id}>
              <img className="fila__foto" src={photoOf(p)} alt="" width="56" height="56" loading="lazy" />
              <div className="fila__cuerpo">
                <button type="button" className="fila__abrir" onClick={() => setEditing(p.id)}>
                  <span className="sr-only">Editar publicación: </span>
                  {p.name}
                </button>
                <p className="fila__meta">
                  {CATEGORIES[p.category] || CATEGORIES.otros} · {lotName(p.lot)} · ingreso {weekRange(new Date(p.createdAt || Date.now()))}
                </p>
              </div>
              <div className="fila__datos">
                <div className="mini">
                  <span className="mini__rotulo">Precio</span>
                  <b>{money0(p.price)}</b>
                </div>
                <label className="mini">
                  <span className="mini__rotulo">Costo</span>
                  <input
                    key={p.cost}
                    type="number"
                    min="0"
                    defaultValue={p.cost}
                    onBlur={(e) => Number(e.target.value) !== p.cost && run(() => saveCost(p.id, e.target.value))}
                  />
                </label>
                <Tag c={p.stock > 0 ? 'az' : 'ago'}>{p.stock > 0 ? 'Disponible' : 'Agotado'}</Tag>
                <div className="mini">
                  <span className="mini__rotulo">Stock</span>
                  <div className="stepper">
                    <button className="stepper__boton" aria-label={`Restar uno a ${p.name}`} disabled={busy || p.stock < 1} onClick={() => run(() => adjustStock(p.id, -1))}>
                      <Minus aria-hidden="true" />
                    </button>
                    <span className="stepper__valor">{p.stock}</span>
                    <button className="stepper__boton" aria-label={`Sumar uno a ${p.name}`} disabled={busy} onClick={() => run(() => adjustStock(p.id, 1))}>
                      <Plus aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
              <PencilSimple className="fila__lapiz" aria-hidden="true" />
            </article>
          ))}
          {list.length === 0 && <p className="vacio">Ninguna joya coincide con los filtros.</p>}
        </div>
      </section>

      {editingProduct && <ProductEditor product={editingProduct} lots={lots} onClose={() => setEditing(null)} />}
    </>
  );
}
