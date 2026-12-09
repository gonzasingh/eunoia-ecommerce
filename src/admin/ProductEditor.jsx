import { useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { CATEGORIES } from '../utils/constants';
import { deleteProduct, removePhoto, replacePhoto, updateProduct } from '../services/products';
import { photoOf } from '../utils/image';
import Dialog, { useDialog } from './Dialog';
import { Campo, Opts, useAction } from './ui';

function ProductForm({ product, lots }) {
  const { close } = useDialog();
  const { busy, err, run } = useAction();
  const [confirm, setConfirm] = useState(false);
  const [f, setF] = useState({
    name: product.name,
    description: product.description || '',
    category: CATEGORIES[product.category] ? product.category : 'otros',
    lot: product.lot,
    price: product.price,
    cost: product.cost,
    stock: product.stock,
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const hasPhoto = Boolean(product.thumb || product.image);

  async function save(e) {
    e.preventDefault();
    const ok = await run(() =>
      updateProduct(
        product.id,
        {
          name: f.name.trim() || product.name,
          description: f.description.trim(),
          category: f.category,
          lot: f.lot,
          price: Number(f.price),
          stock: Math.max(0, Math.floor(Number(f.stock) || 0)),
        },
        f.cost
      )
    );
    if (ok) close();
  }

  return (
    <div className="formulario">
      <div className="foto-editor">
        <img className="foto-editor__imagen" src={photoOf(product)} alt="" width="140" height="105" />
        <div className="foto-editor__acciones">
          <Campo label={hasPhoto ? 'Reemplazar foto' : 'Subir foto'}>
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(e) => e.target.files[0] && run(() => replacePhoto(product.id, e.target.files[0]))}
            />
          </Campo>
          {hasPhoto && (
            <button type="button" className="btn o btn--chico" disabled={busy} onClick={() => run(() => removePhoto(product.id))}>
              Quitar foto
            </button>
          )}
        </div>
      </div>

      <form className="formulario" onSubmit={save}>
        <div className="campos">
          <Campo label="Nombre">
            <input required value={f.name} onChange={set('name')} />
          </Campo>
          <Campo label="Descripción">
            <input value={f.description} onChange={set('description')} />
          </Campo>
          <Campo label="Categoría">
            <select value={f.category} onChange={set('category')}><Opts o={CATEGORIES} /></select>
          </Campo>
          <Campo label="Lote">
            <select value={f.lot} onChange={set('lot')}>
              {lots.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Precio de venta">
            <input type="number" min="1" required value={f.price} onChange={set('price')} />
          </Campo>
          <Campo label="Costo">
            <input type="number" min="0" required value={f.cost} onChange={set('cost')} />
          </Campo>
          <Campo label="Cantidad en stock">
            <input type="number" min="0" required value={f.stock} onChange={set('stock')} />
          </Campo>
        </div>

        {err && <p className="error" role="alert">{err}</p>}

        {confirm ? (
          <div className="confirmar" role="alert">
            <p className="confirmar__texto">
              <b>¿Eliminar {product.name}?</b> Se borra de la tienda y del stock. No se puede deshacer.
            </p>
            <div className="acciones">
              <button type="button" className="btn o" onClick={() => setConfirm(false)} disabled={busy} autoFocus>
                Volver
              </button>
              <button
                type="button"
                className="btn btn--peligro"
                disabled={busy}
                onClick={() => run(() => deleteProduct(product.id)).then((ok) => ok && close())}
              >
                Sí, eliminar
              </button>
            </div>
          </div>
        ) : (
          <div className="acciones acciones--pie">
            <button type="button" className="btn o btn--peligro-suave" onClick={() => setConfirm(true)} disabled={busy}>
              <Trash aria-hidden="true" />
              Eliminar publicación
            </button>
            <span className="acciones__relleno" />
            <button type="button" className="btn o" onClick={close} disabled={busy}>Cancelar</button>
            <button className="btn" disabled={busy}>Guardar cambios</button>
          </div>
        )}
      </form>
    </div>
  );
}

export default function ProductEditor({ product, lots, onClose }) {
  return (
    <Dialog title="Editar publicación" onClose={onClose}>
      <ProductForm product={product} lots={lots} />
    </Dialog>
  );
}
