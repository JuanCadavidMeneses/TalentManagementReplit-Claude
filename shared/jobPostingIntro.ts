export const INTRO_PARAGRAPH_EXTERNAL = `<p>At iQor, we believe in a better way to grow. As a global leader in customer experience solutions, we bring together people, technology, and AI-driven insights to create meaningful results for the world's most trusted brands. You'll gain in-demand skills, grow your career, and make a real impact, supported by a global team, innovative technology, and a culture that puts people first.</p>`;

export const INTRO_PARAGRAPH_INTERNAL = `<p>Way to go iQorian! We're excited you've decided to be considered for this new role and one step closer to advancing your career. Please read the information carefully. Should you have any questions please contact your local Recruiting manager.? Let's get started!</p>`;

// Footer paragraph (EEO statement) appended to the bottom of postings when
// the user enables the Header/Footer toggle in the editor.
export const EEO_FOOTER_PARAGRAPH = `<p>iQor is an equal opportunity employer. All qualified applicants will receive consideration for employment without regard to race, color, religion, sex, sexual orientation, gender identity, national origin, disability, or protected veteran status.</p>`;

// Legacy external intro shipped before the spec rewrite. Still recognized so
// older job postings retain "Header added" state when reopened.
const LEGACY_INTRO_PARAGRAPH_EXTERNAL = `<p>We're excited you've considered to be More with iQor. From Customer Interactions to Product Support, we'll help you reach, stretch and realize your potential. <strong>Grow More</strong> with your own customized career path. <strong>Learn More</strong> with award-winning training. <strong>Earn More</strong> with industry-leading compensation. And <strong>Care More</strong> in a culture that treats you like family and gives back to your community. A world of opportunity is waiting. Let's get started!</p>`;

const CANONICAL_INTROS: readonly string[] = [
  INTRO_PARAGRAPH_EXTERNAL,
  INTRO_PARAGRAPH_INTERNAL,
  LEGACY_INTRO_PARAGRAPH_EXTERNAL,
];

const CANONICAL_FOOTERS: readonly string[] = [
  EEO_FOOTER_PARAGRAPH,
];

export function getIntroParagraph(postingType: string | null | undefined): string {
  return postingType === 'Internal' ? INTRO_PARAGRAPH_INTERNAL : INTRO_PARAGRAPH_EXTERNAL;
}

export function getFooterParagraph(): string {
  return EEO_FOOTER_PARAGRAPH;
}

