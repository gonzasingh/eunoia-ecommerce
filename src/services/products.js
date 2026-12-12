import { collection, doc, getDoc, writeBatch, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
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
  return ref.id;
}

export async function updateProduct(id, patch, cost) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'products', id), { ...patch, updatedAt: Date.now() });
  if (cost !== undefined) batch.set(doc(db, 'costs', id), { cost: Number(cost) || 0 });
  await batch.commit();
}

export const saveCost = (id, cost) => writeBatch(db).set(doc(db, 'costs', id), { cost: Number(cost) || 0 }).commit();

export async function replacePhoto(id, file) {
  const { full, thumb } = await makePhoto(file);
  const batch = writeBatch(db);
  batch.set(doc(db, 'productImages', id), { data: full });
  batch.update(doc(db, 'products', id), { thumb, image: null, photoFull: true, thumbV: THUMB_VERSION, updatedAt: Date.now() });
  await batch.commit();
}

export async function removePhoto(id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'productImages', id));
  batch.update(doc(db, 'products', id), { thumb: null, image: null, photoFull: false, thumbV: null, updatedAt: Date.now() });
  await batch.commit();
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

export async function deleteProduct(id) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'products', id));
  batch.delete(doc(db, 'costs', id));
  batch.delete(doc(db, 'productImages', id));
  await batch.commit();
}

export const adjustStock = (id, delta) => updateDoc(doc(db, 'products', id), { stock: increment(delta) });
