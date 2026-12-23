const fs = require("fs")
fs.copyFileSync(
  "node_modules/pptxgenjs/dist/pptxgen.bundle.js",
  "bundle/vendor.js",
)
fs.copyFileSync("node_modules/pptxgenjs/LICENSE", "bundle/vendor-license.txt")
fs.copyFileSync(
  "node_modules/jszip/LICENSE.markdown",
  "bundle/vendor-jszip.txt",
)
for (const [src, out] of Object.entries({
  "pdfjs-dist/build/pdf.min.mjs": "pdf.js",
  "pdfjs-dist/build/pdf.worker.min.mjs": "worker.js",
  "pdfjs-dist/LICENSE": "pdf-license.txt",
  "jszip/dist/jszip.min.js": "zip.js",
}))
  fs.copyFileSync("node_modules/" + src, "bundle/vendor-" + out)
