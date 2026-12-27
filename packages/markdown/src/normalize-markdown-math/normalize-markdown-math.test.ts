import { describe, expect, it } from "vitest";
import { normalizeMarkdownMath } from "./normalize-markdown-math.js";

describe("normalizeMarkdownMath", () => {
    it.each([
        ["Let \\(x = 1\\).", "Let $x = 1$."],
        ["\\( a \\) and \\(b\\)", "$a$ and $b$"],
        ["\\(x\\ \\)", "$x\\ $"],
        ["see \\[x\\] here", "see $$x$$ here"],
        ["\\[x^2\\]", "$$\nx^2\n$$"],
        ["\\[\ny = 1\n\\]", "$$\ny = 1\n$$"],
        ["\\[\na\n=\n- b\n\\]", "$$\na\n=\n- b\n$$"],
        ["Then: \\[ a +\nb \\] done", "Then:\n$$\na +\nb\n$$\ndone"],
        ["> \\[\n> x\n> \\]", "> $$\n> x\n> $$"],
        ["> \\[x\\]", "> $$\n> x\n> $$"],
        ["- \\[x\\]", "- $$\n  x\n  $$"],
        ["1. step:\n\n   \\[\n   x\n   \\]", "1. step:\n\n   $$\n   x\n   $$"],
        ["a\r\n\\[x\\]\r\n", "a\r\n$$\r\nx\r\n$$\r\n"],
        ["# \\[x\\]", "# $$x$$"],
        ["| \\(a\\) | \\[b\\] |\n| - | - |", "| $a$ | $$b$$ |\n| - | - |"],
        ["\\(\\text{a} \\\\ b\\)", "$\\text{a} \\\\ b$"],
        ["costs $5, \\(x\\)", "costs $5, $x$"],
        ["\\(a<b\\) <br> \\(c\\)", "$a<b$ <br> $c$"],
        ["[\\(x\\)](https://e.com)", "[$x$](https://e.com)"],
        ["\uFEFF\\(x\\)", "\uFEFF$x$"],
        ["-\t\\(x\\)", "-\t$x$"],
        ["\\( open \\(x\\)", "\\( open $x$"],
    ])("rewrites %j", (markdown, expected) => {
        expect(normalizeMarkdownMath(markdown)).toBe(expected);
    });

    it.each([
        "`\\(x\\)`",
        "```\n\\[\nx\n\\]\n```",
        "    \\(x\\)",
        "[a](\\(x\\))",
        "[a]: /\\(x\\)",
        "[\\[1\\]](https://e.com)",
        "<pre>\n\\(x\\)\n</pre>",
        '<a title="\\(x\\)">',
        "<https://e.com/\\(x\\)>",
        "---\ntitle: \\(x\\)\n---\n",
        "\\\\(x\\\\)",
        "\\(x",
        "x\\)",
        "\\[\nx",
        "\\(\\)",
        "\\(a\n\nb\\)",
        "\\[\na\n\nb\n\\]",
        "\\( a ` b \\)",
        "plain text",
        "",
    ])("leaves %j", (markdown) => {
        expect(normalizeMarkdownMath(markdown)).toBe(markdown);
    });

    it("reads lone display delimiters by line, also in inline code", () => {
        expect(normalizeMarkdownMath("`a\n\\[\nb\n\\]\n`")).toBe(
            "`a\n$$\nb\n$$\n`",
        );
    });

    it("keeps apart two pairs that touch", () => {
        expect(normalizeMarkdownMath("\\(a\\)\\(b\\)")).toBe("$a$ $b$");
        expect(normalizeMarkdownMath("x \\[a\\]\\[b\\] y")).toBe(
            "x $$a$$ $$b$$ y",
        );
    });
});

describe("normalizeMarkdownMath after a short comment", () => {
    it.each(["<!-->", "<!--->"])("reads %s as a whole comment", (comment) => {
        expect(normalizeMarkdownMath(`x ${comment} \\(a\\) -->`)).toBe(
            `x ${comment} $a$ -->`,
        );
    });
});

describe("normalizeMarkdownMath of link labels", () => {
    it.each([
        "See [\\[1\\]].\n\n[\\[1\\]]: https://a.com",
        "See [\\[1\\]][].\n\n[\\[1\\]]: https://a.com",
        "See [\\[1\\]][ref].\n\n[ref]: https://a.com",
        "See [\\(x\\)].\n\n[\\(x\\)]: https://a.com",
        "See [docs][\\[1\\]].\n\n[\\[1\\]]: https://a.com",
    ])("leaves %j as it is", (markdown) => {
        expect(normalizeMarkdownMath(markdown)).toBe(markdown);
    });

    it("rewrites brackets around math that make no link", () => {
        expect(normalizeMarkdownMath("See [\\[1\\]].")).toBe("See [$$1$$].");
    });
});

describe("normalizeMarkdownMath limits", () => {
    it("keeps pairs in their line once the added indent is too long", () => {
        const head = `[a]: b\n${" ".repeat(50_000)}a \\[\n`;
        const written = normalizeMarkdownMath(
            `${head}${"b \\] c \\[ d\n".repeat(3800)}`,
        );

        expect(written.length).toBeLessThan(300_000);
        expect(written).toContain("b $$ c $$ d");
    });
});

describe("normalizeMarkdownMath in HTML", () => {
    it.each(["a <?x \\(b\\) ?>", "a <!-- <!-- \\(b\\) -->"])(
        "leaves %j as it is",
        (markdown) => {
            expect(normalizeMarkdownMath(markdown)).toBe(markdown);
        },
    );
});

it("leaves delimiters on lines of their own in indented code", () => {
    const markdown = "a\n\n    \\[\n    x\n    \\]";

    expect(normalizeMarkdownMath(markdown)).toBe(markdown);
});

it("rewrites the text above display math in the same paragraph", () => {
    expect(normalizeMarkdownMath("so \\(a\\)\n\\[\nx\n\\]")).toBe(
        "so $a$\n$$\nx\n$$",
    );
});

it("leaves display lines in an HTML block", () => {
    const markdown = "<div>\n\\[\nx\n\\]\n</div>";

    expect(normalizeMarkdownMath(markdown)).toBe(markdown);
});

it("keeps the spaces after display math", () => {
    expect(normalizeMarkdownMath("\\[x\\]  \n")).toBe("$$\nx\n$$  \n");
});
