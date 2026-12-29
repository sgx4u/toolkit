import { parseUnifiedDiff } from "@sgx4u/code";

/** A file of the diff, or the text between two files. */
export type SectionType = {
    /** The lines before the first hunk, written again in every chunk. */
    header: string;
    path: string | undefined;
    /** The index after its last line. */
    end: number;
};

/** A hunk of the diff. */
export type HunkType = {
    /** The `@@` line as it is in the diff. */
    line: string;
    /** `@@`, or `@@@` and more in the diff of a merge. */
    mark: string;
    /** What follows the second mark, with the line end. */
    heading: string;
    /** The line counts of the old files, and of the new one last. */
    counts: number[];
    /** The index after its last line. */
    end: number;
};

/** One line of the diff with what is needed to write it in a chunk. */
export type DiffLineType = {
    section: SectionType;
    hunk: HunkType | undefined;
    /** The line with its sign and its line end, or `""` for a file with no lines. */
    text: string;
    /** The next line number of each file, in the order of `counts`. */
    numbers: number[];
    /** Where the line, with a header before it, is in the diff. */
    start: number;
    end: number;
};

const hunkPattern = /^(@@+) ((?:-\d+(?:,\d+)? )+)\+(\d+(?:,\d+)?) \1(?!@)/;

/** Reads the lines of a diff, each with its file, its hunk and its numbers. */
export function listDiffLines(diff: string): DiffLineType[] {
    // PowerShell writes a byte order mark before a diff it redirects to a file.
    const mark = diff.startsWith("\uFEFF") ? 1 : 0;
    const texts = diff.slice(mark).match(/[^\n]*\n|[^\n]+$/g) ?? [];
    const lines: DiffLineType[] = [];
    let section: SectionType = { header: "", path: undefined, end: 0 };
    let hasContent = true;
    let hunk: HunkType | undefined;
    let start = 0;
    let offset = mark;
    let numbers: number[] = [];
    let left: number[] = [];

    /** Adds a line that covers the diff from the end of the one before. */
    const add = (text: string): void => {
        lines.push({
            section,
            hunk,
            text,
            numbers,
            start,
            end: offset,
        });
        start = offset;
        section.end = lines.length;
        if (hunk) hunk.end = lines.length;
    };

    for (let index = 0; index < texts.length; index += 1) {
        const text = texts[index]!;
        if (left.some((count) => count > 0) && isHunkLine(text)) {
            offset += text.length;
            const sides = listSides(text, left.length);
            // The marker of a missing line end belongs to the line above it.
            const marker = texts[index + 1]?.startsWith("\\")
                ? texts[index + 1]!
                : "";
            offset += marker.length;
            if (marker !== "") index += 1;
            add(text + marker);
            numbers = numbers.map((number, side) => number + sides[side]!);
            left = left.map((count, side) => count - sides[side]!);
            continue;
        }

        const match = hunkPattern.exec(text);
        if (match) {
            offset += text.length;
            const [whole, mark = "", olds = "", added = ""] = match;
            const ranges = [...olds.trim().split(" "), added].map((range) =>
                range.replace(/^-/, "").split(",").map(Number),
            );
            const counts = ranges.map(([, count = 1]) => count);
            hunk = {
                line: text,
                mark,
                heading: text.slice(whole.length),
                counts,
                end: lines.length,
            };
            // With a count of 0 the number is that of the line before.
            numbers = ranges.map(
                ([number = 0], side) => number + (counts[side] === 0 ? 1 : 0),
            );
            left = counts;
            // A hunk with no lines would be lost otherwise.
            if (
                counts.every((count) => count === 0) ||
                !isHunkLine(texts[index + 1] ?? "")
            ) {
                add("");
            }

            continue;
        }

        const headerEnd = findHeaderEnd(texts, index);
        const isAfterFile = hunk !== undefined || !hasContent;
        left = [];
        hunk = undefined;
        if (headerEnd > index) {
            const header = texts.slice(index, headerEnd).join("");
            const file = parseUnifiedDiff(header)[0];
            const path = file?.newPath ?? file?.oldPath;
            section = { header, path, end: lines.length };
            offset += header.length;
            index = headerEnd - 1;
            hasContent = /^(?:@@|GIT)/.test(texts[headerEnd] ?? "");
            if (!hasContent) add("");
            continue;
        }

        // Text after the lines of a file is no part of it, such as the message
        // of the next commit.
        if (isAfterFile) {
            section = { header: "", path: undefined, end: lines.length };
            hasContent = true;
        }

        offset += text.length;
        add(text);
    }

    return lines;
}

