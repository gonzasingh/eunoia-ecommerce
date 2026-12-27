import { addDoc, collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { money0 } from '../utils/format';
import { joya, movimiento } from '../utils/avisos';
import { registrar } from './avisos';

async function hacer(escritura, aviso) {
  await escritura;
  registrar(aviso);
}

export const addLot = (name) =>
  hacer(addDoc(collection(db, 'lots'), { name: name.trim(), order: Date.now() }), joya('Lote nuevo', name.trim()));
export const renameLot = (id, name) =>
  hacer(updateDoc(doc(db, 'lots', id), { name: name.trim() }), joya('Lote con otro nombre', name.trim()));
export const deleteLot = (lot) => hacer(deleteDoc(doc(db, 'lots', lot.id)), joya('Lote eliminado', lot.name));

const TIPO_DE_MOVIMIENTO = { ingreso: 'Ingreso', egreso: 'Egreso' };

export const addMovement = (m) =>
  hacer(addDoc(collection(db, 'movements'), { ...m, createdAt: Date.now() }), movimiento(TIPO_DE_MOVIMIENTO[m.type], m));
export const updateMovement = (id, patch) =>
  hacer(updateDoc(doc(db, 'movements', id), { ...patch, updatedAt: Date.now() }), movimiento(`${TIPO_DE_MOVIMIENTO[patch.type]} editado, ahora`, patch));
export const deleteMovement = (m) =>
  hacer(deleteDoc(doc(db, 'movements', m.id)), movimiento(`${TIPO_DE_MOVIMIENTO[m.type]} eliminado`, m));

const SALDOS = { real: 'Saldo real actualizado', start: 'Saldo inicial actualizado' };

export function saveCash(patch) {
  const [cual, saldo] = Object.entries(patch)[0];
  const detalle = 'cash' in saldo ? `Efectivo: ${money0(saldo.cash)}` : `Cuenta: ${money0(saldo.bank)}`;
  return hacer(setDoc(doc(db, 'settings', 'cash'), patch, { merge: true }), { tipo: 'caja', titulo: SALDOS[cual], detalle });
}
