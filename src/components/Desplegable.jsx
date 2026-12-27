export default function Desplegable({ abierto, children }) {
  return (
    <div className={abierto ? 'desplegable desplegable--abierto' : 'desplegable'}>
      <div className="desplegable__contenido">{children}</div>
    </div>
  );
}
