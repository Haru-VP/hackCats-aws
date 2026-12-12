export const NODE_W = 140
export const NODE_H = 96

export function overlaps(nodes, { x, y, uid }) {
  return nodes.some(n => n.uid !== uid && Math.abs(n.x - x) < NODE_W + 22 && Math.abs(n.y - y) < NODE_H + 22)
}

export function freePosition(nodes, width) {
  const gap = width < 540 ? Math.max(26, Math.min(38, width - 2 * NODE_W - 40)) : 80
  const columns = Math.min(3, Math.max(1, Math.floor((width + gap - 40) / (NODE_W + gap))))
  const left = Math.max(20, Math.floor((width - columns * NODE_W - (columns - 1) * gap) / 2))
  for (let i = 0; ; i++) {
    const row = Math.floor(i / columns)
    const col = row % 2 ? columns - 1 - i % columns : i % columns
    const position = { x: left + col * (NODE_W + gap), y: 42 + row * (NODE_H + 60) }
    if (!overlaps(nodes, position)) return position
  }
}
