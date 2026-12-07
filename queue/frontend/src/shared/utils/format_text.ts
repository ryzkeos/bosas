const MINOR_WORDS = new Set(['to', 'of', 'for', 'and', 'or', 'a', 'the', 'at', 'in', 'on', 'by', 'with']);
const PHRASAL_VERBS = new Set([
  'check in',
  'check out',
  'log in',
  'log out',
  'log on',
  'sign in',
  'sign out',
  'sign up',
  'opt in',
  'opt out',
]);
const WORD_PARTS = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/su;

function sentence_count(text: string): number {
  return text.split(/[.!?]+(?:\s+|$)/).filter((part) => part.trim().length > 0).length;
}

function is_protected(core: string): boolean {
  if (!core) return true;
  if (/[@/\\_#]|\d/.test(core)) return true;
  if (core.length >= 2 && core === core.toUpperCase() && /\p{Lu}/u.test(core)) return true;
  if (/\p{Lu}/u.test(core.slice(1))) return true;
  return false;
}

function capitalize_part(part: string): string {
  if (!part) return part;
  return part.charAt(0).toUpperCase() + part.slice(1);
}

function title_case(text: string): string {
  const pieces = text.split(/(\s+)/);
  let previous = '';
  let at_start = true;
  let word_index = 0;
  return pieces
    .map((piece) => {
      if (!piece || /^\s+$/.test(piece)) return piece;
      const match = WORD_PARTS.exec(piece);
      const lead = match?.[1] ?? '';
      const core = match?.[2] ?? piece;
      const trail = match?.[3] ?? '';
      const lower = core.toLowerCase();
      let next_core = core;
      if (!is_protected(core)) {
        const phrase = `${previous} ${lower}`;
        if (!at_start && word_index > 0 && MINOR_WORDS.has(lower) && !PHRASAL_VERBS.has(phrase)) {
          next_core = lower;
        } else {
          next_core = core.split('-').map(capitalize_part).join('-');
        }
      }
      previous = lower;
      at_start = /[.!?:]$/.test(trail);
      word_index += 1;
      return `${lead}${next_core}${trail}`;
    })
    .join('');
}

function sentence_case(text: string): string {
  return text.replace(/(^|[.!?]\s+)(\p{L})/gu, (_match, prefix: string, letter: string) => {
    return `${prefix}${letter.toUpperCase()}`;
  });
}

export function format_text(text: string | null | undefined): string {
  if (!text) return '';
  return sentence_count(text) >= 3 ? sentence_case(text) : title_case(text);
}

export function capitalize_first(text: string | null | undefined): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}
