import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("..", import.meta.url).pathname;
const read = (file) => readFileSync(root + file, "utf8");

// The desktop shell's CSP blocks remote stylesheets and fonts, so everything has to ship with the app.
test("app stylesheets load nothing from another origin", () => {
  for (const file of globSync("src/**/*.css", { cwd: root })) {
    assert.doesNotMatch(read(file), /(?:@import|url\()\s*(?:url\()?['"]?(?:https?:)?\/\//, file);
  }
});

test("the display and body fonts are bundled with Vietnamese glyphs", () => {
  const faces = [...read("src/styles/fonts.css").matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]);
  for (const face of faces) {
    const file = face.match(/url\(['"]?(\/fonts\/[^'")]+)/)?.[1];
    assert.ok(file && existsSync(`${root}public${file}`), `missing font file: ${file}`);
  }
  for (const family of ["Lora", "Be Vietnam Pro"]) {
    assert.ok(faces.some((f) => f.includes(`'${family}'`) && f.includes("U+1EA0-1EF9")), family);
  }
});
