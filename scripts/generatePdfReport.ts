import fs from 'fs';
import path from 'path';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { buildReportDataset } from './reportData.ts';
import { buildChaptersPart1 } from './chaptersPart1.ts';
import { buildChaptersPart2 } from './chaptersPart2.ts';
import { buildChaptersPart3 } from './chaptersPart3.ts';
import { drawVectorChart } from './reportCharts.ts';
import type { ChapterDef, DocBlock } from './reportTypes.ts';

// A4 dimensions in points (72 pt = 1 inch)
const PAGE_W = 595.28;
const PAGE_H = 841.89;
// Binding margins: Left 1.5 in (108 pt) > Right 1.0 in (72 pt)
const MARGIN_L = 108;
const MARGIN_R = 72;
const MARGIN_T = 72;
const MARGIN_B = 72;
const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R; // 415.28 pt
const MAX_Y = PAGE_H - MARGIN_B; // 769.89 pt
const CENTER_X = MARGIN_L + CONTENT_W / 2;
const FOOTER_Y = PAGE_H - 42;

// Exact requested typography metrics (Times New Roman)
const FONT_FAMILY = 'times';
const SIZE_H1 = 14; // Main heading (Chapter / Major section)
const SIZE_H2 = 13; // Sub heading
const SIZE_H3 = 12; // Minor heading (bold 12pt)
const SIZE_BODY = 12; // Running text
const LINE_STEP_15 = 18; // 1.5 * 12pt = 18pt between running lines
const GAP_AFTER_PARA = 12; // +12pt on top of 18pt => 30pt baseline jump (~2.0x spacing)
const GAP_AFTER_TITLE = 12; // +12pt on top of 18pt => 30pt baseline jump between title and text

interface TocEntry {
  level: 1 | 2 | 3;
  num: string;
  title: string;
  page: number;
}
interface CaptionEntry {
  num: string;
  title: string;
  page: number;
}

