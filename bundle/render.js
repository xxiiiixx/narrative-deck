// A shared 960 x 540 point canvas keeps the preview and PowerPoint aligned.
const palettes = [
  ["FFFFFF", "172556", "3555ED", "FFBD52", "E7ECFF"],
  ["F2F8EF", "0C3635", "007269", "E8C959", "D3EAE0"],
  ["FFF3E5", "461B31", "9A284E", "F6A566", "F8DBCD"],
]
const pad = (n) => String(n).padStart(2, "0")
function size(text, w, h, base) {
  const weight = (s) =>
    Array.from(s).reduce((a, c) => a + (/[ -~]/.test(c) ? 0.61 : 1.04), 0)
  while (
    base > 10 &&
    text
      .split("\n")
      .reduce((sum, s) => sum + Math.ceil((weight(s) * base) / (w * 0.91)), 0) *
      base *
      1.35 >
      h
  )
    base--
  return base
}
export function dataset(body) {
  const rows = body
    .split("\n")
    .filter((l) => l.trim())
    .map((l) =>
      l
        .trim()
        .match(
          /^(.{1,36}?)\s*[：:]\s*(\d{1,10}(?:\.\d{1,4})?)\s*([^\d\s]{0,6})$/u,
        ),
    )
  if (rows.length < 2 || rows.some((r) => !r || r[3] !== rows[0][3]))
    return null
  return rows.map(([, key, value, unit]) => ({
    key,
    value: Number(value),
    display: value + unit,
  }))
}
function scene(slide, index, total, theme) {
  const [paper, ink, brand, accent, tint] = palettes[theme]
  const { title, body, layout } = slide,
    dark = layout === "focus",
    fg = dark ? paper : ink
  const shapes = []
  const box = (x, y, w, h, color, type = "rect") =>
    shapes.push({ type, x, y, w, h, color })
  const label = (text, x, y, w, h, font, color = fg, bold = false) =>
    shapes.push({ text, x, y, w, h, font: size(text, w, h, font), color, bold })
  const lines = body.split("\n").filter(Boolean)
  box(0, 0, 960, 540, dark ? ink : paper)
  box(46, 39, 14, 14, dark ? accent : brand)
  label("N A R R A T I V E    /    D E C K", 72, 32, 370, 27, 12, fg, true)
  label(pad(index + 1) + "   /   " + pad(total), 830, 32, 100, 27, 14, fg, true)
  if (layout === "hero") {
    box(582, 82, 334, 412, brand)
    if (slide.art === "custom" && slide.shapes?.length) {
      for (const [type, x, y, w, h, color] of slide.shapes) {
        box(
          582 + x * 3.34,
          82 + y * 3.34,
          w * 3.34,
          h * 3.34,
          [paper, ink, brand, accent, tint][color],
          type === 1 ? "ellipse" : "rect",
        )
      }
    } else if (slide.art === "city") {
      box(752, 111, 130, 130, accent, "ellipse")
      ;[138, 207, 279, 165, 213].forEach((h, i) => {
        const x = 602 + i * 60
        box(x, 468 - h, 52, h, ink)
        for (let y = 485 - h; y < 450; y += 23)
          for (let j = 0; j < 3; j++)
            if ((j + i + Math.round(y / 23)) % 3)
              box(x + 8 + j * 14, y, 7, 9, paper)
      })
    } else if (slide.art === "book") {
      box(663, 122, 172, 172, accent, "ellipse")
      box(612, 236, 274, 176, ink)
      for (let i = 0; i < 2; i++) {
        const x = 624 + i * 129
        box(x, 223, 121, 175, paper)
        for (let j = 0; j < 6; j++)
          box(x + 14, 250 + j * 19, j === 5 ? 54 : 93, 4, brand)
      }
      box(837, 223, 18, 73, accent)
    } else if (slide.art === "growth") {
      for (let i = 0; i < 4; i++) {
        box(610 + i * 74, 395 - i * 70, 54, 68 + i * 70, paper)
        box(610 + i * 74, 324 - i * 70, 54, 54, accent, "ellipse")
      }
    } else {
      box(626, 125, 246, 246, accent, "ellipse")
      for (let j = 0; j < 10; j++) {
        const d = j * 12
        box(582 + d, 300 + d, 334 - d, 9, paper)
      }
    }
    label(title, 46, 114, 504, 189, 58, ink, true)
    label(body, 48, 318, 490, 145, 23, brand)
  } else if (dark) {
    box(48, 105, 66, 9, accent)
    label(title, 46, 135, 866, 136, 48, fg, true)
    label(body, 48, 290, 830, 185, 27, paper)
  } else if (layout === "chart" && dataset(body)) {
    label(title, 46, 74, 866, 100, 38, ink, true)
    const rows = dataset(body),
      max = Math.max(...rows.map((r) => r.value)) || 1
    for (let j = 0; j <= 5; j++) {
      const x = 235 + 110 * j
      box(x, 195, 1, 260, tint)
      label(String(+((max * j) / 5).toFixed(5)), x - 6, 460, 100, 28, 14, ink)
    }
    rows.forEach(({ key, value, display }, j) => {
      const y =
        (rows.length === 2 ? 221 : 198) + j * (rows.length === 2 ? 131 : 92)
      label(key, 46, y, 170, 64, 23, ink, true)
      const width = (value / max) * 550
      if (value)
        box(
          235,
          y + 11,
          width,
          42,
          [brand, ink, ["90A7FC", "4A9E8D", "D5748B"][theme]][
            (j + 3 - rows.length + 2) % 3
          ],
        )
      label(display, 248 + width, y, 135, 64, 22, ink, true)
    })
  } else if (layout === "compare" && lines.length === 2) {
    label(title, 46, 74, 866, 100, 38, ink, true)
    lines.forEach((line, i) => {
      const x = 46 + i * 443,
        fg = i ? paper : ink
      const [head, ...rest] = line.split(/[：:]/)
      box(x, 192, 424, 294, i ? brand : tint)
      label(
        rest.length ? head : i ? "B" : "A",
        x + 25,
        207,
        374,
        75,
        32,
        fg,
        true,
      )
      box(x + 25, 291, 48, 5, i ? accent : brand)
      label(rest.length ? rest.join("：") : head, x + 25, 309, 374, 155, 24, fg)
    })
  } else if (layout === "timeline" || layout === "flow") {
    label(title, 46, 74, 866, 100, 38, ink, true)
    const w = 868 / Math.max(lines.length, 1)
    box(46, 252, 868, 4, brand)
    lines.forEach((line, i) => {
      const x = 46 + i * w
      const [head, ...rest] = line.split(/[：:]/)
      label(
        rest.length ? head : pad(i + 1),
        x,
        175,
        w - 30,
        61,
        24,
        brand,
        true,
      )
      box(x, 241, 26, 26, i === lines.length - 1 ? accent : brand, "ellipse")
      if (layout === "flow" && i < lines.length - 1) {
        box(x + w - 55, 228, 42, 52, paper)
        label("→", x + w - 54, 224, 42, 55, 33, brand, true)
      }
      label(
        rest.length ? rest.join("：") : head,
        x,
        283,
        w - 24,
        173,
        23,
        ink,
        true,
      )
    })
  } else if (layout === "steps") {
    label(title, 46, 75, 866, 106, 39, ink, true)
    const width = (868 - 14 * (lines.length - 1)) / Math.max(1, lines.length)
    lines.forEach((line, j) => {
      const x = 46 + j * (width + 14)
      box(x, 208, width, 278, j === 0 ? brand : tint)
      label(
        pad(j + 1),
        x + 20,
        225,
        width - 40,
        66,
        42,
        j === 0 ? paper : brand,
        true,
      )
      box(x + 22, 307, 34, 5, j === 0 ? accent : brand)
      label(line, x + 20, 329, width - 40, 133, 22, j === 0 ? paper : ink, true)
    })
  } else {
    box(46, 97, 286, 390, brand)
    label(title, 69, 120, 239, 290, 35, paper, true)
    box(72, 432, 38, 38, accent, "ellipse")
    const height = 390 / Math.max(1, lines.length)
    lines.forEach((line, j) => {
      const y = 97 + j * height
      box(368, y, 545, 2, brand)
      label(pad(j + 1), 368, y + 4, 53, height - 8, 19, brand, true)
      label(line, 426, y + 4, 484, height - 8, 23, ink)
    })
  }
  return shapes
}
export function paint(el, ...args) {
  el.replaceChildren()
  for (const { type, x, y, w, h, color, text, font, bold } of scene(...args)) {
    const d = document.createElement("div")
    Object.assign(d.style, {
      left: x / 9.6 + "%",
      top: y / 5.4 + "%",
      width: w / 9.6 + "%",
      height: h / 5.4 + "%",
    })
    if (type) {
      d.style.background = "#" + color
      if (type === "ellipse") d.style.borderRadius = "50%"
    } else {
      d.textContent = text
      Object.assign(d.style, {
        fontSize: font / 9.6 + "cqw",
        color: "#" + color,
        fontWeight: bold ? "700" : "400",
      })
    }
    el.append(d)
  }
}
export async function buildFile(deck, theme) {
  const ppt = new PptxGenJS()
  ppt.layout = "LAYOUT_WIDE"
  ppt.title = deck[0].title
  ppt.author = "Narrative Deck"
  deck.forEach((slide, index) => {
    const page = ppt.addSlide()
    for (const { type, x, y, w, h, color, text, font, bold } of scene(
      slide,
      index,
      deck.length,
      theme,
    )) {
      const rect = { x: x / 72, y: y / 72, w: w / 72, h: h / 72 }
      if (type)
        page.addShape(type, {
          ...rect,
          fill: { color },
          line: { transparency: 100 },
        })
      else
        page.addText(text, {
          ...rect,
          fontFace: "Microsoft YaHei",
          fontSize: font,
          bold,
          color,
          margin: 0,
          paraSpaceAfter: 0,
          valign: "middle",
          fit: "shrink",
          wrap: true,
        })
    }
    page.addNotes(slide.notes)
  })
  const blob = await ppt.write({ outputType: "blob", compression: true })
  return {
    blob,
    fileName: (ppt.title.replace(/[\\/:*?"<>|]/g, "_") || "叙页") + ".pptx",
  }
}
