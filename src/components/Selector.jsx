import { useId } from 'react';

export default function Selector({ titulo, value, onChange, opciones }) {
  const name = useId();
  const elegida = opciones.findIndex((o) => o.value === value);
  return (
    <fieldset className="selector" style={{ '--opciones': opciones.length, '--elegida': elegida }}>
      <legend className="selector__titulo">{titulo}</legend>
      <div className="selector__pista">
        <span className="selector__lente" aria-hidden="true" />
        {opciones.map(({ value: v, nombre, detalle, Icono }) => (
          <label className="selector__opcion" key={v}>
            <input type="radio" name={name} value={v} checked={v === value} onChange={() => onChange(v)} />
            {Icono && (
              <span className="selector__icono">
                <Icono weight="light" aria-hidden="true" />
              </span>
            )}
            <span className="selector__nombre">{nombre}</span>
            <span className="selector__detalle">{detalle}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
