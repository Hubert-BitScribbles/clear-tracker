// The month or year in review as a PDF, made on the device (1.8.0, as in
// Fudge Drops): nothing is sent anywhere. Review.tsx builds a plain model of
// what's on screen (the sections chosen under "What to include") with the
// app's own wording; this draws it on Letter or A4 pages in the app's own
// fonts (Inter, and Space Grotesk for the title and big numbers), embedded
// and cut down to the letters used, about 10 KB (Hubert, 9 Dec 2026). They
// are the WOFF files, precached for offline use (vite.config.ts): fontkit
// can't subset WOFF2. If they can't be loaded it falls back to Helvetica,
// which every PDF reader has built in; anything Helvetica lacks becomes its
// plain letter. Loaded only when a report is opened.

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import interRegular from '@fontsource/inter/files/inter-latin-400-normal.woff?url';
import interBold from '@fontsource/inter/files/inter-latin-600-normal.woff?url';
import groteskBold from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff?url';

type Fonts = NonNullable<PdfModel['fonts']>;
let fontsOnce: Promise<Fonts | undefined> | undefined;

/** The app's fonts for the PDF, fetched once; undefined if they can't be had. */
export function appFonts(): Promise<Fonts | undefined> {
  const get = async (url: string) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(url);
    return r.arrayBuffer();
  };
  fontsOnce ??= Promise.all([get(interRegular), get(interBold), get(groteskBold)]).then(
    ([regular, bold, title]) => ({ regular, bold, title }),
    () => {
      fontsOnce = undefined; // try again next time
      return undefined;
    },
  );
  return fontsOnce;
}

export type PdfLevel = 'clear' | 'a-few' | 'moderate' | 'a-lot';

export type PdfBlock =
  | { kind: 'text'; text: string; style?: 'big' | 'muted' | 'foot' }
  | { kind: 'stats'; items: { value: string; of?: string; label: string }[] }
  | { kind: 'legend'; items: { level: PdfLevel; label: string }[] }
  | { kind: 'calendar'; weekdays: string[]; cells: ({ day: number; level: PdfLevel | null; future: boolean } | null)[] }
  | { kind: 'bars'; rows: { label: string; segs: { level: PdfLevel | 'none'; n: number }[] }[] }
  | { kind: 'chart'; type: 'bars' | 'line'; points: { label: string; value: number | null }[] }
  | { kind: 'list'; rows: [string, string][] };

export interface PdfModel {
  app: string; // "Clear Tracker"
  title: string; // "November 2026 in review"
  sub: string; // "Nov 1–Nov 30, 2026 · 30 of 30 days logged"
  sections: { heading?: string; blocks: PdfBlock[] }[];
  generated: string;
  paper: 'letter' | 'a4';
  /** The app's own fonts (WOFF bytes), embedded and subset; Helvetica without. */
  fonts?: { regular: ArrayBuffer; bold: ArrayBuffer; title: ArrayBuffer };
}

const SIZE = { letter: [612, 792], a4: [595.28, 841.89] } as const;
const M = 48; // margin, points

// The app's light palette (tokens.css), so paper matches the screen.
const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const INK = hex('#14171C');
const INK2 = hex('#3A404A');
const MUTED = hex('#6B6E73');
const RULE = hex('#DEE1E5');
const TEAL = hex('#0E8175');
const FILL: Record<PdfLevel | 'none', RGB> = { clear: hex('#C6E7E1'), 'a-few': hex('#F4E8CC'), moderate: hex('#E9D7CB'), 'a-lot': hex('#D9B5A0'), none: hex('#DEE1E5') };
const EDGE: Record<PdfLevel, RGB> = { clear: hex('#9BD6CC'), 'a-few': hex('#E5D2A6'), moderate: hex('#D8BCA8'), 'a-lot': hex('#C49A82') };
const MARK: Record<PdfLevel, RGB> = { clear: hex('#0E8175'), 'a-few': hex('#8A6420'), moderate: hex('#8C5643'), 'a-lot': hex('#6E3B2A') };
const TICKS: Record<PdfLevel, number> = { clear: 0, 'a-few': 1, moderate: 2, 'a-lot': 3 };

// Characters Helvetica (WinAnsi) can't show, mapped to near equivalents.
const SWAP: Record<string, string> = { '≈': '~', '→': '->', '←': '<-', '−': '-', ' ': ' ', ' ': ' ', ' ': ' ', '✓': '', '★': '*', '○': 'o' };