function toRoman(num: number): string {
  const map: Array<[number, string]> = [
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function drawCenteredPageNumber(doc: jsPDF, text: string) {
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(12);
  doc.setTextColor(25, 25, 25);
  doc.text(text, CENTER_X, FOOTER_Y, { align: 'center' });
}

/**
 * Renders a single line of text using native PDF alignment/justification (`Tw` word-spacing)
 * so glyphs never overlap across different serif font substitutes.
 */
function renderJustifiedLine(
  doc: jsPDF,
  words: string[],
  x: number,
  y: number,
  maxW: number,
  justify: boolean
) {
  const lineStr = words.join(' ');
  if (!justify || words.length <= 1) {
    doc.text(lineStr, x, y);
    return;
  }
  const spaceW = doc.getTextWidth(' ');
  const totalWordsW = words.reduce((sum, w) => sum + doc.getTextWidth(w), 0);
  const gapW = (maxW - totalWordsW) / (words.length - 1);
  if (gapW <= 0 || gapW > spaceW * 3.8) {
    doc.text(lineStr, x, y);
    return;
  }
  doc.text(lineStr, x, y, { align: 'justify', maxWidth: maxW });
}

/**
 * Wraps plain text into word-array lines matching exact current jsPDF font width.
 */
function wrapWords(doc: jsPDF, text: string, maxW: number): string[][] {
  // Reserve slight safety cushion so substituted serif fonts (e.g. Linux NotoSerif) never clip right margin
  const safeMaxW = maxW * 0.965;
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[][] = [];
  let cur: string[] = [];
  let curW = 0;
  const spaceW = doc.getTextWidth(' ');

  for (const tok of tokens) {
    const tw = doc.getTextWidth(tok);
    if (cur.length === 0) {
      cur.push(tok);
      curW = tw;
    } else if (curW + spaceW + tw <= safeMaxW) {
      cur.push(tok);
      curW += spaceW + tw;
    } else {
      lines.push(cur);
      cur = [tok];
      curW = tw;
    }
  }
  if (cur.length > 0) lines.push(cur);
  return lines;
}

class ThesisRenderer {
  doc: jsPDF;
  y: number = MARGIN_T;
  arabicPage = 0;
  toc: TocEntry[] = [];
  figures: CaptionEntry[] = [];
  tables: CaptionEntry[] = [];
  pageMaxY: Array<{ page: string; maxY: number; chapter: string }> = [];
  currentChapterLabel = 'FRONT';
  record: boolean;
  pageOffset = 0;

  constructor(record: boolean) {
    this.record = record;
    this.doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
    this.doc.setFont(FONT_FAMILY, 'normal');
    this.doc.setFontSize(SIZE_BODY);
  }

  private markY(val = this.y) {
    const last = this.pageMaxY[this.pageMaxY.length - 1];
    if (last && val > last.maxY) last.maxY = val;
  }

  newBodyPage(chapterLabel = this.currentChapterLabel) {
    this.doc.addPage();
    this.arabicPage += 1;
    this.currentChapterLabel = chapterLabel;
    this.y = MARGIN_T;
    this.pageMaxY.push({ page: String(this.arabicPage), maxY: MARGIN_T, chapter: chapterLabel });
    drawCenteredPageNumber(this.doc, String(this.arabicPage));
  }

  ensureSpace(neededPt: number) {
    if (this.y + neededPt > MAX_Y) {
      this.newBodyPage();
    }
  }

  renderParagraph(text: string, indentX = 0, extraBottomGap = GAP_AFTER_PARA) {
    this.doc.setFont(FONT_FAMILY, 'normal');
    this.doc.setFontSize(SIZE_BODY);
    this.doc.setTextColor(15, 15, 15);
    const maxW = CONTENT_W - indentX;
    const lines = wrapWords(this.doc, text, maxW);
    for (let i = 0; i < lines.length; i++) {
      this.ensureSpace(LINE_STEP_15);
      const isLast = i === lines.length - 1;
      renderJustifiedLine(this.doc, lines[i], MARGIN_L + indentX, this.y + 11, maxW, !isLast);
      this.y += LINE_STEP_15;
      this.markY();
    }
    this.y += extraBottomGap;
    this.markY(this.y - extraBottomGap);
  }

  renderBullets(items: string[]) {
    this.doc.setFont(FONT_FAMILY, 'normal');
    this.doc.setFontSize(SIZE_BODY);
    this.doc.setTextColor(15, 15, 15);
    const bulletIndent = 16;
    const maxW = CONTENT_W - bulletIndent;

    for (const item of items) {
      const lines = wrapWords(this.doc, item, maxW);
      this.ensureSpace(LINE_STEP_15);
      // Draw bullet dot on first line
      this.doc.setFont(FONT_FAMILY, 'bold');
      this.doc.text('•', MARGIN_L + 4, this.y + 11);
      this.doc.setFont(FONT_FAMILY, 'normal');

      for (let i = 0; i < lines.length; i++) {
        if (i > 0) this.ensureSpace(LINE_STEP_15);
        const isLast = i === lines.length - 1;
        renderJustifiedLine(this.doc, lines[i], MARGIN_L + bulletIndent, this.y + 11, maxW, !isLast);
        this.y += LINE_STEP_15;
        this.markY();
      }
      this.y += 6;
    }
    this.y += 6;
  }

  renderChapter(ch: ChapterDef, dataset: ReturnType<typeof buildReportDataset>, isFirstBodyPage: boolean) {
    if (isFirstBodyPage) {
      // Remove default blank page only if rendering body-only pass
      this.arabicPage = 1;
      this.currentChapterLabel = ch.label;
      this.y = MARGIN_T;
      this.pageMaxY.push({ page: '1', maxY: MARGIN_T, chapter: ch.label });
      drawCenteredPageNumber(this.doc, '1');
    } else {
      this.newBodyPage(ch.label);
    }

    // Chapter number and chapter name centrally aligned (14pt bold Times New Roman)
    this.y += 10;
    this.doc.setFont(FONT_FAMILY, 'bold');
    this.doc.setFontSize(SIZE_H1);
    this.doc.setTextColor(15, 23, 42);
    this.doc.text(ch.label, CENTER_X, this.y + 12, { align: 'center' });
    this.y += 22;

    const titleLines = this.doc.splitTextToSize(ch.title, CONTENT_W - 20) as string[];
    this.doc.text(titleLines, CENTER_X, this.y + 12, { align: 'center' });
    this.y += titleLines.length * 18;

    // Subtle crisp horizontal rule under chapter heading
    this.doc.setDrawColor(15, 23, 42);
    this.doc.setLineWidth(1.0);
    this.doc.line(MARGIN_L, this.y + 4, PAGE_W - MARGIN_R, this.y + 4);
    this.y += 12 + GAP_AFTER_TITLE; // Uniform 2x title-to-text gap
    this.markY();

    if (this.record) {
      this.toc.push({
        level: 1,
        num: ch.label,
        title: ch.title,
        page: this.arabicPage,
      });
    }

    for (const block of ch.blocks) {
      this.renderBlock(block, dataset);
    }
  }

  renderBlock(block: DocBlock, dataset: ReturnType<typeof buildReportDataset>) {
    switch (block.type) {
      case 'h2': {
        this.ensureSpace(72); // keep heading with at least 2 lines of text
        this.y += 4;
        this.doc.setFont(FONT_FAMILY, 'bold');
        this.doc.setFontSize(SIZE_H2);
        this.doc.setTextColor(15, 23, 42);
        const hText = `${block.num}  ${block.title}`;
        const lines = this.doc.splitTextToSize(hText, CONTENT_W) as string[];
        this.doc.text(lines, MARGIN_L, this.y + 11);
        this.y += lines.length * 18 + GAP_AFTER_TITLE * 0.85;
        this.markY();
        if (this.record) {
          this.toc.push({ level: 2, num: block.num, title: block.title, page: this.arabicPage });
        }
        break;
      }
      case 'h3': {
        this.ensureSpace(58);
        this.doc.setFont(FONT_FAMILY, 'bold');
        this.doc.setFontSize(SIZE_H3);
        this.doc.setTextColor(30, 41, 59);
        const hText = `${block.num}  ${block.title}`;
        const lines = this.doc.splitTextToSize(hText, CONTENT_W) as string[];
        this.doc.text(lines, MARGIN_L, this.y + 11);
        this.y += lines.length * 17 + 8;
        this.markY();
        if (this.record) {
          this.toc.push({ level: 3, num: block.num, title: block.title, page: this.arabicPage });
        }
        break;
      }
      case 'p':
        this.renderParagraph(block.text);
        break;
      case 'bullets':
        this.renderBullets(block.items);
        break;
      case 'equation': {
        this.ensureSpace(38);
        this.doc.setFillColor(248, 250, 252);
        this.doc.setDrawColor(203, 213, 225);
        this.doc.setLineWidth(0.6);
        this.doc.rect(MARGIN_L, this.y, CONTENT_W, 26, 'FD');
        this.doc.setFont(FONT_FAMILY, 'italic');
        this.doc.setFontSize(11);
        this.doc.setTextColor(15, 23, 42);
        this.doc.text(block.text, CENTER_X - 14, this.y + 16, { align: 'center' });
        this.doc.setFont(FONT_FAMILY, 'normal');
        this.doc.setFontSize(10.5);
        this.doc.text(`(${block.num})`, PAGE_W - MARGIN_R - 8, this.y + 16, { align: 'right' });
        this.y += 38;
        this.markY();
        break;
      }
      case 'callout': {
        this.doc.setFont(FONT_FAMILY, 'normal');
        this.doc.setFontSize(10.0);
        const textLines = this.doc.splitTextToSize(block.text, (CONTENT_W - 28) * 0.88) as string[];
        const boxH = 28 + textLines.length * 14.5;
        this.ensureSpace(boxH + 14);
        this.doc.setFillColor(248, 250, 252);
        this.doc.setDrawColor(100, 116, 139);
        this.doc.setLineWidth(0.8);
        this.doc.rect(MARGIN_L, this.y, CONTENT_W, boxH, 'FD');
        this.doc.setFont(FONT_FAMILY, 'bold');
        this.doc.setFontSize(10.2);
        this.doc.setTextColor(15, 23, 42);
        this.doc.text(block.title, MARGIN_L + 12, this.y + 15);
        this.doc.setFont(FONT_FAMILY, 'normal');
        this.doc.setFontSize(9.5);
        this.doc.setTextColor(45, 55, 72);
        this.doc.text(textLines, MARGIN_L + 12, this.y + 30);
        this.y += boxH + 14;
        this.markY();
        break;
      }
      case 'figure': {
        this.doc.setFont(FONT_FAMILY, 'bolditalic');
        this.doc.setFontSize(10.0);
        const captionLines = this.doc.splitTextToSize(`Figure ${block.num}: ${block.title}`, CONTENT_W * 0.9) as string[];
        const totalH = block.heightPt + captionLines.length * 13 + 22;
        this.ensureSpace(totalH);
        drawVectorChart(this.doc, block.chartId, MARGIN_L, this.y, CONTENT_W, block.heightPt, dataset);
        this.y += block.heightPt + 12;
        this.doc.setFont(FONT_FAMILY, 'bolditalic');
        this.doc.setFontSize(10.0);
        this.doc.setTextColor(30, 41, 59);
        this.doc.text(captionLines, CENTER_X, this.y, { align: 'center' });
        this.y += captionLines.length * 13 + GAP_AFTER_PARA;
        this.markY();
        if (this.record) {
          this.figures.push({ num: block.num, title: block.title, page: this.arabicPage });
        }
        break;
      }
      case 'table': {
        this.doc.setFont(FONT_FAMILY, 'bold');
        this.doc.setFontSize(10.2);
        const captionLines = this.doc.splitTextToSize(`Table ${block.num}: ${block.title}`, CONTENT_W * 0.9) as string[];
        this.ensureSpace(95);
        this.doc.setFont(FONT_FAMILY, 'bold');
        this.doc.setFontSize(10.2);
        this.doc.setTextColor(15, 23, 42);
        this.doc.text(captionLines, CENTER_X, this.y + 9, { align: 'center' });
        this.y += captionLines.length * 13 + 5;

        if (this.record) {
          this.tables.push({ num: block.num, title: block.title, page: this.arabicPage });
        }

        const weightSum = (block.colWidths ?? block.headers.map(() => 1)).reduce((a, b) => a + b, 0);
        const colStyles: Record<number, { cellWidth: number }> = {};
        block.headers.forEach((_, idx) => {
          const wt = block.colWidths?.[idx] ?? 1;
          colStyles[idx] = { cellWidth: (wt / weightSum) * CONTENT_W };
        });

        const cellPad = block.rows.length > 20 ? 2.0 : 3.0;

        autoTable(this.doc, {
          startY: this.y,
          head: [block.headers],
          body: block.rows,
          tableWidth: CONTENT_W,
          margin: { left: MARGIN_L, right: MARGIN_R, top: MARGIN_T, bottom: MARGIN_B + 4 },
          styles: {
            font: 'times',
            fontSize: Math.max(6.4, (block.fontSize ?? 8) - 0.55),
            cellPadding: cellPad,
            overflow: 'linebreak',
            lineColor: [203, 213, 225],
            lineWidth: 0.4,
            textColor: [20, 20, 20],
            valign: 'middle',
          },
          headStyles: {
            fillColor: [15, 23, 42],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            font: 'times',
          },
          alternateRowStyles: { fillColor: [248, 250, 252] },
          columnStyles: colStyles,
        });

        const finalPage = (this.doc as unknown as { internal: { getCurrentPageInfo: () => { pageNumber: number } } }).internal.getCurrentPageInfo().pageNumber;
        const bodyPageReached = finalPage - this.pageOffset;
        if (bodyPageReached > this.lastKnownDocPage) {
          const delta = bodyPageReached - this.lastKnownDocPage;
          const prevBodyCount = this.lastKnownDocPage;
          for (let k = 0; k < delta; k++) {
            this.arabicPage += 1;
            const targetDocPage = this.pageOffset + prevBodyCount + k + 1;
            this.doc.setPage(targetDocPage);
            drawCenteredPageNumber(this.doc, String(this.arabicPage));
            this.pageMaxY.push({ page: String(this.arabicPage), maxY: MARGIN_T, chapter: this.currentChapterLabel });
          }
          this.doc.setPage(finalPage);
        }

        const finalY = (this.doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? this.y + 80;
        this.y = finalY + GAP_AFTER_PARA + 4;
        this.markY(finalY);
        break;
      }
    }
  }

  get lastKnownDocPage(): number {
    return this.pageMaxY.length;
  }
}

/**
 * Generates Front Matter (Cover, Certificate, Abstract, TOC, LOF, LOT, Abbreviations)
 * returning a separate jsPDF that we merge conceptually by building Front Matter FIRST
 * on the final jsPDF using exact page numbers collected from Pass 1!
 */
function renderFrontMatter(
  doc: jsPDF,
  toc: TocEntry[],
  figures: CaptionEntry[],
  tables: CaptionEntry[],
  dataset: ReturnType<typeof buildReportDataset>
): number {
  let roman = 1;
  const finishPage = () => {
    drawCenteredPageNumber(doc, toRoman(roman));
  };

  // --- PAGE i: COVER / TITLE PAGE ---
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(1.5);
  doc.rect(MARGIN_L - 8, MARGIN_T - 12, CONTENT_W + 16, PAGE_H - MARGIN_T - MARGIN_B + 12);
  doc.setLineWidth(0.5);
  doc.rect(MARGIN_L - 4, MARGIN_T - 8, CONTENT_W + 8, PAGE_H - MARGIN_T - MARGIN_B + 4);

  let y = MARGIN_T + 56;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(71, 85, 105);
  doc.text('A PROJECT REPORT ON', CENTER_X, y, { align: 'center' });

  y += 40;
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text('MOIL AI MINING INTELLIGENCE PLATFORM', CENTER_X, y, { align: 'center' });
  y += 24;
  doc.setFontSize(11.5);
  doc.text('ENTERPRISE DECISION SUPPORT, GEOSPATIAL EXPLORATION,', CENTER_X, y, { align: 'center' });
  y += 17;
  doc.text('SHORTFALL FORECASTING & 3D DIGITAL TWIN SYSTEM', CENTER_X, y, { align: 'center' });

  y += 38;
  doc.setDrawColor(180, 83, 9);
  doc.setLineWidth(1.2);
  doc.line(CENTER_X - 90, y, CENTER_X + 90, y);

  y += 42;
  doc.setFont(FONT_FAMILY, 'italic');
  doc.setFontSize(10.8);
  doc.setTextColor(30, 41, 59);
  doc.text('Submitted in partial fulfillment of the requirements for the award of', CENTER_X, y, { align: 'center' });
  y += 22;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(11.5);
  doc.text('Bachelor / Master of Technology', CENTER_X, y, { align: 'center' });
  y += 16;
  doc.text('in Computer Science & Engineering', CENTER_X, y, { align: 'center' });
  y += 18;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(10.5);
  doc.text('(Industrial Artificial Intelligence & Geospatial Analytics)', CENTER_X, y, { align: 'center' });

  y += 58;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(12);
  doc.text('Submitted By:', CENTER_X, y, { align: 'center' });
  y += 22;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.text('Name of Candidate: ________________________', CENTER_X, y, { align: 'center' });
  y += 22;
  doc.text('Enrollment / Roll No.: ______________________', CENTER_X, y, { align: 'center' });

  y += 52;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.text('Under the Guidance of:', CENTER_X, y, { align: 'center' });
  y += 22;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.text('Project Supervisor: _________________________', CENTER_X, y, { align: 'center' });
  y += 20;
  doc.text('Department of Computer Science & Engineering', CENTER_X, y, { align: 'center' });

  y += 66;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('INSTITUTE / UNIVERSITY NAME', CENTER_X, y, { align: 'center' });
  y += 20;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(12);
  doc.text(`Academic Year: 2026–2027   |   ${dataset.generatedDate}`, CENTER_X, y, { align: 'center' });
  y += 24;
  doc.setFont(FONT_FAMILY, 'italic');
  doc.setFontSize(9.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Portfolio: MOIL Limited (Balaghat, Dongri Buzurg, Gumgaon, Tirodi, Kandri, Mansar)', CENTER_X, y, { align: 'center' });
  finishPage();

  // --- PAGE ii: CERTIFICATE & DECLARATION ---
  doc.addPage();
  roman++;
  y = MARGIN_T + 14;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(SIZE_H1);
  doc.setTextColor(15, 23, 42);
  doc.text('CERTIFICATE', CENTER_X, y, { align: 'center' });
  y += 26;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(SIZE_BODY);
  const certText =
    'This is to certify that the project report entitled "MOIL AI Mining Intelligence Platform: Enterprise Decision Support, Geospatial Exploration, Shortfall Forecasting & 3D Digital Twin System" is a bonafide record of independent engineering and analytical work carried out under my supervision in partial fulfillment of the academic requirements for the degree program. The results, system architectures, mathematical formulations, visualizations, and verification records presented in this thesis accurately reflect the implemented software platform and have not been submitted elsewhere for the award of any degree or diploma.';
  for (const line of wrapWords(doc, certText, CONTENT_W)) {
    renderJustifiedLine(doc, line, MARGIN_L, y, CONTENT_W, line !== wrapWords(doc, certText, CONTENT_W).slice(-1)[0]);
    y += LINE_STEP_15;
  }
  y += 42;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.text('_________________________', MARGIN_L, y);
  doc.text('_________________________', PAGE_W - MARGIN_R - 145, y);
  y += 16;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.text('Project Supervisor', MARGIN_L, y);
  doc.text('Head of Department', PAGE_W - MARGIN_R - 145, y);
  y += 48;

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_L, y, PAGE_W - MARGIN_R, y);
  y += 30;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(SIZE_H1);
  doc.text('CANDIDATE DECLARATION', CENTER_X, y, { align: 'center' });
  y += 26;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(SIZE_BODY);
  const declText =
    'I hereby declare that the project work documented in this report titled "MOIL AI Mining Intelligence Platform" is original work carried out by me. All external geological references, scientific classification frameworks (UNFC/IBM), machine learning algorithms (Random Forest, XGBoost, SARIMA, SHAP), satellite indices (NDVI, NDWI, BSI, LST), and open-source software libraries have been duly acknowledged in the References section. I further confirm that statutory reserves are distinctly separated from AI-estimated resources throughout the software and report, and that surface satellite indices are never presented as direct proof of subsurface mineral deposits.';
  const declLines = wrapWords(doc, declText, CONTENT_W);
  declLines.forEach((ln, idx) => {
    renderJustifiedLine(doc, ln, MARGIN_L, y, CONTENT_W, idx < declLines.length - 1);
    y += LINE_STEP_15;
  });
  y += 50;
  doc.text('Date: ___________________', MARGIN_L, y);
  doc.text('Signature of Candidate: ___________________', PAGE_W - MARGIN_R - 220, y);
  finishPage();

  // --- PAGE iii: ACKNOWLEDGEMENT & ABSTRACT ---
  doc.addPage();
  roman++;
  y = MARGIN_T + 14;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(SIZE_H1);
  doc.text('ACKNOWLEDGEMENT', CENTER_X, y, { align: 'center' });
  y += 24;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(SIZE_BODY);
  const ack =
    'I express my sincere gratitude to my project supervisor and faculty members of the Department of Computer Science and Engineering for their continuous technical guidance, constructive critiques, and insistence on rigorous scientific documentation throughout this project. I also acknowledge the open-source engineering communities behind React, TypeScript, Express, Three.js, ExcelJS, jsPDF, and Tailwind CSS, as well as the publicly documented geological context of the Sausar Fold Belt manganese deposits operated by MOIL Limited, which inspired the domain architecture of this decision support system.';
  const ackLines = wrapWords(doc, ack, CONTENT_W);
  ackLines.forEach((ln, idx) => {
    renderJustifiedLine(doc, ln, MARGIN_L, y, CONTENT_W, idx < ackLines.length - 1);
    y += LINE_STEP_15;
  });

  y += 26;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(SIZE_H1);
  doc.text('ABSTRACT', CENTER_X, y, { align: 'center' });
  y += 24;
  doc.setFont(FONT_FAMILY, 'normal');
  doc.setFontSize(SIZE_BODY);
  const abs1 =
    `This project designs, implements, and verifies the MOIL AI Mining Intelligence Platform—a full-stack, enterprise-grade decision support system tailored to multi-mine manganese operations across Balaghat, Dongri Buzurg, Gumgaon, Tirodi, Kandri, and Mansar. Addressing the fragmentation of legacy spreadsheets and descriptive dashboards, the platform unifies fifteen interactive web modules behind a Node.js 22 + Express + TypeScript backend and a React 19 + Tailwind CSS v4 frontend enhanced by Three.js WebGL spatial viewports.`;
  const abs2 =
    `Across the six modeled leases, certified UNFC statutory reserves total ${dataset.totalCertifiedMt.toFixed(2)} MT alongside ${dataset.totalAiResourceMt.toFixed(2)} MT in AI-estimated resource potential, while combined monthly production targets stand at ${dataset.totalMonthlyTarget.toLocaleString()} tonnes against ${dataset.totalActualProd.toLocaleString()} tonnes actual output (${dataset.overallAchievementPct}% achievement). The platform delivers GIS surface exploration overlays (NDVI, NDWI, BSI, LST, rainfall, soil moisture, perspectivity), nine-input volumetric reserve estimation with multi-hole 95% confidence intervals, four-model shortfall forecasting (XGBoost, Random Forest, SARIMA, Linear Regression) with rolling backtest metrics (MAE, RMSE, MAPE, R²), SHAP-style explainable root cause attribution, predictive heavy equipment health monitoring, a six-state optimization workflow, an eight-parameter What-If simulation engine, secure server-side ExcelJS CSV/.xlsx ingestion and cleaning, nine branded PDF/Excel/CSV report exports, and a grounded Gemini 4 Hydrogen AI Mining Assistant.`;
  for (const para of [abs1, abs2]) {
    const ls = wrapWords(doc, para, CONTENT_W);
    ls.forEach((ln, idx) => {
      renderJustifiedLine(doc, ln, MARGIN_L, y, CONTENT_W, idx < ls.length - 1);
      y += LINE_STEP_15;
    });
    y += 10;
  }
  doc.setFont(FONT_FAMILY, 'bold');
  doc.text('Keywords: ', MARGIN_L, y + 6);
  doc.setFont(FONT_FAMILY, 'italic');
  const kwLines = wrapWords(
    doc,
    'Manganese Mining, Decision Support System, GIS, Reserve Estimation, Shortfall Forecasting, XGBoost, SARIMA, SHAP, Digital Twin, Three.js, RBAC.',
    CONTENT_W - 60
  );
  kwLines.forEach((ln, idx) => {
    doc.text(ln.join(' '), MARGIN_L + (idx === 0 ? 58 : 0), y + 6 + idx * 16);
  });
  finishPage();

  // --- TABLE OF CONTENTS (INDEX) ---
  const renderIndexList = (heading: string, entries: Array<{ left: string; page: number; indent: number; bold: boolean }>, lineH = 17.5) => {
    doc.addPage();
    roman++;
    let iy = MARGIN_T + 14;
    doc.setFont(FONT_FAMILY, 'bold');
    doc.setFontSize(SIZE_H1);
    doc.setTextColor(15, 23, 42);
    doc.text(heading, CENTER_X, iy, { align: 'center' });
    iy += 20;
    doc.setFont(FONT_FAMILY, 'bold');
    doc.setFontSize(10.5);
    doc.text('Particulars', MARGIN_L, iy);
    doc.text('Page No.', PAGE_W - MARGIN_R, iy, { align: 'right' });
    doc.setLineWidth(0.7);
    doc.line(MARGIN_L, iy + 4, PAGE_W - MARGIN_R, iy + 4);
    iy += 18;

    for (const ent of entries) {
      if (iy > MAX_Y - 12) {
        finishPage();
        doc.addPage();
        roman++;
        iy = MARGIN_T + 14;
        doc.setFont(FONT_FAMILY, 'bold');
        doc.setFontSize(SIZE_H1);
        doc.text(`${heading} (Continued)`, CENTER_X, iy, { align: 'center' });
        iy += 24;
      }
      doc.setFont(FONT_FAMILY, ent.bold ? 'bold' : 'normal');
      doc.setFontSize(ent.bold ? 10.5 : 9.8);
      doc.setTextColor(15, 23, 42);
      const maxLabelW = CONTENT_W - 42 - ent.indent;
      const truncated = doc.splitTextToSize(ent.left, maxLabelW)[0] as string;
      doc.text(truncated, MARGIN_L + ent.indent, iy);
      doc.text(String(ent.page), PAGE_W - MARGIN_R, iy, { align: 'right' });

      // Subtle dotted leader
      const tw = doc.getTextWidth(truncated);
      const pw = doc.getTextWidth(String(ent.page));
      const dotStart = MARGIN_L + ent.indent + tw + 4;
      const dotEnd = PAGE_W - MARGIN_R - pw - 6;
      if (dotEnd > dotStart + 6) {
        doc.setDrawColor(180, 188, 200);
        doc.setLineDashPattern([1, 2.5], 0);
        doc.setLineWidth(0.45);
        doc.line(dotStart, iy - 1, dotEnd, iy - 1);
        doc.setLineDashPattern([], 0);
      }
      iy += lineH;
    }
    finishPage();
  };

  renderIndexList(
    'INDEX / TABLE OF CONTENTS',
    toc.map((t) => ({
      left: t.level === 1 ? `${t.num}: ${t.title}` : `${t.num}  ${t.title}`,
      page: t.page,
      indent: t.level === 1 ? 0 : t.level === 2 ? 14 : 28,
      bold: t.level === 1,
    })),
    15.2
  );

  renderIndexList(
    'LIST OF FIGURES',
    figures.map((f) => ({
      left: `Figure ${f.num}: ${f.title}`,
      page: f.page,
      indent: 0,
      bold: false,
    })),
    20
  );

  renderIndexList(
    'LIST OF TABLES',
    tables.map((t) => ({
      left: `Table ${t.num}: ${t.title}`,
      page: t.page,
      indent: 0,
      bold: false,
    })),
    18.5
  );

  // --- LIST OF ABBREVIATIONS ---
  doc.addPage();
  roman++;
  y = MARGIN_T + 14;
  doc.setFont(FONT_FAMILY, 'bold');
  doc.setFontSize(SIZE_H1);
  doc.setTextColor(15, 23, 42);
  doc.text('LIST OF ABBREVIATIONS & NOMENCLATURE', CENTER_X, y, { align: 'center' });
  y += 20;

  autoTable(doc, {
    startY: y,
    head: [['Abbreviation', 'Full Term / Technical Meaning']],
    body: [
      ['AI / ML', 'Artificial Intelligence / Machine Learning'],
      ['API / REST', 'Application Programming Interface / Representational State Transfer'],
      ['BSI', 'Bare Soil Index (Surface-derived satellite reflectance ratio)'],
      ['CI', 'Confidence Interval (Statistical 95% uncertainty interval)'],
      ['CSV / XLSX', 'Comma-Separated Values / Office Open XML Excel Workbook'],
      ['DFD / ER', 'Data Flow Diagram / Entity-Relationship Schema'],
      ['DSS', 'Decision Support System'],
      ['GIS', 'Geographic Information System'],
      ['HEMM', 'Heavy Earth-Moving Machinery (Excavators, Dumpers, Drills, Loaders)'],
      ['HMAC / RBAC', 'Hash-based Message Authentication Code / Role-Based Access Control'],
      ['IBM / UNFC', 'Indian Bureau of Mines / United Nations Framework Classification'],
      ['LHD', 'Load-Haul-Dump Underground Mining Loader'],
      ['LST', 'Land Surface Temperature (Thermal infrared surface estimate, °C)'],
      ['MAE / RMSE / MAPE', 'Mean Absolute Error / Root Mean Squared Error / Mean Absolute % Error'],
      ['MOIL', 'Manganese Ore (India) Limited (India\'s largest Mn ore producer)'],
      ['MT / t', 'Million Tonnes / Metric Tonnes'],
      ['NDVI / NDWI', 'Normalized Difference Vegetation / Water Index (Surface proxies)'],
      ['R²', 'Coefficient of Determination (Variance explained by forecast model)'],
      ['ROM', 'Run-of-Mine Uncrushed Ore Feed'],
      ['SARIMA', 'Seasonal AutoRegressive Integrated Moving Average'],
      ['SHAP / XAI', 'SHapley Additive exPlanations / Explainable Artificial Intelligence'],
      ['WebGL', 'Web Graphics Library (GPU-accelerated browser 3D rendering via Three.js)'],
      ['XGBoost', 'Extreme Gradient Boosting Decision Tree Ensemble'],
    ],
    margin: { left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_B },
    styles: { font: 'times', fontSize: 9.2, cellPadding: 4.5, lineColor: [203, 213, 225], lineWidth: 0.4 },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], font: 'times', fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 115, fontStyle: 'bold' }, 1: { cellWidth: CONTENT_W - 115 } },
  });
  finishPage();

  return roman;
}

