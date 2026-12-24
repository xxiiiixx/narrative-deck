import assert from "node:assert/strict"
import { compare, oldMention, updateRow } from "./bundle/verify.js"
const source =
  "首周到场 25 人，次周到场 40 人，第三周到场 50 人。第三周借阅 25 册。"
const body = "首周：25人\n次周：40人\n第三周：50 人"
assert.ok(compare(body, source).every((r) => r.ok))
for (const [line, material] of [
  ["首周：25册", source],
  ["次周：50人", source],
  ["次周：40人", source + "次周到场42人"],
  ["座位：30人", source],
  ["合计：115人", source],
  ["首周：25人", ""],
  ["Q1：20万", "Q10：20万"],
  ["一月：1", "一月：1,200人"],
  ["五月：25人", "五月：25万人"],
]) {
  const [r] = compare(line, material)
  assert.ok(!r.ok, line)
  if (line !== "次周：50人") assert.ok(!r.fix, line)
}
const page = {
  body: "首周：25人\n次周：45人\n第三周：50人",
  notes: "145 人和 45 人",
}
updateRow(page, compare(page.body, source)[1])
assert.ok(page.body.includes("次周：40人") && page.review)
assert.equal(page.notes.slice(...oldMention(page)), "45 人")
assert.ok(compare("增长：2.5%", "增长：2.5%")[0].ok)
console.log(
  "PASS: D1–D5, numeric boundaries, units, duplicate records, note selection",
)
