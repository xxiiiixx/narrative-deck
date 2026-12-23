const { chromium } = require("playwright-core")
const fs = require("fs"),
  zip = require("jszip"),
  assert = require("assert/strict")
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1380, height: 860 } })
    const errors = []
    p.on("pageerror", (e) => {
      console.log(e.message)
      errors.push(e.message)
    })
    p.setDefaultTimeout(3000)
    await p.goto(
      require("url").pathToFileURL(process.argv[2] || "Narrative-Deck-1.2.html")
        .href,
    )
    if (process.env.SHOTS) await p.screenshot({ path: "../desktop.png" })
    const click = (s) => p.locator(s).click()
    assert.equal(await p.locator(".problem").count(), 1)
    await click(".fix")
    assert.equal(await p.locator(".problem").count(), 0)
    assert.ok(await p.locator("#confirm").isVisible())
    await click("#undo")
    assert.equal(await p.locator(".problem").count(), 1)
    await click("#redo")
    await click("#locate")
    assert.equal(
      await p
        .locator("#notes")
        .evaluate((t) => t.value.slice(t.selectionStart, t.selectionEnd)),
      "45 人",
    )
    await p.fill("#notes", "到场人数分别为 25 人、40 人和 50 人。")
    await click("#confirm")
    await click("#outline")
    await p.locator("#list input").nth(1).fill("前三周到场人数翻倍")
    await click("#arrange")
    await click("#play")
    await p.keyboard.press("ArrowRight")
    await p.keyboard.press("Escape")
    await click("#prev")
    await click("#download")
    const event = p.waitForEvent("download")
    await click("a.download")
    const file = await event
    const doc = await zip.loadAsync(fs.readFileSync(await file.path()), {
      checkCRC32: true,
    })
    const slide = await doc.file("ppt/slides/slide2.xml").async("string")
    assert.ok(
      slide.includes("40 人") &&
        !slide.includes("45 人") &&
        slide.includes("前三周到场人数翻倍"),
    )
    assert.ok(
      (
        await doc.file("ppt/notesSlides/notesSlide2.xml").async("string")
      ).includes("40 人"),
    )
    await click("#close")
    await click("#source")
    await p.fill(
      "#raw",
      "首周到场25人，次周到场40人，次周到场42人，第三周到场50人。",
    )
    await click("#sync")
    assert.equal(await p.locator(".problem").count(), 1)
    assert.equal(await p.locator(".fix").count(), 0)
    await click("#reset")
    await click("#edit")
    await p.locator("#inspector select").first().selectOption("册")
    await click("#apply")
    assert.ok((await p.locator("#stage").textContent()).includes("列表"))
    await click("#reset")
    for (const w of [1180, 900, 390, 350]) {
      await p.setViewportSize({ width: w, height: 780 })
      if (process.env.SHOTS && w === 390)
        await p.screenshot({ path: "../mobile.png", fullPage: true })
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + w,
      )
    }
    assert.deepEqual(errors, [])
    console.log("PASS")
  } finally {
    await browser.close()
  }
})()
