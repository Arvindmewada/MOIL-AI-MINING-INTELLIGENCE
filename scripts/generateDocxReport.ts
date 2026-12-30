import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { jsPDF } from 'jspdf';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { buildReportDataset } from './reportData.ts';
import { buildChaptersPart1 } from './chaptersPart1.ts';
import { buildChaptersPart2 } from './chaptersPart2.ts';
import { buildChaptersPart3 } from './chaptersPart3.ts';
import { drawVectorChart } from './reportCharts.ts';
import type { ChartId } from './reportCharts.ts';
import type { ChapterDef } from './reportTypes.ts';

// Twips conversion: 1 inch = 1440 twips, 1 pt = 20 twips
const MARGIN_LEFT = 2160; // 1.50 in binding margin
const MARGIN_RIGHT = 1440; // 1.00 in
const MARGIN_TOP = 1440; // 1.00 in
const MARGIN_BOTTOM = 1440; // 1.00 in
const FONT = 'Times New Roman';

// 1.5 line spacing = 360 twips (multiple of 240); 2x gap = 240 twips after (~12pt extra)
const LINE_15 = 360;
const AFTER_PARA = 240;
const AFTER_TITLE = 240;

function renderChartToPng(
  chartId: ChartId,
  heightPt: number,
  dataset: ReturnType<typeof buildReportDataset>,
  tmpDir: string
): Buffer {
  const wPt = 415.28;
  const pdf = new jsPDF({ unit: 'pt', format: [wPt + 4, heightPt + 4] });
  drawVectorChart(pdf, chartId, 2, 2, wPt, heightPt, dataset);
  const pdfFile = path.join(tmpDir, `${chartId}.pdf`);
  const pngFile = path.join(tmpDir, `${chartId}.png`);
  fs.writeFileSync(pdfFile, Buffer.from(pdf.output('arraybuffer')));
  execFileSync('gs', [
    '-dQUIET',
    '-dBATCH',
    '-dNOPAUSE',
    '-I/tmp',
    '-sDEVICE=png16m',
    '-r150',
    `-sOutputFile=${pngFile}`,
    pdfFile,
  ]);
  return fs.readFileSync(pngFile);
}

function makeHeading(text: string, sizeHalfPt: number, align: typeof AlignmentType[keyof typeof AlignmentType], pageBreakBefore = false): Paragraph {
  return new Paragraph({
    pageBreakBefore,
    alignment: align,
    spacing: { line: LINE_15, before: 120, after: AFTER_TITLE },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: sizeHalfPt,
        bold: true,
        color: '0F172A',
      }),
    ],
  });
}

function makeBody(text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: LINE_15, after: AFTER_PARA },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: 24, // 12pt
        color: '111827',
      }),
    ],
  });
}

function makeBullet(text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 420, hanging: 220 },
    spacing: { line: LINE_15, after: 140 },
    children: [
      new TextRun({ text: '•  ', font: FONT, size: 24, bold: true }),
      new TextRun({ text, font: FONT, size: 24 }),
    ],
  });
}

