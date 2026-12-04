/**
 * The keypad's pixel art (src/components/game/Pad.astro), drawn when the page is built: discs for
 * the stick and the A/B buttons, a pill for the small buttons. Each is an <svg> of 1-art-pixel
 * rectangles (runs of one colour merged) with crisp edges, so it scales by whole pixels like the
 * game's own art. The look came from the approved mockup (keypad-steel-v4, 2026-12-04).
 */

const OUTLINE = '#0d0b1a';

interface DiscColours {
  fill: string;
  /** The dark rim along its lower part. */
  rim: string;
  /** The lit arc at its top left. */
  lit: string;
  /** The ring round it; the page's ink unless given. */
  edge?: string;
}

/** Turns rows of colour keys ('.' for none) into an <svg>, `scale` CSS px to an art pixel. */
function toSvg(rows: string[], colours: Record<string, string>, scale: number, cls = '') {
  const width = Math.max(...rows.map((r) => r.length));
  const rects: string[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const key = row[x];
      if (key === '.') {
        x++;
        continue;
      }
      let n = 1;
      while (row[x + n] === key) n++;
      rects.push(`<rect x="${x}" y="${y}" width="${n}" height="1" fill="${colours[key]}"/>`);
      x += n;
    }
  });
  const c = cls ? ` class="${cls}"` : '';
  return `<svg${c} width="${width * scale}" height="${rows.length * scale}" viewBox="0 0 ${width} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects.join('')}</svg>`;
}

/** The rows of a disc `d` art pixels across: ring, lit arc top left, dark rim at the bottom. */
function discRows(d: number) {
  const r = d / 2;
  const rows: string[] = [];
  for (let y = 0; y < d; y++) {
    let row = '';
    for (let x = 0; x < d; x++) {
      const dx = x + 0.5 - r;
      const dy = y + 0.5 - r;
      const dist = Math.hypot(dx, dy);
      if (dist > r) row += '.';
      else if (dist > r - 1) row += 'k';
      else if (dy > r * 0.45) row += 'm';
      else if (dist > r - 2.2 && dx < 0 && dy < 0) row += 'h';
      else row += 'f';
    }
    rows.push(row);
  }
  return rows;
}

export function discSvg(d: number, colours: DiscColours, scale: number, cls = '') {
  return toSvg(discRows(d), { k: colours.edge ?? OUTLINE, f: colours.fill, m: colours.rim, h: colours.lit }, scale, cls);
}

/** The stick's well: a steel ring with a dark hollow, `d` art pixels across. */
export function wellSvg(d: number, scale: number, cls = '') {
  const r = d / 2;
  const rows = discRows(d).map((row, y) =>
    [...row]
      .map((key, x) => (key !== '.' && key !== 'k' && Math.hypot(x + 0.5 - r, y + 0.5 - r) < r - 2.5 ? 'w' : key))
      .join(''),
  );
  return toSvg(rows, { k: OUTLINE, f: '#3a3545', m: '#2a2833', h: '#5b566b', w: OUTLINE }, scale, cls);
}

/** A small flat button, `w` by `h` art pixels: dark ring, a lit top half. */
export function pillSvg(w: number, h: number, scale: number, cls = '') {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
      if (corner) row += '.';
      else if (x === 0 || x === w - 1 || y === 0 || y === h - 1) row += 'k';
      else row += y < h / 2 ? 'p' : 'q';
    }
    rows.push(row);
  }
  return toSvg(rows, { k: OUTLINE, p: '#3a3545', q: '#2a2833' }, scale, cls);
}
