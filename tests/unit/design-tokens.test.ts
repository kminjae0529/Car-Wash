import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/postcss';
import postcss, { type AtRule, type Declaration, type Rule } from 'postcss';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = process.cwd();
const TOKENS_CSS_PATH = path.resolve(REPO_ROOT, 'src/styles/tokens.css');
const GLOBALS_CSS_PATH = path.resolve(REPO_ROOT, 'src/app/globals.css');

const EXPECTED_ROOT_TOKENS: ReadonlyArray<readonly [string, string]> = [
  // Colors (14)
  ['--cw-color-bg', '#f8fafc'],
  ['--cw-color-surface', '#ffffff'],
  ['--cw-color-surface-subtle', '#f1f5f9'],
  ['--cw-color-text', '#020617'],
  ['--cw-color-text-muted', '#475569'],
  ['--cw-color-primary', '#0369a1'],
  ['--cw-color-primary-strong', '#075985'],
  ['--cw-color-border', '#e2e8f0'],
  ['--cw-color-success', '#059669'],
  ['--cw-color-success-soft', '#ecfdf5'],
  ['--cw-color-warning', '#b45309'],
  ['--cw-color-warning-soft', '#fffbeb'],
  ['--cw-color-danger', '#e11d48'],
  ['--cw-color-focus', '#0369a1'],
  // Typography (6)
  ['--cw-text-title-size', '20px'],
  ['--cw-text-title-line-height', '28px'],
  ['--cw-text-body-size', '14px'],
  ['--cw-text-body-line-height', '22px'],
  ['--cw-text-caption-size', '12px'],
  ['--cw-text-caption-line-height', '18px'],
  // Spacing (5 — named scale xs..xl)
  ['--cw-space-xs', '4px'],
  ['--cw-space-sm', '8px'],
  ['--cw-space-md', '12px'],
  ['--cw-space-lg', '16px'],
  ['--cw-space-xl', '24px'],
  // Radius (4)
  ['--cw-radius-sm', '6px'],
  ['--cw-radius-md', '12px'],
  ['--cw-radius-lg', '16px'],
  ['--cw-radius-pill', '999px'],
  // Shadow (2)
  ['--cw-shadow-card', '0 1px 2px 0 rgb(0 0 0 / 0.05)'],
  ['--cw-shadow-floating', '0 25px 50px -12px rgb(0 0 0 / 0.25)'],
  // Motion (2)
  ['--cw-motion-fast', '120ms'],
  ['--cw-motion-base', '240ms'],
  // Touch Target (1)
  ['--cw-touch-min', '44px'],
];

const EXPECTED_THEME_INLINE_TOKENS: ReadonlyArray<readonly [string, string]> = [
  ['--color-cw-bg', 'var(--cw-color-bg)'],
  ['--color-cw-surface', 'var(--cw-color-surface)'],
  ['--color-cw-surface-subtle', 'var(--cw-color-surface-subtle)'],
  ['--color-cw-text', 'var(--cw-color-text)'],
  ['--color-cw-text-muted', 'var(--cw-color-text-muted)'],
  ['--color-cw-primary', 'var(--cw-color-primary)'],
  ['--color-cw-primary-strong', 'var(--cw-color-primary-strong)'],
  ['--color-cw-border', 'var(--cw-color-border)'],
  ['--color-cw-success', 'var(--cw-color-success)'],
  ['--color-cw-success-soft', 'var(--cw-color-success-soft)'],
  ['--color-cw-warning', 'var(--cw-color-warning)'],
  ['--color-cw-warning-soft', 'var(--cw-color-warning-soft)'],
  ['--color-cw-danger', 'var(--cw-color-danger)'],
  ['--color-cw-focus', 'var(--cw-color-focus)'],
  ['--text-cw-title', 'var(--cw-text-title-size)'],
  ['--text-cw-title--line-height', 'var(--cw-text-title-line-height)'],
  ['--text-cw-body', 'var(--cw-text-body-size)'],
  ['--text-cw-body--line-height', 'var(--cw-text-body-line-height)'],
  ['--text-cw-caption', 'var(--cw-text-caption-size)'],
  ['--text-cw-caption--line-height', 'var(--cw-text-caption-line-height)'],
  ['--spacing-cw-xs', 'var(--cw-space-xs)'],
  ['--spacing-cw-sm', 'var(--cw-space-sm)'],
  ['--spacing-cw-md', 'var(--cw-space-md)'],
  ['--spacing-cw-lg', 'var(--cw-space-lg)'],
  ['--spacing-cw-xl', 'var(--cw-space-xl)'],
  ['--radius-cw-sm', 'var(--cw-radius-sm)'],
  ['--radius-cw-md', 'var(--cw-radius-md)'],
  ['--radius-cw-lg', 'var(--cw-radius-lg)'],
  ['--radius-cw-pill', 'var(--cw-radius-pill)'],
  ['--shadow-cw-card', 'var(--cw-shadow-card)'],
  ['--shadow-cw-floating', 'var(--cw-shadow-floating)'],
];

const FORBIDDEN_BUILTIN_OVERRIDES = new Set([
  '--radius-sm',
  '--radius-md',
  '--radius-lg',
  '--radius-xl',
  '--radius-2xl',
  '--radius-full',
  '--text-xs',
  '--text-sm',
  '--text-base',
  '--text-lg',
  '--text-xl',
  '--shadow-xs',
  '--shadow-sm',
  '--shadow-md',
  '--shadow-2xl',
]);

