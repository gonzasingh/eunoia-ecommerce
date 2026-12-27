import { collection, doc, getDoc, writeBatch, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { deStock, joya } from '../utils/avisos';
import { registrar, registrarAlTerminar } from './avisos';
import { THUMB_VERSION, makePhoto, makeThumbFrom } from '../utils/image';

export async function createProduct({ name, category, price, cost, stock, lot, photoFile }) {
  const ref = doc(collection(db, 'products'));
  const batch = writeBatch(db);
  const data = {
    name: name.trim(),
    category,
    price: Number(price),
    stock: Number(stock),
    lot,
    description: '',
    image: null,
    thumb: null,
    photoFull: false,
    thumbV: null,
    order: Date.now(),
    createdAt: Date.now(),
  };
  if (photoFile && photoFile.size) {
    const { full, thumb } = await makePhoto(photoFile);
    data.thumb = thumb;
    data.photoFull = true;
    data.thumbV = THUMB_VERSION;
    batch.set(doc(db, 'productImages', ref.id), { data: full });
  }
  batch.set(ref, data);
  batch.set(doc(db, 'costs', ref.id), { cost: Number(cost) || 0 });
  await batch.commit();
  registrar(joya('Joya nueva', data.name));
  return ref.id;
}

export async function updateProduct({ id, stock }, patch, cost) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'products', id), { ...patch, updatedAt: Date.now() });
  batch.set(doc(db, 'costs', id), { cost: Number(cost) || 0 });
  await batch.commit();
  registrar(joya('Joya editada', patch.name), ...deStock([{ nombre: patch.name, antes: stock, ahora: patch.stock }]));
}

export async function saveCost({ id, name }, cost) {
  await writeBatch(db).set(doc(db, 'costs', id), { cost: Number(cost) || 0 }).commit();
  registrar(joya('Costo actualizado', name));
}

export async function replacePhoto({ id, name }, file) {
  const { full, thumb } = await makePhoto(file);
  const batch = writeBatch(db);
  batch.set(doc(db, 'productImages', id), { data: full });
  batch.update(doc(db, 'products', id), { thumb, image: null, photoFull: true, thumbV: THUMB_VERSION, updatedAt: Date.now() });
  await batch.commit();
  registrar(joya('Foto nueva', name));
}

export async function removePhoto({ id, name }) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'productImages', id));
  batch.update(doc(db, 'products', id), { thumb: null, image: null, photoFull: false, thumbV: null, updatedAt: Date.now() });
  await batch.commit();
  registrar(joya('Foto quitada', name));
}

export const needsNewThumb = (p) => Boolean(p.photoFull) && p.thumbV !== THUMB_VERSION;

// Rehace las miniaturas viejas (borrosas en el celular) a partir de la foto grande ya guardada.
// Una por una: así el catálogo se actualiza de a poco y no se pierde nada si se corta a mitad de camino.
export async function rebuildThumbs(list, onProgress = () => {}) {
  let done = 0;
  for (const p of list) {
    const snap = await getDoc(doc(db, 'productImages', p.id));
    const patch = { thumbV: THUMB_VERSION };
    if (snap.exists()) patch.thumb = await makeThumbFrom(snap.data().data);
    await updateDoc(doc(db, 'products', p.id), patch);
    onProgress((done += 1));
  }
}

export async function deleteProduct({ id, name }) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'products', id));
  batch.delete(doc(db, 'costs', id));
  batch.delete(doc(db, 'productImages', id));
  await batch.commit();
  registrar(joya('Joya eliminada', name));
}

export async function adjustStock({ id, name, stock }, delta) {
  await updateDoc(doc(db, 'products', id), { stock: increment(delta) });
  registrarAlTerminar(id, { nombre: name, antes: stock, ahora: stock + delta }, (cambio) => {
    const avisos = deStock([cambio]);
    return avisos.length ? avisos : [joya(`Stock en ${cambio.ahora}`, name)];
  });
}
