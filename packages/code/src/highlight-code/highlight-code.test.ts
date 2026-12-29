import { expect, it } from "vitest";
import { tokenizeCode } from "../tokenize-code/tokenize-code.js";
import { highlightCode } from "./highlight-code.js";

it("writes a span with a class for each coloured piece", () => {
    expect(highlightCode({ code: "if (a < 1)", language: "ts" })).toBe(
        '<span class="code-keyword">if</span> (a <span class="code-operator">&lt;</span> <span class="code-number">1</span>)',
    );
});

it("escapes the code in every language", () => {
    const code = `</code><script>alert("&amp;")</script>'<!--`;

    for (const language of ["html", "js", "php", "diff", "<b>", ""]) {
        const html = highlightCode({ code, language });
        const text = html.replaceAll(
            /<span class="code-[a-z]+">|<\/span>/g,
            "",
        );

        expect(text).not.toMatch(/[<>]/);
        expect(
            text
                .replaceAll("&lt;", "<")
                .replaceAll("&gt;", ">")
                .replaceAll("&amp;", "&"),
        ).toBe(code);
    }
});

it("keeps the layout and the line breaks", () => {
    expect(highlightCode({ code: "a\r\n\t b\n", language: "js" })).toBe(
        "a\r\n\t b\n",
    );
});

it("has the pieces of tokenizeCode", () => {
    const input = { code: "const a = `b ${c}`; // d", language: "js" };
    const html = tokenizeCode(input)
        .flat()
        .map(({ type, text }) =>
            type === "plain"
                ? text
                : `<span class="code-${type}">${text}</span>`,
        )
        .join("");

    expect(highlightCode(input)).toBe(html);
});
