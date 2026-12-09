import { InstagramLogo } from '@phosphor-icons/react';
import { INSTAGRAM } from '../utils/constants';

export default function AnnouncementBar() {
  return (
    <div className="ann">
      Plata 925 legítima · Envíos por Andreani a todo el país · Seguinos en{' '}
      <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener noreferrer" aria-label={`Instagram @${INSTAGRAM}`}>
        <InstagramLogo size={18} aria-hidden="true" />
        @{INSTAGRAM}
      </a>
    </div>
  );
}
