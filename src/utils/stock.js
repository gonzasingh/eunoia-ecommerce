export function heldUnits(order) {
  const held = {};
  if (order.status !== 'confirmado') return held;
  (order.items || []).forEach((i) => {
    if (i.productId) held[i.productId] = (held[i.productId] || 0) + (Number(i.qty) || 0);
  });
  return held;
}

export function stockChanges(before, after) {
  const a = heldUnits(before);
  const b = heldUnits(after);
  const changes = {};
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach((id) => {
    const d = (b[id] || 0) - (a[id] || 0);
    if (d !== 0) changes[id] = d;
  });
  return changes;
}
