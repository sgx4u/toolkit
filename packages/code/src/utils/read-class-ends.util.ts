/** Matches one POSIX class name, such as `[:digit:]`, where it is read. */
export const posixClassPattern: RegExp =
    /\[:(alnum|alpha|ascii|blank|cntrl|digit|graph|lower|print|punct|space|upper|word|xdigit):\]/y;

/**
 * Finds, for every `[` of a glob, the index after the `]` that closes its
 * class. It is `-1` when the class is unclosed, and for every other character.
 *
 * One pass from the end, so a long run of unclosed `[` stays linear.
 */
export function readClassEnds(pattern: string): Int32Array {
    const length = pattern.length;
    const closeFrom = new Int32Array(length + 2).fill(-1);
    for (let index = length - 1; index >= 0; index -= 1) {
        const character = pattern.charAt(index);
        if (character === "]") closeFrom[index] = index;
        else if (character === "\\") {
            closeFrom[index] = closeFrom[index + 2] as number;
        } else {
            const length =
                character === "[" ? readPosixLength(pattern, index) : 1;
            closeFrom[index] = closeFrom[index + length] as number;
        }
    }

    const ends = new Int32Array(length).fill(-1);
    for (let start = 0; start < length; start += 1) {
        if (pattern.charAt(start) !== "[") continue;
        let index = start + 1;
        if (pattern.charAt(index) === "!" || pattern.charAt(index) === "^") {
            index += 1;
        }
        // A `]` in the first place is a member of the class.
        if (pattern.charAt(index) === "]") index += 1;
        const close = index < length ? (closeFrom[index] as number) : -1;
        if (close >= 0) ends[start] = close + 1;
    }

    return ends;
}

/** Length of the POSIX class name at `index`, or `1` when there is none. */
function readPosixLength(pattern: string, index: number): number {
    posixClassPattern.lastIndex = index;

    return posixClassPattern.exec(pattern)?.[0].length ?? 1;
}

/**
 * Finds the `)` of every `(`. It stays `-1` when there is none, when a `/` is
 * inside, because a group stays within one path segment, and for every other
 * character.
 */
export function readGroupEnds(
    pattern: string,
    classEnds: Int32Array,
): Int32Array {
    const ends = new Int32Array(pattern.length).fill(-1);
    let open: number[] = [];
    let index = 0;
    while (index < pattern.length) {
        const character = pattern.charAt(index);
        if (character === "\\") {
            if (pattern.charAt(index + 1) === "/") open = [];
            index += 2;
            continue;
        }

        const classEnd = classEnds[index] as number;
        if (classEnd >= 0) {
            index = classEnd;
            continue;
        }
        if (character === "(") open.push(index);
        else if (character === "/") open = [];
        else if (character === ")") {
            const start = open.pop();
            if (start !== undefined) ends[start] = index;
        }

        index += 1;
    }

    return ends;
}

/** The `)` of the extended group that starts at `index`, or `-1`. */
export function readGroupEnd(
    pattern: string,
    groupEnds: Int32Array,
    index: number,
): number {
    if (!"@?*+!".includes(pattern.charAt(index))) return -1;
    if (pattern.charAt(index + 1) !== "(") return -1;

    return groupEnds[index + 1] as number;
}

/**
 * The start and end of each `|` option between `start` and `end`. With
 * `isBraceAware`, a `|` inside braces does not split.
 */
export function splitOptions(
    pattern: string,
    { classEnds, groupEnds }: { classEnds: Int32Array; groupEnds: Int32Array },
    {
        start,
        end,
        isBraceAware,
    }: { start: number; end: number; isBraceAware: boolean },
): [number, number][] {
    const options: [number, number][] = [];
    let openBraces = 0;
    let optionStart = start;
    let index = start;
    while (index < end) {
        const character = pattern.charAt(index);
        if (character === "\\") {
            index += 2;
            continue;
        }
        if ((classEnds[index] as number) >= 0) {
            index = classEnds[index] as number;
            continue;
        }
        if ((groupEnds[index] as number) >= 0) {
            index = (groupEnds[index] as number) + 1;
            continue;
        }
        if (isBraceAware && character === "{") openBraces += 1;
        else if (character === "}" && openBraces > 0) openBraces -= 1;
        else if (character === "|" && openBraces === 0) {
            options.push([optionStart, index]);
            optionStart = index + 1;
        }

        index += 1;
    }

    options.push([optionStart, end]);

    return options;
}
