/**
 * Talent Pipeline User Stories — Word document generator
 *
 * Single source of truth: scripts/src/talentPipelineStories.json
 * Output:               docs/TalentPipeline_UserStories.docx
 *
 * Usage: node scripts/generateTalentPipelineUserStories.mjs
 */

import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, PageBreak, TabStopType, TabStopPosition,
  LevelFormat, convertInchesToTwip, ShadingType, Header, Footer,
} from 'docx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Load catalog from single source of truth ────────────────────────────────

const catalogPath = path.join(__dirname, 'src', 'talentPipelineStories.json');
if (!fs.existsSync(catalogPath)) {
  console.error(`ERROR: catalog not found at ${catalogPath}`);
  process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const FEATURES = catalog.features;

// Sanity check: count stories dynamically
const TOTAL_STORIES = FEATURES.reduce((n, f) => n + f.stories.length, 0);
const TOTAL_FEATURES = FEATURES.length;

console.log(`Loaded catalog: ${TOTAL_STORIES} stories across ${TOTAL_FEATURES} features`);

// ─── Colour tokens ────────────────────────────────────────────────────────────

const C = {
  navy:      '003366',
  navyLight: '1a4d8f',
  headerBg:  'E8EDF5',
  rowOdd:    'F5F7FA',
  rowEven:   'FFFFFF',
  border:    'C5CDD8',
  labelBg:   'EEF2F8',
  highBg:    'FFF0F0',
  medBg:     'FFF8E7',
  lowBg:     'F0F7FF',
  highText:  'CC0000',
  medText:   '8B6A00',
  lowText:   '0055AA',
  sectionBar:'2563EB',
  storyBg:   'FAFBFD',
};

const PRIO_COLORS = {
  High:   { text: C.highText },
  Medium: { text: C.medText  },
  Low:    { text: C.lowText  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pts(n) { return n * 20; }

function spacerPara(spaceAfter = 80) {
  return new Paragraph({ text: '', spacing: { before: 0, after: spaceAfter } });
}

function styledText(text, opts = {}) {
  return new TextRun({
    text,
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color,
    size: opts.size || pts(10),
    font: 'Calibri',
    ...opts,
  });
}

function labelPara(label) {
  return new Paragraph({
    children: [styledText(label, { bold: true, color: C.navyLight, size: pts(10) })],
    spacing: { before: 120, after: 40 },
    shading: { type: ShadingType.SOLID, color: C.labelBg, fill: C.labelBg },
    indent: { left: 180 },
  });
}

function contentPara(text, opts = {}) {
  return new Paragraph({
    children: [styledText(text, { size: pts(10), ...opts })],
    spacing: { before: 0, after: 40 },
    indent: { left: 360 },
  });
}

function bulletPara(text) {
  return new Paragraph({
    children: [styledText(text, { size: pts(10) })],
    bullet: { level: 0 },
    spacing: { before: 0, after: 40 },
    indent: { left: 540, hanging: 180 },
  });
}

function sectionHeading(text) {
  return new Paragraph({
    children: [styledText(text, { bold: true, color: 'FFFFFF', size: pts(13) })],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 480, after: 160 },
    shading: { type: ShadingType.SOLID, color: C.sectionBar, fill: C.sectionBar },
    indent: { left: 180 },
  });
}

function storyHeading(id, title, priority) {
  const prio = PRIO_COLORS[priority] || PRIO_COLORS.Medium;
  return new Paragraph({
    children: [
      styledText(`${id} — ${title}  `, { bold: true, size: pts(11), color: C.navy }),
      styledText(`[${priority}]`, { bold: true, size: pts(9), color: prio.text }),
    ],
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 320, after: 80 },
    shading: { type: ShadingType.SOLID, color: C.storyBg, fill: C.storyBg },
    border: {
      left: { style: BorderStyle.SINGLE, size: 12, color: C.sectionBar },
    },
    indent: { left: 180 },
  });
}

function storySection(story) {
  const paragraphs = [];

  paragraphs.push(storyHeading(story.id, story.title, story.priority));

  paragraphs.push(labelPara('User Story'));
  paragraphs.push(contentPara(story.userStory, { italics: true }));

  if (story.requirements) {
    paragraphs.push(labelPara('Requirements'));
    paragraphs.push(contentPara(story.requirements));
  }

  paragraphs.push(labelPara('Acceptance Criteria'));
  for (const ac of story.ac) {
    paragraphs.push(bulletPara(ac));
  }

  if (story.uiux) {
    paragraphs.push(labelPara('UI/UX Notes'));
    paragraphs.push(contentPara(story.uiux));
  }

  if (story.dev) {
    paragraphs.push(labelPara('Dev Notes'));
    paragraphs.push(contentPara(story.dev));
  }

  if (story.existingDraft) {
    paragraphs.push(labelPara('Existing Draft'));
    paragraphs.push(contentPara(`Existing draft: ${story.existingDraft}`));
  }

  return paragraphs;
}

// ─── Appendix table ───────────────────────────────────────────────────────────

function buildAppendixTable() {
  const headerRow = new TableRow({
    tableHeader: true,
    children: ['ID', 'Title', 'Feature', 'Priority', 'Existing Draft?'].map(h =>
      new TableCell({
        children: [new Paragraph({
          children: [styledText(h, { bold: true, color: 'FFFFFF', size: pts(9) })],
        })],
        shading: { type: ShadingType.SOLID, color: C.sectionBar, fill: C.sectionBar },
        margins: { top: 60, bottom: 60, left: 80, right: 80 },
      })
    ),
  });

  const allStories = FEATURES.flatMap(f =>
    f.stories.map(s => ({ ...s, featureTitle: `F${f.id} — ${f.title}` }))
  );

  const dataRows = allStories.map((s, idx) =>
    new TableRow({
      children: [
        s.id,
        s.title,
        s.featureTitle,
        s.priority,
        s.existingDraft || '—',
      ].map(cell =>
        new TableCell({
          children: [new Paragraph({
            children: [styledText(cell, { size: pts(8.5) })],
          })],
          shading: {
            type: ShadingType.SOLID,
            color: idx % 2 === 0 ? C.rowOdd : C.rowEven,
            fill:  idx % 2 === 0 ? C.rowOdd : C.rowEven,
          },
          margins: { top: 40, bottom: 40, left: 80, right: 80 },
        })
      ),
    })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [900, 2400, 2600, 700, 900],
    rows: [headerRow, ...dataRows],
    borders: {
      top:     { style: BorderStyle.SINGLE, size: 4, color: C.border },
      bottom:  { style: BorderStyle.SINGLE, size: 4, color: C.border },
      left:    { style: BorderStyle.SINGLE, size: 4, color: C.border },
      right:   { style: BorderStyle.SINGLE, size: 4, color: C.border },
      insideH: { style: BorderStyle.SINGLE, size: 2, color: C.border },
      insideV: { style: BorderStyle.SINGLE, size: 2, color: C.border },
    },
  });
}

