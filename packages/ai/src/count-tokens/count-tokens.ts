import { o200kBaseVocabulary } from "../data/o200k-base.data.js";

/**
 * The split pattern of o200k_base. The contractions ignore case, so each
 * lists its letters, with U+017F (long s) for `s`, because not every engine
 * has an inline case flag. Whitespace is the Unicode set, which differs from
 * `\s` in the byte order mark and U+0085.
 */
const o200kPattern =
    /[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}]*[\p{Ll}\p{Lm}\p{Lo}\p{M}]+(?:'(?:[sS\u017F]|[tT]|[rR][eE]|[vV][eE]|[mM]|[lL][lL]|[dD]))?|[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}]+[\p{Ll}\p{Lm}\p{Lo}\p{M}]*(?:'(?:[sS\u017F]|[tT]|[rR][eE]|[vV][eE]|[mM]|[lL][lL]|[dD]))?|\p{N}{1,3}| ?[^\p{White_Space}\p{L}\p{N}]+[\r\n/]*|\p{White_Space}*[\r\n]+|\p{White_Space}+(?!\P{White_Space})|\p{White_Space}+/gu;

const nonAsciiPattern = /\P{ASCII}/u;

let mergeRanks: Map<string, number> | undefined;

/**
 * Counts the tokens of `text` in OpenAI's `o200k_base` encoding.
 *
 * The count is the exact token count of that encoding: the text is split
 * with the encoding's pattern, each piece is written as UTF-8, and the
 * pieces are merged by byte-pair ranks. An empty string gives `0`. Special
 * tokens such as `<|endoftext|>` count as ordinary text. A lone surrogate
 * is counted as the replacement character, the same way UTF-8 writes it.
 * A text that holds a character above U+00FF, such as `€` or a Chinese
 * character, and also an unbroken run of millions of letters or symbols is too
 * long for the engine's regular expressions and throws a `RangeError`.
 *
 * GPT-4o, GPT-4o mini, GPT-4.1, GPT-4.1 mini, GPT-4.1 nano, GPT-4.5, o1, o3,
 * o3-mini, o4-mini and the GPT-5 family use this encoding. Models from other
 * vendors, and older OpenAI models such as GPT-4 and GPT-3.5, count
 * differently.
 *
 * The vocabulary is decoded on the first call and kept. Importing any other
 * function of this package does not decode it.
 *
 * @throws {@link RangeError} When a text holds a character above U+00FF and an unbroken run of millions of letters or symbols.
 *
 * @example
 * countTokens("") // 0
 * countTokens("hello") // 1
 * countTokens("Hello, world!") // 4
 * @see {@link estimateTokenCount} Estimates a token count without a vocabulary, and is the default `countTokens` of every chunker.
 */
export function countTokens(text: string): number {
    if (text === "") return 0;

    const ranks = readMergeRanks();
    let count = 0;
    for (const match of text.matchAll(o200kPattern)) {
        count += countPiece(match[0], ranks);
    }

    return count;
}

/** Decodes the vocabulary on first use and keeps the rank of every token. */
function readMergeRanks(): Map<string, number> {
    if (mergeRanks !== undefined) return mergeRanks;

    const binary = atob(o200kBaseVocabulary);
    const ranks = new Map<string, number>();
    let offset = 0;
    let rank = 0;
    while (offset < binary.length) {
        const length = binary.charCodeAt(offset);
        offset += 1;
        ranks.set(binary.slice(offset, offset + length), rank);
        offset += length;
        rank += 1;
    }

    mergeRanks = ranks;

    return ranks;
}

/**
 * Counts the tokens of one regex piece. A piece that is a token as a whole
 * needs no merging, and an ASCII one is its own vocabulary key.
 */
function countPiece(piece: string, ranks: Map<string, number>): number {
    if (ranks.has(piece) && !nonAsciiPattern.test(piece)) return 1;

    const bytes = utf8Bytes(piece);
    if (ranks.has(bytesToKey(bytes))) return 1;

    return countBytePairs(bytes, ranks);
}

