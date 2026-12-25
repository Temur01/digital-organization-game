/** Manzilni qismlarga ajratish. O‘yinda «nom.example» — ro‘yxatdan o‘tkaziladigan domen (haqiqatda «nom.uz» kabi). */
export type PieceRole = 'scheme' | 'user' | 'sub' | 'owner' | 'port' | 'path' | 'query';

export interface AddressPiece {
  role: PieceRole;
  text: string;
  lead: string;
  trail: string;
}

export interface ParsedAddress {
  scheme: string;
  user: string;
  host: string;
  owner: string;
  pieces: AddressPiece[];
}

export function parseAddress(raw: string): ParsedAddress | null {
  const m = /^(https?):\/\/([^/?#\s]+)([^?#\s]*)(\?[^#\s]*)?$/.exec(raw);
  if (!m) return null;
  const [, scheme = '', authority = '', path = '', query = ''] = m;
  // Haqiqiy manzil eng oxirgi @ belgisidan keyin boshlanadi
  const at = authority.lastIndexOf('@');
  const user = at >= 0 ? authority.slice(0, at) : '';
  const [host = '', port = ''] = authority.slice(at + 1).split(':');
  const labels = host.toLowerCase().split('.');
  if (labels.length < 2 || labels.at(-1) !== 'example' || labels.some((l) => !l)) return null;
  const owner = labels.slice(-2).join('.');

  const piece = (role: PieceRole, text: string, lead = '', trail = ''): AddressPiece => ({ role, text, lead, trail });
  const pieces = [piece('scheme', scheme, '', '://')];
  if (user) pieces.push(piece('user', user, '', '@'));
  const subs = labels.slice(0, -2);
  for (let i = 0; i < subs.length; i++) {
    // «kompaniya.example.boshqa.example»: aldov bo‘lagi bitta butun bo‘lib ko‘rinadi
    const pair = subs[i + 1] === 'example';
    pieces.push(piece('sub', pair ? `${subs[i]}.example` : subs[i]!, '', '.'));
    if (pair) i++;
  }
  pieces.push(piece('owner', owner));
  if (port) pieces.push(piece('port', port, ':'));
  for (const segment of path.split('/').filter(Boolean)) pieces.push(piece('path', segment, '/'));
  if (query) pieces.push(piece('query', query.slice(1), '?'));
  return { scheme, user, host, owner, pieces };
}

/** Brauzerning texnik yozuvi (punycode): lotin bo‘lmagan harf bo‘lsa «xn--» bilan boshlanadi */
export function asciiHost(host: string): string {
  try {
    return new URL(`https://${host}`).hostname;
  } catch {
    return host;
  }
}

export type OwnerMatch = 'same' | 'script' | 'swap' | 'extended' | 'other';

const skeleton = (s: string) => s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/1/g, 'l').replace(/0/g, 'o');

export function compareOwner(owner: string, trusted: string): OwnerMatch {
  if (owner === trusted) return 'same';
  if ([...owner].some((c) => c.charCodeAt(0) > 127)) return 'script';
  if (skeleton(owner) === skeleton(trusted)) return 'swap';
  const name = trusted.split('.')[0]!;
  return owner.split('.')[0]!.split('-').includes(name) ? 'extended' : 'other';
}

/** 1 ball — egasi topildi, 1 ball — ishonch xulosasi to‘g‘ri */
export function gradeAddress(url: string, trusted: string, pieceIndex: number | null, verdict: 'ours' | 'other' | null): 0 | 1 | 2 {
  const parsed = parseAddress(url);
  if (!parsed) return 0;
  const found = pieceIndex !== null && parsed.pieces[pieceIndex]?.role === 'owner';
  const right = verdict === (parsed.owner === trusted ? 'ours' : 'other');
  return ((found ? 1 : 0) + (right ? 1 : 0)) as 0 | 1 | 2;
}
