// Longest common subsequence, filled in one table cell at a time.

export const LCS_PSEUDO = [
  'procedure LCS(a, b)',
  '  T ← (|a|+1) × (|b|+1) table of zeros',
  '  for i from 1 to |a|',
  '    for j from 1 to |b|',
  '      if a[i−1] = b[j−1]',
  '        T[i][j] ← T[i−1][j−1] + 1        ▹ extend a match',
  '      else',
  '        T[i][j] ← max(T[i−1][j], T[i][j−1]) ▹ best without one char',
  '  walk back from T[|a|][|b|] to read off the subsequence',
];

export function lcsFrames(aIn, bIn) {
  const a = String(aIn).slice(0, 12);
  const b = String(bIn).slice(0, 12);
  const T = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(null));
  for (let i = 0; i <= a.length; i++) T[i][0] = 0;
  for (let j = 0; j <= b.length; j++) T[0][j] = 0;
  const frames = [];
  const snap = (line, message, cell = null, refs = [], path = [], result = null) =>
    frames.push({ a, b, table: T.map((r) => r.slice()), line, message, cell, refs, path, result });

  snap(1, 'Row 0 and column 0 are 0: an empty string has nothing in common with anything.');

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        T[i][j] = T[i - 1][j - 1] + 1;
        snap(5, `"${a[i - 1]}" = "${b[j - 1]}": a match! Take the diagonal (${T[i - 1][j - 1]}) and add 1 → ${T[i][j]}.`, [i, j], [[i - 1, j - 1]]);
      } else {
        T[i][j] = Math.max(T[i - 1][j], T[i][j - 1]);
        snap(
          7,
          `"${a[i - 1]}" ≠ "${b[j - 1]}": take the larger of above (${T[i - 1][j]}) and left (${T[i][j - 1]}) → ${T[i][j]}.`,
          [i, j],
          [
            [i - 1, j],
            [i, j - 1],
          ],
        );
      }
    }
  }

  // Trace back to recover one LCS.
  const path = [];
  let i = a.length;
  let j = b.length;
  const chars = [];
  while (i > 0 && j > 0) {
    path.push([i, j]);
    if (a[i - 1] === b[j - 1]) {
      chars.push(a[i - 1]);
      i--;
      j--;
    } else if (T[i - 1][j] >= T[i][j - 1]) i--;
    else j--;
    snap(8, `Walking back… diagonal moves are matched characters: "${[...chars].reverse().join('')}"`, null, [], path.slice());
  }
  const result = chars.reverse().join('');
  snap(-1, `The longest common subsequence is "${result}" (length ${result.length}).`, null, [], path.slice(), result);
  return frames;
}

export function lcs(a, b) {
  const frames = lcsFrames(a, b);
  return frames[frames.length - 1].result;
}
