const $ = (id) => document.getElementById(id)
const paths = {
  reset: "M3 4v6h6M3 10a9 9 0 1 1 1 7",
  play: "M6 4l13 8-13 8Z",
  down: "M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4",
  undo: "M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12",
  redo: "M15 4l6 6-6 6m5-6H10a6 6 0 0 0 0 12",
  outline: "M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13",
  doc: "M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4",
  note: "M4 3h16v14l-4 4H4ZM8 8h8m-8 4h6m1 9v-5h5",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  edit: "M4 16 16 4l4 4L8 20H4ZM13 7l4 4",
  check: "M10 4a7 7 0 1 0 .01 0M15 16l6 6M7 11l2 2 4-4",
  x: "M5 5l14 14M19 5 5 19",
  yes: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6",
  alert: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v6m0 3v.2",
}
const icon = (k) =>
  '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>'
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => e.insertAdjacentHTML("afterbegin", icon(e.dataset.icon)))
const initial = {
  source:
    "社区图书馆夜读试点。首周到场 25 人，次周到场 40 人，第三周到场 50 人。第三周借阅 25 册。座位需求尚未调查。",
  theme: 0,
  deck: [
    {
      id: 0,
      title: "夜读试点月报",
      sub: "社区图书馆 · 运营团队汇报",
      notes: "今天介绍前三周的到场情况，并讨论是否延长试点。",
    },
    {
      id: 1,
      title: "夜读到场人数持续增长",
      rows: ["首周", "次周", "第三周"].map((label, i) => ({
        label,
        n: [25, 45, 50][i],
        unit: "人",
      })),
      notes:
        "前三周到场人数分别为 25 人、45 人和 50 人。第三周的到场人数是首周的两倍。",
    },
    {
      id: 2,
      title: "还需要了解哪些读者需求？",
      sub: "第三周共借阅 25 册图书",
      notes: "到场和借阅是不同的指标。座位需求还有待调查。",
    },
    {
      id: 3,
      title: "是否延长试点？",
      sub: "讨论开放安排与下一轮调查计划",
      notes: "请团队讨论是否延长试点，并确定谁来收集读者反馈。",
    },
  ],
}
let state = structuredClone(initial),
  index = 1,
  tab = "check",
  past = [],
  future = [],
  url
const page = () => state.deck[index],
  chart = () => state.deck.find((p) => p.id === 1)
