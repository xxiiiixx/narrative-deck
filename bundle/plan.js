const $ = (id) => document.getElementById(id)
export function blank() {
  return {
    title: "新的一页",
    body: "在这里写下关键观点",
    notes: "",
    layout: "list",
    art: "sun",
  }
}
export function review(source, done) {
  const draft = structuredClone(source)
  const modal = $("plan"),
    pages = $("pages")
  function render() {
    pages.replaceChildren()
    draft.forEach((s, i) => {
      const article = document.createElement("article")
      article.innerHTML =
        '<div class="row"><strong></strong><input required aria-label="页标题" maxlength="48"><select aria-label="版式"></select><button aria-label="上移">↑</button><button aria-label="下移">↓</button><button aria-label="删除此页">×</button></div><textarea rows="3" aria-label="要点"></textarea><details><summary>演讲者备注</summary><textarea aria-label="讲稿" rows="3" maxlength="800"></textarea></details>'
      article.querySelector("strong").textContent = String(i + 1).padStart(
        2,
        "0",
      )
      const [title, layout, body, notes] = article.querySelectorAll(
        "input,select,textarea",
      )
      layout.innerHTML = $("layout").innerHTML
      for (const [control, key] of [
        [title, "title"],
        [layout, "layout"],
        [body, "body"],
        [notes, "notes"],
      ]) {
        control.value = s[key]
        control.oninput = () => {
          s[key] = control.value
          control.setCustomValidity("")
        }
      }
      const [up, down, remove] = article.querySelectorAll("button")
      up.disabled = !i
      down.disabled = i === draft.length - 1
      remove.disabled = draft.length === 1
      function move(d) {
        draft.splice(i, 1)
        if (d) draft.splice(i + d, 0, s)
        render()
        pages.children[i + d]?.scrollIntoView({ block: "nearest" })
      }
      up.onclick = () => move(-1)
      down.onclick = () => move(1)
      remove.onclick = () => move(0)
      pages.append(article)
    })
    $("append").disabled = draft.length >= 16
  }
  $("cancelPlan").onclick = () => modal.close()
  $("append").onclick = () => {
    draft.push(blank())
    render()
    pages.scrollTop = pages.scrollHeight
  }
  $("apply").onclick = () => {
    for (const [i, s] of draft.entries()) {
      const item = pages.children[i]
      const bad = !s.title.trim()
        ? item.querySelector("input")
        : !s.body.trim() ||
            s.body.split("\n").length > 3 ||
            s.body.split("\n").some((l) => l.length > 80)
          ? item.querySelector("textarea")
          : null
      if (bad) {
        bad.setCustomValidity(
          "请填写标题和要点，每页最多 3 条，每条最多 80 字。",
        )
        bad.reportValidity()
        return
      }
    }
    modal.close()
    done(draft)
  }
  render()
  modal.showModal()
  pages.scrollTop = 0
}
