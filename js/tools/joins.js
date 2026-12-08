// SQL joins on small in-memory tables, for the Databases revision topic.

export const STUDENTS = [
  { student_id: 1, name: 'Aisha' },
  { student_id: 2, name: 'Ben' },
  { student_id: 3, name: 'Chloe' },
  { student_id: 4, name: 'Dev' },
];

export const ENROLMENTS = [
  { student_id: 1, module: 'Databases' },
  { student_id: 1, module: 'Networks' },
  { student_id: 3, module: 'Operating Systems' },
  { student_id: 5, module: 'Algorithms' },
];

/**
 * join(left, right, key, type) → rows of { left, right } where either side
 * may be null (shown as NULL in the result table).
 */
export function join(left, right, key, type = 'inner') {
  const rows = [];
  const matchedRight = new Set();
  for (const l of left) {
    const matches = right.filter((r) => r[key] === l[key]);
    for (const r of matches) {
      rows.push({ left: l, right: r });
      matchedRight.add(r);
    }
    if (!matches.length && (type === 'left' || type === 'full')) rows.push({ left: l, right: null });
  }
  if (type === 'right' || type === 'full') {
    for (const r of right) if (!matchedRight.has(r)) rows.push({ left: null, right: r });
  }
  if (type === 'right') {
    // Keep right-table order for readability.
    rows.sort((a, b) => right.indexOf(a.right) - right.indexOf(b.right));
  }
  return rows;
}

export const JOIN_SQL = {
  inner: 'SELECT s.name, e.module\nFROM students s\nINNER JOIN enrolments e ON s.student_id = e.student_id;',
  left: 'SELECT s.name, e.module\nFROM students s\nLEFT JOIN enrolments e ON s.student_id = e.student_id;',
  right: 'SELECT s.name, e.module\nFROM students s\nRIGHT JOIN enrolments e ON s.student_id = e.student_id;',
  full: 'SELECT s.name, e.module\nFROM students s\nFULL OUTER JOIN enrolments e ON s.student_id = e.student_id;',
};

export const JOIN_NOTES = {
  inner: 'Only rows with a match on both sides. Ben and Dev have no enrolments, and nobody is student 5, so they all disappear.',
  left: 'Every student, matched where possible. Students with no enrolments get NULL for module.',
  right: "Every enrolment, matched where possible. Student 5 doesn't exist, so name is NULL.",
  full: 'Everything from both tables. Unmatched rows on either side are padded with NULLs.',
};