const escapeText = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
function match(r) {
  if (!state.source.trim()) return { label: "尚未对照材料", items: [] }
  const items = state.source
    .split(/[，,。；;！\n]/)
    .map((t) => t.trim())
    .filter((t) => t.startsWith(r.label) && /到场/.test(t))
  const parts =
    items.length === 1 &&
    items[0].match(/到场(?:人数)?\s*[：:]?\s*(\d{1,5})\s*(人|册|次)$/)
  const ok = parts && +parts[1] === r.n && parts[2] === r.unit
  return {
    ok,
    label: ok ? "原文匹配" : items.length ? "待核对" : "未找到依据",
    items,
    fix: !ok && parts ? { n: +parts[1], unit: parts[2] } : null,
  }
}
const count = () => chart().rows.filter((r) => !match(r).ok).length
function snapshot() {
  return { state: structuredClone(state), index }
}
function mark() {
  past.push(snapshot())
  if (past.length > 30) past.shift()
  future = []
}
function change(fn) {
  mark()
  fn()
  render()
}
function travel(from, to) {
  if (!from.length) return
  to.push(snapshot())
  ;({ state, index } = from.pop())
  render()
}
$("undo").onclick = () => travel(past, future)
$("redo").onclick = () => travel(future, past)
function go(i) {
  index = Math.min(3, Math.max(0, i))
  tab = page().id === 1 ? "check" : "edit"
  render()
}
function render() {
  const slide = page(),
    n = count()
  const nav = document.querySelector("nav")
  nav.replaceChildren()
  state.deck.forEach((p, i) => {
    const b = document.createElement("button")
    b.innerHTML = "<span>0" + (i + 1) + '</span><span class="thumb"></span>'
    b.ariaLabel = "第 " + (i + 1) + " 页 " + p.title
    b.setAttribute("aria-current", String(index === i))
    draw(b.lastChild, p, i, state.theme)
    b.onclick = () => go(i)
    nav.append(b)
  })
  draw($("stage"), slide, index, state.theme)
  if (!$("viewer").hidden) draw($("screen"), slide, index, state.theme)
  $("number").textContent = $("counter").textContent =
    "0" + (index + 1) + "　/　04"
  $("prev").disabled = $("back").disabled = index === 0
  $("next").disabled = $("forward").disabled = index === 3
  $("undo").disabled = !past.length
  $("redo").disabled = !future.length
  $("notes").value = slide.notes
  $("confirm").hidden = !slide.review
  locateOld()
  $("color").querySelector("span").textContent = themes[state.theme][0]
  $("color").querySelector("i").style.background = themes[state.theme][1]
  $("badge").textContent = n || ""
  for (const t of ["edit", "check"]) $(t).classList.toggle("active", tab === t)
  tab === "check" ? inspect() : edit()
}
function inspect() {
  const panel = $("inspector"),
    rows = chart().rows,
    n = count()
  panel.innerHTML =
    '<div class="row"><h3>到场人数</h3><div class="fill"></div><small>' +
    (3 - n) +
    ' / 3 项匹配</small></div><div class="meter">' +
    rows
      .map((r) => '<span class="' + (match(r).ok ? "" : "bad") + '"></span>')
      .join("") +
    "</div>"
  rows.forEach((r, i) => {
    const m = match(r),
      card = document.createElement("div")
    card.className = "record" + (m.ok ? "" : " problem")
    card.innerHTML =
      '<div class="row">' +
      r.label +
      "<b>" +
      r.n +
      " " +
      r.unit +
      "</b><small>" +
      icon(m.ok ? "yes" : "alert") +
      m.label +
      "</small></div>"
    for (const t of m.items.slice(0, 3)) {
      const p = document.createElement("p")
      p.textContent = "原文　" + t
      card.append(p)
    }
    if (m.items.length > 1)
      card.insertAdjacentHTML(
        "beforeend",
        "<p>存在多条记录，请查看原始材料。</p>",
      )
    if (!m.items.length)
      card.insertAdjacentHTML(
        "beforeend",
        "<p>请打开原始材料，检查周次与到场记录。</p>",
      )
    if (m.fix) {
      const b = document.createElement("button")
      b.className = "fix"
      b.textContent = "采用原文的 " + m.fix.n + " " + m.fix.unit
      b.onclick = () =>
        change(() => {
          chart().old = r.n + " " + r.unit
          Object.assign(chart().rows[i], m.fix)
          chart().review = true
        })
      card.append(b)
    }
    panel.append(card)
  })
  panel.insertAdjacentHTML(
    "beforeend",
    '<button class="wide" id="see">' +
      icon("doc") +
      "查看完整原文</button><p>仅比对原文中的周次、数值和单位。匹配结果不代表事实已经验证。</p>",
  )
  $("see").onclick = source
}
function edit() {
  const p = page(),
    panel = $("inspector")
  panel.innerHTML =
    "<h3>编辑第 " +
    (index + 1) +
    ' 页</h3><label>页面标题<input id="title" maxlength="26" value="' +
    escapeText(p.title) +
    '"></label>'
  if (p.rows) {
    p.rows.forEach((r, i) =>
      panel.insertAdjacentHTML(
        "beforeend",
        "<label>" +
          r.label +
          '<div class="row"><input aria-label="' +
          r.label +
          '数值" type="number" min="0" max="99999" required value="' +
          r.n +
          '"><select aria-label="' +
          r.label +
          '单位">' +
          ["人", "册", "次"]
            .map(
              (u) =>
                "<option " +
                (u === r.unit ? "selected" : "") +
                ">" +
                u +
                "</option>",
            )
            .join("") +
          "</select></div></label>",
      ),
    )
    panel.insertAdjacentHTML(
      "beforeend",
      "<p>到场图仅支持人数，其他单位将显示为列表。</p>",
    )
  } else
    panel.insertAdjacentHTML(
      "beforeend",
      '<label>正文<input id="sub" maxlength="32" value="' +
        escapeText(p.sub) +
        '"></label>',
    )
  panel.insertAdjacentHTML(
    "beforeend",
    '<button class="wide primary" id="apply">应用修改</button><p>应用后更新画布，原始材料保持不变。</p>',
  )
  $("apply").onclick = () => {
    const inputs = panel.querySelectorAll("input")
    for (const input of inputs) {
      input.required = true
      if (!input.reportValidity() || !input.value.trim()) return
    }
    change(() => {
      p.title = $("title").value.trim()
      p.review = true
      delete p.old
      if (p.rows) {
        p.rows.forEach((r, i) => {
          r.n = +inputs[i + 1].value
          r.unit = panel.querySelectorAll("select")[i].value
        })
        tab = "check"
      } else p.sub = $("sub").value
    })
  }
}
function modal(title, html) {
  $("modal").querySelector("h2").textContent = title
  $("content").innerHTML = html
  $("modal").showModal()
}
$("close").onclick = () => $("modal").close()
function source() {
  modal(
    "原始材料",
    '<p>此原型使用四页夜读月报。可替换核对材料，按「次周到场 40 人」格式填写。更换材料只更新核对结果。</p><textarea maxlength="6000" rows="7" aria-label="原文" id="raw"></textarea><input id="txt" hidden type="file" accept=".txt,.md"><div class="row"><button id="import">导入 TXT / MD</button><small id="fileState"></small></div><button class="primary wide" id="sync">更新核对结果</button>',
  )
  $("raw").value = state.source
  $("import").onclick = () => $("txt").click()
  $("txt").onchange = async () => {
    const f = $("txt").files[0]
    if (!f) return
    if (f.size > 24000) {
      $("fileState").textContent = "文件太大，请粘贴节选。"
      return
    }
    const raw = await f.text()
    $("raw").value = raw.slice(0, 6000)
    $("fileState").textContent =
      raw.length > 6000 ? "已截取前 6000 字" : "已读取材料"
  }
  $("sync").onclick = () => {
    change(() => {
      state.source = $("raw").value
      index = state.deck.indexOf(chart())
      tab = "check"
    })
    $("modal").close()
  }
}
$("source").onclick = source
$("outline").onclick = () => {
  const draft = structuredClone(state.deck)
  modal(
    "确认演示大纲",
    '<p>可修改四页标题或移动页面。确认后请复核改动页的讲稿。</p><div id="list"></div><button id="arrange" class="wide primary">确认排版</button>',
  )
  function list() {
    $("list").replaceChildren()
    draft.forEach((p, i) => {
      const row = document.createElement("div")
      row.className = "row"
      row.innerHTML =
        "<b>0" +
        (i + 1) +
        '</b><input required aria-label="第' +
        (i + 1) +
        '页标题" maxlength="26"><button aria-label="上移">↑</button><button aria-label="下移">↓</button>'
      const field = row.querySelector("input")
      field.value = p.title
      field.oninput = () => {
        p.title = field.value
        p.review = true
      }
      row.querySelectorAll("button").forEach((b, j) => {
        const k = i + (j ? 1 : -1)
        b.disabled = k < 0 || k > 3
        b.onclick = () => {
          ;[draft[i], draft[k]] = [draft[k], draft[i]]
          list()
        }
      })
      $("list").append(row)
    })
  }
  list()
  $("arrange").onclick = () => {
    for (const f of $("list").querySelectorAll("input")) {
      f.value = f.value.trim()
      if (!f.reportValidity()) return
    }
    const id = page().id
    change(() => {
      state.deck = draft
      index = draft.findIndex((p) => p.id === id)
    })
    $("modal").close()
  }
}
$("check").onclick = () => go(state.deck.indexOf(chart()))
$("edit").onclick = () => {
  tab = "edit"
  render()
}
$("notes").onfocus = () => {
  $("notes").fresh = true
}
$("notes").oninput = () => {
  if ($("notes").fresh) {
    mark()
    $("notes").fresh = false
    $("undo").disabled = false
    $("redo").disabled = true
  }
  page().notes = $("notes").value
  locateOld()
}
function locateOld() {
  const old = page().old
  const found =
    old &&
    page().review &&
    page().notes.match(new RegExp("(?<![0-9.])" + old.replace(" ", "\\s*")))
  $("locate").hidden = !found
  return found
}
$("locate").onclick = () => {
  const m = locateOld()
  if (m) {
    $("notes").focus()
    $("notes").setSelectionRange(m.index, m.index + m[0].length)
  }
}
$("confirm").onclick = () => change(() => (page().review = false))
$("color").onclick = () => change(() => (state.theme = (state.theme + 1) % 3))
$("reset").onclick = () =>
  change(() => {
    state = structuredClone(initial)
    index = 1
    tab = "check"
  })