// ─── Document assembly ────────────────────────────────────────────────────────

const today = new Date().toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', day: 'numeric',
});

// Title page
const titlePageParagraphs = [
  spacerPara(1200),
  new Paragraph({
    children: [styledText('Talent Pipeline Module', { bold: true, size: pts(28), color: C.navy })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
  }),
  new Paragraph({
    children: [styledText('Product Backlog — User Stories', { bold: true, size: pts(18), color: C.navyLight })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
  }),
  new Paragraph({
    children: [styledText(`Date: ${today}`, { size: pts(11), color: '555555' })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
  }),
  new Paragraph({
    children: [styledText('Author: Replit Agent (Planning)', { size: pts(11), color: '555555' })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
  }),
  new Paragraph({
    children: [styledText('Module: iQor Talent App — Recruiting', { size: pts(11), color: '555555' })],
    alignment: AlignmentType.CENTER,
    spacing: { after: 80 },
  }),
  new Paragraph({
    children: [styledText(
      `Total Stories: ${TOTAL_STORIES}  |  Features: ${TOTAL_FEATURES}`,
      { size: pts(11), color: '555555' }
    )],
    alignment: AlignmentType.CENTER,
    spacing: { after: 600 },
  }),
  new Paragraph({ children: [new PageBreak()], spacing: { after: 0 } }),
];

// Scope statement
const scopeParagraphs = [
  new Paragraph({
    children: [styledText('Scope Statement', { bold: true, size: pts(14), color: C.navy })],
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 0, after: 160 },
  }),
  new Paragraph({
    children: [styledText(
      `This document is a comprehensive, backlog-ready product review of the iQor Talent Pipeline module — the core recruiting workflow surface for sourcing, screening, and hiring candidates across Agent/Hourly, Exempt, and Confidential/Contingent Worker requisition types. It captures ${TOTAL_STORIES} user stories grouped into ${TOTAL_FEATURES} feature areas: Pipeline Main View & Candidate Table, Typology & Lifecycle Navigation, Filtering & Search, Requisitions Finder Widget, Candidate Detail Panel, Candidate Actions & Workflow, Offers & Background Check, Bulk Actions & Selection, and Cross-Cutting Quality. Stories are written in Azure DevOps User Story style (story statement, requirements, acceptance criteria, UI/UX notes, dev notes) and include references to already-drafted companion tasks where applicable. This document is the artifact to review before importing stories to Azure DevOps.`,
      { size: pts(10) }
    )],
    spacing: { before: 0, after: 200 },
  }),
  new Paragraph({ children: [new PageBreak()], spacing: { after: 0 } }),
];

// Table of Contents (static — renders cleanly in every viewer, no field-update prompt)
function tocEntry(label, count, opts = {}) {
  const children = [
    styledText(label, { bold: opts.bold, size: pts(opts.bold ? 11 : 10), color: opts.bold ? C.navy : '333333' }),
  ];
  if (count != null) {
    children.push(new TextRun({ text: '\t', font: 'Calibri' }));
    children.push(styledText(`${count} ${count === 1 ? 'story' : 'stories'}`, { size: pts(9), color: '777777' }));
  }
  return new Paragraph({
    children,
    tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX, leader: 'dot' }],
    spacing: { before: 0, after: opts.bold ? 60 : 40 },
    indent: { left: opts.indent ? 180 : 0 },
  });
}

const tocParagraphs = [
  new Paragraph({
    children: [styledText('Table of Contents', { bold: true, size: pts(14), color: C.navy })],
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 0, after: 160 },
  }),
  tocEntry('Scope Statement', null, { bold: true }),
  tocEntry('How to Read This Document', null, { bold: true }),
  spacerPara(60),
  ...FEATURES.map(f =>
    tocEntry(`Feature ${f.id} — ${f.title}`, f.stories.length, { bold: true, indent: true })
  ),
  spacerPara(60),
  tocEntry('Appendix — Summary Table', TOTAL_STORIES, { bold: true }),
  spacerPara(120),
  new Paragraph({ children: [new PageBreak()], spacing: { after: 0 } }),
];

