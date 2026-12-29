/** A passage of a text and the number of edits between it and the pattern. */
export type ClosestPassageType = {
    start: number;
    end: number;
    distance: number;
};

/** The rows of one column of the edit table, 32 to a word, as their steps. */
type ColumnType = {
    /** Rows that are one more than the row above. */
    more: Int32Array;
    /** Rows that are one less than the row above. */
    less: Int32Array;
    /** The value of the row above the first one. */
    top: number;
    /** The value of the last row. */
    bottom: number;
};

/**
 * Finds the passage of `text` that needs the fewest insertions, deletions and
 * substitutions of one code unit to equal `pattern`. It starts at an index
 * that `canStart` marks and ends before one that `canEnd` marks; both lists
 * have `text.length + 1` entries. Of equally close passages it is the one that
 * starts first, and of those the shortest. A passage that needs as many edits
 * as `pattern` is long shares nothing with it and is not one. The time grows
 * with `text.length` times `pattern.length / 32`. `pattern` is not empty.
 *
 * @example
 * const all = new Uint8Array(6).fill(1);
 * findClosestPassage({ pattern: "cat", text: "a cot", canStart: all, canEnd: all }) // { start: 2, end: 5, distance: 1 }
 */
export function findClosestPassage({
    pattern,
    text,
    canStart,
    canEnd,
}: {
    pattern: string;
    text: string;
    canStart: Uint8Array;
    canEnd: Uint8Array;
}): ClosestPassageType | undefined {
    // Read backwards, the last best end is the first best start.
    let distance = pattern.length;
    let start = -1;
    const backwards = listDistances({
        pattern: reverse(pattern),
        text: reverse(text),
        canStart: canEnd.slice().reverse(),
    });
    for (const [length, found] of backwards) {
        const index = text.length - length;
        if (canStart[index] && found <= distance) {
            distance = found;
            start = index;
        }
    }

    if (distance === pattern.length) return undefined;

    const onlyStart = new Uint8Array(pattern.length * 2 + 1);
    onlyStart[0] = 1;
    const forwards = listDistances({
        pattern,
        text: text.slice(start, start + pattern.length * 2),
        canStart: onlyStart,
    });
    for (const [length, found] of forwards) {
        if (canEnd[start + length] && found === distance) {
            return { start, end: start + length, distance };
        }
    }

    return undefined;
}

/**
 * Lists, for every end of `text`, the fewest edits between `pattern` and a
 * passage that ends there and starts where `canStart` marks. It is the
 * bit-parallel method of Myers, in blocks as Hyyrö writes it.
 */
function* listDistances({
    pattern,
    text,
    canStart,
}: {
    pattern: string;
    text: string;
    canStart: Uint8Array;
}): Generator<[length: number, distance: number], void> {
    const places = listPlaces(pattern);
    const words = Math.ceil(pattern.length / 32);
    const none = new Int32Array(words);
    // Before the first start, every row is more than any passage needs.
    const unreached = text.length + pattern.length;
    const column: ColumnType = {
        more: new Int32Array(words).fill(-1),
        less: new Int32Array(words),
        top: unreached,
        bottom: unreached + pattern.length,
    };

    for (let index = 0; index < text.length; index += 1) {
        if (canStart[index]) startPassage(column, pattern.length);
        advance(
            column,
            places.get(text.charCodeAt(index)) ?? none,
            pattern.length,
        );
        yield [index + 1, column.bottom];
    }
}

/** Writes the code units of `text` from last to first. */
function reverse(text: string): string {
    return text.split("").reverse().join("");
}

/** For each code unit of `pattern`, a bit for every place that holds it. */
function listPlaces(pattern: string): Map<number, Int32Array> {
    const places = new Map<number, Int32Array>();
    for (let index = 0; index < pattern.length; index += 1) {
        const unit = pattern.charCodeAt(index);
        let bits = places.get(unit);
        if (!bits) {
            bits = new Int32Array(Math.ceil(pattern.length / 32));
            places.set(unit, bits);
        }

        bits[index >> 5]! |= 1 << (index & 31);
    }

    return places;
}

/**
 * Lets a passage start at this column: each row becomes the smaller of its
 * value and its row number. The rows that change are the first ones.
 */
function startPassage(column: ColumnType, rows: number): void {
    const { more, less } = column;
    // How far the row is above its number; it never rises with the row.
    let above = column.top;
    column.top = 0;
    for (let row = 0; above > 0 && row < rows; row += 1) {
        const word = row >> 5;
        const bit = 1 << (row & 31);
        if (less[word]! & bit) above -= 2;
        else if (!(more[word]! & bit)) above -= 1;

        less[word]! &= ~bit;
        // The first row that was below its number steps by 0 to its value.
        if (above < 0) more[word]! &= ~bit;
        else more[word]! |= bit;
    }

    if (above > 0) column.bottom = rows;
}

/** Moves the column over one code unit of the text, found at `equal`. */
function advance(column: ColumnType, equal: Int32Array, rows: number): void {
    const { more, less } = column;
    // The step from the column before, in the row above each word.
    let carry = 1;
    for (let word = 0; word < more.length; word += 1) {
        const plus = more[word]!;
        const minus = less[word]!;
        let same = equal[word]!;
        const vertical = same | minus;
        if (carry < 0) same |= 1;
        const horizontal = ((((same & plus) + plus) | 0) ^ plus) | same;
        let up = minus | ~(horizontal | plus);
        let down = plus & horizontal;
        const last = word === more.length - 1 ? (rows - 1) & 31 : 31;
        const next = ((up >>> last) & 1) - ((down >>> last) & 1);
        up = (up << 1) | (carry > 0 ? 1 : 0);
        down = (down << 1) | (carry < 0 ? 1 : 0);
        more[word] = down | ~(vertical | up);
        less[word] = up & vertical;
        carry = next;
    }

    column.top += 1;
    column.bottom += carry;
}
