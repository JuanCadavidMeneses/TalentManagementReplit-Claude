/**
 * Shared helpers for print/export HTML templates.
 *
 * Print windows opened via `window.open('', '_blank')` create a fresh document
 * that does NOT inherit CSS variables from the parent page. Use
 * `getDesignTokensCSS()` to inject the app's design tokens (font-size-N,
 * font-weight-N, font-family, line-height-N, colors, spacing, etc.) into the
 * new document so `var(--…)` references in the template resolve.
 *
 * For containers that stay in the parent document (e.g. hidden divs used by
 * html2pdf), CSS variables are already inherited and you only need
 * `PRINT_TYPOGRAPHY_CSS` for the shared base/heading rules.
 */

let cachedTokens: string | null = null;

export function getDesignTokensCSS(): string {
  if (cachedTokens !== null) return cachedTokens;

  const rootStyles = getComputedStyle(document.documentElement);
  const seen = new Set<string>();
  const cssVars: string[] = [];

  for (let i = 0; i < document.styleSheets.length; i++) {
    try {
      const sheet = document.styleSheets[i];
      if (!sheet.cssRules) continue;
      for (let j = 0; j < sheet.cssRules.length; j++) {
        const rule = sheet.cssRules[j];
        if (rule instanceof CSSStyleRule && rule.selectorText === ':root') {
          const style = rule.style;
          for (let k = 0; k < style.length; k++) {
            const prop = style[k];
            if (!prop.startsWith('--') || seen.has(prop)) continue;
            const value = rootStyles.getPropertyValue(prop).trim();
            if (value) {
              seen.add(prop);
              cssVars.push(`  ${prop}: ${value};`);
            }
          }
        }
      }
    } catch {
      // Cross-origin stylesheet — skip silently.
    }
  }

  cachedTokens = `:root {\n${cssVars.join('\n')}\n}`;
  return cachedTokens;
}

/**
 * Base typography + layout rules for printable documents, expressed in
 * design-system tokens. Pair with `getDesignTokensCSS()` when injecting into
 * a freshly opened print window.
 */
export const PRINT_TYPOGRAPHY_CSS = `
  body {
    font-family: var(--font-family);
    font-size: var(--font-size-5);
    font-weight: var(--font-weight-regular);
    line-height: var(--line-height-default);
    color: var(--text-neutral-main);
  }
  h1, h2, h3, h4, h5, h6 { font-family: var(--font-family); }
`;
