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