// Legend
const legendParagraphs = [
  new Paragraph({
    children: [styledText('How to Read This Document', { bold: true, size: pts(14), color: C.navy })],
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 0, after: 160 },
  }),
  labelPara('ID Scheme'),
  contentPara('TP-<feature#>.<story#>  —  e.g. TP-3.2 = Feature 3, Story 2.'),
  labelPara('Priority'),
  contentPara('High — must-have; directly impacts recruiter productivity or correctness.'),
  contentPara('Medium — important; meaningful UX or operational improvement.'),
  contentPara('Low — nice-to-have polish, keyboard/a11y, or advanced power-user feature.'),
  labelPara('"Existing Draft" Field'),
  contentPara('Cites the task number of a companion story already drafted in the project task list. These stories are still included here for comprehensive coverage; the draft task is the implementation home and may have additional detail.'),
  labelPara('Acceptance Criteria Format'),
  contentPara('Written in Given/When/Then or checklist form so each criterion is independently testable.'),
  new Paragraph({ children: [new PageBreak()], spacing: { after: 0 } }),
];

// Feature body sections
const featureBodyParagraphs = [];
for (const feature of FEATURES) {
  featureBodyParagraphs.push(sectionHeading(`Feature ${feature.id} — ${feature.title}`));
  featureBodyParagraphs.push(new Paragraph({
    children: [styledText(feature.intro, { size: pts(10), italics: true })],
    spacing: { before: 80, after: 160 },
    indent: { left: 180 },
  }));
  for (const story of feature.stories) {
    featureBodyParagraphs.push(...storySection(story));
    featureBodyParagraphs.push(spacerPara(80));
  }
}
featureBodyParagraphs.push(
  new Paragraph({ children: [new PageBreak()], spacing: { after: 0 } })
);

// Appendix
const appendixParagraphs = [
  new Paragraph({
    children: [styledText('Appendix — Summary Table', { bold: true, size: pts(14), color: C.navy })],
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 0, after: 80 },
  }),
  new Paragraph({
    children: [styledText(
      'All user stories at a glance, sorted by ID. Use this for priority triage, sprint planning, and Azure DevOps import verification.',
      { size: pts(9.5), italics: true }
    )],
    spacing: { before: 0, after: 160 },
  }),
  buildAppendixTable(),
  spacerPara(200),
];

// ─── Build and write ──────────────────────────────────────────────────────────

const doc = new Document({
  numbering: {
    config: [
      {
        reference: 'bullets',
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: '•',
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: { indent: { left: 540, hanging: 180 } },
              run: { font: 'Symbol', size: pts(10) },
            },
          },
        ],
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          margin: {
            top:    convertInchesToTwip(1),
            right:  convertInchesToTwip(1),
            bottom: convertInchesToTwip(1),
            left:   convertInchesToTwip(1.1),
          },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              children: [
                styledText(
                  'iQor Talent App  ·  Talent Pipeline Module  ·  User Stories',
                  { size: pts(8.5), color: '888888' }
                ),
              ],
              border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: C.border } },
              spacing: { after: 60 },
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              children: [
                styledText(
                  `Generated ${today}  ·  Author: Replit Agent (Planning)  ·  CONFIDENTIAL DRAFT`,
                  { size: pts(8), color: 'AAAAAA' }
                ),
              ],
              alignment: AlignmentType.CENTER,
              border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.border } },
              spacing: { before: 60 },
            }),
          ],
        }),
      },
      children: [
        ...titlePageParagraphs,
        ...scopeParagraphs,
        ...tocParagraphs,
        ...legendParagraphs,
        ...featureBodyParagraphs,
        ...appendixParagraphs,
      ],
    },
  ],
});

const outDir = path.join(__dirname, '..', 'docs');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const outPath = path.join(outDir, 'TalentPipeline_UserStories.docx');
const buffer = await Packer.toBuffer(doc);
fs.writeFileSync(outPath, buffer);
console.log(`✓ Written to ${outPath}  (${(buffer.length / 1024).toFixed(1)} KB)`);
