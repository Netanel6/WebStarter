// Checks WCAG 2.2 contrast for every text and background pair the design system uses,
// in both the light and the dark theme. Run: npm run contrast.
// Exits with status 1 if any pair is below its minimum ratio.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Each pair names two semantic tokens from tokens.css, the minimum ratio, and where it is used.
// 4.5:1 for text (WCAG 1.4.3), 3:1 for non-text UI such as focus rings (WCAG 1.4.11).
export const PAIRS = [
  { fg: 'text', bg: 'background', min: 4.5, use: 'Body text on page' },
  {
    fg: 'text',
    bg: 'surface',
    min: 4.5,
    use: 'Body text on cards and surfaces',
  },
  {
    fg: 'text',
    bg: 'muted-surface',
    min: 4.5,
    use: 'Body text on muted surfaces',
  },
  { fg: 'muted', bg: 'background', min: 4.5, use: 'Secondary text on page' },
  { fg: 'muted', bg: 'surface', min: 4.5, use: 'Secondary text on surfaces' },
  {
    fg: 'muted',
    bg: 'muted-surface',
    min: 4.5,
    use: 'Secondary text on muted surfaces',
  },
  {
    fg: 'accent',
    bg: 'background',
    min: 4.5,
    use: 'Links and accent text on page',
  },
  {
    fg: 'accent',
    bg: 'surface',
    min: 4.5,
    use: 'Links and accent text on surfaces',
  },
  { fg: 'focus', bg: 'background', min: 3, use: 'Focus ring on page' },
  { fg: 'focus', bg: 'surface', min: 3, use: 'Focus ring on surfaces' },
  // --border is not checked: it measures 1.35:1 (light) and 1.51:1 (dark) on surfaces. Add it
  // here only after deciding whether borders alone identify controls (then it needs 3:1).
];

const DARK_BLOCK =
  /@media \(prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/;
const ROOT_BLOCK = /:root\s*\{([^}]*)\}/;

export function parseDeclarations(block) {
  const tokens = {};
  for (const match of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

// Returns { light, dark }. The dark theme inherits any token it does not redefine.
export function parseThemes(css) {
  const root = css.match(ROOT_BLOCK);
  if (!root) throw new Error('tokens.css has no :root block');
  const light = parseDeclarations(root[1]);
  const dark = css.match(DARK_BLOCK);
  return {
    light,
    dark: { ...light, ...(dark ? parseDeclarations(dark[1]) : {}) },
  };
}

export function luminance(hex) {
  const channels = [1, 3, 5].map((index) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (lighter + 0.05) / (darker + 0.05);
}

export function checkPairs(tokens, pairs = PAIRS) {
  return pairs.map((pair) => {
    const fg = tokens[pair.fg];
    const bg = tokens[pair.bg];
    if (!fg || !bg) {
      throw new Error(
        `Missing token for "${pair.use}": ${pair.fg} / ${pair.bg}`,
      );
    }
    const ratio = contrastRatio(fg, bg);
    return { ...pair, fgHex: fg, bgHex: bg, ratio, ok: ratio >= pair.min };
  });
}

function main() {
  const tokensPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    '../src/core/designsystem/tokens.css',
  );
  const themes = parseThemes(readFileSync(tokensPath, 'utf8'));
  let failed = 0;
  let total = 0;
  for (const [name, tokens] of Object.entries(themes)) {
    for (const result of checkPairs(tokens)) {
      total += 1;
      if (!result.ok) failed += 1;
      const mark = result.ok ? 'PASS' : 'FAIL';
      console.log(
        `${mark}  ${name.padEnd(5)} ${result.ratio.toFixed(2).padStart(5)}:1 (min ${result.min})  ${result.fg} on ${result.bg}  - ${result.use}`,
      );
    }
  }
  if (failed > 0) {
    console.error(`${failed} of ${total} pairs below minimum.`);
    process.exit(1);
  }
  console.log(`All ${total} pairs meet WCAG AA in both themes.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
