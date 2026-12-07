// 시나리오 내려받기(앱 업데이트 없이 새 시나리오) — 순수 함수 (node --test 가 바로 부른다, 브라우저 · Capacitor 없음)
//   받는 것은 데이터뿐(애플 2.5.2): 시나리오 정의 · 요리 · 채보(JSON) + 곡(mp3) · 사진(webp). JS · HTML 은 받지 않고, 받은 글을 코드로 돌리지 않는다
//   기본 시나리오(웹 원본에 든 s1~s3)만으로 앱은 온전히 돈다. 묶음이 없거나 못 받아도 아무것도 깨지지 않는다
//
//   목록(manifest.json, 정적 호스팅 — app.json packs.base):
//     { "v": 1, "packs": [ { "id": "s4", "title": { "ko", "en", "ja" }, "openAt": "2026-12-05", "minApp": "0.1.0",
//                            "pack": "s4/pack.json", "sha256": "<pack.json 해시>", "size": <묶음 전체 바이트>,
//                            "files": [ { "path": "music/c4e.mp3", "sha256": "…", "size": 123 }, … ] } ] }
//   묶음(pack.json): { "v": 1, "id": "s4", "scenario": { id, name, menu, hero, board, dishes, songs, songName },
//                      "dishes": { c4m1: { name, foods, tiers } … }, "charts": { s4e: {…}, s4e2: {…} … } }
//   파일(files)은 music/<이름>.mp3 · img/<이름>.webp 만 — 앱 안 주소 /beat/music/<이름>.mp3 · /beat/img/<이름>.webp 자리에 끼운다

export const PACK_ID = /^s[0-9]{1,3}$/                       // 시나리오 이름 꼴(웹 원본 s1 · s2 · s3 다음)
export const FILE_PATH = /^(music\/[a-z0-9_]{1,40}\.mp3|img\/[a-z0-9_]{1,40}\.webp)$/
export const SHA = /^[0-9a-f]{64}$/
export const BIG = 20 * 1048576                              // 이보다 크면 와이파이가 아닐 때 묻는다
export const BUILTIN = Object.freeze(['s1', 's2', 's3'])     // 앱에 들어 있는 시나리오(웹 원본) — 목록에 같은 이름이 와도 받지 않는다

// '0.1.10' > '0.1.9'
export function verAtLeast(have, need) {
  const a = String(have || '0').split('.').map((x) => parseInt(x, 10) || 0)
  const b = String(need || '0').split('.').map((x) => parseInt(x, 10) || 0)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0)
  }
  return true
}