/** Writes `text` as UTF-8 bytes, with a lone surrogate as the replacement character. */
function utf8Bytes(text: string): Uint8Array {
    return new TextEncoder().encode(text);
}

/** A binary string of `bytes`, used as a map key. */
function bytesToKey(bytes: Uint8Array): string {
    let key = "";
    for (const byte of bytes) key += String.fromCharCode(byte);

    return key;
}

/**
 * Counts the tokens of `bytes` by merging the lowest-ranked pair first, and
 * the leftmost pair when two ranks are equal.
 */
function countBytePairs(bytes: Uint8Array, ranks: Map<string, number>): number {
    const length = bytes.length;

    const previous = new Int32Array(length);
    const next = new Int32Array(length);
    const alive = new Uint8Array(length);
    for (let index = 0; index < length; index += 1) {
        previous[index] = index - 1;
        next[index] = index + 1 < length ? index + 1 : -1;
        alive[index] = 1;
    }

    const heap: { rank: number; left: number }[] = [];
    for (let index = 0; index < length - 1; index += 1) {
        pushPair(heap, bytes, next, ranks, index);
    }

    while (heap.length > 0) {
        const top = popHeap(heap);
        const left = top.left;
        if (alive[left] !== 1) continue;
        const right = next[left]!;
        if (right < 0 || alive[right] !== 1) continue;
        if (pairRank(bytes, next, ranks, left) !== top.rank) continue;

        alive[right] = 0;
        const after = next[right]!;
        next[left] = after;
        if (after >= 0) previous[after] = left;

        const before = previous[left]!;
        if (before >= 0) pushPair(heap, bytes, next, ranks, before);
        pushPair(heap, bytes, next, ranks, left);
    }

    let count = 0;
    for (let index = 0; index < length; index += 1) {
        if (alive[index] === 1) count += 1;
    }

    return count;
}

/** Adds the pair that starts at `left` when those bytes form a token. */
function pushPair(
    heap: { rank: number; left: number }[],
    bytes: Uint8Array,
    next: Int32Array,
    ranks: Map<string, number>,
    left: number,
): void {
    const right = next[left]!;
    if (right < 0) return;
    const rank = pairRank(bytes, next, ranks, left);
    if (rank === undefined) return;
    pushHeap(heap, rank, left);
}

/** Removes the lowest pair from the min-heap. */
function popHeap(heap: { rank: number; left: number }[]): {
    rank: number;
    left: number;
} {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length > 0) {
        heap[0] = last;
        let index = 0;
        for (;;) {
            const left = index * 2 + 1;
            const right = left + 1;
            let best = index;
            if (left < heap.length && heapLess(heap[left]!, heap[best]!)) {
                best = left;
            }
            if (right < heap.length && heapLess(heap[right]!, heap[best]!)) {
                best = right;
            }
            if (best === index) break;
            const swap = heap[index]!;
            heap[index] = heap[best]!;
            heap[best] = swap;
            index = best;
        }
    }

    return top;
}

/** The rank of the bytes of the part at `left` and the part after it. */
function pairRank(
    bytes: Uint8Array,
    next: Int32Array,
    ranks: Map<string, number>,
    left: number,
): number | undefined {
    const right = next[left]!;
    const end = next[right]! < 0 ? bytes.length : next[right]!;

    return ranks.get(bytesToKey(bytes.subarray(left, end)));
}

/** Pushes a pair onto the min-heap, lowest rank first and leftmost on a tie. */
function pushHeap(
    heap: { rank: number; left: number }[],
    rank: number,
    left: number,
): void {
    heap.push({ rank, left });
    let index = heap.length - 1;
    while (index > 0) {
        const parent = (index - 1) >> 1;
        if (!heapLess(heap[index]!, heap[parent]!)) break;
        const swap = heap[index]!;
        heap[index] = heap[parent]!;
        heap[parent] = swap;
        index = parent;
    }
}

/** Tells whether pair `a` should merge before pair `b`. */
function heapLess(
    a: { rank: number; left: number },
    b: { rank: number; left: number },
): boolean {
    return a.rank < b.rank || (a.rank === b.rank && a.left < b.left);
}
