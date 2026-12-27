import { INSTAGRAM, LOCAL } from '../utils/constants';
import { enlaceWhatsapp } from '../utils/whatsapp';

export default function Footer() {
  const wa = enlaceWhatsapp('Hola eunoia! Quiero consultar por sus productos.');
  return (
    <footer>
      <div className="w">
        <img className="flogo" src="/img/logo-full.png" alt="eunoia 925" width="1501" height="1213" />
        <p>Joyas en Plata 925</p>
        <p>
          <a href={LOCAL.mapa} target="_blank" rel="noopener noreferrer">{LOCAL.direccion}</a>, {LOCAL.ciudad}
        </p>
        <p>
          ¿Dudas sobre talles, stock o entregas?{' '}
          <a href={wa} target="_blank" rel="noopener noreferrer">Escribinos por WhatsApp</a>
        </p>
        <p>
          <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener noreferrer">@{INSTAGRAM}</a> en Instagram
        </p>
      </div>
    </footer>
  );
}
