import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

export const addLot = (name) => addDoc(collection(db, 'lots'), { name: name.trim(), order: Date.now() });
export const renameLot = (id, name) => updateDoc(doc(db, 'lots', id), { name: name.trim() });
export const deleteLot = (id) => deleteDoc(doc(db, 'lots', id));

export const addMovement = (m) => addDoc(collection(db, 'movements'), { ...m, createdAt: Date.now() });
export const updateMovement = (id, patch) => updateDoc(doc(db, 'movements', id), { ...patch, updatedAt: Date.now() });
export const deleteMovement = (id) => deleteDoc(doc(db, 'movements', id));

export const saveCash = (patch) => setDoc(doc(db, 'settings', 'cash'), patch, { merge: true });
