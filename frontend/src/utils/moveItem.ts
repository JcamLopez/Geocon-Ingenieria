/** Devuelve los ids con el elemento en `index` desplazado una posición. */
export function moveItem(items: { id: number }[], index: number, step: -1 | 1) {
  const ids = items.map((item) => item.id);
  [ids[index], ids[index + step]] = [ids[index + step]!, ids[index]!];
  return ids;
}
