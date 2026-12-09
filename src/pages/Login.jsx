import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import Campo from '../components/Campo';
import { useAuth } from '../context/AuthContext';

const MESSAGES = {
  'auth/invalid-credential': 'El mail o la contraseña no son correctos.',
  'auth/wrong-password': 'El mail o la contraseña no son correctos.',
  'auth/user-not-found': 'El mail o la contraseña no son correctos.',
  'auth/invalid-email': 'El mail no es válido.',
  'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos y probá de nuevo.',
  'auth/network-request-failed': 'No hay conexión. Revisá tu internet.',
};

export default function Login() {
  const { user, isAdmin, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAdmin) return <Navigate to="/socios" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(MESSAGES[err.code] || 'No se pudo ingresar. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="acceso">
      <h1>Ingresar</h1>
      <p className="mute">Acceso solo para socios.</p>
      {user ? (
        <>
          <p className="error">Tu cuenta ({user.email}) no tiene acceso de socio.</p>
          <button className="btn o" onClick={logout}>Salir</button>
        </>
      ) : (
        <form className="acceso__formulario" onSubmit={submit}>
          <Campo label="Mail">
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Campo>
          <Campo label="Contraseña">
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Campo>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
        </form>
      )}
    </section>
  );
}
