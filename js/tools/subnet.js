// IPv4 subnet maths for the network lab.

export function parseIPv4(text) {
  const parts = String(text).trim().split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : NaN));
  if (nums.some((n) => !(n >= 0 && n <= 255))) return null;
  return ((nums[0] << 24) | (nums[1] << 16) | (nums[2] << 8) | nums[3]) >>> 0;
}

export function toIPv4(n) {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

export function toBinary(n) {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].map((o) => o.toString(2).padStart(8, '0')).join('.');
}

export function maskFromPrefix(prefix) {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

/** Accepts "192.168.1.10/24" or an address plus a separate prefix. */
export function parseCIDR(text) {
  const m = String(text)
    .trim()
    .match(/^([\d.]+)\s*\/\s*(\d{1,2})$/);
  if (!m) return null;
  const ip = parseIPv4(m[1]);
  const prefix = Number(m[2]);
  if (ip === null || prefix > 32) return null;
  return { ip, prefix };
}

export function subnet(ip, prefix) {
  const mask = maskFromPrefix(prefix);
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  let first;
  let last;
  let usable;
  if (prefix === 32) {
    first = last = network;
    usable = 1;
  } else if (prefix === 31) {
    // Point-to-point links (RFC 3021): both addresses are usable.
    first = network;
    last = broadcast;
    usable = 2;
  } else {
    first = network + 1;
    last = broadcast - 1;
    usable = total - 2;
  }
  return {
    ip,
    prefix,
    mask,
    wildcard: ~mask >>> 0,
    network,
    broadcast,
    first,
    last,
    total,
    usable,
    ipClass: addressClass(ip),
    scope: scopeOf(ip),
  };
}

export function addressClass(ip) {
  const a = ip >>> 24;
  if (a < 128) return 'A';
  if (a < 192) return 'B';
  if (a < 224) return 'C';
  if (a < 240) return 'D (multicast)';
  return 'E (reserved)';
}

export function scopeOf(ip) {
  const a = ip >>> 24;
  const b = (ip >>> 16) & 255;
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return 'Private (RFC 1918)';
  if (a === 127) return 'Loopback';
  if (a === 169 && b === 254) return 'Link-local';
  if (a === 100 && b >= 64 && b <= 127) return 'Carrier-grade NAT';
  if (a >= 224 && a < 240) return 'Multicast';
  if (a >= 240) return 'Reserved';
  return 'Public';
}

/** Split a network into 2^bits equal subnets. */
export function split(network, prefix, bits) {
  const newPrefix = prefix + bits;
  if (newPrefix > 32) return [];
  const size = 2 ** (32 - newPrefix);
  return Array.from({ length: Math.min(2 ** bits, 64) }, (_, i) => subnet((network + i * size) >>> 0, newPrefix));
}