function collectDeclarations(nodes: ReadonlyArray<Declaration>): Map<string, string> {
  const map = new Map<string, string>();
  for (const decl of nodes) {
    map.set(decl.prop, decl.value);
  }
  return map;
}

describe('design tokens (src/styles/tokens.css & src/app/globals.css)', () => {
  const tokensSource = fs.readFileSync(TOKENS_CSS_PATH, 'utf8');
  const tokensRoot = postcss.parse(tokensSource, { from: TOKENS_CSS_PATH });

  const rootRules: Rule[] = [];
  const themeInlineRules: AtRule[] = [];

  tokensRoot.walk((node) => {
    if (node.type === 'rule' && node.selector === ':root') {
      rootRules.push(node);
    } else if (node.type === 'atrule' && node.name === 'theme' && node.params === 'inline') {
      themeInlineRules.push(node);
    }
  });

  const rootDecls = collectDeclarations(
    rootRules.flatMap((rule) =>
      rule.nodes.filter((child): child is Declaration => child.type === 'decl')
    )
  );

  const themeDecls = collectDeclarations(
    themeInlineRules.flatMap((atRule) =>
      (atRule.nodes ?? []).filter((child): child is Declaration => child.type === 'decl')
    )
  );

  it('defines all required T-00b tokens in :root with exact values', () => {
    expect(rootRules.length).toBeGreaterThanOrEqual(1);
    expect(rootDecls.size).toBe(EXPECTED_ROOT_TOKENS.length);

    for (const [token, expectedValue] of EXPECTED_ROOT_TOKENS) {
      expect(rootDecls.get(token)).toBe(expectedValue);
    }
  });

  it('exposes only cw-prefixed variables in @theme inline without overriding built-in Tailwind tokens', () => {
    expect(themeInlineRules).toHaveLength(1);
    expect(themeDecls.size).toBe(EXPECTED_THEME_INLINE_TOKENS.length);

    for (const [key] of themeDecls) {
      expect(key).toMatch(/^--(?:color|text|spacing|radius|shadow)-cw-/);
      expect(FORBIDDEN_BUILTIN_OVERRIDES.has(key)).toBe(false);
      expect(key).not.toMatch(/^--color-(?:slate|sky|rose|emerald|amber|white|black)/);
    }

    for (const [themeKey, expectedRef] of EXPECTED_THEME_INLINE_TOKENS) {
      expect(themeDecls.get(themeKey)).toBe(expectedRef);
    }
  });

  it('imports tokens.css right after tailwindcss and unifies .skip-link:focus to var(--cw-color-focus)', () => {
    const globalsSource = fs.readFileSync(GLOBALS_CSS_PATH, 'utf8');
    const globalsAst = postcss.parse(globalsSource, { from: GLOBALS_CSS_PATH });

    const imports: string[] = [];
    const selectors: string[] = [];
    let skipLinkFocusOutline: string | undefined;

    globalsAst.walk((node) => {
      if (node.type === 'atrule' && node.name === 'import') {
        imports.push(node.params.replaceAll(/['"]/g, '').trim());
      } else if (node.type === 'rule') {
        selectors.push(node.selector);
        if (node.selector === '.skip-link:focus') {
          node.walkDecls('outline', (decl) => {
            skipLinkFocusOutline = decl.value;
          });
        }
      }
    });

    expect(imports.slice(0, 2)).toEqual(['tailwindcss', '../styles/tokens.css']);
    expect(globalsSource).toContain('color-scheme: light;');
    expect(selectors.some((sel) => sel.includes(':focus-visible'))).toBe(true);
    expect(selectors.some((sel) => sel.includes('.skip-link'))).toBe(true);
    expect(skipLinkFocusOutline).toBe('3px solid var(--cw-color-focus)');
  });

  it('compiles globals.css + tokens.css via @tailwindcss/postcss with 0 warnings and preserves :root --cw-* tokens', async () => {
    const globalsSource = fs.readFileSync(GLOBALS_CSS_PATH, 'utf8');
    const result = await postcss([tailwindcss({ base: REPO_ROOT })]).process(globalsSource, {
      from: GLOBALS_CSS_PATH,
    });

    expect(result.warnings()).toHaveLength(0);

    const compiledAst = postcss.parse(result.css);
    const compiledRootDecls = new Map<string, string>();
    const compiledAllDecls = new Map<string, string[]>();

    compiledAst.walkDecls((decl) => {
      const existing = compiledAllDecls.get(decl.prop) ?? [];
      existing.push(decl.value);
      compiledAllDecls.set(decl.prop, existing);

      const parent = decl.parent;
      if (parent && parent.type === 'rule' && parent.selector.includes(':root')) {
        compiledRootDecls.set(decl.prop, decl.value);
      }
    });

    for (const [token, expectedValue] of EXPECTED_ROOT_TOKENS) {
      expect(compiledRootDecls.get(token)).toBe(expectedValue);
    }

    // Built-in Tailwind tokens must not be overridden with our custom cw pixel values
    expect(compiledAllDecls.get('--radius-sm') ?? []).not.toContain('6px');
    expect(compiledAllDecls.get('--radius-md') ?? []).not.toContain('12px');
    expect(compiledAllDecls.get('--radius-lg') ?? []).not.toContain('16px');
    expect(compiledAllDecls.get('--text-sm') ?? []).not.toContain('14px');
  });
});