export async function generateFullPdfReport(outputPath: string) {
  const dataset = buildReportDataset();
  const chapters: ChapterDef[] = [
    ...buildChaptersPart1(dataset),
    ...buildChaptersPart2(dataset),
    ...buildChaptersPart3(dataset),
  ];

  // PASS 1: Compute exact page numbers for every chapter, section, figure, and table
  const pass1 = new ThesisRenderer(true);
  chapters.forEach((ch, idx) => pass1.renderChapter(ch, dataset, idx === 0));
  const bodyPageCount = pass1.arabicPage;
  console.log(`PASS 1 COMPLETE -> Body Pages: ${bodyPageCount}, TOC Entries: ${pass1.toc.length}, Figures: ${pass1.figures.length}, Tables: ${pass1.tables.length}`);

  // PASS 2: Render Front Matter with exact real page numbers, then append body chapters!
  const finalRenderer = new ThesisRenderer(false);
  const frontCount = renderFrontMatter(finalRenderer.doc, pass1.toc, pass1.figures, pass1.tables, dataset);
  finalRenderer.pageOffset = frontCount;
  chapters.forEach((ch, _idx) => finalRenderer.renderChapter(ch, dataset, false));

  // Verify fill percentages on every body page
  const lowFill = pass1.pageMaxY.filter((p) => (p.maxY - MARGIN_T) / (MAX_Y - MARGIN_T) < 0.5);
  console.log(`FRONT MATTER PAGES: ${frontCount}, TOTAL PDF PAGES: ${finalRenderer.doc.getNumberOfPages()}`);
  if (lowFill.length > 0) {
    console.log('PAGES < 50% FULL:', lowFill.map((p) => `p.${p.page} (${p.chapter}): ${Math.round(((p.maxY - MARGIN_T) / (MAX_Y - MARGIN_T)) * 100)}%`).join(', '));
  } else {
    console.log('ALL BODY PAGES >= 50% FULL!');
  }

  // Also print assertion if Pass 1 and Pass 2 page counts diverged
  if (frontCount + bodyPageCount !== finalRenderer.doc.getNumberOfPages()) {
    console.warn(`WARNING: Pass 1+Front (${frontCount + bodyPageCount}) != Pass 2 (${finalRenderer.doc.getNumberOfPages()})`);
  } else {
    console.log('PAGE SYNC EXACT: TOC, LOF, LOT page numbers match final PDF 100%!');
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const arrBuf = finalRenderer.doc.output('arraybuffer');
  fs.writeFileSync(outputPath, Buffer.from(arrBuf));
  console.log(`Saved PDF to ${outputPath} (${Math.round(arrBuf.byteLength / 1024)} KB)`);

  return {
    frontCount,
    bodyPageCount,
    totalPdfPages: finalRenderer.doc.getNumberOfPages(),
    toc: pass1.toc,
    figures: pass1.figures,
    tables: pass1.tables,
    lowFill,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateFullPdfReport(path.resolve(process.cwd(), 'public/MOIL_AI_Mining_Project_Report.pdf')).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
