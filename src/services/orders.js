import { arrayUnion, collection, doc, runTransaction, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { CARD_FACTOR } from '../utils/constants';
import { stockChanges } from '../utils/stock';
import { cancelado, cobro, confirmado, deStock, medioAsignado, ventaEditada, ventaEliminada, ventaManual } from '../utils/avisos';
import { avisarPedido, registrar } from './avisos';

export async function createWebOrder(order) {
  const ref = doc(collection(db, 'orders'));
  await setDoc(ref, { ...order, createdAt: Date.now() });
  avisarPedido(ref.id);
  return ref.id;
}

async function stockWriter(tx, changes) {
  const ids = Object.keys(changes);
  const refs = ids.map((id) => doc(db, 'products', id));
  const snaps = await Promise.all(refs.map((r) => tx.get(r)));
  snaps.forEach((s, k) => {
    const delta = changes[ids[k]];
    if (!s.exists()) {
      if (delta > 0) throw new Error('Una de las joyas de la venta ya no existe en el stock.');
      return;
    }
    if (s.data().stock - delta < 0) throw new Error(`Sin stock suficiente de ${s.data().name}.`);
  });
  return () =>
    snaps.flatMap((s, k) => {
      if (!s.exists()) return [];
      const { name, stock } = s.data();
      const ahora = stock - changes[ids[k]];
      tx.update(refs[k], { stock: ahora });
      return { nombre: name, antes: stock, ahora };
    });
}

export async function confirmOrder(orderId) {
  const [order, cambios] = await runTransaction(db, async (tx) => {
    const orderRef = doc(db, 'orders', orderId);
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) throw new Error('El pedido no existe.');
    const order = orderSnap.data();
    if (order.status !== 'pendiente') throw new Error('Este pedido ya fue procesado.');
    const write = await stockWriter(tx, stockChanges(order, { ...order, status: 'confirmado' }));
    tx.update(orderRef, { status: 'confirmado', confirmedAt: Date.now() });
    return [{ ...order, id: orderId }, write()];
  });
  registrar(confirmado(order), ...deStock(cambios));
}

export async function cancelOrder(order) {
  await updateDoc(doc(db, 'orders', order.id), { status: 'cancelado', cancelledAt: Date.now() });
  registrar(cancelado(order));
}

export async function createManualSale({ customer, product, qty, method, paid, by }) {
  const orderRef = doc(collection(db, 'orders'));
  const [order, cambio] = await runTransaction(db, async (tx) => {
    const productRef = doc(db, 'products', product.id);
    const snap = await tx.get(productRef);
    if (!snap.exists() || snap.data().stock < qty) throw new Error(`Sin stock suficiente de ${product.name}.`);
    const antes = snap.data().stock;
    tx.update(productRef, { stock: antes - qty });
    const total = product.price * qty;
    const amount = Math.min(paid, total);
    const venta = {
      number: 'M' + Date.now().toString(36).toUpperCase().slice(-5),
      source: 'manual',
      status: 'confirmado',
      customer: { name: customer || 'Venta externa' },
      items: [{ productId: product.id, name: product.name, qty, price: product.price }],
      paymentMethod: method,
      subtotal: total,
      shipping: 0,
      total,
      pays: amount > 0 ? [{ amount, method, by, at: Date.now() }] : [],
      createdAt: Date.now(),
    };
    tx.set(orderRef, venta);
    return [venta, { nombre: product.name, antes, ahora: antes - qty }];
  });
  registrar(ventaManual(order), ...deStock([cambio]));
}

export async function updateOrder(orderId, { customerName, createdAt, status, items, pays }) {
  const [order, cambios] = await runTransaction(db, async (tx) => {
    const orderRef = doc(db, 'orders', orderId);
    const snap = await tx.get(orderRef);
    if (!snap.exists()) throw new Error('La venta ya no existe.');
    const before = snap.data();
    const cleanItems = items.map((i) => ({
      ...i,
      qty: Math.max(1, Math.floor(Number(i.qty) || 1)),
      price: Math.max(0, Number(i.price) || 0),
    }));
    const subtotal = cleanItems.reduce((s, i) => s + i.qty * i.price, 0);
    const shipping = Number(before.shipping) || 0;
    const patch = {
      customer: { ...(before.customer || {}), name: customerName },
      createdAt,
      status,
      items: cleanItems,
      pays,
      subtotal,
      total: subtotal + shipping,
      updatedAt: Date.now(),
    };
    if (before.customerTotal !== undefined) {
      patch.customerTotal = subtotal * (before.paymentMethod === 'tarjeta' ? CARD_FACTOR : 1) + shipping;
    }
    const write = await stockWriter(tx, stockChanges(before, { ...before, ...patch }));
    tx.update(orderRef, patch);
    return [{ ...before, ...patch, id: orderId }, write()];
  });
  registrar(ventaEditada(order), ...deStock(cambios));
}

export async function deleteOrder(orderId) {
  const eliminada = await runTransaction(db, async (tx) => {
    const orderRef = doc(db, 'orders', orderId);
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return null;
    const order = snap.data();
    const write = await stockWriter(tx, stockChanges(order, { ...order, status: 'cancelado' }));
    write();
    tx.delete(orderRef);
    return { ...order, id: orderId };
  });
  if (eliminada) registrar(ventaEliminada(eliminada));
}

export async function addPayment(order, payment) {
  await updateDoc(doc(db, 'orders', order.id), { pays: arrayUnion({ ...payment, at: Date.now() }) });
  registrar(cobro(order, payment));
}

export async function assignMethod(orders, method) {
  const batch = writeBatch(db);
  const faltan = orders.filter((o) => (o.pays || []).some((p) => p.method === 'sin_asignar'));
  faltan.forEach((o) => {
    const pays = o.pays.map((p) => (p.method === 'sin_asignar' ? { ...p, method } : p));
    batch.update(doc(db, 'orders', o.id), { pays });
  });
  await batch.commit();
  if (faltan.length) registrar(medioAsignado(faltan.length, method));
}
