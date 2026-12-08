import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseIPv4, toIPv4, toBinary, parseCIDR, subnet, split, scopeOf, addressClass } from '../js/tools/subnet.js';
import { schedule } from '../js/tools/scheduler.js';
import { join, STUDENTS, ENROLMENTS } from '../js/tools/joins.js';

test('IPv4 parsing round-trips and rejects junk', () => {
  assert.equal(toIPv4(parseIPv4('192.168.1.10')), '192.168.1.10');
  assert.equal(parseIPv4('256.1.1.1'), null);
  assert.equal(parseIPv4('1.2.3'), null);
  assert.equal(parseIPv4('a.b.c.d'), null);
  assert.equal(toBinary(parseIPv4('192.168.0.1')), '11000000.10101000.00000000.00000001');
});

test('a /24 subnet', () => {
  const s = subnet(parseIPv4('192.168.1.130'), 24);
  assert.equal(toIPv4(s.network), '192.168.1.0');
  assert.equal(toIPv4(s.broadcast), '192.168.1.255');
  assert.equal(toIPv4(s.mask), '255.255.255.0');
  assert.equal(toIPv4(s.first), '192.168.1.1');
  assert.equal(toIPv4(s.last), '192.168.1.254');
  assert.equal(s.usable, 254);
  assert.equal(s.scope, 'Private (RFC 1918)');
});

test('a /27 subnet', () => {
  const s = subnet(parseIPv4('10.0.0.77'), 27);
  assert.equal(toIPv4(s.network), '10.0.0.64');
  assert.equal(toIPv4(s.broadcast), '10.0.0.95');
  assert.equal(toIPv4(s.mask), '255.255.255.224');
  assert.equal(toIPv4(s.wildcard), '0.0.0.31');
  assert.equal(s.usable, 30);
});

test('edge prefixes /0, /31 and /32', () => {
  assert.equal(subnet(parseIPv4('8.8.8.8'), 32).usable, 1);
  assert.equal(subnet(parseIPv4('8.8.8.8'), 31).usable, 2);
  const all = subnet(parseIPv4('1.2.3.4'), 0);
  assert.equal(toIPv4(all.network), '0.0.0.0');
  assert.equal(toIPv4(all.broadcast), '255.255.255.255');
});

test('CIDR parsing', () => {
  assert.deepEqual(parseCIDR('10.1.2.3/8'), { ip: parseIPv4('10.1.2.3'), prefix: 8 });
  assert.equal(parseCIDR('10.1.2.3/33'), null);
  assert.equal(parseCIDR('10.1.2.3'), null);
});

test('splitting a network', () => {
  const parts = split(parseIPv4('192.168.0.0'), 24, 2);
  assert.deepEqual(
    parts.map((p) => `${toIPv4(p.network)}/${p.prefix}`),
    ['192.168.0.0/26', '192.168.0.64/26', '192.168.0.128/26', '192.168.0.192/26'],
  );
});

test('address scope and class', () => {
  assert.equal(scopeOf(parseIPv4('172.20.1.1')), 'Private (RFC 1918)');
  assert.equal(scopeOf(parseIPv4('172.32.1.1')), 'Public');
  assert.equal(scopeOf(parseIPv4('127.0.0.1')), 'Loopback');
  assert.equal(addressClass(parseIPv4('150.1.1.1')), 'B');
});

// Classic textbook example: P1(0,8) P2(1,4) P3(2,9) P4(3,5)
const PROCS = [
  { id: 'P1', arrival: 0, burst: 8, priority: 3 },
  { id: 'P2', arrival: 1, burst: 4, priority: 1 },
  { id: 'P3', arrival: 2, burst: 9, priority: 4 },
  { id: 'P4', arrival: 3, burst: 5, priority: 2 },
];

test('FCFS', () => {
  const r = schedule(PROCS, 'fcfs');
  assert.deepEqual(
    r.segments.map((s) => s.id),
    ['P1', 'P2', 'P3', 'P4'],
  );
  assert.equal(r.averages.waiting, (0 + 7 + 10 + 18) / 4);
});

test('SRTF preempts and gets 6.5 average waiting', () => {
  const r = schedule(PROCS, 'srtf');
  assert.deepEqual(
    r.segments.map((s) => [s.id, s.start, s.end]),
    [
      ['P1', 0, 1],
      ['P2', 1, 5],
      ['P4', 5, 10],
      ['P1', 10, 17],
      ['P3', 17, 26],
    ],
  );
  assert.equal(r.averages.waiting, 6.5);
});

test('SJF (non-preemptive)', () => {
  const r = schedule(PROCS, 'sjf');
  assert.deepEqual(
    r.segments.map((s) => s.id),
    ['P1', 'P2', 'P4', 'P3'],
  );
  assert.equal(r.averages.waiting, (0 + 7 + 15 + 9) / 4);
});

test('Round robin with quantum 4', () => {
  const r = schedule(PROCS, 'rr', { quantum: 4 });
  assert.deepEqual(
    r.segments.map((s) => [s.id, s.start, s.end]),
    [
      ['P1', 0, 4],
      ['P2', 4, 8],
      ['P3', 8, 12],
      ['P4', 12, 16],
      ['P1', 16, 20],
      ['P3', 20, 24],
      ['P4', 24, 25],
      ['P3', 25, 26],
    ],
  );
  assert.equal(r.makespan, 26);
});

test('priority scheduling', () => {
  const r = schedule(PROCS, 'priority');
  assert.deepEqual(
    r.segments.map((s) => s.id),
    ['P1', 'P2', 'P4', 'P3'],
  );
});

test('idle time appears as a gap', () => {
  const r = schedule([{ id: 'A', arrival: 2, burst: 1, priority: 1 }], 'fcfs');
  assert.deepEqual(r.segments, [
    { id: null, start: 0, end: 2 },
    { id: 'A', start: 2, end: 3 },
  ]);
  assert.equal(r.stats[0].waiting, 0);
});

test('joins', () => {
  const names = (rows) => rows.map((r) => `${r.left?.name ?? 'NULL'}:${r.right?.module ?? 'NULL'}`);
  assert.deepEqual(names(join(STUDENTS, ENROLMENTS, 'student_id', 'inner')), ['Aisha:Databases', 'Aisha:Networks', 'Chloe:Operating Systems']);
  assert.equal(join(STUDENTS, ENROLMENTS, 'student_id', 'left').length, 5);
  assert.equal(join(STUDENTS, ENROLMENTS, 'student_id', 'right').length, 4);
  assert.equal(join(STUDENTS, ENROLMENTS, 'student_id', 'full').length, 6);
});
