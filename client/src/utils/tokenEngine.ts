import { TokenDef, TokenValue, TokenType } from '../types/offerLetter';

export function formatTokenValue(
  value: string | number | undefined,
  type: TokenType,
  format: string | undefined,
  locale: string
): string {
  if (value === undefined || value === null || value === '') {
    return '';
  }

  switch (type) {
    case 'currency':
      const numValue = typeof value === 'string' ? parseFloat(value) : value;
      if (isNaN(numValue)) return String(value);
      
      try {
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: format || 'USD',
        }).format(numValue);
      } catch {
        return `${format || 'USD'} ${numValue.toLocaleString()}`;
      }

    case 'date':
      const dateValue = typeof value === 'string' ? value : String(value);
      return dateValue;

    case 'multiline':
      return String(value).replace(/\n/g, '<br>');

    case 'text':
    default:
      return String(value);
  }
}

export function replaceTokens(
  html: string,
  tokenValues: TokenValue,
  tokenDefs: TokenDef[],
  locale: string
): string {
  let result = html;

  const tokenDefMap = new Map(tokenDefs.map(t => [t.key, t]));

  Object.keys(tokenValues).forEach(key => {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regexCurly = new RegExp(`\\{\\{${escapedKey}\\}\\}`, 'g');
    const regexSquare = new RegExp(`\\[\\[${escapedKey}\\]\\]`, 'g');
    const value = tokenValues[key];
    const tokenDef = tokenDefMap.get(key);
    
    if (tokenDef) {
      const formattedValue = formatTokenValue(value, tokenDef.type, tokenDef.format, locale);
      result = result.replace(regexCurly, formattedValue);
      result = result.replace(regexSquare, formattedValue);
    } else {
      result = result.replace(regexCurly, String(value || ''));
      result = result.replace(regexSquare, String(value || ''));
    }
  });

  result = result.replace(/\{\{[A-Z0-9_]+\}\}/g, '');
  result = result.replace(/\[\[[A-Z0-9_]+\]\]/g, '');

  return result;
}

export function processConditionalBlocks(html: string, tokenValues: TokenValue): string {
  const ifRegex = /<!--\s*IF:\s*([A-Z0-9_]+)\s*-->([\s\S]*?)<!--\s*ENDIF\s*-->/gi;
  
  return html.replace(ifRegex, (match, tokenKey, content) => {
    const value = tokenValues[tokenKey];
    
    if (value && value !== '' && value !== '0' && value !== 0) {
      return content;
    }
    
    return '';
  });
}

export function validateTokens(html: string, tokenDefs: TokenDef[]): {
  unknownTokens: string[];
  missingRequired: string[];
  usedTokens: string[];
} {
  const tokenRegexCurly = /\{\{([A-Z0-9_]+)\}\}/g;
  const tokenRegexSquare = /\[\[([A-Z0-9_]+)\]\]/g;
  const foundTokens = new Set<string>();
  
  let match;
  while ((match = tokenRegexCurly.exec(html)) !== null) {
    foundTokens.add(match[1]);
  }
  while ((match = tokenRegexSquare.exec(html)) !== null) {
    foundTokens.add(match[1]);
  }

  const knownTokenKeys = new Set(tokenDefs.map(t => t.key));
  const unknownTokens = Array.from(foundTokens).filter(t => !knownTokenKeys.has(t));
  
  const usedTokens = Array.from(foundTokens).filter(t => knownTokenKeys.has(t));
  
  const missingRequired = tokenDefs
    .filter(t => t.required && !foundTokens.has(t.key))
    .map(t => t.key);

  return {
    unknownTokens,
    missingRequired,
    usedTokens,
  };
}

export function stripTokenHighlighting(html: string): string {
  let result = html;
  result = result.replace(
    /<span[^>]*class="v4-token"[^>]*data-token-key="([^"]*)"[^>]*>[^<]*<\/span>/gi,
    (match, tokenKey) => `{{${tokenKey}}}`
  );
  result = result.replace(
    /<span[^>]*class="hr-token"[^>]*data-token="([^"]*)"[^>]*>[^<]*<\/span>/gi,
    (match, tokenKey) => `[[${tokenKey}]]`
  );
  return result;
}

export function extractTokensFromHTML(html: string): string[] {
  const tokenRegexCurly = /\{\{([A-Z0-9_]+)\}\}/g;
  const tokenRegexSquare = /\[\[([A-Z0-9_]+)\]\]/g;
  const tokens = new Set<string>();
  
  let match;
  while ((match = tokenRegexCurly.exec(html)) !== null) {
    tokens.add(match[1]);
  }
  while ((match = tokenRegexSquare.exec(html)) !== null) {
    tokens.add(match[1]);
  }
  
  return Array.from(tokens);
}
