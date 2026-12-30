import type { ChartId } from './reportCharts.ts';

export type DocBlock =
  | { type: 'h2'; num: string; title: string }
  | { type: 'h3'; num: string; title: string }
  | { type: 'p'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'equation'; text: string; num: string }
  | { type: 'callout'; title: string; text: string }
  | {
      type: 'table';
      num: string;
      title: string;
      headers: string[];
      rows: Array<Array<string | number>>;
      colWidths?: number[]; // relative weights
      fontSize?: number;
    }
  | {
      type: 'figure';
      num: string;
      title: string;
      chartId: ChartId;
      heightPt: number;
    };

export interface ChapterDef {
  label: string; // e.g. "CHAPTER 1" or "APPENDIX A" or "REFERENCES"
  title: string; // e.g. "INTRODUCTION"
  tocPrefix?: string; // e.g. "1"
  blocks: DocBlock[];
}
