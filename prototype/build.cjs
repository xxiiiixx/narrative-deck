const fs = require("node:fs"),
  path = require("node:path")
const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8")
const vendors =
  ["vendor-license.txt", "vendor-jszip.txt"]
    .map((f) => "/*" + read("../bundle/" + f).replaceAll("*/", "* /") + "*/")
    .join("\n") +
  "\n" +
  ["vendor.js", "vendor-zip.js"]
    .map((f) => read("../bundle/" + f))
    .join("\n;\n")
const html = read("index.html")
  .replace("/*STYLE*/", () => read("style.css"))
  .replace("/*VENDOR*/", () => vendors)
  .replace("/*APP*/", () => read("scene.js") + "\n" + read("app.js"))
fs.writeFileSync(process.argv[2] || "Narrative-Deck-1.2.html", html)
