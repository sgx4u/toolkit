import { describe, expect, it } from "vitest";
import { closePartialMarkdown } from "./close-partial-markdown.js";

/**
 * Seeded documents built from the pieces of an ordinary reply, with every
 * mark paired: a finished text must come back unchanged. A run that fails
 * prints the documents that changed, and the same seed builds them again.
 */

const words = [
    ..."the server Run config 2 100% done x important note".split(" "),
    ..."中文 设置 重要 これは 設定 です हिन्दी सर्वर महत्वपूर्ण 안녕".split(" "),
];
/** Paths, file names and code words whose marks are text. */
const paths = [
    ..."/api/users /login /usr/bin /tmp ~/.config ./src/index.ts src/".split(
        " ",
    ),
    ..."docs/a_b.md pages/_app.tsx C:\\Users\\me /api/v1/ /* src/**/*.ts".split(
        " ",
    ),
    ..."**/*.test.ts *.ts src/* file.* .env /_next/static #_top a/b_c/d".split(
        " ",
    ),
    ..."__init__.py my_file_v2.txt snake_case /api/:id /users/{id} ../..".split(
        " ",
    ),
    ..."//comment f(x) a*b 2*3 2**10 x_1 C++ #1 @types/node ~5 __proto__".split(
        " ",
    ),
];
const emails =
    "admin@example.com me@a.co dev@x.io a_b@c-d.org _a@example.com x*y@ex.com".split(
        " ",
    );
const urls = [
    "https://a.io",
    "https://example.com/a_b/c*d",
    "http://x.com/?q=_1&r=**",
    "www.example.com/path_(x)",
    "https://example.com/~user/",
    "https://e.com/a__b__",
    "https://e.com/(a)",
    "www.a.co",
];
const punctuation = '. , : ; ! ? 。 ， ： 、 । - (x) ) 」 （ … " %'.split(" ");
const other = [
    "$a_1 * b$",
    "$x^2$",
    "$x^*$",
    "\\(x_* + y^*\\)",
    "\\[A_{*j}\\]",
    "$$f^*$$",
    "$5",
    "$AAPL",
    "<br/>",
    "<b>x</b>",
    "<https://a.io/x_y>",
    "<a@b.co>",
    "&amp;",
    "\\*",
    "\\_",
];
const codeContents = [...words, ...paths, "a ** b", "a_b(", "[x"];

/** A generator of numbers from 0 to 1, the same for the same seed. */
function createRandom(seed: number): () => number {
    let state = seed;

    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);

        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

/** Documents of one to three blocks. */
function createDocuments(seed: number, count: number): string[] {
    const random = createRandom(seed);
    const pick = (list: readonly string[]): string =>
        list[Math.floor(random() * list.length)]!;
    const times = <Item>(most: number, create: () => Item): Item[] =>
        Array.from({ length: 1 + Math.floor(random() * most) }, create);

    function atom(): string {
        const kind = random();
        if (kind < 0.55) return pick(words);
        if (kind < 0.75) return pick(paths);
        if (kind < 0.82) return pick(emails);
        if (kind < 0.88) return pick(urls);
        if (kind < 0.92) return `\`${pick(codeContents)}\``;
        if (kind < 0.94) return pick(other);

        return pick(words);
    }

    /** The text of a span, which starts and ends with no space. */
    function content(): string {
        const text = times(3, atom).join(" ");
        const kind = random();
        if (kind < 0.12) return `${text}${pick([":", "：", ".", "。", "!"])}`;
        if (kind < 0.22) {
            return `${text}${pick([" (GET)", " (x)", "（重要）", " [1]"])}`;
        }
        if (kind < 0.24) return `(${text})`;
        if (kind < 0.26) return `「${text}」`;

        return text;
    }

    // A mark that is also in the text of its own span, outside code, is a
    // literal one that CommonMark itself often cannot pair.
    function marked(marker: string): string {
        for (;;) {
            const text = content();
            const outsideCode = text.replace(/`[^`]*`|<[^>]*>/g, "");
            if (!outsideCode.includes(marker.charAt(0))) return text;
        }
    }

    function span(): string {
        const kind = random();
        const marker = pick(["**", "**", "__", "*", "_", "~~", "***"]);
        if (kind < 0.4) return `${marker}${marked(marker)}${marker}`;
        if (kind < 0.46) {
            const url = pick([...urls, "/api/users", "#sec", "<a b(.md>"]);
            const title = pick(["", "", ' "T_i*t"']);

            return `[${content()}](${url}${title})`;
        }
        if (kind < 0.48) return `![${pick(words)}](${pick(urls)})`;
        if (kind < 0.52) {
            return `${marker}[${marked(marker)}](${pick(urls)})${marker}`;
        }

        return atom();
    }

    function line(): string {
        return times(5, () => {
            const text = span();
            if (random() >= 0.2) return text;
            const mark = pick(punctuation);
            // GitHub reads these as part of a bare address before them.
            const joins =
                /https?:\/\/|www\./.test(text) &&
                ["-", "(x)", "…", "%"].includes(mark);

            return joins ? text : `${text}${mark}`;
        }).join(" ");
    }

    function block(): string {
        const kind = random();
        if (kind < 0.45) return times(2, line).join("\n");
        if (kind < 0.55) return `## ${line()}`;
        if (kind < 0.7) {
            return times(
                3,
                () => `${pick(["- ", "* ", "1. ", "- [x] "])}${line()}`,
            ).join("\n");
        }
        if (kind < 0.82) {
            const cell = (): string => line().replaceAll("|", "/");
            const rows = times(3, () => `| ${cell()} | ${cell()} |`);

            return `| A | B |\n| --- | --- |\n${rows.join("\n")}`;
        }
        if (kind < 0.9) return `> ${line()}`;
        if (kind < 0.95) {
            return pick([
                "$$\na_1 * b_2\n$$",
                "```js\nconst a = `x`;\n```",
                "<div>\n**x\n</div>",
                "---",
            ]);
        }

        return `[ref_1]: ${pick(urls)}`;
    }

    return Array.from({ length: count }, () => {
        const text = times(3, block).join("\n\n");

        return random() < 0.2 ? `${text}\n` : text;
    });
}

describe("closePartialMarkdown on seeded finished documents", () => {
    it.each([1, 2, 3])(
        "changes none of the documents of seed %i",
        (seed) => {
            const changed = createDocuments(seed, 3000).filter(
                (text) => closePartialMarkdown(text) !== text,
            );

            expect(changed.slice(0, 5)).toEqual([]);
        },
        30_000,
    );
});