export async function reportPdf(model: PdfModel): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(model.title);
  doc.setCreator(model.app);
  doc.setProducer(model.app);
  let font: PDFFont, bold: PDFFont, heading: PDFFont;
  if (model.fonts) {
    const fontkit = (await import('@pdf-lib/fontkit')).default;
    doc.registerFontkit(fontkit);
    [font, bold, heading] = await Promise.all([
      doc.embedFont(model.fonts.regular, { subset: true }),
      doc.embedFont(model.fonts.bold, { subset: true }),
      doc.embedFont(model.fonts.title, { subset: true }),
    ]);
  } else {
    font = await doc.embedFont(StandardFonts.Helvetica);
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
    heading = bold;
  }
  const [W, H] = SIZE[model.paper];
  const inner = W - 2 * M;

  const ok = new Map<string, boolean>();
  const safe = (s: string) =>
    [...s]
      .map((ch) => {
        if (model.fonts && ch !== '\u202F' && ch !== '\u2009') return ch;
        if (ch in SWAP) return SWAP[ch];
        if (!ok.has(ch)) {
          try {
            font.encodeText(ch);
            ok.set(ch, true);
          } catch {
            ok.set(ch, false);
          }
        }
        return ok.get(ch) ? ch : ch.normalize('NFD').replace(/[^\x20-\x7E]/g, '') || '?';
      })
      .join('');

  const wrap = (text: string, f: PDFFont, size: number, width: number): string[] => {
    const out: string[] = [];
    for (const para of safe(text).split('\n')) {
      let line = '';
      for (const word of para.split(' ')) {
        const tryLine = line ? `${line} ${word}` : word;
        if (f.widthOfTextAtSize(tryLine, size) <= width || !line) line = tryLine;
        else {
          out.push(line);
          line = word;
        }
      }
      out.push(line);
    }
    return out;
  };

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M; // the top of what's drawn next
  const room = (h: number) => {
    if (y - h < M + 16) {
      page = doc.addPage([W, H]);
      y = H - M;
    }
  };
  const text = (s: string, x: number, yy: number, size: number, f = font, color = INK) =>
    page.drawText(safe(s), { x, y: yy, size, font: f, color });
  const centred = (s: string, cx: number, yy: number, size: number, f = font, color = INK) =>
    text(s, cx - f.widthOfTextAtSize(safe(s), size) / 2, yy, size, f, color);
  const rounded = (x: number, yTop: number, w: number, h: number, r: number, fill: RGB, edge?: RGB) => {
    const p = `M ${r} 0 H ${w - r} Q ${w} 0 ${w} ${r} V ${h - r} Q ${w} ${h} ${w - r} ${h} H ${r} Q 0 ${h} 0 ${h - r} V ${r} Q 0 0 ${r} 0 Z`;
    page.drawSvgPath(p, { x, y: yTop, color: fill, borderColor: edge, borderWidth: edge ? 0.75 : 0 });
  };
  const paragraph = (s: string, size: number, f: PDFFont, color: RGB, lead: number, width = inner, x = M) => {
    for (const line of wrap(s, f, size, width)) {
      room(lead);
      text(line, x, y - size, size, f, color);
      y -= lead;
    }
  };

  // ---- Head: the app's name small, the period as the title, then the range.
  text(model.app, M, y - 9, 9, bold, TEAL);
  y -= 30;
  paragraph(model.title, 20, heading, INK, 25);
  y -= 2;
  paragraph(model.sub, 10, font, MUTED, 14);
  y -= 6;

  const drawBlock = (b: PdfBlock) => {
    switch (b.kind) {
      case 'text': {
        const [size, f, color, lead] =
          b.style === 'big' ? [14, heading, INK, 19] : b.style === 'muted' ? [10, font, MUTED, 14] : b.style === 'foot' ? [8.5, font, MUTED, 12] : [10.5, font, INK2, 15];
        paragraph(b.text, size, f, color, lead);
        y -= 4;
        break;
      }
      case 'stats': {
        room(52);
        const w = inner / b.items.length;
        b.items.forEach((it, i) => {
          const cx = M + w * i + w / 2;
          const vw = heading.widthOfTextAtSize(safe(it.value), 22);
          const ow = it.of ? font.widthOfTextAtSize(safe(` ${it.of}`), 12) : 0;
          text(it.value, cx - (vw + ow) / 2, y - 22, 22, heading);
          if (it.of) text(` ${it.of}`, cx - (vw + ow) / 2 + vw, y - 22, 12, font, MUTED);
          centred(it.label, cx, y - 38, 9, font, MUTED);
        });
        y -= 50;
        break;
      }
      case 'legend': {
        room(18);
        let x = M;
        for (const it of b.items) {
          rounded(x, y - 2, 10, 10, 2.5, FILL[it.level], EDGE[it.level]);
          text(it.label, x + 14, y - 10, 9.5, font, INK2);
          x += 14 + font.widthOfTextAtSize(safe(it.label), 9.5) + 14;
        }
        y -= 20;
        break;
      }
      case 'calendar': {
        const cw = Math.min(inner, 300);
        const x0 = M + (inner - cw) / 2;
        const col = cw / 7;
        const cell = col - 5;
        room(16 + col * Math.ceil(b.cells.length / 7)); // kept together on one page
        b.weekdays.forEach((d, i) => centred(d, x0 + col * i + col / 2, y - 9, 8.5, font, MUTED));
        y -= 16;
        for (let r = 0; r * 7 < b.cells.length; r++) {
          room(col);
          b.cells.slice(r * 7, r * 7 + 7).forEach((c, i) => {
            if (!c) return;
            const x = x0 + col * i + 2.5;
            const top = y - 2.5;
            const color = c.future ? MUTED : INK;
            if (c.level) rounded(x, top, cell, cell, 6, FILL[c.level]);
            centred(String(c.day), x + cell / 2, top - cell * 0.68, 9.5, font, c.future ? MUTED : color);
            if (c.level === 'clear') page.drawCircle({ x: x + cell / 2, y: top - cell * 0.24, size: 2.4, color: MARK.clear });
            const n = c.level ? TICKS[c.level] : 0;
            for (let k = 0; k < n; k++) {
              const tx = x + cell / 2 - (n * 3 + (n - 1) * 1.6) / 2 + k * 4.6;
              page.drawRectangle({ x: tx, y: top - cell * 0.24 - 1.5, width: 3, height: 3, color: MARK[c.level as PdfLevel] });
            }
          });
          y -= col;
        }
        y -= 6;
        break;
      }
      case 'bars': {
        const lw = 34;
        room(b.rows.length * 16 + 4); // kept together on one page
        for (const row of b.rows) {
          text(row.label, M, y - 10, 9, font, MUTED);
          const total = row.segs.reduce((a, s) => a + s.n, 0) || 1;
          let x = M + lw;
          const bw = inner - lw;
          for (const s of row.segs) {
            if (!s.n) continue;
            const w = (bw * s.n) / total;
            page.drawRectangle({ x, y: y - 12, width: w, height: 10, color: FILL[s.level], borderColor: s.level === 'none' ? undefined : EDGE[s.level], borderWidth: s.level === 'none' ? 0 : 0.5 });
            x += w;
          }
          y -= 16;
        }
        y -= 4;
        break;
      }
      case 'chart': {
        const h = 90;
        room(h + 22);
        const vals = b.points.map((p) => p.value).filter((v): v is number => v !== null);
        const max = Math.max(1, ...vals);
        const step = inner / b.points.length;
        const base = y - h;
        page.drawLine({ start: { x: M, y: base }, end: { x: M + inner, y: base }, thickness: 0.5, color: RULE });
        text(String(Math.round(max)), M - 4 - font.widthOfTextAtSize(String(Math.round(max)), 7.5), y - 8, 7.5, font, MUTED);
        let prev: { x: number; y: number } | null = null;
        b.points.forEach((p, i) => {
          const cx = M + step * i + step / 2;
          centred(p.label, cx, base - 11, 7.5, font, MUTED);
          if (p.value === null) {
            prev = null;
            return;
          }
          const vy = base + ((h - 10) * p.value) / max;
          if (b.type === 'bars') {
            const bw = Math.min(step * 0.6, 26);
            if (vy > base) page.drawRectangle({ x: cx - bw / 2, y: base, width: bw, height: vy - base, color: FILL.clear, borderColor: EDGE.clear, borderWidth: 0.5 });
          } else {
            if (prev) page.drawLine({ start: prev, end: { x: cx, y: vy }, thickness: 1.5, color: TEAL });
            page.drawCircle({ x: cx, y: vy, size: 2.2, color: TEAL });
            prev = { x: cx, y: vy };
          }
        });
        y = base - 20;
        break;
      }
      case 'list': {
        for (const [a, b2] of b.rows) {
          const rw = font.widthOfTextAtSize(safe(b2), 9.5);
          const lines = wrap(a, font, 10.5, inner - rw - 16);
          room(lines.length * 14 + 6);
          lines.forEach((l, i) => text(l, M, y - 11 - i * 14, 10.5, font, INK));
          text(b2, M + inner - rw, y - 11, 9.5, font, MUTED);
          y -= lines.length * 14 + 6;
          page.drawLine({ start: { x: M, y: y + 2 }, end: { x: M + inner, y: y + 2 }, thickness: 0.5, color: RULE });
        }
        y -= 4;
        break;
      }
    }
  };

  // Roughly how tall a block is, so a heading stays with what follows it.
  const tall = (b: PdfBlock) =>
    b.kind === 'bars' ? b.rows.length * 16 + 4
    : b.kind === 'calendar' ? 22 + (Math.min(inner, 300) / 7) * Math.ceil(b.cells.length / 7)
    : b.kind === 'chart' ? 112 : b.kind === 'stats' ? 50 : 30;
  for (const s of model.sections) {
    if (s.heading) {
      room(40 + (s.blocks[0] ? tall(s.blocks[0]) : 0));
      y -= 12;
      text(s.heading.toUpperCase(), M, y - 8.5, 8.5, font, MUTED);
      y -= 13;
      page.drawLine({ start: { x: M, y }, end: { x: M + inner, y }, thickness: 0.5, color: RULE });
      y -= 8;
    }
    s.blocks.forEach(drawBlock);
  }

  // How it was made, after the last section; page n of N at each foot.
  y -= 14;
  paragraph(model.generated, 8.5, font, MUTED, 12);
  const pages = doc.getPages();
  if (pages.length > 1)
    pages.forEach((p, i) => {
      page = p;
      const n = `${i + 1} / ${pages.length}`;
      text(n, W - M - font.widthOfTextAtSize(n, 8), M - 18, 8, font, MUTED);
    });
  return doc.save();
}
