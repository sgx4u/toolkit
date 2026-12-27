import { splitLinesKeepingBreaks } from "../utils/lines.util.js";
import {
    findTomlFrontMatterEnd,
    findYamlFrontMatterEnd,
} from "../utils/markdown-block.util.js";
import type {
    FrontMatterFormatType,
    SplitFrontMatterResultType,
} from "./split-front-matter.type.js";

/**
 * Separates the front matter at the top of a Markdown file from the rest.
 *
 * YAML uses `---` and TOML uses `+++`. These are the rules
 * {@link extractHeadings} applies, so the two agree. A YAML block must start
 * with a `key:` line, after blank lines or after comment lines but not both,
 * which read as a rule and a heading instead. A TOML block only needs its
 * closing `+++` line. The inner text is returned unparsed. When there is no
 * front matter, `frontMatter` and `format` are `undefined` and `body` is the
 * whole text. Nothing throws and no input is mutated.
 *
 * @returns `{ frontMatter, body, format }`.
 * @example
 * splitFrontMatter("---\ntitle: x\n---\n# A")
 * // { frontMatter: "title: x\n", body: "# A", format: "yaml" }
 * splitFrontMatter("# A")
 * // { frontMatter: undefined, body: "# A", format: undefined }
 * @see {@link extractHeadings} Skips the same front matter.
 */
export function splitFrontMatter(text: string): SplitFrontMatterResultType {
    const source = text.replace(/^\uFEFF/, "");
    const lines = splitLinesKeepingBreaks(source);
    const yamlEnd = findYamlFrontMatterEnd(lines);
    const end = yamlEnd || findTomlFrontMatterEnd(lines);
    if (end === 0) {
        return { frontMatter: undefined, body: text, format: undefined };
    }

    const format: FrontMatterFormatType = yamlEnd === 0 ? "toml" : "yaml";

    return {
        frontMatter: lines.slice(1, end - 1).join(""),
        body: lines.slice(end).join(""),
        format,
    };
}
