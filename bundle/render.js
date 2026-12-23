// A shared 960 x 540 point canvas keeps the preview and PowerPoint aligned.
const palettes = [
  ["FAF8F0", "18214B", "3449D8", "FF7956", "E6E9FC"],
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
    box(626, 125, 246, 246, accent, "ellipse")
    for (let j = 0; j < 10; j++) {
      const d = j * 12
      box(582 + d, 300 + d, 334 - d, 9, paper)
    }
    label(title, 46, 114, 504, 189, 58, ink, true)
    label(body, 48, 318, 490, 145, 23, brand)
  } else if (dark) {
    box(48, 105, 66, 9, accent)
    label(title, 46, 135, 866, 136, 48, fg, true)
    label(body, 48, 290, 830, 185, 27, paper)
  } else if (layout === "steps") {
    label(title, 46, 75, 866, 106, 39, ink, true)
    const width = (868 - 14 * (lines.length - 1)) / lines.length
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
    const height = 390 / lines.length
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
