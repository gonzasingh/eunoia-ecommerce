import { useState } from 'react';
import { Trash } from '@phosphor-icons/react';
import { CATEGORIES } from '../utils/constants';
import { DEFAULT_COLOR, THEMES, THEME_LABELS, cardColor } from '../utils/bannerTheme';
import { makeBannerImage } from '../utils/image';
import { cleanSlide, createBanner, deleteBanner, isSafeLink, updateBanner } from '../services/banners';
import { Slide } from '../components/Banner';
import Dialog, { useDialog } from './Dialog';
import { Campo, useAction } from './ui';

const OTHER_LINK = 'otro';

const LINKS = {
  '#productos': 'Los productos del inicio',
  ...Object.fromEntries(
    Object.entries(CATEGORIES)
      .filter(([k]) => k !== 'otros')
      .map(([k, label]) => [`/category/${k}`, `Categoría: ${label}`])
  ),
};

const FITS = {
  cover: 'Llena la mitad derecha (se recorta)',
  contain: 'Entera, sin recortar',
};

const EMPTY = {
  title: '',
  text: '',
  buttonText: '',
  link: '#productos',
  image: '',
  imageAlt: '',
  imageFit: 'cover',
  theme: 'arena',
  color: DEFAULT_COLOR,
  active: true,
  from: '',
  to: '',
};

const initialOf = (banner) =>
  banner
    ? {
        title: banner.title,
        text: banner.text,
        buttonText: banner.buttonText,
        link: banner.link,
        image: banner.image,
        imageAlt: banner.imageAlt,
        imageFit: banner.imageFit,
        theme: banner.theme,
        color: banner.color || DEFAULT_COLOR,
        active: banner.active,
        from: banner.from,
        to: banner.to,
      }
    : EMPTY;