// Normalize an HTML fragment for tolerant comparison. The Froala editor can
// rewrite inline markup in subtly different ways than the canonical constants
// (extra whitespace, swapped attribute quotes, mixed case tag names) without
// changing the visible text. This collapses those cosmetic differences so the
// header / body splitter still recognizes the intro after a Froala round-trip.
function normalizeForCompare(html: string): string {
  return html
    .replace(/[\u00A0\s]+/g, ' ')
    .replace(/\s*<\s*/g, '<')
    .replace(/\s*>\s*/g, '>')
    .replace(/<([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g, (_match, tag: string, attrs: string) => {
      const normAttrs = attrs.replace(/"/g, "'").replace(/\s+/g, ' ').trim();
      return normAttrs ? `<${tag.toLowerCase()} ${normAttrs}>` : `<${tag.toLowerCase()}>`;
    })
    .replace(/<\/([a-zA-Z][a-zA-Z0-9]*)\s*>/g, (_match, tag: string) => `</${tag.toLowerCase()}>`)
    .trim();
}

// Returns the canonical intro string that the given paragraph matches (under
// tolerant comparison), or null if it doesn't match either canonical intro.
export function paragraphMatchesCanonicalIntro(paragraph: string | null | undefined): string | null {
  if (!paragraph) return null;
  const norm = normalizeForCompare(paragraph);
  for (const intro of CANONICAL_INTROS) {
    if (normalizeForCompare(intro) === norm) return intro;
  }
  return null;
}

// Returns the canonical footer string that the given paragraph matches (under
// tolerant comparison), or null if it doesn't match.
export function paragraphMatchesCanonicalFooter(paragraph: string | null | undefined): string | null {
  if (!paragraph) return null;
  const norm = normalizeForCompare(paragraph);
  for (const footer of CANONICAL_FOOTERS) {
    if (normalizeForCompare(footer) === norm) return footer;
  }
  return null;
}

export function extractLeadingParagraph(content: string | null | undefined): string {
  if (!content) return '';
  const match = content.match(/^\s*<p\b[^>]*>[\s\S]*?<\/p>/i);
  return match ? match[0] : '';
}

export function extractTrailingParagraph(content: string | null | undefined): string {
  if (!content) return '';
  const match = content.match(/<p\b[^>]*>[\s\S]*?<\/p>\s*$/i);
  return match ? match[0] : '';
}

// Returns the index in `content` immediately after the leading paragraph,
// preserving any leading whitespace that came before the <p>. Returns -1 when
// there is no leading paragraph.
function leadingParagraphEnd(content: string): number {
  const leading = extractLeadingParagraph(content);
  if (!leading) return -1;
  return content.indexOf(leading) + leading.length;
}

export function splitHeaderAndBody(
  content: string | null | undefined,
  knownHeader?: string | null,
): { header: string; body: string } {
  if (!content) return { header: '', body: '' };
  if (knownHeader && content.startsWith(knownHeader)) {
    return { header: knownHeader, body: content.slice(knownHeader.length) };
  }
  for (const intro of CANONICAL_INTROS) {
    if (content.startsWith(intro)) {
      return { header: intro, body: content.slice(intro.length) };
    }
  }
  // Tolerant fallback: the leading paragraph may have been normalized by
  // Froala so it no longer matches the canonical constants byte-for-byte.
  // Recognize it via normalized comparison and treat the actual leading
  // paragraph (as it sits in `content`) as the header.
  const leading = extractLeadingParagraph(content);
  if (leading) {
    if (paragraphMatchesCanonicalIntro(leading)) {
      const end = content.indexOf(leading) + leading.length;
      return { header: leading, body: content.slice(end) };
    }
    if (knownHeader && normalizeForCompare(leading) === normalizeForCompare(knownHeader)) {
      const end = content.indexOf(leading) + leading.length;
      return { header: leading, body: content.slice(end) };
    }
  }
  return { header: '', body: content };
}

// Splits `content` into header / body / footer where the header is a
// recognized leading intro paragraph (canonical, legacy, or the supplied
// `knownHeader`) and the footer is a recognized trailing EEO paragraph
// (canonical or the supplied `knownFooter`). Either may be empty.
export function splitHeaderBodyFooter(
  content: string | null | undefined,
  knownHeader?: string | null,
  knownFooter?: string | null,
): { header: string; body: string; footer: string } {
  const { header, body: afterHeader } = splitHeaderAndBody(content, knownHeader);
  if (!afterHeader) return { header, body: '', footer: '' };

  let footer = '';
  let body = afterHeader;
  if (knownFooter && body.endsWith(knownFooter)) {
    footer = knownFooter;
    body = body.slice(0, body.length - knownFooter.length);
  } else {
    let matched = false;
    for (const f of CANONICAL_FOOTERS) {
      if (body.endsWith(f)) {
        footer = f;
        body = body.slice(0, body.length - f.length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      const trailing = extractTrailingParagraph(body);
      if (trailing) {
        if (paragraphMatchesCanonicalFooter(trailing)) {
          footer = trailing;
          const idx = body.lastIndexOf(trailing);
          body = body.slice(0, idx);
        } else if (knownFooter && normalizeForCompare(trailing) === normalizeForCompare(knownFooter)) {
          footer = trailing;
          const idx = body.lastIndexOf(trailing);
          body = body.slice(0, idx);
        }
      }
    }
  }

  return { header, body, footer };
}

// Strip a single leading copy of `header` from `body` if present. Recognizes
// both the exact known header and either canonical intro, with tolerance for
// editor normalization. Used to defend against AI responses that already
// include the intro paragraph at the start of their body.
export function stripLeadingHeader(
  body: string | null | undefined,
  header?: string | null,
): string {
  if (!body) return body ?? '';
  const exactCandidates: string[] = [];
  if (header) exactCandidates.push(header);
  for (const intro of CANONICAL_INTROS) exactCandidates.push(intro);
  for (const candidate of exactCandidates) {
    if (body.startsWith(candidate)) {
      return body.slice(candidate.length);
    }
  }
  const leading = extractLeadingParagraph(body);
  if (leading) {
    const leadingNorm = normalizeForCompare(leading);
    for (const candidate of exactCandidates) {
      if (normalizeForCompare(candidate) === leadingNorm) {
        return body.slice(body.indexOf(leading) + leading.length);
      }
    }
  }
  return body;
}

// Strip a single trailing copy of `footer` from `body` if present.
export function stripTrailingFooter(
  body: string | null | undefined,
  footer?: string | null,
): string {
  if (!body) return body ?? '';
  const exactCandidates: string[] = [];
  if (footer) exactCandidates.push(footer);
  for (const f of CANONICAL_FOOTERS) exactCandidates.push(f);
  for (const candidate of exactCandidates) {
    if (body.endsWith(candidate)) {
      return body.slice(0, body.length - candidate.length);
    }
  }
  const trailing = extractTrailingParagraph(body);
  if (trailing) {
    const trailingNorm = normalizeForCompare(trailing);
    for (const candidate of exactCandidates) {
      if (normalizeForCompare(candidate) === trailingNorm) {
        return body.slice(0, body.lastIndexOf(trailing));
      }
    }
  }
  return body;
}

// Joins `header` and `body` so the final string contains the header exactly
// once at the start. If `body` already begins with a copy of the header (or a
// canonical intro), that copy is stripped before prepending so we never
// produce a duplicated intro at the top of the editor.
export function combineHeaderAndBody(
  header: string | null | undefined,
  body: string | null | undefined,
): string {
  const safeBody = body ?? '';
  if (!header) return safeBody;
  return `${header}${stripLeadingHeader(safeBody, header)}`;
}

// Joins `header`, `body`, and `footer` into a single string with deduplication
// so the result has the header exactly once at the start (when supplied) and
// the footer exactly once at the end (when supplied).
export function combineHeaderBodyFooter(
  header: string | null | undefined,
  body: string | null | undefined,
  footer: string | null | undefined,
): string {
  let result = body ?? '';
  result = stripLeadingHeader(result, header);
  result = stripTrailingFooter(result, footer);
  if (header) result = `${header}${result}`;
  if (footer) result = `${result}${footer}`;
  return result;
}

// If `content` begins with two consecutive paragraphs that are both intros
// (canonical intros, the same paragraph repeated, or a paragraph that matches
// the optional `knownHeader`), drop the duplicate copy and keep the first as
// the header. Repeats until no further leading-intro duplication is detected
// so a triple-prepended intro from older buggy data also collapses cleanly.
export function collapseDuplicateLeadingIntro(
  content: string | null | undefined,
  knownHeader?: string | null,
): string {
  if (!content) return content ?? '';
  let current = content;
  // Bound the loop for safety even though each iteration strictly shrinks it.
  for (let i = 0; i < 5; i += 1) {
    const leading = extractLeadingParagraph(current);
    if (!leading) return current;
    const afterLeadingIdx = leadingParagraphEnd(current);
    const rest = current.slice(afterLeadingIdx);
    const nextLeading = extractLeadingParagraph(rest);
    if (!nextLeading) return current;

    const leadingIsIntro =
      paragraphMatchesCanonicalIntro(leading) !== null ||
      (knownHeader != null && normalizeForCompare(leading) === normalizeForCompare(knownHeader));
    const nextIsIntro =
      paragraphMatchesCanonicalIntro(nextLeading) !== null ||
      (knownHeader != null && normalizeForCompare(nextLeading) === normalizeForCompare(knownHeader));
    const sameAsLeading = normalizeForCompare(leading) === normalizeForCompare(nextLeading);

    // Collapse only when both leading paragraphs look like intros, or when
    // the same paragraph is literally repeated. This avoids accidentally
    // eating an unrelated short paragraph that happens to follow the intro.
    if (!((leadingIsIntro && nextIsIntro) || sameAsLeading)) {
      return current;
    }

    const nextEndIdx = afterLeadingIdx + rest.indexOf(nextLeading) + nextLeading.length;
    // Drop the duplicate (the second copy) and keep the first paragraph as
    // the header so the user's leading intro choice is preserved.
    current = current.slice(0, afterLeadingIdx) + current.slice(nextEndIdx);
  }
  return current;
}
