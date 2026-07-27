import { describe, it, expect } from 'vitest';
import {
  INTRO_PARAGRAPH_EXTERNAL,
  INTRO_PARAGRAPH_INTERNAL,
  collapseDuplicateLeadingIntro,
  combineHeaderAndBody,
  paragraphMatchesCanonicalIntro,
  splitHeaderAndBody,
  stripLeadingHeader,
} from './jobPostingIntro';

const SECTIONS = `<h3 style="color:var(--navy-800);">Job Summary</h3><p>We are seeking a qualified Recruiter.</p>`;

describe('paragraphMatchesCanonicalIntro', () => {
  it('matches the canonical external intro exactly', () => {
    expect(paragraphMatchesCanonicalIntro(INTRO_PARAGRAPH_EXTERNAL)).toBe(
      INTRO_PARAGRAPH_EXTERNAL,
    );
  });

  it('matches the canonical intro after Froala-style normalization (whitespace + double quotes)', () => {
    // Simulate Froala emitting attributes with double quotes, extra
    // whitespace between tags, and a stray newline inside the paragraph.
    const normalized = INTRO_PARAGRAPH_EXTERNAL.replace(
      '<strong>Grow More</strong>',
      '<strong >Grow More</strong>\n',
    ).replace('<p>', '<p >  ');
    expect(paragraphMatchesCanonicalIntro(normalized)).toBe(INTRO_PARAGRAPH_EXTERNAL);
  });

  it('returns null for unrelated paragraphs', () => {
    expect(paragraphMatchesCanonicalIntro('<p>Some other intro</p>')).toBeNull();
    expect(paragraphMatchesCanonicalIntro('')).toBeNull();
    expect(paragraphMatchesCanonicalIntro(null)).toBeNull();
  });
});

describe('splitHeaderAndBody', () => {
  it('splits an exact canonical external intro from the body', () => {
    const content = `${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`;
    const result = splitHeaderAndBody(content);
    expect(result.header).toBe(INTRO_PARAGRAPH_EXTERNAL);
    expect(result.body).toBe(SECTIONS);
  });

  it('splits an exact canonical internal intro from the body', () => {
    const content = `${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`;
    const result = splitHeaderAndBody(content);
    expect(result.header).toBe(INTRO_PARAGRAPH_INTERNAL);
    expect(result.body).toBe(SECTIONS);
  });

  it('prefers the explicitly-tracked known header over canonical matches', () => {
    const userHeader = '<p>Custom recruiter intro</p>';
    const content = `${userHeader}${SECTIONS}`;
    const result = splitHeaderAndBody(content, userHeader);
    expect(result.header).toBe(userHeader);
    expect(result.body).toBe(SECTIONS);
  });

  it('still finds the intro when whitespace / quote style was normalized by the editor', () => {
    const normalizedIntro = INTRO_PARAGRAPH_EXTERNAL.replace(
      '<strong>Grow More</strong>',
      '<strong >Grow More</strong> ',
    );
    const content = `${normalizedIntro}${SECTIONS}`;
    const result = splitHeaderAndBody(content);
    expect(result.header).toBe(normalizedIntro);
    expect(result.body).toBe(SECTIONS);
  });

  it('returns an empty header when the content has no leading intro', () => {
    const result = splitHeaderAndBody(SECTIONS);
    expect(result.header).toBe('');
    expect(result.body).toBe(SECTIONS);
  });

  it('returns empty values when the content is empty / nullish', () => {
    expect(splitHeaderAndBody('')).toEqual({ header: '', body: '' });
    expect(splitHeaderAndBody(null)).toEqual({ header: '', body: '' });
    expect(splitHeaderAndBody(undefined)).toEqual({ header: '', body: '' });
  });
});

describe('stripLeadingHeader', () => {
  it('strips an exact known header from the body', () => {
    const header = INTRO_PARAGRAPH_EXTERNAL;
    const body = `${header}${SECTIONS}`;
    expect(stripLeadingHeader(body, header)).toBe(SECTIONS);
  });

  it('strips a canonical intro even when the known header differs', () => {
    // Body coming back from the AI happens to start with the internal intro
    // even though the user is on an External posting (header = external).
    const body = `${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`;
    expect(stripLeadingHeader(body, INTRO_PARAGRAPH_EXTERNAL)).toBe(SECTIONS);
  });

  it('strips a canonical intro that has been Froala-normalized', () => {
    const normalizedIntro = INTRO_PARAGRAPH_EXTERNAL.replace('<p>', '<p >');
    const body = `${normalizedIntro}${SECTIONS}`;
    expect(stripLeadingHeader(body, INTRO_PARAGRAPH_EXTERNAL)).toBe(SECTIONS);
  });

  it('leaves the body unchanged when no leading header is present', () => {
    expect(stripLeadingHeader(SECTIONS, INTRO_PARAGRAPH_EXTERNAL)).toBe(SECTIONS);
  });

  it('handles empty / nullish inputs gracefully', () => {
    expect(stripLeadingHeader('', INTRO_PARAGRAPH_EXTERNAL)).toBe('');
    expect(stripLeadingHeader(null, INTRO_PARAGRAPH_EXTERNAL)).toBe('');
  });
});

