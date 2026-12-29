import type {
    ConventionalCommitFooterType,
    ConventionalCommitType,
} from "./parse-conventional-commit.type.js";

/** `type(scope)!: description`. */
const headerPattern = /^([A-Za-z0-9-]+)(?:\(([^)]+)\))?(!)?: (.+)$/su;

/**
 * The token and the value of a line that starts a footer. A breaking footer
 * may end at its `:` and have its text on the lines that follow. The `#` of
 * `Token #value` is part of the value.
 */
const footerPattern =
    /^(BREAKING[ -]CHANGE(?=: | #|:\s*$)|[A-Za-z0-9-]+(?=: | #))(?:: ?| )(.*)$/su;

/**
 * Reads a Conventional Commits 1.0.0 message.
 *
 * The header is `type(scope)!: description`. A message whose first line is not
 * a header, such as an empty text, returns `undefined`.
 *
 * - The body starts after a blank line. Text on the line right after the header
 *   is not the body and is left out.
 * - A footer is `Token: value`, `Token #value`, or either form with
 *   `BREAKING CHANGE` or `BREAKING-CHANGE` as the token. A line that is only
 *   `BREAKING CHANGE:` is a footer too, so that text written on the next line
 *   is not missed; its value starts at the first line with text, and is `""`
 *   when none follows.
 * - The footers begin at the first paragraph that starts with a footer, which
 *   may follow the header directly. A `BREAKING CHANGE:` line inside a
 *   paragraph of the body stays in the body.
 * - A footer value may span lines, blank lines included, until the next footer,
 *   as the specification says. So a later paragraph is part of the last
 *   footer's value. Blank lines at the ends of a value or the body are dropped.
 * - `breaking` is `true` for `!` or a breaking footer. The words of the footer
 *   need capitals, as the specification says.
 *
 * It differs from `conventional-commits-parser` with its default options, which
 * does not read `!`, reads text on the line right after the header as the
 * body, and reports a breaking change for `Breaking change: x` and for a
 * `BREAKING CHANGE:` line inside the body. Nothing throws and no input is
 * mutated.
 *
 * @returns The parsed commit, or `undefined` when the header does not match.
 * @example
 * parseConventionalCommit("feat(parser): add logfmt")
 * // { type: "feat", scope: "parser", breaking: false, description: "add logfmt", body: undefined, footers: [] }
 * parseConventionalCommit("fix!: drop the old API")?.breaking // true
 * parseConventionalCommit("not a commit") // undefined
 */
export function parseConventionalCommit(
    message: string,
): ConventionalCommitType | undefined {
    const [firstLine = "", ...lines] = message.split(/\r\n|\n|\r/u);
    const header = headerPattern.exec(firstLine);
    if (header === null) return undefined;
    const [, type = "", scope, mark, description = ""] = header;

    // Text right after the header, up to a blank line or a footer, is left out.
    const start = lines.findIndex(
        (line) => isBlank(line) || footerPattern.test(line),
    );
    const rest = start === -1 ? [] : lines.slice(start);
    const footerStart = rest.findIndex(
        (line, index) =>
            footerPattern.test(line) &&
            (index === 0 || isBlank(rest[index - 1] as string)),
    );
    const bodyEnd = footerStart === -1 ? rest.length : footerStart;
    const body = joinWithoutBlankEnds(rest.slice(0, bodyEnd));
    const footers = readFooters(rest.slice(bodyEnd));

    return {
        type,
        scope,
        breaking:
            mark !== undefined ||
            footers.some(({ token }) => /^BREAKING[ -]CHANGE$/u.test(token)),
        description,
        body: body === "" ? undefined : body,
        footers,
    };
}

/** Whether `line` is empty or white space only. */
function isBlank(line: string): boolean {
    return line.trim() === "";
}

/** The lines as one text, without the blank ones at its start and end. */
function joinWithoutBlankEnds(lines: readonly string[]): string {
    let start = 0;
    let end = lines.length;
    while (start < end && isBlank(lines[start] as string)) start += 1;
    while (end > start && isBlank(lines[end - 1] as string)) end -= 1;

    return lines.slice(start, end).join("\n");
}

/** The footers of `lines`, whose first line starts one. */
function readFooters(lines: readonly string[]): ConventionalCommitFooterType[] {
    const footers: { token: string; lines: string[] }[] = [];
    for (const line of lines) {
        const match = footerPattern.exec(line);
        if (match === null) {
            footers.at(-1)?.lines.push(line);
            continue;
        }

        const [, token = "", value = ""] = match;
        footers.push({ token, lines: [value] });
    }

    return footers.map((footer) => ({
        token: footer.token,
        value: joinWithoutBlankEnds(footer.lines),
    }));
}