// 열린 날인가 — openAt('YYYY-MM-DD' 또는 ISO 시각)이 지났으면. 날짜만 있으면 그날 0시(기기 시각)
export function isOpen(openAt, now = Date.now()) {
  if (!openAt) return true
  const s = String(openAt)
  const t = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`).getTime() : Date.parse(s)
  return Number.isFinite(t) ? now >= t : false
}

// 목록 한 줄 검사 — 틀린 줄은 버린다(이유 문자열), 맞으면 null
export function entryProblem(e, appVersion) {
  if (!e || typeof e !== 'object') return '줄 아님'
  if (!PACK_ID.test(String(e.id || ''))) return 'id'
  if (BUILTIN.includes(e.id)) return '기본 시나리오'
  if (!e.title || typeof e.title.ko !== 'string' || !e.title.ko.trim()) return '제목'
  if (typeof e.pack !== 'string' || !/^[a-z0-9_/-]{1,80}\.json$/.test(e.pack) || e.pack.includes('..')) return '묶음 주소'
  if (!SHA.test(String(e.sha256 || ''))) return '묶음 해시'
  if (!Array.isArray(e.files) || e.files.length > 64) return '파일 목록'
  for (const f of e.files) {
    if (!f || !FILE_PATH.test(String(f.path || '')) || !SHA.test(String(f.sha256 || '')) || !(Number(f.size) > 0)) return `파일 ${f && f.path}`
  }
  if (e.minApp && !verAtLeast(appVersion, e.minApp)) return '앱 버전'
  return null
}
// 목록 → 쓸 줄만 (같은 id 는 처음 것)
export function readManifest(m, appVersion) {
  if (!m || typeof m !== 'object' || m.v !== 1 || !Array.isArray(m.packs)) return []
  const seen = new Set()
  const out = []
  for (const e of m.packs) {
    if (entryProblem(e, appVersion) || seen.has(e.id)) continue
    seen.add(e.id)
    out.push(e)
  }
  return out
}
export const packSize = (e) => Number(e.size) || (e.files || []).reduce((a, f) => a + (Number(f.size) || 0), 0)
// 받을지 — 이미 같은 해시로 받아 두었으면 받지 않는다 · 큰 묶음은 와이파이가 아니면 사람에게 묻는다('ask')
export function downloadPlan(entries, installed, { wifi = true } = {}) {
  return entries.map((e) => {
    const have = installed && installed[e.id]
    if (have && have.sha256 === e.sha256) return { id: e.id, act: 'keep' }
    if (!wifi && packSize(e) > BIG) return { id: e.id, act: 'ask', size: packSize(e) }
    return { id: e.id, act: 'get', size: packSize(e) }
  })
}

// 받은 묶음(pack.json) 검사 — 데이터 꼴만 받는다(함수 · HTML 없음). 맞으면 null
const str = (x, n = 60) => typeof x === 'string' && x.length > 0 && x.length <= n && !/[<>]/.test(x)
const NAME = /^[a-z0-9_]{1,40}$/
export function packProblem(p, entry) {
  if (!p || typeof p !== 'object' || p.v !== 1) return '꼴'
  if (p.id !== entry.id) return 'id 다름'
  const s = p.scenario
  if (!s || s.id !== entry.id || !str(s.name, 40)) return '시나리오'
  if (!Array.isArray(s.menu) || !s.menu.length || !s.menu.every((d) => NAME.test(d) && p.dishes && p.dishes[d])) return '메뉴'
  if (!Array.isArray(s.hero) || !s.hero.every((h) => NAME.test(h))) return '대표 사진'
  if (!NAME.test(String(s.board || ''))) return '배경'
  if (!s.songs || typeof s.songs !== 'object') return '곡'
  for (const [lv, song] of Object.entries(s.songs)) if (!['easy', 'normal', 'hard', 'vhard'].includes(lv) || !NAME.test(song)) return `곡 ${lv}`
  for (const [k, d] of Object.entries(p.dishes || {})) {
    if (!NAME.test(k) || !d || !str(d.name, 20) || !Array.isArray(d.foods) || !Array.isArray(d.tiers) || d.tiers.length !== 4 || !d.tiers.every((t) => str(t, 40))) return `요리 ${k}`
  }
  if (!p.charts || typeof p.charts !== 'object') return '채보'
  for (const [k, c] of Object.entries(p.charts)) {
    if (!new RegExp(`^${entry.id}[enhx]2?$`).test(k)) return `채보 이름 ${k}`
    if (!c || typeof c !== 'object' || !Array.isArray(c.notes) || !c.notes.length || typeof c.song !== 'string') return `채보 ${k}`
    if (!/^\/beat\/music\/[a-z0-9_]{1,40}\.mp3$/.test(c.song)) return `채보 곡 ${k}`
    // 4줄(11/28): 줄이 붙은 채보는 lanes 4 · 노트마다 줄 0~3. 줄 없는 옛 채보는 앱(웹 원본 four.js toFour)이 열 때 붙인다
    if (c.lanes !== undefined && !(c.lanes === 4 && c.notes.every((n) => n && Number.isInteger(n.z) && n.z >= 0 && n.z < 4))) return `채보 줄 ${k}`
  }
  return null
}

// 앱 안 주소 ↔ 묶음 파일 — '/beat/music/c4e.mp3' → 'music/c4e.mp3'
export function packPathOf(url) {
  const m = /^\/beat\/((?:music\/[a-z0-9_]{1,40}\.mp3)|(?:img\/[a-z0-9_]{1,40}\.webp))(?:\?.*)?$/.exec(String(url || ''))
  return m ? m[1] : null
}

// 웹 원본에 끼울 것 — 받아 둔 묶음 중 열린 것은 온전한 시나리오로, 아직 안 열렸거나 못 받은 목록 줄은 이름 자리만(곡 없음 = 웹 원본이 '다음 시나리오' 잠김 줄로)
//   installed: { id: { sha256, openAt, title, pack } }, entries: 목록 줄(없으면 받아 둔 것만으로)
export function injectPlan(installed, entries = [], now = Date.now()) {
  const out = { scenarios: [], dishes: {}, charts: {}, released: {}, locked: [] }
  const ids = []
  for (const e of entries) if (!ids.includes(e.id)) ids.push(e.id)
  for (const id of Object.keys(installed || {})) if (!ids.includes(id)) ids.push(id)
  ids.sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10))
  for (const id of ids) {
    const have = installed && installed[id]
    const e = entries.find((x) => x.id === id)
    const openAt = (e && e.openAt) || (have && have.openAt)
    if (have && have.pack && isOpen(openAt, now)) {
      const p = have.pack
      out.scenarios.push({ ...p.scenario })
      Object.assign(out.dishes, p.dishes)
      Object.assign(out.charts, p.charts)
      out.released[id] = Object.keys(p.scenario.songs)
    } else {
      const title = (e && e.title) || (have && have.title) || {}
      out.scenarios.push({ id, name: title.ko || '다음 시나리오', menu: [], hero: [], board: 'board', dishes: {}, songs: {}, songName: {} })
      out.locked.push({ id, openAt: openAt || null })
    }
  }
  return out
}
