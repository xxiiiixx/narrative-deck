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
  let calls=Number(localStorage.calls||0)
  export const AnnaAppRuntime={connect:async()=>({
   storage:{get:async({key})=>({value:JSON.parse(localStorage[key]||'null')}),set:async({key,value})=>localStorage[key]=JSON.stringify(value)},
   llm:{complete:async(req)=>{
    if(req.messages[0].content.type!=='text')throw Error();localStorage.calls=String(Number(localStorage.calls||0)+1)
    if(req.messages[0].content.text.startsWith('Draw a minimalist'))return {content:{text:JSON.stringify({shapes:[[0,5,5,90,90,0],[1,30,30,40,40,3],[0,20,75,60,10,1]]})}};const n=++calls===1?4:1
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
    if (process.env.SHOTS) await page.screenshot({ path: "../start.png" })
    const zip = new (require("jszip"))()
    zip.file(
      "word/document.xml",
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>测试文档</w:t></w:r></w:p></w:document>',
    )
    const src = await browser.newPage()
    await src.setContent("<p>PDF material</p>")
    for (const [name, buffer, word] of [
      [
        "test.docx",
        await zip.generateAsync({ type: "nodebuffer" }),
        "测试文档",
      ],
      ["test.pdf", await src.pdf({}), "PDF material"],
    ]) {
      await el("file").setInputFiles({
        name,
        mimeType: "application/octet-stream",
        buffer,
      })
      await el("fileInfo")
        .filter({ hasText: /已导入|失败/ })
        .waitFor()
      assert.ok(
        (await el("topic").inputValue()).includes(word),
        name + " " + (await el("fileInfo").innerText()),
      )
    }
    await src.close()
    await click("next")
    await click("open")
    await el("body").fill("首周：25人\n次周：45人\n第三周：50人")
    await el("notes").fill("次周到场 45 人")
    await click("checking")
    assert.equal(await f.locator("#checks .problem").count(), 1)
    if (process.env.SHOTS) await page.screenshot({ path: "../review12.png" })
    await f.locator("#checks .fix").click()
    assert.equal(await f.locator("#checks .problem").count(), 0)
    await click("locate")
    assert.equal(
      await el("notes").evaluate((t) =>
        t.value.slice(t.selectionStart, t.selectionEnd),
      ),
      "45 人",
    )
    await click("undo")
    assert.equal(await f.locator("#checks .problem").count(), 1)
    await click("redo")
    await click("confirm")
    await click("editing")
    await el("title").fill("复核提醒回归")
    assert.ok(await el("confirm").isVisible())
    await click("outline")
    await f
      .getByText("核对条形图数据", { exact: true })
      .filter({ visible: true })
      .click()
    await f.locator("#pages .excerpt").first().click()
    assert.ok((await el("raw").inputValue()).includes("首周到场"))
    await click("dismiss")
    await click("cancelPlan")
    await f.getByText("草稿已保存").waitFor()
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await el("example").waitFor()
    await click("example")
    await el("count").selectOption("4")
    await click("generate")
    await el("plan").waitFor()
    if (process.env.SHOTS) await page.screenshot({ path: "../plan.png" })
    await click("later")
    await page.waitForFunction(() => localStorage["pending-outline-v1"])
    assert.ok(
      !(await page.evaluate(() =>
        JSON.stringify(localStorage).includes("第三周借阅"),
      )),
    )
    await page.reload()
    await click("pending")
    assert.equal(await page.evaluate(() => localStorage.calls), "1")
    await click("apply")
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
    await click("projects")
    await f.getByRole("button", { name: "复制", exact: true }).click()
    assert.equal(await f.locator(".project").count(), 2)
    await f.locator(".project").last().click()
    await el("layout").selectOption("chart")
    await el("body").fill("一月：25人\n二月：50人\n三月：80人")
    assert.equal(await el("slide").getByText("80人").count(), 1)
    if (process.env.SHOTS) await page.screenshot({ path: "../edit.png" })
    await click("checking")
    assert.equal(await f.getByText("尚未对照材料", { exact: true }).count(), 3)
    await click("editing")
    await click("outline")
    await f.locator("#pages article").first().getByLabel("下移").click()
    await click("apply")
    assert.equal(await el("title").inputValue(), "测试41")
    const done = page.waitForEvent("download")
    await click("download")
    await click("fileLink")
    const file = await done
    assert.ok(fs.statSync(await file.path()).size > 10000)
    if (process.env.OUTPUT) await file.saveAs(process.env.OUTPUT)
    const out = await require("jszip").loadAsync(
      fs.readFileSync(await file.path()),
    )
    const xml = await out.file("ppt/slides/slide3.xml").async("string")
    assert.ok(xml.includes("80人") && xml.includes("<p:sp>"))
    for (let i = 1; i <= 4; i++)
      assert.ok(
        (
          await out
            .file("ppt/notesSlides/notesSlide" + i + ".xml")
            .async("string")
        ).includes("这是演讲稿"),
      )
    await f.getByText("返回编辑").click()
    for (const layout of [
      "flow",
      "timeline",
      "compare",
      "chart",
      "focus",
      "steps",
      "list",
      "hero",
    ]) {
      await el("layout").selectOption(layout)
      await el("body").fill("试点：10人\n扩大：20人")
      assert.ok((await el("slide").innerText()).includes("20人"))
    }
    await click("illustrate")
    assert.equal(await el("art").inputValue(), "custom")
    await page.locator("iframe").evaluate((e) => (e.width = "375"))
    assert.ok(
      await f.locator("body").evaluate((e) => e.scrollWidth <= e.clientWidth),
    )
    assert.deepEqual(errors, [])
    console.log(
      "PASS: N1, S1, outline source, undo/redo, PDF/DOCX, projects, charts, XML, notes, mobile, mock generation, rewrite, malformed response, undo, insert, move, delete, theme, playback, persistence, export",
    )
  } finally {
    await browser.close()
  }
})()
