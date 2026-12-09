import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Banner from '../components/Banner';
import Pasos from '../components/Pasos';
import ProductCard from '../components/ProductCard';
import { useProducts } from '../context/ProductsContext';
import { CATEGORIES } from '../utils/constants';

export default function Catalog() {
  const { categoryId } = useParams();
  const [params] = useSearchParams();
  const { products, loading, error } = useProducts();
  const q = (params.get('q') || '').trim().toLowerCase();
  const unknown = categoryId && !CATEGORIES[categoryId];

  const list = useMemo(
    () =>
      products.filter(
        (p) =>
          p.stock > 0 &&
          (!categoryId || p.category === categoryId) &&
          (!q || `${p.name} ${p.description || ''} ${CATEGORIES[p.category] || ''}`.toLowerCase().includes(q))
      ),
    [products, categoryId, q]
  );

  const home = !categoryId && !q;

  return (
    <>
      {home && (
        <>
          <h1 className="sr-only">eunoia. Joyas en Plata 925</h1>
          <Banner />
          <Pasos />
        </>
      )}

      <h2 id="productos">{categoryId && CATEGORIES[categoryId] ? CATEGORIES[categoryId] : q ? `Resultados para “${params.get('q')}”` : 'Nuestros productos'}</h2>

      {error && <p className="empty">No pudimos cargar los productos. Revisá la conexión y recargá la página.</p>}
      {loading && !error && <p className="empty">Cargando productos…</p>}
      {unknown && <p className="empty">Esa categoría no existe. <Link to="/">Ver todos los productos</Link></p>}
      {!loading && !error && !unknown && list.length === 0 && (
        <p className="empty">No encontramos productos. Probá con otra palabra o elegí una categoría.</p>
      )}
      <div className="grid">
        {list.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </div>
    </>
  );
}
