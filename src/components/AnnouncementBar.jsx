import { InstagramLogo } from '@phosphor-icons/react';
import { INSTAGRAM } from '../utils/constants';

export default function AnnouncementBar() {
  return (
    <div className="ann">
      <span>Plata 925 legítima</span>
      <span>Retiro gratis y Uber envíos en Catamarca</span>
      <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener noreferrer" aria-label={`Seguinos en Instagram, @${INSTAGRAM}`}>
        <InstagramLogo size={18} aria-hidden="true" />
        @{INSTAGRAM}
      </a>
    </div>
  );
}
