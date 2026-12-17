import assert from "node:assert/strict";
import test from "node:test";
import {
  DARK_TOKENS,
  LIGHT_TOKENS,
  getThemeTokens,
} from "../src/services/theme-tokens.ts";

const HEX = /^#[0-9A-Fa-f]{6}$/;

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("light and dark token sets both define every colour as a hex value", () => {
  for (const tokens of [LIGHT_TOKENS, DARK_TOKENS]) {
    for (const [key, value] of Object.entries(tokens)) {
      if (/^(bg|surface|surfaceAlt|ink|inkMuted|inkOnPhoto|muted|accent|accentHover|accentSoft|onAccent|accentGold|border|night|success|successSoft|warning|warningSoft|danger|dangerSoft)$/.test(key)) {
        const ok = key.endsWith("Soft") ? /^rgba\(\d+, \d+, \d+, [0-9.]+\)$/.test(value) || HEX.test(value) : HEX.test(value);
        assert.ok(ok, `${tokens.mode}.${key} must be #RRGGBB (or rgba for translucent *Soft tints), got ${value}`);
      }
    }
  }
});

test("body text meets WCAG AA 4.5:1 on background and surface in both modes", () => {
  for (const tokens of [LIGHT_TOKENS, DARK_TOKENS]) {
    for (const bg of [tokens.bg, tokens.surface]) {
      assert.ok(contrast(tokens.ink, bg) >= 4.5, `${tokens.mode} ink on ${bg} is ${contrast(tokens.ink, bg).toFixed(2)}`);
      assert.ok(contrast(tokens.inkMuted, bg) >= 4.5, `${tokens.mode} inkMuted on ${bg} is ${contrast(tokens.inkMuted, bg).toFixed(2)}`);
    }
  }
});

test("getThemeTokens returns the matching set and defaults to light", () => {
  assert.equal(getThemeTokens("dark"), DARK_TOKENS);
  assert.equal(getThemeTokens("light"), LIGHT_TOKENS);
  assert.equal(getThemeTokens(), LIGHT_TOKENS);
  assert.equal(DARK_TOKENS.mode, "dark");
  assert.equal(LIGHT_TOKENS.mode, "light");
});
