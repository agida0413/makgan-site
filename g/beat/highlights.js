export function highlightFor(id, packs, bundled) {
  for (const scenario of packs?.scenarios || []) {
    if (!Object.values(scenario.songs || {}).includes(id)) continue
    const h = scenario.highlights?.[id] || bundled[id]
    if (!Number.isFinite(h?.from) || h.from < 0 || !Number.isFinite(h.len) || h.len < 1 || h.len > 30) return null
    const chart = Object.values(packs.charts || {}).find(c => c.song === '/beat/music/' + id + '.mp3')
    return chart && h.from + h.len <= chart.duration ? h : null
  }
  return null
}