/** Tells whether a line can be one of a hunk; an empty one is unchanged. */
function isHunkLine(text: string): boolean {
    return /^[-+ \r\n]/.test(text);
}

/**
 * Gives 1 for each file that has a line and 0 for the others: the old files,
 * and the new one last. The diff of a merge has one sign for each old file.
 */
function listSides(text: string, count: number): number[] {
    const signs = text.slice(0, count - 1).padEnd(count - 1);
    const isRemoved = signs.includes("-");
    const olds = Array.from(signs, (sign) =>
        (isRemoved ? sign === "-" : sign !== "+") ? 1 : 0,
    );

    return [...olds, isRemoved ? 0 : 1];
}

/**
 * Finds where the header of a file that starts at `index` ends, or gives
 * `index` when none starts there.
 */
function findHeaderEnd(texts: readonly string[], index: number): number {
    let end = index;
    if (/^diff --(?:git|cc|combined) /.test(texts[index]!)) {
        // The content of the file, the next file or a blank line before the
        // message of the next commit ends the header of a file with no paths.
        do end += 1;
        while (
            end < texts.length &&
            !isPathPair(texts, end) &&
            !/^(?:@@|diff --|GIT binary patch|\s*$)/.test(texts[end]!)
        );

        return isPathPair(texts, end) ? end + 2 : end;
    }

    // Subversion and `diff -r` write lines of their own above the paths.
    while (/^(?:Index: |={9}|diff )/.test(texts[end] ?? "")) end += 1;

    return isPathPair(texts, end) ? end + 2 : index;
}

/** Tells whether a `---` line and a `+++` line start at `index`. */
function isPathPair(texts: readonly string[], index: number): boolean {
    return (
        texts[index]?.startsWith("--- ") === true &&
        texts[index + 1]?.startsWith("+++ ") === true
    );
}

/** Writes lines as a diff, with the headers of their files and hunks. */
export function writeLines(lines: readonly DiffLineType[]): string {
    const parts: string[] = [];
    let index = 0;
    while (index < lines.length) {
        const { section, hunk } = lines[index]!;
        if (section !== lines[index - 1]?.section) parts.push(section.header);

        let end = index + 1;
        while (
            end < lines.length &&
            lines[end]!.section === section &&
            lines[end]!.hunk === hunk
        ) {
            end += 1;
        }

        parts.push(writeBody(lines.slice(index, end)));
        index = end;
    }

    return parts.join("");
}

/**
 * Writes lines that follow each other in one hunk, or outside any, after their
 * `@@` line and without the header of their file.
 */
export function writeBody(lines: readonly DiffLineType[]): string {
    const { hunk, numbers } = lines[0]!;
    const body = lines.map(({ text }) => text).join("");
    if (!hunk) return body;

    let counts = numbers.map(() => 0);
    for (const { text } of lines) {
        if (text === "") continue;
        const sides = listSides(text, counts.length);
        counts = counts.map((count, side) => count + sides[side]!);
    }

    return writeHunkLine(hunk, numbers, counts) + body;
}

/** Writes the `@@` line of a hunk, counted for the lines that follow it. */
function writeHunkLine(
    { line, mark, heading, counts: allCounts }: HunkType,
    numbers: readonly number[],
    counts: readonly number[],
): string {
    const isWhole = counts.every((count, side) => count === allCounts[side]);
    if (isWhole || counts.every((count) => count === 0)) return line;

    const ranges = counts.map((count, side) =>
        writeRange(numbers[side]!, count),
    );
    const added = ranges.pop();

    return `${mark} -${ranges.join(" -")} +${added} ${mark}${heading}`;
}

/** Writes the lines of one side of a hunk, as `git diff` does. */
function writeRange(line: number, count: number): string {
    if (count === 1) return String(line);

    // With no lines the number is that of the line before.
    return `${count === 0 ? line - 1 : line},${count}`;
}

/** Whether a line is on both sides of the diff, or no line of a hunk. */
export function isUnchanged({ hunk, text }: DiffLineType): boolean {
    return !hunk || !/[-+]/.test(text.slice(0, hunk.counts.length - 1));
}