describe('combineHeaderAndBody', () => {
  it('prepends the header when the body has no leading intro', () => {
    expect(combineHeaderAndBody(INTRO_PARAGRAPH_EXTERNAL, SECTIONS)).toBe(
      `${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`,
    );
  });

  it('produces exactly one intro when the AI body already starts with the same intro', () => {
    const aiBody = `${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`;
    const combined = combineHeaderAndBody(INTRO_PARAGRAPH_EXTERNAL, aiBody);
    expect(combined).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
    // Sanity check: the intro must appear exactly once at the very start.
    const firstIdx = combined.indexOf(INTRO_PARAGRAPH_EXTERNAL);
    const lastIdx = combined.lastIndexOf(INTRO_PARAGRAPH_EXTERNAL);
    expect(firstIdx).toBe(0);
    expect(lastIdx).toBe(0);
  });

  it('strips a canonical intro from the AI body even when the header is the other variant', () => {
    const aiBody = `${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`;
    const combined = combineHeaderAndBody(INTRO_PARAGRAPH_EXTERNAL, aiBody);
    expect(combined).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });

  it('strips a Froala-normalized canonical intro from the AI body before prepending', () => {
    const normalizedIntro = INTRO_PARAGRAPH_EXTERNAL.replace(
      '<strong>Grow More</strong>',
      '<strong >Grow More</strong> ',
    );
    const aiBody = `${normalizedIntro}${SECTIONS}`;
    const combined = combineHeaderAndBody(INTRO_PARAGRAPH_EXTERNAL, aiBody);
    expect(combined).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });

  it('returns the body unchanged when the header is empty', () => {
    expect(combineHeaderAndBody('', SECTIONS)).toBe(SECTIONS);
    expect(combineHeaderAndBody(null, SECTIONS)).toBe(SECTIONS);
  });

  it('preserves the user-edited intro and never duplicates it', () => {
    const userHeader = '<p>Custom recruiter intro for senior engineers.</p>';
    const aiBody = `${userHeader}${SECTIONS}`;
    const combined = combineHeaderAndBody(userHeader, aiBody);
    expect(combined).toBe(`${userHeader}${SECTIONS}`);
  });
});

describe('collapseDuplicateLeadingIntro', () => {
  it('collapses two consecutive copies of the canonical external intro', () => {
    const dup = `${INTRO_PARAGRAPH_EXTERNAL}${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(dup)).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });

  it('collapses two consecutive copies of the canonical internal intro', () => {
    const dup = `${INTRO_PARAGRAPH_INTERNAL}${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(dup)).toBe(`${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`);
  });

  it('collapses an external intro followed by an internal intro to a single leading intro', () => {
    const dup = `${INTRO_PARAGRAPH_EXTERNAL}${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(dup)).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });

  it('collapses three consecutive intro copies down to one', () => {
    const triple = `${INTRO_PARAGRAPH_EXTERNAL}${INTRO_PARAGRAPH_EXTERNAL}${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(triple)).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });

  it('collapses a duplicated intro that differs only in whitespace / quote style', () => {
    const normalizedIntro = INTRO_PARAGRAPH_EXTERNAL.replace('<p>', '<p >');
    const dup = `${INTRO_PARAGRAPH_EXTERNAL}${normalizedIntro}${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(dup)).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });

  it('collapses a duplicated user-edited header when given as knownHeader', () => {
    const userHeader = '<p>Custom recruiter intro for the role.</p>';
    const dup = `${userHeader}${userHeader}${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(dup, userHeader)).toBe(`${userHeader}${SECTIONS}`);
  });

  it('does not collapse a single intro followed by an unrelated paragraph', () => {
    const single = `${INTRO_PARAGRAPH_EXTERNAL}<p>Job Summary teaser.</p>${SECTIONS}`;
    expect(collapseDuplicateLeadingIntro(single)).toBe(single);
  });

  it('returns content unchanged when there is no leading paragraph', () => {
    const html = `<h3>Job Summary</h3><p>Body</p>`;
    expect(collapseDuplicateLeadingIntro(html)).toBe(html);
  });

  it('handles empty / nullish input safely', () => {
    expect(collapseDuplicateLeadingIntro('')).toBe('');
    expect(collapseDuplicateLeadingIntro(null)).toBe('');
    expect(collapseDuplicateLeadingIntro(undefined)).toBe('');
  });
});

describe('posting-type swap scenarios', () => {
  // These mirror what JobPostingEditor's posting-type swap effect now does:
  // 1. split the current content with the tracked header,
  // 2. combine the new intro with the body.
  it('swaps External intro to Internal without duplication', () => {
    const current = `${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`;
    const { body } = splitHeaderAndBody(current, INTRO_PARAGRAPH_EXTERNAL);
    const swapped = combineHeaderAndBody(INTRO_PARAGRAPH_INTERNAL, body);
    expect(swapped).toBe(`${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`);
  });

  it('swaps a Froala-normalized External intro to Internal', () => {
    const normalizedIntro = INTRO_PARAGRAPH_EXTERNAL.replace(
      '<strong>Grow More</strong>',
      '<strong >Grow More</strong> ',
    );
    const current = `${normalizedIntro}${SECTIONS}`;
    // Tracked header points at the canonical constant, like it would just
    // after seed before onModelChange has caught up with the normalization.
    const { body } = splitHeaderAndBody(current, INTRO_PARAGRAPH_EXTERNAL);
    const swapped = combineHeaderAndBody(INTRO_PARAGRAPH_INTERNAL, body);
    expect(swapped).toBe(`${INTRO_PARAGRAPH_INTERNAL}${SECTIONS}`);
  });

  it('swap on a body that already begins with another intro still produces exactly one intro', () => {
    // Pathological scenario: somehow the body already starts with the
    // canonical Internal intro. After swapping Internal -> External we
    // must still end up with a single External intro at the top.
    const tracked = INTRO_PARAGRAPH_INTERNAL;
    const current = `${tracked}${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`;
    const { body } = splitHeaderAndBody(current, tracked);
    const swapped = combineHeaderAndBody(INTRO_PARAGRAPH_EXTERNAL, body);
    expect(swapped).toBe(`${INTRO_PARAGRAPH_EXTERNAL}${SECTIONS}`);
  });
});
