type Kind = 'equal' | 'insert' | 'delete';

// Offsets are half-open Unicode scalar indexes into the original string.
export interface SourceSpan {
  start: number;
  end: number;
  text: string;
  // Absolute scalar indexes of punctuation omitted from matching.
  ignored: number[];
}

export interface CompareRun {
  kind: Kind;
  left: SourceSpan;
  right: SourceSpan;
}

const punctuation = /\p{P}/u;

function matchingScalars(scalars: string[], punct: 'keep' | 'ignore'): string[] {
  return punct === 'keep' ? scalars : scalars.filter((c) => !punctuation.test(c));
}

// An edit path over matching scalars. Myers' frontier records only visited
// diagonals, so long near-identical passages do not require an N-by-M table.
function editPath(left: string[], right: string[]): Kind[] {
  const n = left.length;
  const m = right.length;
  if (!n) return Array<Kind>(m).fill('insert');
  if (!m) return Array<Kind>(n).fill('delete');
  // Trim equal ends before searching the differences.
  let prefix = 0;
  while (prefix < n && prefix < m && left[prefix] === right[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix
    && left[n - suffix - 1] === right[m - suffix - 1]) suffix++;
  if (prefix || suffix) {
    return Array<Kind>(prefix).fill('equal').concat(
      editPath(left.slice(prefix, n - suffix), right.slice(prefix, m - suffix)),
      Array<Kind>(suffix).fill('equal'),
    );
  }
  const trace: Map<number, number>[] = [];
  let frontier = new Map<number, number>([[1, 0]]);
  const get = (v: Map<number, number>, k: number) => v.get(k) ?? -Infinity;
  for (let d = 0; d <= n + m; d++) {
    // Bound the trace for very dissimilar texts; exact linear-space LCS
    // remains available rather than storing a quadratic number of diagonals.
    if (d > 256) return linearPath(left, right);
    trace.push(frontier);
    const next = new Map<number, number>();
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && get(frontier, k - 1) < get(frontier, k + 1))
        ? get(frontier, k + 1) : get(frontier, k - 1) + 1;
      let y = x - k;
      while (x < n && y < m && left[x] === right[y]) {
        x++; y++;
      }
      next.set(k, x);
      if (x >= n && y >= m) {
        const reversed: Kind[] = [];
        x = n; y = m;
        for (let step = d; step >= 0; step--) {
          const previous = trace[step];
          const diagonal = x - y;
          const prior = diagonal === -step
            || (diagonal !== step && get(previous, diagonal - 1) < get(previous, diagonal + 1))
            ? diagonal + 1 : diagonal - 1;
          const px = get(previous, prior);
          const py = px - prior;
          while (x > px && y > py) {
            reversed.push('equal'); x--; y--;
          }
          if (step > 0) {
            if (x === px) { reversed.push('insert'); y--; }
            else { reversed.push('delete'); x--; }
          }
        }
        return reversed.reverse();
      }
    }
    frontier = next;
  }
  throw new Error('No comparison path found');
}

// Hirschberg LCS: a bounded-memory fallback for high edit distance.
function lcsRow(a: string[], b: string[]): Uint32Array {
  const row = new Uint32Array(b.length + 1);
  for (const scalar of a) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const previous = row[j];
      row[j] = scalar === b[j - 1] ? diagonal + 1 : Math.max(row[j], row[j - 1]);
      diagonal = previous;
    }
  }
  return row;
}

function splitPoint(a: string[], b: string[], middle: number): number {
  const forward = lcsRow(a.slice(0, middle), b);
  const backward = lcsRow(a.slice(middle).reverse(), b.slice().reverse());
  let best = -1;
  let split = 0;
  for (let j = 0; j <= b.length; j++) {
    const score = forward[j] + backward[b.length - j];
    if (score > best) { best = score; split = j; }
  }
  return split;
}

function linearPath(a: string[], b: string[]): Kind[] {
  if (a.length === 0) return Array<Kind>(b.length).fill('insert');
  if (b.length === 0) return Array<Kind>(a.length).fill('delete');
  if (a.length === 1) {
    const match = b.indexOf(a[0]);
    if (match < 0) return ['delete', ...Array<Kind>(b.length).fill('insert')];
    return Array<Kind>(match).fill('insert').concat(
      ['equal'], Array<Kind>(b.length - match - 1).fill('insert'),
    );
  }
  const middle = Math.floor(a.length / 2);
  const split = splitPoint(a, b, middle);
  return linearPath(a.slice(0, middle), b.slice(0, split)).concat(
    linearPath(a.slice(middle), b.slice(split)),
  );
}

/**
 * Produce ordered equal/insert/delete runs. Each run includes exact source
 * slices on both sides (including ignored punctuation) and absolute scalar
 * offsets; joining left or right text reconstructs the corresponding input.
 * An equal run may contain differing punctuation in ignore mode. Removing
 * the explicitly indexed ignored punctuation leaves identical matching
 * content on both sides of every equal run.
 */
export function compareText(left: string, right: string, punct: 'keep' | 'ignore'): CompareRun[] {
  const a = Array.from(left);
  const b = Array.from(right);
  const path = editPath(matchingScalars(a, punct), matchingScalars(b, punct));
  const runs: CompareRun[] = [];
  let i = 0;
  let j = 0;

  function append(kind: Kind, aEnd: number, bEnd: number, ignored: boolean) {
    if (i === aEnd && j === bEnd) return;
    let run = runs.at(-1);
    if (run?.kind !== kind) {
      run = {
        kind,
        left: { start: i, end: i, text: '', ignored: [] },
        right: { start: j, end: j, text: '', ignored: [] },
      };
      runs.push(run);
    }
    if (ignored) {
      for (let p = i; p < aEnd; p++) run.left.ignored.push(p);
      for (let p = j; p < bEnd; p++) run.right.ignored.push(p);
    }
    run.left.end = aEnd;
    run.right.end = bEnd;
    i = aEnd; j = bEnd;
  }

  function skipPunctuation() {
    if (punct === 'keep') return;
    let aEnd = i;
    let bEnd = j;
    while (aEnd < a.length && punctuation.test(a[aEnd])) aEnd++;
    while (bEnd < b.length && punctuation.test(b[bEnd])) bEnd++;
    append('equal', aEnd, bEnd, true);
  }

  for (const kind of path) {
    skipPunctuation();
    append(kind, i + (kind === 'insert' ? 0 : 1), j + (kind === 'delete' ? 0 : 1), false);
  }
  skipPunctuation();
  for (const run of runs) {
    run.left.text = a.slice(run.left.start, run.left.end).join('');
    run.right.text = b.slice(run.right.start, run.right.end).join('');
  }
  return runs;
}
