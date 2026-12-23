const { chromium } = require("playwright-core")
const assert = require("node:assert/strict")
const fs = require("node:fs")
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 800 },
    })
    page.setDefaultTimeout(6000)
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.route("http://localhost:8911/**", (r) => {
      const path = new URL(r.request().url()).pathname
      if (path === "/")
        return r.fulfill({
          contentType: "text/html",
          body: '<iframe width="1170" height="760" src="/index.html"></iframe>',
        })
      if (path.endsWith("/latest/index.js"))
        return r.fulfill({
          contentType: "text/javascript",
          body: `
  let calls=0
  export const AnnaAppRuntime={connect:async()=>({
   storage:{get:async()=>({value:JSON.parse(localStorage.draft||'null')}),set:async({value})=>localStorage.draft=JSON.stringify(value)},
   llm:{complete:async(req)=>{
    if(req.messages[0].content.type!=='text')throw Error()
    const n=++calls===1?4:1
    return {content:{text:calls===3?'bad':JSON.stringify({slides:Array.from({length:n},(_,i)=>({layout:['hero','list','steps','focus'][i],title:'测试'+n+i,points:['第一步','第二步','第三步'],notes:'这是演讲稿'}))})}}
   }}
  })}`,
        })
      return r.fulfill({ path: "bundle" + path })
    })
    await page.goto("http://localhost:8911/")
    const f = page.frameLocator("iframe"),
      el = (id) => f.locator("#" + id),
      click = (id) => el(id).click()
    await f.getByText("● Anna 已连接").waitFor()
    await click("example")
    await el("count").selectOption("4")
    await click("generate")
    assert.equal(await el("title").inputValue(), "测试40")
    await click("next")
    await click("rewrite")
    assert.equal(await el("title").inputValue(), "测试10")
    await click("rewrite")
    assert.equal(await el("title").inputValue(), "测试10")
    await click("undo")
    assert.equal(await el("title").inputValue(), "测试41")
    await click("add")
    await el("title").fill("产品复盘")
    await click("left")
    assert.equal(await el("page").innerText(), "2 / 5")
    await click("remove")
    await el("theme").selectOption("2")
    await click("play")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Escape")
    await f.getByText("草稿已保存").waitFor()
    await page.reload()
    await el("edit").waitFor()
    assert.equal(await el("theme").inputValue(), "2")
    const done = page.waitForEvent("download")
    await click("download")
    await click("fileLink")
    const file = await done
    assert.ok(fs.statSync(await file.path()).size > 10000)
    if (process.env.OUTPUT) await file.saveAs(process.env.OUTPUT)
    assert.deepEqual(errors, [])
    console.log(
      "PASS: mock generation, rewrite, malformed response, undo, insert, move, delete, theme, playback, persistence, export",
    )
  } finally {
    await browser.close()
  }
})()