$("prev").onclick = $("back").onclick = () => go(index - 1)
$("next").onclick = $("forward").onclick = () => go(index + 1)
$("play").onclick = () => {
  $("viewer").hidden = false
  render()
  $("exit").focus()
}
$("exit").onclick = () => {
  $("viewer").hidden = true
  $("play").focus()
}
document.addEventListener("keydown", (e) => {
  if ($("modal").open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  if (e.key === "Escape" && !$("viewer").hidden) $("exit").click()
  if (e.key === "ArrowRight") go(index + 1)
  if (e.key === "ArrowLeft") go(index - 1)
})
$("download").onclick = async () => {
  const warnings = [
    count() ? count() + " 项未匹配" : null,
    state.deck.some((p) => p.review) ? "讲稿待复核" : null,
  ].filter(Boolean)
  modal(
    "导出 PowerPoint",
    "<p>4 页 · 16∶9 · 可编辑图形与文字 · 含演讲者备注</p>" +
      (warnings.length
        ? '<p class="highlight">' +
          warnings.join("，") +
          "。可返回编辑或继续下载。</p>"
        : "") +
      '<div id="result">正在检查文件…</div><p>核对提示与原始材料不会写入文件。刷新原型将恢复示例。</p>',
  )
  const target = $("result")
  try {
    const blob = await exportDeck(state.deck, state.theme)
    if (url) URL.revokeObjectURL(url)
    url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.className = "download"
    a.href = url
    a.download = "夜读试点月报.pptx"
    a.textContent =
      "下载夜读试点月报.pptx · " + Math.ceil(blob.size / 1024) + " KB"
    target.replaceChildren(a)
  } catch {
    target.textContent = "文件校验失败，请检查内容后重试。"
  }
}
render()
