export default function Campo({ label, hint, error, className = '', children }) {
  return (
    <label className={`campo ${className}`.trim()}>
      <span className="campo__etiqueta">{label}</span>
      {children}
      {error && <span className="campo__error">{error}</span>}
      {hint && !error && <span className="campo__ayuda">{hint}</span>}
    </label>
  );
}
