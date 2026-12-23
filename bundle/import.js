export async function readMaterial(file) {
  if (file.size > 12 * 1024 * 1024) throw Error("文件超过 12 MB，请先拆分。")
  if (/\.docx$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file)
    const doc = zip.file("word/document.xml")
    if (!doc || doc._data.uncompressedSize > 12000000)
      throw Error("文档过大或格式不正确。")
    const xml = new DOMParser().parseFromString(
      await doc.async("string"),
      "application/xml",
    )
    return Array.from(xml.getElementsByTagNameNS("*", "p"), (p) =>
      Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
        "",
      ),
    ).join("\n")
  }
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("./vendor-pdf.js")
    // Load the local worker module up front for Anna hosts with restrictive worker policies.
    globalThis.pdfjsWorker = await import("./vendor-worker.js")
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "./vendor-worker.js",
      import.meta.url,
    ).href
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
      disableFontFace: true,
    })
    try {
      const doc = await task.promise
      let text = ""
      for (let i = 1; i <= doc.numPages && text.length < 6001; i++) {
        const page = await doc.getPage(i)
        text +=
          (await page.getTextContent()).items
            .map((t) => (t.str || "") + (t.hasEOL ? "\n" : " "))
            .join("") + "\n"
        page.cleanup()
      }
      return text
    } finally {
      await task.destroy()
    }
  }
  if (!/\.(txt|md)$/i.test(file.name))
    throw Error("请使用 PDF、DOCX、TXT 或 MD 文件。")
  return file.text()
}
