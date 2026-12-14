// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  PAIRS,
  checkPairs,
  contrastRatio,
  parseThemes,
} from '../../scripts/check-contrast.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const tokensCss = readFileSync(
  path.join(here, '../../src/core/designsystem/tokens.css'),
  'utf8',
);

describe('contrastRatio', () => {
  it('gives 21:1 for black on white and 1:1 for identical colours', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5);
  });
});

describe('parseThemes', () => {
  it('reads the light theme and inherits unset tokens into the dark theme', () => {
    const themes = parseThemes(
      ':root { --text: #000000; --background: #ffffff; }\n' +
        '@media (prefers-color-scheme: dark) { :root { --background: #111111; } }',
    );
    expect(themes.light.background).toBe('#ffffff');
    expect(themes.dark).toEqual({ text: '#000000', background: '#111111' });
  });
});

describe('design tokens', () => {
  const themes = parseThemes(tokensCss);

  for (const name of ['light', 'dark']) {
    it(`every checked pair meets its WCAG minimum in the ${name} theme`, () => {
      const failing = checkPairs(themes[name]).filter((r) => !r.ok);
      expect(
        failing.map((r) => `${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)}`),
      ).toEqual([]);
    });
  }

  it('names only tokens that exist in both themes', () => {
    for (const pair of PAIRS) {
      for (const name of ['light', 'dark']) {
        expect(themes[name][pair.fg], `${name} ${pair.fg}`).toBeDefined();
        expect(themes[name][pair.bg], `${name} ${pair.bg}`).toBeDefined();
      }
    }
  });
});
