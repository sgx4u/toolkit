import { readHeadings } from "../utils/markdown-headings.util.js";
import { splitLinesKeepingBreaks } from "../utils/lines.util.js";
import { createExpansionBudget } from "../utils/expansion-budget.util.js";
import type {
    MarkdownSectionType,
    SplitMarkdownSectionsArgumentsType,
} from "./split-markdown-sections.type.js";

/**
 * Cuts a Markdown document into one section for each heading.
 *
 * The call takes the bare text or one arguments object. Each section is
 * `{ level, text, anchor, path, content }`. The headings, their `text` and
 * their `anchor` are those of {@link extractHeadings}. `content` runs from the
 * heading line up to the next heading that starts a section, so the contents
 * joined give the document back. What comes before the first such heading,
 * front matter too, is a section of level `0` with an empty `text`, `anchor`
 * and `path`. Once the outer heading texts in the paths add up to more
 * characters than the document has, and more than 100,000, a path that no
 * longer fits holds its own heading only. Empty text returns `[]`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * splitMarkdownSections("# Log\n## 1.0\nDone\n")
 * // [
 * //     { level: 1, text: "Log", anchor: "log", path: ["Log"], content: "# Log\n" },
 * //     { level: 2, text: "1.0", anchor: "10", path: ["Log", "1.0"], content: "## 1.0\nDone\n" },
 * // ]
 * splitMarkdownSections("Hi")
 * // [{ level: 0, text: "", anchor: "", path: [], content: "Hi" }]
 * @see {@link extractHeadings} Returns the headings without their content.
 */
export function splitMarkdownSections(
    input: string | SplitMarkdownSectionsArgumentsType,
): MarkdownSectionType[] {
    const { markdown, maximumLevel = 6 }: SplitMarkdownSectionsArgumentsType =
        typeof input === "string" ? { markdown: input } : input;
    const lines = splitLinesKeepingBreaks(markdown);
    const sections: MarkdownSectionType[] = [];
    const parents: { level: number; text: string }[] = [];
    let current = { level: 0, text: "", anchor: "", path: [] as string[] };
    let start = 0;
    const budget = createExpansionBudget(markdown.length);
    const endSection = (end: number): void => {
        const content = lines.slice(start, end).join("");
        if (content !== "") sections.push({ ...current, content });
        start = end;
    };

    for (const { level, text, anchor, line } of readHeadings(markdown)) {
        if (level > maximumLevel) continue;
        endSection(line);
        while ((parents.at(-1)?.level ?? 0) >= level) parents.pop();
        parents.push({ level, text });
        const repeated = parents
            .slice(0, -1)
            .reduce((sum, parent) => sum + parent.text.length, 0);
        const path = budget.take(repeated)
            ? parents.map((parent) => parent.text)
            : [text];
        current = { level, text, anchor, path };
    }

    endSection(lines.length);

    return sections;
}
