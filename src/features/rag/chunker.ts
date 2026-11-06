import { CHUNK_SIZE, CHUNK_OVERLAP } from "./config";

export type ChunkOptions = { chunkSize?: number; overlap?: number };

// Separators tried in order, coarsest first: keep paragraphs whole if they
// fit, else sentences, else words, else hard-cut characters.
const SEPARATORS = ["\n\n", "\n", ". ", " "];

function normalize(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

// Recursively break text into pieces that are each <= chunkSize.
function split(text: string, chunkSize: number, separators: string[]): string[] {
  if (text.length <= chunkSize) return [text];

  const [sep, ...rest] = separators;
  if (sep === undefined) {
    const pieces: string[] = [];
    for (let i = 0; i < text.length; i += chunkSize) pieces.push(text.slice(i, i + chunkSize));
    return pieces;
  }

  return text
    .split(sep)
    .map((part, i, all) => (i < all.length - 1 ? part + sep : part))
    .flatMap((part) => split(part, chunkSize, rest));
}

// The last `overlap` characters of `text`, starting at a word boundary so the
// next chunk doesn't begin with half a word ("…тов." instead of "…ответов.").
function overlapTail(text: string, overlap: number): string {
  const tail = text.slice(-overlap);
  if (tail.length === text.length) return tail; // whole text fits: nothing was cut
  const firstSpace = tail.search(/\s/);
  return firstSpace === -1 ? tail : tail.slice(firstSpace + 1);
}

/**
 * Splits text into overlapping chunks of at most `chunkSize` characters,
 * preferring natural boundaries. Each chunk after the first starts with up to
 * `overlap` characters from the end of the previous one, so a fact that
 * straddles a boundary is still retrievable from either side.
 */
export function chunkText(text: string, options: ChunkOptions = {}): string[] {
  const chunkSize = options.chunkSize ?? CHUNK_SIZE;
  const overlap = Math.min(options.overlap ?? CHUNK_OVERLAP, Math.floor(chunkSize / 2));

  const clean = normalize(text);
  if (!clean) return [];

  // Pieces are sized so that overlap + piece still fits in chunkSize.
  const pieces = split(clean, chunkSize - overlap, SEPARATORS);

  const chunks: string[] = [];
  let current = "";
  // Whether `current` holds anything beyond the carried-over overlap — a chunk
  // made only of the previous chunk's tail would be a pure duplicate.
  let hasNewText = false;
  for (const piece of pieces) {
    if (hasNewText && current.length + piece.length > chunkSize) {
      chunks.push(current.trim());
      current = overlap > 0 ? overlapTail(current, overlap) : "";
      hasNewText = false;
    }
    current += piece;
    hasNewText = true;
  }
  if (hasNewText && current.trim()) chunks.push(current.trim());

  return chunks;
}
