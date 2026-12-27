import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { renderTable } from "./render-table.js";

describe("renderTable", () => {
    it("writes what Prettier would leave alone", async () => {
        const table = renderTable([
            ["ID", "Task", "Status"],
            [
                "[a/T-001](./T-001-x.md)",
                "A title with `code` — and 日本",
                "✅ done",
            ],
            ["b", "a | b\nc", "⛔️ cancelled"],
            ["c", "👩‍💻 ™ ☑ é", "🟢 ready · **next**"],
        ]);

        expect(await format(table, { parser: "markdown" })).toBe(`${table}\n`);
        expect(table).toContain("| a \\| b c ");
    });

    it("pads invisible characters, loose Hangul letters and unusual emoji as Prettier does", async () => {
        const table = renderTable([
            ["A", "B"],
            ["zero\u200Bwidth", "soft\u00ADhyphen"],
            [
                "\u1112\u1161\u11AB",
                "\u261D \u270C\uFE0F \u270D\u{1F3FD} \u26F9\u200D\u2640\uFE0F",
            ],
            [
                "\u{1F469}\u200D\u{1F4BB}",
                "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}",
            ],
        ]);

        expect(await format(table, { parser: "markdown" })).toBe(`${table}\n`);
    });

    it("keeps a pipe that is typed escaped in its cell", async () => {
        const table = renderTable([
            ["A", "B"],
            ["a \\| b", "c"],
        ]);

        expect(table).toContain("| a \\| b | c");
        expect(await format(table, { parser: "markdown" })).toBe(`${table}\n`);
    });

    it("keeps a column of short cells three wide", async () => {
        const table = renderTable([["A"], ["1"]]);
        expect(table).toBe("| A   |\n| --- |\n| 1   |");
        expect(await format(table, { parser: "markdown" })).toBe(`${table}\n`);
    });

    it.each([
        [
            "*all* __the__ ***things***",
            "\\*all\\* \\_\\_the\\_\\_ \\*\\*\\*things\\*\\*\\*",
        ],
        ["__init__.py", "\\_\\_init\\_\\_.py"],
        [
            "**bold** _a_ a*b*c 2 * 3 src/**/*.ts",
            "**bold** _a_ a*b*c 2 * 3 src/**/*.ts",
        ],
        ["`*a*` [__b__](./__b__.md)", "`*a*` [\\_\\_b\\_\\_](./__b__.md)"],
        [
            "Add Result<T> type, <br> and <!-- x -->",
            "Add Result\\<T> type, \\<br> and \\<!-- x -->",
        ],
        ["a < b, \\<T> and `Array<T>`", "a < b, \\<T> and `Array<T>`"],
        [
            "<https://a.dev> <a@b.dev> [x](<y z>) *<T>*",
            "<https://a.dev> <a@b.dev> [x](<y z>) \\*\\<T>\\*",
        ],
    ])(
        "escapes only what would be rewritten or read as HTML in %s",
        async (text, cell) => {
            const table = renderTable([["A"], [text]]);

            expect(table.split("\n")[2]?.slice(2, -2).trimEnd()).toBe(cell);
            expect(await format(table, { parser: "markdown" })).toBe(
                `${table}\n`,
            );
        },
    );
});
