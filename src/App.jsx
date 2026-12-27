import { Suspense, lazy, useLayoutEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { IconContext } from '@phosphor-icons/react';
import { firebaseReady } from './firebase';
import { usarManifiesto } from './utils/instalar';
import { AuthProvider } from './context/AuthContext';
import { ProductsProvider } from './context/ProductsContext';
import { CartProvider } from './context/CartContext';
import AnnouncementBar from './components/AnnouncementBar';
import Header from './components/Header';
import Footer from './components/Footer';
import Scroll from './components/Scroll';
import Toast from './components/Toast';
import Catalog from './pages/Catalog';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Pedido from './pages/Pedido';
import Login from './pages/Login';
import NotFound from './pages/NotFound';

const Admin = lazy(() => import('./admin/Admin'));

const ICON_DEFAULTS = { size: '1em', color: 'currentColor', weight: 'regular', mirrored: false, 'aria-hidden': true };

function SetupNotice() {
  return (
    <div className="w config-aviso">
      <h1>Falta configurar Firebase</h1>
      <p>
        Copiá <code>.env.example</code> a <code>.env</code>, completá las variables <code>VITE_FIREBASE_*</code> y reiniciá
        <code> npm run dev</code>. En Vercel, cargalas en Settings &gt; Environment Variables y volvé a desplegar.
      </p>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const enPanel = pathname.startsWith('/socios');

  useLayoutEffect(() => usarManifiesto(enPanel ? '/socios.webmanifest' : '/tienda.webmanifest'), [enPanel]);

  if (!firebaseReady) return <SetupNotice />;

  return (
    <AuthProvider>
      <ProductsProvider>
        <CartProvider>
          <IconContext.Provider value={ICON_DEFAULTS}>
            <Scroll />
            {!enPanel && <AnnouncementBar />}
            <Header />
            <main className="w">
              <div className="pagina" key={enPanel ? 'socios' : pathname}>
                <Suspense fallback={<p className="empty" role="status">Cargando…</p>}>
                  <Routes>
                    <Route path="/" element={<Catalog />} />
                    <Route path="/category/:categoryId" element={<Catalog />} />
                    <Route path="/item/:id" element={<ProductDetail />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/pedido" element={<Pedido />} />
                    <Route path="/ingresar" element={<Login />} />
                    <Route path="/socios/*" element={<Admin />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </div>
            </main>
            {!enPanel && <Footer />}
            <Toast />
          </IconContext.Provider>
        </CartProvider>
      </ProductsProvider>
    </AuthProvider>
  );
}
