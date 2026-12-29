import type { FormatCodeBlockArgumentsType } from "./format-code-block.type.js";

/**
 * Writes code as a fenced Markdown code block.
 *
 * The call takes the bare code or one arguments object. The fence is three
 * backticks, or one more than the longest run of backticks in the code, so
 * code that holds fences of its own stays inside. The code is written as it
 * is, and one line break is added before the closing fence, so
 * {@link extractCodeBlocks} gives the same code back. Empty code gives an
 * empty block. Backticks and line breaks are dropped from `language`, since
 * either would break the block. Nothing throws.
 *
 * @example
 * formatCodeBlock("npm test") // "```\nnpm test\n```"
 * formatCodeBlock({ code: "const a = 1;", language: "ts" })
 * // "```ts\nconst a = 1;\n```"
 * formatCodeBlock("```js\n1\n```") // "````\n```js\n1\n```\n````"
 * @see {@link extractCodeBlocks} Returns the fenced code blocks of Markdown.
 * @see {@link escapeMarkdown} Escapes text that is not code.
 */
export function formatCodeBlock(
    input: string | FormatCodeBlockArgumentsType,
): string {
    const { code, language = "" }: FormatCodeBlockArgumentsType =
        typeof input === "string" ? { code: input } : input;
    let longest = 2;
    for (const run of code.match(/`{3,}/g) ?? []) {
        longest = Math.max(longest, run.length);
    }

    const fence = "`".repeat(longest + 1);
    const info = language.replaceAll(/[`\r\n]/g, "").trim();
    // A `\n` after a final `\r` would make one line break of the two.
    const end = code.endsWith("\r") ? "\r" : "\n";
    const body = code === "" ? "" : `${code}${end}`;

    return `${fence}${info}\n${body}${fence}`;
}
