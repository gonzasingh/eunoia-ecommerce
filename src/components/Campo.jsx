export default function Campo({ label, hint, className = '', children }) {
  return (
    <label className={`campo ${className}`.trim()}>
      <span className="campo__etiqueta">{label}</span>
      {children}
      {hint && <span className="campo__ayuda">{hint}</span>}
    </label>
  );
}