export async function generateFullDocxReport(outputPath: string) {
  const dataset = buildReportDataset();
  const chapters: ChapterDef[] = [
    ...buildChaptersPart1(dataset),
    ...buildChaptersPart2(dataset),
    ...buildChaptersPart3(dataset),
  ];

  // Ensure Ghostscript serif fontmap exists
  const fontmapPath = '/tmp/Fontmap.GS';
  if (!fs.existsSync(fontmapPath)) {
    fs.writeFileSync(
      fontmapPath,
      [
        '/Times-Roman (/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf) ;',
        '/Times-Bold (/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf) ;',
        '/Times-Italic (/usr/share/fonts/truetype/noto/NotoSerif-Italic.ttf) ;',
        '/Times-BoldItalic (/usr/share/fonts/truetype/noto/NotoSerif-BoldItalic.ttf) ;',
        '/NimbusRoman-Regular (/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf) ;',
        '/NimbusRoman-Bold (/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf) ;',
        '/NimbusRoman-Italic (/usr/share/fonts/truetype/noto/NotoSerif-Italic.ttf) ;',
        '/NimbusRoman-BoldItalic (/usr/share/fonts/truetype/noto/NotoSerif-BoldItalic.ttf) ;',
      ].join('\n')
    );
  }

  const tmpDir = '/tmp/moil_docx_charts';
  fs.mkdirSync(tmpDir, { recursive: true });

  const children: Array<Paragraph | Table> = [];

  // --- COVER PAGE ---
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 1200, after: 360 },
      children: [new TextRun({ text: 'A PROJECT REPORT ON', font: FONT, size: 26, bold: true, color: '475569' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new TextRun({ text: 'MOIL AI MINING INTELLIGENCE PLATFORM', font: FONT, size: 32, bold: true, color: '0F172A' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 600 },
      children: [
        new TextRun({
          text: 'ENTERPRISE DECISION SUPPORT, GEOSPATIAL EXPLORATION, SHORTFALL FORECASTING & 3D DIGITAL TWIN SYSTEM',
          font: FONT,
          size: 24,
          bold: true,
          color: '1E293B',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 600, after: 200 },
      children: [new TextRun({ text: 'Submitted in partial fulfillment of the requirements for the award of', font: FONT, size: 24, italics: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160 },
      children: [new TextRun({ text: 'Bachelor / Master of Technology in Computer Science & Engineering', font: FONT, size: 26, bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 700, after: 180 },
      children: [new TextRun({ text: 'Submitted By:', font: FONT, size: 24, bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [new TextRun({ text: 'Name of Candidate: ____________________________', font: FONT, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 560 },
      children: [new TextRun({ text: 'Enrollment / Roll No.: __________________________', font: FONT, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [new TextRun({ text: 'Under the Guidance of: __________________________', font: FONT, size: 24 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 800, after: 120 },
      children: [new TextRun({ text: 'INSTITUTE / UNIVERSITY NAME', font: FONT, size: 28, bold: true })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [new TextRun({ text: `Academic Year: 2026–2027  |  ${dataset.generatedDate}`, font: FONT, size: 24 })],
    })
  );

  // --- ABSTRACT PAGE ---
  children.push(
    makeHeading('ABSTRACT', 28, AlignmentType.CENTER, true),
    makeBody(
      `This project designs, implements, and verifies the MOIL AI Mining Intelligence Platform—a full-stack decision support system covering six Indian manganese mines: Balaghat, Dongri Buzurg, Gumgaon, Tirodi, Kandri, and Mansar. Unifying fifteen interactive modules behind a Node.js 22 + Express + TypeScript backend and a React 19 + Tailwind CSS v4 frontend enhanced by Three.js WebGL spatial viewports, the system addresses fragmented spreadsheet workflows, opaque shortfall diagnostics, and reserve governance.`
    ),
    makeBody(
      `Across the modeled portfolio, certified UNFC reserves total ${dataset.totalCertifiedMt.toFixed(2)} MT separately from ${dataset.totalAiResourceMt.toFixed(2)} MT in AI-estimated geological resource potential, while combined monthly targets stand at ${dataset.totalMonthlyTarget.toLocaleString()} tonnes against ${dataset.totalActualProd.toLocaleString()} tonnes actual output (${dataset.overallAchievementPct}% achievement). The platform delivers GIS surface overlays (NDVI, NDWI, BSI, LST, rainfall, soil moisture, perspectivity), nine-input volumetric reserve estimation with multi-hole 95% confidence intervals, four-model shortfall forecasting (XGBoost, Random Forest, SARIMA, Linear Regression) with rolling backtest metrics, SHAP-style root cause attribution, predictive equipment maintenance, an eight-parameter What-If simulation engine, secure server-side ExcelJS CSV/.xlsx ingestion, nine PDF/Excel/CSV report exports, and a grounded Gemini 4 Hydrogen AI Mining Assistant.`
    )
  );

  // --- INDEX / TABLE OF CONTENTS SUMMARY ---
  children.push(makeHeading('INDEX / TABLE OF CONTENTS', 28, AlignmentType.CENTER, true));
  children.push(
    new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { line: LINE_15, after: 160 },
      children: [
        new TextRun({
          text: 'Note: Exact synchronized page numbers matching every Chapter, Section, Subsection, Figure, and Table are pre-computed in the companion print-ready PDF (MOIL_AI_Mining_Project_Report.pdf, 71 pages). In Microsoft Word, you may also right-click and update pagination fields after any manual edits.',
          font: FONT,
          size: 22,
          italics: true,
          color: '475569',
        }),
      ],
    })
  );
  for (const ch of chapters) {
    children.push(
      new Paragraph({
        spacing: { line: 280, after: 80 },
        children: [
          new TextRun({ text: `${ch.label}: ${ch.title}`, font: FONT, size: 22, bold: true, color: '0F172A' }),
        ],
      })
    );
    for (const blk of ch.blocks) {
      if (blk.type === 'h2') {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { line: 260, after: 40 },
            children: [new TextRun({ text: `${blk.num}  ${blk.title}`, font: FONT, size: 21, color: '334155' })],
          })
        );
      }
    }
  }

  // --- BODY CHAPTERS ---
  for (const ch of chapters) {
    children.push(
      new Paragraph({
        children: [new PageBreak()],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { line: LINE_15, before: 160, after: 60 },
        children: [new TextRun({ text: ch.label, font: FONT, size: 28, bold: true, color: '0F172A' })],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        border: { bottom: { color: '0F172A', space: 8, style: BorderStyle.SINGLE, size: 12 } },
        spacing: { line: LINE_15, after: AFTER_TITLE },
        children: [new TextRun({ text: ch.title, font: FONT, size: 28, bold: true, color: '0F172A' })],
      })
    );

    for (const blk of ch.blocks) {
      switch (blk.type) {
        case 'h2':
          children.push(makeHeading(`${blk.num}  ${blk.title}`, 26, AlignmentType.LEFT));
          break;
        case 'h3':
          children.push(makeHeading(`${blk.num}  ${blk.title}`, 24, AlignmentType.LEFT));
          break;
        case 'p':
          children.push(makeBody(blk.text));
          break;
        case 'bullets':
          blk.items.forEach((it) => children.push(makeBullet(it)));
          break;
        case 'equation':
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              shading: { fill: 'F8FAFC' },
              border: {
                top: { color: 'CBD5E1', size: 4, style: BorderStyle.SINGLE },
                bottom: { color: 'CBD5E1', size: 4, style: BorderStyle.SINGLE },
                left: { color: 'CBD5E1', size: 4, style: BorderStyle.SINGLE },
                right: { color: 'CBD5E1', size: 4, style: BorderStyle.SINGLE },
              },
              spacing: { line: LINE_15, before: 80, after: AFTER_PARA },
              children: [
                new TextRun({ text: `${blk.text}     (${blk.num})`, font: FONT, size: 22, italics: true }),
              ],
            })
          );
          break;
        case 'callout':
          children.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              shading: { fill: 'F8FAFC' },
              border: {
                top: { color: '64748B', size: 6, style: BorderStyle.SINGLE },
                bottom: { color: '64748B', size: 6, style: BorderStyle.SINGLE },
                left: { color: '64748B', size: 6, style: BorderStyle.SINGLE },
                right: { color: '64748B', size: 6, style: BorderStyle.SINGLE },
              },
              spacing: { line: LINE_15, before: 80, after: AFTER_PARA },
              children: [
                new TextRun({ text: `${blk.title}: `, font: FONT, size: 22, bold: true }),
                new TextRun({ text: blk.text, font: FONT, size: 22 }),
              ],
            })
          );
          break;
        case 'figure': {
          const pngBuf = renderChartToPng(blk.chartId, blk.heightPt, dataset, tmpDir);
          const displayW = 540;
          const displayH = Math.round((blk.heightPt / 415.28) * displayW);
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 120, after: 100 },
              children: [
                new ImageRun({
                  type: 'png',
                  data: pngBuf,
                  transformation: { width: displayW, height: displayH },
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: 280, after: AFTER_PARA },
              children: [
                new TextRun({
                  text: `Figure ${blk.num}: ${blk.title}`,
                  font: FONT,
                  size: 21,
                  bold: true,
                  italics: true,
                  color: '1E293B',
                }),
              ],
            })
          );
          break;
        }
        case 'table': {
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { line: 280, before: 120, after: 80 },
              children: [
                new TextRun({
                  text: `Table ${blk.num}: ${blk.title}`,
                  font: FONT,
                  size: 21,
                  bold: true,
                  color: '0F172A',
                }),
              ],
            })
          );
          const headerRow = new TableRow({
            tableHeader: true,
            children: blk.headers.map(
              (h) =>
                new TableCell({
                  shading: { fill: '0F172A' },
                  children: [
                    new Paragraph({
                      spacing: { after: 40, before: 40 },
                      children: [new TextRun({ text: h, font: FONT, size: 17, bold: true, color: 'FFFFFF' })],
                    }),
                  ],
                })
            ),
          });
          const bodyRows = blk.rows.map(
            (r, rIdx) =>
              new TableRow({
                children: r.map(
                  (cell) =>
                    new TableCell({
                      shading: rIdx % 2 === 1 ? { fill: 'F8FAFC' } : undefined,
                      children: [
                        new Paragraph({
                          spacing: { after: 30, before: 30 },
                          children: [new TextRun({ text: String(cell), font: FONT, size: 16, color: '111827' })],
                        }),
                      ],
                    })
                ),
              })
          );
          children.push(
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [headerRow, ...bodyRows],
            }),
            new Paragraph({ spacing: { after: AFTER_PARA }, children: [] })
          );
          break;
        }
      }
    }
  }

  const doc = new Document({
    creator: 'MOIL AI Mining Intelligence Platform',
    title: 'MOIL AI Mining Intelligence Platform — Project Report',
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4 in twips
            margin: {
              top: MARGIN_TOP,
              right: MARGIN_RIGHT,
              bottom: MARGIN_BOTTOM,
              left: MARGIN_LEFT,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    size: 24, // 12pt
                    color: '0F172A',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, buf);
  console.log(`Saved DOCX to ${outputPath} (${Math.round(buf.byteLength / 1024)} KB)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  generateFullDocxReport(path.resolve(process.cwd(), 'public/MOIL_AI_Mining_Project_Report.docx')).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
