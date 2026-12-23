// Coordinates in points. The preview and the exported file use the same shapes.
const themes = [
  ["群青", "#3555ed", "#172556", "#e7ecff", "#91a7fc"],
  ["松绿", "#068269", "#103f38", "#dcf4eb", "#80cdb0"],
  ["紫藤", "#794bce", "#322459", "#f0e9ff", "#b999ed"],
]
function scene(page, index, theme) {
  const [, blue, navy, light, mid] = themes[theme],
    white = "#ffffff",
    gold = "#ffce63",
    gray = "#606b85"
  const items = []
  function box(x, y, w, h, color, kind = "rect") {
    items.push({ x, y, w, h, color, kind })
  }
  function circle(x, y, r, c) {
    box(x - r, y - r, r * 2, r * 2, c, "ellipse")
  }
  function text(value, x, y, w, size, color, bold = false) {
    const weight = Array.from(value).reduce(
      (n, t) => n + (/[ -~]/.test(t) ? 0.6 : 1.03),
      0,
    )
    const font = Math.min(size, w / Math.max(1, weight))
    items.push({
      kind: "text",
      value,
      x,
      y: y - size * 0.94,
      w,
      h: size * 1.22,
      font,
      color,
      bold,
    })
  }
  const dark = page.id === 0 || page.id === 3,
    fg = dark ? white : navy
  box(0, 0, 960, 540, dark ? navy : white)
  function book(x, y, k) {
    const rect = (a, b, c, d, col) =>
      box(x + a * k, y + b * k, c * k, d * k, col)
    const orb = (a, b, r, col) => circle(x + a * k, y + b * k, r * k, col)
    orb(150, 122, 118, blue)
    orb(173, 90, 56, gold)
    orb(193, 71, 51, blue)
    for (const [a, b] of [
      [91, 92],
      [228, 135],
      [255, 68],
      [115, 39],
      [63, 130],
    ]) {
      rect(a - 1, b - 7, 2, 14, white)
      rect(a - 7, b - 1, 14, 2, white)
    }
    for (let j = 0; j < 3; j++) {
      const a = [32, 9, 20][j],
        b = 165 + 39 * j,
        c = [mid, gold, blue][j]
      rect(a, b, 255, 37, c)
      orb(a, b + 18.5, 18.5, c)
      rect(a + 12, b + 6, 243, 25, white)
      orb(a + 12, b + 18.5, 12.5, white)
      rect(a + 20, b + 13, 228, 2, light)
      rect(a + 20, b + 20, 228, 2, light)
    }
    rect(195, 175, 18, 52, gold)
  }
  box(53, 38, 7, 19, dark ? gold : blue)
  box(63, 33, 7, 24, dark ? mid : navy)
  text(
    "社区图书馆    /    夜读试点",
    84,
    54,
    510,
    16,
    dark ? light : gray,
    true,
  )
  text(
    "0" + (index + 1) + "   /   04",
    832,
    54,
    90,
    16,
    dark ? light : gray,
    true,
  )
  if (dark) {
    book(578, 115, 1.12)
    text(page.id ? "NEXT STEPS" : "NIGHT READING", 55, 185, 400, 18, gold, true)
    text(page.title, 53, 267, 500, 54, white, true)
    text(page.sub, 55, 331, 490, 23, light)
    box(55, 402, 66, 5, gold)
  } else if (page.id === 1) {
    text(page.title, 51, 135, 835, 41, navy, true)
    text("每周到场人数", 54, 181, 400, 20, gray)
    const valid = page.rows.every((r) => r.unit === "人")
    const max = Math.max(...page.rows.map((r) => r.n), 1)
    if (valid) {
      for (let j = 0; j <= 5; j++) {
        const x = 187 + j * 122
        box(x, 221, 1, 218, "#e2e7f0")
        text(String(+((max * j) / 5).toFixed(1)), x - 4, 465, 75, 15, gray)
      }
    }
    page.rows.forEach(({ label, n, unit }, j) => {
      const y = 231 + j * 78,
        w = (610 * n) / max
      text(label, 55, y + 32, 115, 21, navy, true)
      if (valid && w > 0) box(187, y, w, 45, [mid, blue, navy][j])
      text(n + " " + unit, valid ? 206 + w : 190, y + 32, 110, 24, navy, true)
    })
    if (!valid) text("单位不同，已切换为列表", 53, 466, 500, 17, gray)
    box(54, 484, 850, 1, "#e2e7f0")
    text("资料来源    /    夜读试点记录", 54, 514, 500, 15, gray)
  } else {
    text(page.title, 53, 148, 850, 43, navy, true)
    ;[
      ["01", "图书借阅", page.sub],
      ["02", "座位需求", "尚未调查，需补充读者反馈"],
    ].forEach(([n, h, t], i) => {
      const x = 54 + i * 433
      box(x, 202, 416, 267, i ? light : blue)
      text(n, x + 28, 265, 200, 35, i ? blue : white, true)
      text(h, x + 28, 349, 360, 31, i ? navy : white, true)
      text(t, x + 28, 411, 360, 21, i ? navy : white)
    })
  }
  return items
}
function draw(el, page, i, theme) {
  const ns = "http://www.w3.org/2000/svg"
  function node(tag, attrs) {
    const e = document.createElementNS(ns, tag)
    for (const k in attrs) e.setAttribute(k, attrs[k])
    return e
  }
  const svg = node("svg", {
    viewBox: "0 0 960 540",
    width: "100%",
    height: "100%",
    role: "img",
    "aria-label": page.title,
  })
  for (const { kind, x, y, w, h, color, font, bold, value } of scene(
    page,
    i,
    theme,
  )) {
    const d =
      kind === "ellipse"
        ? node(kind, { cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2 })
        : kind === "rect"
          ? node(kind, { x, y, width: w, height: h })
          : node("text", {
              x,
              y: y + h * 0.53 + font * 0.34,
              "font-size": font,
              "font-weight": bold ? 700 : 400,
              "font-family": "Arial, Microsoft YaHei, sans-serif",
            })
    if (kind === "text") d.textContent = value
    d.setAttribute("fill", color)
    svg.append(d)
  }
  el.replaceChildren(svg)
}
async function exportDeck(deck, theme) {
  const ppt = new PptxGenJS()
  ppt.layout = "LAYOUT_WIDE"
  ppt.author = "叙页"
  ppt.title = "夜读试点月报"
  deck.forEach((page, i) => {
    const slide = ppt.addSlide()
    for (const { kind, x, y, w, h, color, font, bold, value } of scene(
      page,
      i,
      theme,
    )) {
      const rect = { x: x / 72, y: y / 72, w: w / 72, h: h / 72 },
        hex = color.slice(1)
      if (kind === "text")
        slide.addText(value, {
          ...rect,
          fontFace: "Microsoft YaHei",
          fontSize: font,
          bold,
          color: hex,
          margin: 0,
          valign: "middle",
          fit: "shrink",
          wrap: false,
        })
      else
        slide.addShape(kind, {
          ...rect,
          fill: { color: hex },
          line: { transparency: 100 },
        })
    }
    slide.addNotes(page.notes)
  })
  const blob = await ppt.write({ outputType: "blob", compression: true })
  const archive = await JSZip.loadAsync(blob, { checkCRC32: true })
  for (let i = 1; i <= deck.length; i++)
    for (const path of ["slides/slide", "notesSlides/notesSlide"]) {
      const xml = await archive.file("ppt/" + path + i + ".xml").async("string")
      if (
        new DOMParser()
          .parseFromString(xml, "application/xml")
          .querySelector("parsererror")
      )
        throw Error()
    }
  return blob
}
