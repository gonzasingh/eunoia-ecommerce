import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, PencilSimple, Plus } from '@phosphor-icons/react';
import { useCollection } from '../hooks/useCollection';
import { MAX_SLIDES, cleanSlide, importLegacyBanners, reorderBanners, slideState } from '../services/banners';
import { THEME_LABELS, cardColor } from '../utils/bannerTheme';
import { formatDate } from '../utils/format';
import { Tag, useAction } from './ui';
import BannerEditor from './BannerEditor';

const STATES = {
  visible: ['v', 'Visible'],
  programado: ['az', 'Programado'],
  vencido: ['pa', 'Vencido'],
  oculto: ['ago', 'Oculto'],
};

const day = (iso) => formatDate(new Date(`${iso}T00:00:00`));

const schedule = (b) => {
  if (b.from && b.to) return `del ${day(b.from)} al ${day(b.to)}`;
  if (b.from) return `desde el ${day(b.from)}`;
  if (b.to) return `hasta el ${day(b.to)}`;
  return '';
};

export default function Banners() {
  const { data, loading, error } = useCollection('banners');
  const { busy, err, run } = useAction();
  const [editing, setEditing] = useState(null);
  const [note, setNote] = useState('');

  const banners = useMemo(
    () => [...data].sort((a, b) => (a.order || 0) - (b.order || 0)).map(cleanSlide),
    [data]
  );
  const editingBanner = editing && editing !== 'nuevo' ? banners.find((b) => b.id === editing) : null;
  const full = banners.length >= MAX_SLIDES;

  async function move(i, delta) {
    const ids = banners.map((b) => b.id);
    [ids[i], ids[i + delta]] = [ids[i + delta], ids[i]];
    setNote('');
    if (await run(() => reorderBanners(ids))) {
      setNote(`«${banners[i].title || 'Sin título'}» ahora es el banner ${i + delta + 1} de ${ids.length}.`);
    }
  }

  async function importCurrent() {
    setNote('');
    let n = 0;
    if (await run(async () => { n = await importLegacyBanners(); })) {
      setNote(`Se cargaron ${n} ${n === 1 ? 'banner' : 'banners'}. Ya podés editarlos.`);
    }
  }

  if (error) {
    return (
      <p className="error" role="alert">
        {error.code === 'permission-denied'
          ? 'Firestore no te dejó leer los banners. Falta publicar las reglas actualizadas: copiá firestore.rules en Firebase > Firestore Database > Reglas y tocá Publicar.'
          : 'No se pudieron cargar los banners. Recargá la página.'}
      </p>
    );
  }

  return (
    <>
      <section className="tarjeta">
        <h2 className="tarjeta__titulo">Carrusel del inicio</h2>
        <p className="tarjeta__texto">
          Son las tarjetas que van girando arriba de la tienda. Tocá una para cambiar la foto, el color o los textos,
          ordenalas con las flechas u ocultalas sin borrarlas. Podés tener hasta {MAX_SLIDES}.
        </p>
        <div className="acciones">
          <button type="button" className="btn" disabled={loading || busy || full} onClick={() => setEditing('nuevo')}>
            <Plus aria-hidden="true" />
            Agregar banner
          </button>
          {full && <span className="cuenta">Llegaste al máximo de {MAX_SLIDES}: eliminá o reemplazá uno.</span>}
        </div>
      </section>

      {!loading && banners.length === 0 && (
        <section className="tarjeta">
          <h2 className="tarjeta__titulo">Todavía no hay banners propios</h2>
          <p className="tarjeta__texto">
            Mientras tanto, la tienda muestra los banners originales. Podés copiarlos acá para editarlos, o agregar uno nuevo.
          </p>
          <div className="acciones">
            <button type="button" className="btn o" disabled={busy} onClick={importCurrent}>
              Cargar los banners actuales
            </button>
          </div>
        </section>
      )}

      {err && <p className="error" role="alert">{err}</p>}
      <p className={note ? 'exito' : 'sr-only'} role="status">{note}</p>

      <section className="seccion">
        <h2 className="seccion__titulo">Banners</h2>
        {loading ? (
          <p className="vacio">Cargando banners…</p>
        ) : (
          <>
            <p className="cuenta">{banners.length} de {MAX_SLIDES} banners</p>
            {banners.length > 0 && (
              <div className="tarjeta tarjeta--lista">
                {banners.map((b, i) => {
                  const [dot, label] = STATES[slideState(b)];
                  const when = schedule(b);
                  return (
                    <article className="fila fila--banner" key={b.id}>
                      <span className="banner-mini" style={{ background: cardColor(b) }}>
                        {b.image && <img src={b.image} alt="" loading="lazy" />}
                      </span>
                      <div className="fila__cuerpo">
                        <button type="button" className="fila__abrir" onClick={() => setEditing(b.id)}>
                          <span className="sr-only">Editar banner: </span>
                          {b.title || 'Sin título'}
                        </button>
                        <p className="fila__meta">
                          Color {b.theme === 'otro' ? b.color : THEME_LABELS[b.theme].toLowerCase()} · {b.image ? 'con foto' : 'sin foto'}
                          {when && ` · ${when}`}
                        </p>
                      </div>
                      <div className="fila__datos">
                        <Tag c={dot}>{label}</Tag>
                        <div className="stepper">
                          <button
                            type="button"
                            className="stepper__boton"
                            aria-label={`Subir «${b.title}» una posición`}
                            disabled={busy || i === 0}
                            onClick={() => move(i, -1)}
                          >
                            <ArrowUp aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="stepper__boton"
                            aria-label={`Bajar «${b.title}» una posición`}
                            disabled={busy || i === banners.length - 1}
                            onClick={() => move(i, 1)}
                          >
                            <ArrowDown aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <PencilSimple className="fila__lapiz" aria-hidden="true" />
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {editing === 'nuevo' && <BannerEditor banner={null} onClose={() => setEditing(null)} />}
      {editingBanner && (
        <BannerEditor banner={editingBanner} isLast={banners.length === 1} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
