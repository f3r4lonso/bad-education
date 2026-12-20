import { readFileSync, writeFileSync } from "node:fs";
function exportRows(name, file, parse) {
  const rows = readFileSync(`docs/${file}.md`, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.startsWith("| ") && !l.startsWith("| ID "));
  const data = {};
  for (const row of rows) {
    const [id, ...fields] = row
      .slice(1, -1)
      .split("|")
      .map((x) => x.trim());
    if (data[id] || fields.some((x) => !x)) throw Error(row);
    data[id] = parse(fields);
  }
  writeFileSync(
    `${name.toLowerCase()}.js`,
    `// Generated from docs/${file}.md by tools/export.mjs\nglobalThis.${name} = ${JSON.stringify(data, null, 2)};\n`,
  );
}
exportRows("Story", "script", (fields) => {
  const es = fields.pop(),
    en = fields.pop();
  return { voice: fields[0] || "", en, es };
});
const question = ([en, es, a, b, c, d, key, why, exp]) => ({
  en,
  es,
  options: [a, b, c, d],
  key: "ABCD".indexOf(key),
  why: { en: why, es: exp },
});
exportRows("LegacyQuestions", "questions", question);
exportRows("Questions", "questions-age10", question);