function BannerForm({ banner, isLast }) {
  const { close } = useDialog();
  const guardar = useAction();
  const foto = useAction();
  const [f, setF] = useState(() => initialOf(banner));
  const [problem, setProblem] = useState('');
  const [confirm, setConfirm] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const busy = guardar.busy || foto.busy;
  const linkKind = f.link in LINKS ? f.link : OTHER_LINK;

  // Pasa por la misma limpieza que la tienda, así que la vista previa muestra exactamente lo que se va a publicar.
  const preview = cleanSlide({ ...f, title: f.title.trim() || 'Título del banner' });

  async function onPhoto(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    await foto.run(async () => {
      const image = await makeBannerImage(file);
      setF((s) => ({ ...s, image }));
    });
  }

  async function save(e) {
    e.preventDefault();
    setProblem('');
    if (f.buttonText.trim() && !isSafeLink(f.link)) {
      setProblem('La dirección del botón tiene que empezar con https:// (o con / para una página de la tienda).');
      return;
    }
    const ok = await guardar.run(() => (banner ? updateBanner(banner.id, f) : createBanner(f)));
    if (ok) close();
  }

  return (
    <form className="formulario" onSubmit={save}>
      <div className="vista" aria-hidden="true" inert="">
        <div className="vista__marco">
          <div className="banner">
            <div className="banner__slides">
              <Slide slide={preview} label="Vista previa" />
            </div>
          </div>
        </div>
      </div>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Textos</legend>
        <div className="campos campos--2">
          <Campo label="Título" className="campo--ancho">
            <input required maxLength={80} value={f.title} onChange={set('title')} />
          </Campo>
          <Campo label="Texto de apoyo (opcional)" className="campo--ancho">
            <input maxLength={200} value={f.text} onChange={set('text')} />
          </Campo>
          <Campo label="Texto del botón" hint="Vacío = sin botón">
            <input maxLength={30} value={f.buttonText} onChange={set('buttonText')} />
          </Campo>
          <Campo label="El botón lleva a">
            <select
              value={linkKind}
              onChange={(e) => setF((s) => ({ ...s, link: e.target.value === OTHER_LINK ? '' : e.target.value }))}
            >
              {Object.entries(LINKS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
              <option value={OTHER_LINK}>Otra dirección…</option>
            </select>
          </Campo>
          {linkKind === OTHER_LINK && (
            <Campo label="Dirección" hint="Una página de la tienda (/cart) o un enlace que empiece con https://" className="campo--ancho">
              <input value={f.link} onChange={set('link')} inputMode="url" placeholder="https://" />
            </Campo>
          )}
        </div>
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Foto</legend>
        <Campo label={f.image ? 'Reemplazar foto' : 'Subir foto'} hint="Se achica sola. Los PNG con fondo transparente conservan la transparencia.">
          <input type="file" accept="image/*" disabled={busy} onChange={onPhoto} />
        </Campo>
        {foto.busy && <p className="grupo__nota" role="status">Procesando la foto…</p>}
        {foto.err && <p className="error" role="alert">{foto.err}</p>}
        {f.image && (
          <>
            <div className="campos campos--2">
              <Campo label="Cómo se acomoda">
                <select value={f.imageFit} onChange={set('imageFit')}>
                  {Object.entries(FITS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </Campo>
              <Campo label="Descripción de la foto" hint="Para quien usa lector de pantalla">
                <input maxLength={140} value={f.imageAlt} onChange={set('imageAlt')} />
              </Campo>
            </div>
            <div className="acciones">
              <button
                type="button"
                className="btn o btn--chico"
                disabled={busy}
                onClick={() => setF((s) => ({ ...s, image: '', imageAlt: '' }))}
              >
                Quitar foto
              </button>
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Color de la tarjeta</legend>
        <div className="colores">
          {[...THEMES, 'otro'].map((theme) => (
            <label className="color" key={theme}>
              <input
                type="radio"
                name="color-tarjeta"
                value={theme}
                checked={f.theme === theme}
                onChange={() => setF((s) => ({ ...s, theme }))}
              />
              <span className="color__muestra" style={{ background: cardColor({ theme, color: f.color }) }} />
              <span className="color__nombre">{THEME_LABELS[theme]}</span>
            </label>
          ))}
        </div>
        {f.theme === 'otro' && (
          <Campo label="Elegí el color" hint="El texto y el botón se ponen en claro u oscuro solos, para que se lean bien.">
            <input type="color" className="selector-color" value={f.color} onChange={set('color')} />
          </Campo>
        )}
      </fieldset>

      <fieldset className="grupo">
        <legend className="grupo__titulo">Visibilidad</legend>
        <label className="interruptor">
          <input type="checkbox" role="switch" checked={f.active} onChange={(e) => setF((s) => ({ ...s, active: e.target.checked }))} />
          <span>Mostrar este banner en la tienda</span>
        </label>
        <div className="campos campos--2">
          <Campo label="Mostrar desde (opcional)">
            <input type="date" value={f.from} onChange={set('from')} />
          </Campo>
          <Campo label="Mostrar hasta (opcional)">
            <input type="date" value={f.to} min={f.from || undefined} onChange={set('to')} />
          </Campo>
        </div>
        <p className="grupo__nota">Con fechas, el banner aparece y desaparece solo. Sin fechas, se muestra siempre.</p>
      </fieldset>

      {(problem || guardar.err) && <p className="error" role="alert">{problem || guardar.err}</p>}

      {confirm ? (
        <div className="confirmar" role="alert">
          <p className="confirmar__texto">
            <b>¿Eliminar este banner?</b> Se borra del carrusel y no se puede deshacer.
            {isLast && ' Es el último: hasta que cargues otro, la tienda va a mostrar los banners originales. Si solo querés ocultarlo, desmarcá “Mostrar este banner en la tienda”.'}
          </p>
          <div className="acciones">
            <button type="button" className="btn o" onClick={() => setConfirm(false)} disabled={busy} autoFocus>
              Volver
            </button>
            <button
              type="button"
              className="btn btn--peligro"
              disabled={busy}
              onClick={() => guardar.run(() => deleteBanner(banner)).then((ok) => ok && close())}
            >
              Sí, eliminar
            </button>
          </div>
        </div>
      ) : (
        <div className="acciones acciones--pie">
          {banner && (
            <button type="button" className="btn o btn--peligro-suave" onClick={() => setConfirm(true)} disabled={busy}>
              <Trash aria-hidden="true" />
              Eliminar banner
            </button>
          )}
          <span className="acciones__relleno" />
          <button type="button" className="btn o" onClick={close} disabled={busy}>Cancelar</button>
          <button className="btn" disabled={busy}>{banner ? 'Guardar cambios' : 'Agregar banner'}</button>
        </div>
      )}
    </form>
  );
}

export default function BannerEditor({ banner, isLast, onClose }) {
  return (
    <Dialog title={banner ? 'Editar banner' : 'Nuevo banner'} onClose={onClose}>
      <BannerForm banner={banner} isLast={isLast} />
    </Dialog>
  );
}
