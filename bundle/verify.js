// Only consider bounded records. A number alone is never evidence for a row.
const tidy = (t) => t.normalize("NFKC").trim().replace(/\s+/g, " ")
const numberPattern = /^(\d{1,10}(?:\.\d{1,4})?)\s*([^\d\s,.:;]{0,6})$/u
function readValue(text) {
  const m = tidy(text).match(numberPattern)
  if (!m) return null
  return { value: m[1], unit: m[2], display: m[1] + m[2] }
}
export function compare(body, material) {
  const records = material
    .split(/[。；;！？\n]|[，,](?!\d)/)
    .map((t) => t.trim())
    .filter(Boolean)
  return body.split("\n").map((line, i) => {
    const parts = line.match(/^(.{1,36}?)\s*[:：]\s*(.+)$/u)
    const row = { line, i, ok: false, items: [], label: "请检查格式" }
    if (!parts) return row
    const key = tidy(parts[1]),
      v = readValue(parts[2])
    if (!v || !key) return row
    Object.assign(row, { key, ...v })
    if (!material.trim()) return { ...row, label: "尚未对照材料" }
    const candidates = []
    for (const raw of records) {
      const t = tidy(raw)
      if (!t.startsWith(key)) continue
      const tail = t.slice(key.length).trim()
      // Avoid matching "1" against "10", year prefixes or a different metric.
      if (
        /\d$/.test(key) &&
        /^\d/.test(tail) &&
        !t.slice(key.length).startsWith(" ")
      )
        continue
      const rest = tail.replace(
        /^(?:到场人数|到场|人数|销量|销售额|营收|共计|合计|总计)?\s*(?:为|是|达|共)?\s*:?\s*/u,
        "",
      )
      const parsed = readValue(rest)
      if (parsed) candidates.push({ raw, ...parsed })
      else if (/^(?:到场|人数|为|:|\d)/u.test(tail)) candidates.push({ raw })
    }
    row.items = candidates.map((c) => c.raw)
    if (!candidates.length) return { ...row, label: "未找到直接依据" }
    if (candidates.length !== 1) return { ...row, label: "多条记录" }
    const c = candidates[0]
    if (c.unit !== v.unit)
      return { ...row, label: c.unit === undefined ? "需人工核对" : "单位不符" }
    if (c.value === v.value) return { ...row, ok: true, label: "原文匹配" }
    return { ...row, label: "数值不同", fix: c.display }
  })
}
export function updateRow(page, row) {
  const lines = page.body.split("\n")
  if (!row.fix || lines[row.i] !== row.line) return
  lines[row.i] = row.key + "：" + row.fix
  page.body = lines.join("\n")
  page.review = true
  page.oldNumber = [row.value, row.unit]
}
export function oldMention(page) {
  if (!page.review || !page.oldNumber) return
  const [number, unit] = page.oldNumber
  if (typeof number !== "string" || typeof unit !== "string") return
  for (const m of page.notes.matchAll(/\d+(?:\.\d+)?/g)) {
    const rest = page.notes.slice(m.index + number.length)
    if (m[0] === number && rest.trimStart().startsWith(unit)) {
      return [
        m.index,
        m.index +
          number.length +
          (unit ? rest.length - rest.trimStart().length + unit.length : 0),
      ]
    }
  }
}
export function cards(root, body, material, apply, view) {
  const rows = compare(body, material),
    n = rows.filter((r) => r.ok).length
  root.replaceChildren()
  function add(parent, tag, cls, text) {
    const el = document.createElement(tag)
    el.className = cls
    el.textContent = text
    parent.append(el)
    return el
  }
  add(root, "strong", "", "原文匹配　" + n + " / " + rows.length + " 项")
  const meter = add(root, "div", "meter", "")
  rows.forEach((r) => add(meter, "span", r.ok ? "ok" : "", ""))
  for (const r of rows) {
    const item = add(root, "div", "record" + (r.ok ? "" : " problem"), "")
    const top = add(item, "div", "row", "")
    add(top, "strong", "", r.line || "空行")
    add(top, "small", "", r.label)
    for (const raw of r.items.slice(0, 3)) {
      const b = add(item, "button", "excerpt", "原文　" + raw)
      b.onclick = () => view(raw)
    }
    if (r.items.length > 3)
      add(
        item,
        "p",
        "",
        "另有 " + (r.items.length - 3) + " 条记录，请查看全文。",
      )
    if (r.fix)
      add(item, "button", "fix", "采用原文的 " + r.fix).onclick = () => apply(r)
  }
  add(
    root,
    "button",
    "wide",
    material ? "查看完整原文" : "添加核对材料",
  ).onclick = () => view("")
  add(
    root,
    "p",
    "",
    "只核对短记录的标签、数值和单位。原文匹配不代表事实正确，推算值请人工复核。",
  )
}
