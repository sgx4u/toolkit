import { describe, expect, it } from "vitest";
import { parseToml } from "./parse-toml.js";

/** The value of a text that is read. */
function read(text: string): unknown {
    const reading = parseToml(text);
    if (!reading.success) throw new Error(`${reading.reason}: ${reading.line}`);
    return reading.value;
}

describe("parseToml", () => {
    it("reads a Cargo.toml", () => {
        const text = `[package]
name = "app" # the crate
edition = "2024"

[dependencies]
serde = { version = "1", features = ["derive"] }

[[bin]]
name = "a"

[[bin]]
name = "b"

[profile.release]
lto = true
opt-level = 3
`;

        expect(read(text)).toEqual({
            package: { name: "app", edition: "2024" },
            dependencies: { serde: { version: "1", features: ["derive"] } },
            bin: [{ name: "a" }, { name: "b" }],
            profile: { release: { lto: true, "opt-level": 3 } },
        });
    });

    it("reads a pyproject.toml", () => {
        const text = `[project]
dependencies = [
    "httpx>=0.27",  # client
    "rich",
]

[tool.ruff.lint]
select = ["E", "F"]

[tool.ruff.lint.per-file-ignores]
"tests/**/*.py" = ["S101"]
`;

        expect(read(text)).toEqual({
            project: { dependencies: ["httpx>=0.27", "rich"] },
            tool: {
                ruff: {
                    lint: {
                        select: ["E", "F"],
                        "per-file-ignores": { "tests/**/*.py": ["S101"] },
                    },
                },
            },
        });
    });

    it("reads a wrangler.toml", () => {
        const text = `name = "worker"
compatibility_date = "2026-01-01"

[[kv_namespaces]]
binding = "CACHE"

[env.production.vars]
API = "https://example.com"
`;

        expect(read(text)).toEqual({
            name: "worker",
            compatibility_date: "2026-01-01",
            kv_namespaces: [{ binding: "CACHE" }],
            env: { production: { vars: { API: "https://example.com" } } },
        });
    });

    it("reads Hugo front matter with an offset date", () => {
        const text = `title = 'A post'
date = 2024-03-05T09:30:00+05:30
tags = ["a", "b"]
draft = false
`;

        expect(read(text)).toEqual({
            title: "A post",
            date: "2024-03-05T09:30:00+05:30",
            tags: ["a", "b"],
            draft: false,
        });
    });

    it.each(["", "\n\n", "# only a comment", "\uFEFF", "  \t "])(
        "reads %j as an empty table",
        (text) => {
            expect(parseToml(text)).toEqual({ success: true, value: {} });
        },
    );

    it("reads every kind of number", () => {
        const text =
            "a = [+99, -17, -0, 1_000, 0xDEAD_beef, 0o755, 0b1101, 9007199254740991]\n" +
            "b = [1.0, -0.01, 5e+22, -2E-2, 224_617.445_991, 1e06, 1e-999]\n" +
            "c = [inf, +inf, -inf, nan, -nan]";

        expect(read(text)).toStrictEqual({
            a: [99, -17, 0, 1000, 0xdeadbeef, 493, 13, 9007199254740991],
            b: [1, -0.01, 5e22, -0.02, 224617.445991, 1e6, 0],
            c: [Infinity, Infinity, -Infinity, Number.NaN, Number.NaN],
        });
    });

    it.each([
        ["9007199254740992", "safe integer"],
        ["-9007199254740993", "safe integer"],
        ["0xFFFFFFFFFFFFFFFF", "safe integer"],
        ["1e999", "too large for a float"],
        ["-1e999", "too large for a float"],
        ["012", "not a value"],
        ["1__0", "not a value"],
        ["1_", "not a value"],
        ["1_.5", "not a value"],
        ["1_e5", "not a value"],
        ["1e_5", "not a value"],
        ["0x_1", "not a value"],
        ["+0x1", "not a value"],
        ["1.", "not a value"],
        [".5", "not a value"],
        ["True", "not a value"],
        ["1 2", "end of the line"],
        ['"a"b', "end of the line"],
        ["trueish", "not a value"],
        ["", "a value is expected"],
    ])("refuses the value %j", (value, reason) => {
        expect(parseToml(`a = ${value}`)).toEqual({
            success: false,
            reason: expect.stringContaining(reason) as unknown,
            line: 1,
        });
    });

    it.each([
        ["1979-05-27 07:32z", "1979-05-27T07:32:00Z"],
        [
            "1979-05-27t00:32:00.999999-07:00",
            "1979-05-27T00:32:00.999999-07:00",
        ],
        ["1979-05-27T07:32:00.500", "1979-05-27T07:32:00.500"],
        ["1979-05-27 07:32", "1979-05-27T07:32:00"],
        ["2024-02-29", "2024-02-29"],
        ["2000-02-29", "2000-02-29"],
        ["07:32", "07:32:00"],
        ["23:59:59.000000001", "23:59:59.000000001"],
    ])("reads the date or time %s", (written, expected) => {
        expect(read(`a = ${written} # note`)).toEqual({ a: expected });
    });

    it.each([
        "2023-02-29",
        "1900-02-29",
        "2024-04-31",
        "2024-13-01",
        "2024-00-10",
        "2024-01-00",
        "2024-01-01T24:00:00",
        "2024-01-01T10:60:00",
        "2016-12-31T23:59:60Z",
        "2024-01-01T10:00:00+24:00",
        "24:00",
    ])("refuses the date or time %s", (written) => {
        expect(parseToml(`a = ${written}`)).toEqual({
            success: false,
            reason: "this date or time does not exist",
            line: 1,
        });
    });

    it.each(["2024-1-1", "07:32:00.", "07:32Z", "1979-05-27T07"])(
        "refuses %s, which is not a date or a time",
        (written) => {
            expect(parseToml(`a = ${written}`).success).toBe(false);
        },
    );

    it("reads the four kinds of string", () => {
        const text = [
            String.raw`a = "tab\t \"q\" \\ \e \x41 \u00e9 \U0001F600"`,
            String.raw`b = 'C:\Users\n'`,
            'c = """\r\nfirst\r\nsecond \\  \r\n\r\n   end"""',
            String.raw`d = '''` + "\nraw \\n\r\n'''",
            'e = """"quoted"""""',
            "f = '''''two'''''",
        ].join("\n");

        expect(read(text)).toEqual({
            a: 'tab\t "q" \\ \x1B A é 😀',
            b: "C:\\Users\\n",
            c: "first\nsecond end",
            d: "raw \\n\n",
            e: '"quoted""',
            f: "''two''",
        });
    });

    it.each([
        String.raw`"\uD800"`,
        String.raw`"\uD83D\uDE00"`,
        String.raw`"\U00110000"`,
        String.raw`"\x4"`,
        String.raw`"\q"`,
        String.raw`"\__proto__"`,
        String.raw`"\ "`,
        '""""""" """',
        '"a\nb"',
        "'a\nb'",
        '"open',
        '"a" """',
    ])("refuses the string %j", (written) => {
        expect(parseToml(`a = ${written}`).success).toBe(false);
    });

    it.each([
        "\u0000",
        "\u0008",
        "\u000B",
        "\r",
        "\r\r\n",
        "\u001F",
        "\u007F",
        "\uD800",
        "\uDC00",
    ])("refuses the character %j, also in a comment", (character) => {
        expect(parseToml(`a = 1\n# ${character}x`)).toEqual({
            success: false,
            reason: expect.stringMatching(/U\+[0-9A-F]{4}/) as unknown,
            line: 2,
        });
    });

    it("takes a tab, a C1 control and an emoji", () => {
        expect(read('a\t=\t"\t\u0085😀" # \t\u0085😀')).toEqual({
            a: "\t\u0085😀",
        });
    });

    it("skips one byte order mark only", () => {
        expect(read("\uFEFFa = 1")).toEqual({ a: 1 });
        expect(parseToml("\uFEFF\uFEFFa = 1").success).toBe(false);
    });

    it("keeps __proto__ as an ordinary key", () => {
        const value = read(
            "[__proto__]\npolluted = 1\n[a]\n__proto__.b = 2\nconstructor = 3",
        ) as Record<string, Record<string, unknown>>;

        expect(Object.keys(value)).toEqual(["__proto__", "a"]);
        expect(Object.keys(value.a!)).toEqual(["__proto__", "constructor"]);
        expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
        expect(({} as { polluted?: number }).polluted).toBeUndefined();
    });

    it("reads an inline table over several lines with a trailing comma", () => {
        expect(
            read("a = {\n  b = 1, # one\n  c.d = 2,\n  c.e = {},\n}\n"),
        ).toEqual({ a: { b: 1, c: { d: 2, e: {} } } });
    });

    it.each([
        ["one header after sub-headers", "[a.b]\n[a]\nc = 1"],
        ["sub-headers of a table", "[a]\n[a.b]\n[a.c]"],
        ["sub-headers of an element", "[[a]]\n[a.b]\n[[a]]\n[a.b]"],
        ["dotted keys again", "a.b = 1\na.c = 2"],
        ["a sub-header of a dotted table", "[f]\na.b = 1\n[f.a.c]\n[f.a.d]"],
        ["a sub-header of a root dotted table", "a.b = 1\n[a.c]"],
        ["a dotted key into an implicit table", "[a.b.c]\n[a]\nb.d = 1"],
        ["a header through an array", "[[a]]\n[[a.b]]\n[a.b.c]"],
        ["a header through a dotted array", "[[a.b]]\n[a.c]\n[[a.b]]"],
        ["a name that an inline table also uses", "a = { b = {} }\n[c.b]"],
    ])("reads %s", (_name, text) => {
        expect(parseToml(text).success).toBe(true);
    });

    it.each([
        ["a key twice", "a = 1\na = 2", 2],
        ["a quoted and a bare key", 'a = 1\n"a" = 2', 2],
        ["a table twice", "[a]\n[b]\n[a]", 3],
        ["a super table twice", "[a.b]\n[a]\n[a]", 3],
        ["a header over a value", "a = 1\n[a]", 2],
        ["a header through a value", 'a = "x"\n[a.b]', 2],
        ["a header over a dotted table", "a.b = 1\n\n[a]", 3],
        ["a header over a nested dotted table", "[f]\na.b.c = 1\n[f.a.b]", 3],
        ["dotted keys into a defined table", "[a.b.c]\n[a]\nb.c.t = 1", 3],
        ["dotted keys into a table", "[a.b]\n[a]\nb.c = 1", 3],
        ["a header after dotted keys", "[a.b.c]\n[a]\nb.d = 1\n[a.b]", 4],
        ["dotted keys into an array", "[[a.b]]\n[a]\nb.c = 1", 3],
        ["a dotted key through a value", "a = 1\na.b = 2", 2],
        ["a header into an inline table", "a = {}\n[a.b]", 2],
        ["a header two deep into one", "a = { b = {} }\n[a.b.c]", 2],
        ["a header over an inline table", "a = {}\n[a]", 2],
        ["a key into an inline table", "a = {}\na.b = 1", 2],
        ["a key into a nested inline table", "a = {b={}, b.c=1}", 1],
        ["a [[header]] over an empty array", "a = []\n[[a]]", 2],
        ["a [[header]] over a static array", "a = [{}]\n[[a]]", 2],
        ["a header into a static array", "a = [{}]\n[a.b]", 2],
        ["a [[header]] over a table", "[a]\n[[a]]", 2],
        ["a [[header]] over an implicit table", "[a.b]\n[[a]]", 2],
        ["a header over an array of tables", "[[a]]\n[a]", 2],
        ["a key twice in an element", "[[a]]\nb = 1\nb = 2", 3],
    ])("refuses %s", (_name, text, line) => {
        expect(parseToml(text)).toMatchObject({ success: false, line });
    });

    it("counts lines after CRLF and multi-line strings", () => {
        expect(
            parseToml('a = """\r\n1\r\n2"""\r\nb = [\r\n]\r\nb = 1'),
        ).toEqual({
            success: false,
            reason: 'the key "b" is repeated',
            line: 6,
        });
    });

    it.each([
        ["a = [\n1,\n2,", "[ is not closed", 1],
        ["\na = {\nb = 1,", "{ is not closed", 2],
        ["a = [[1]\n", "[ is not closed", 1],
        ['a = """\n\n', "the string is not closed", 1],
        ["\na = '''x\ny", "the string is not closed", 2],
        ["a = [1\nb = 2", ", or ] is expected", 2],
        ["a = {b = 1\nc = 2}", ", or } is expected", 2],
        ["[a", "] is expected after the table name", 1],
        ["[[a]", "]] is expected after the table name", 1],
        ["a", "= is expected after the key", 1],
        ["= 1", "a key is expected", 1],
        ["[]", "a key is expected", 1],
        ["a. = 1", "a key is expected", 1],
        ['"""a""" = 1', "a key cannot be a multi-line string", 1],
        ["a = {,}", "a key is expected", 1],
        ["a = [,]", "a value is expected", 1],
        ["a\n= 1", "= is expected after the key", 1],
        ["a =\n1", "a value is expected", 1],
        ["a = {\nb =", "a value is expected", 2],
        ['a = """\nx\\', "this escape is not part of TOML", 2],
    ])("gives the reason and the line of %j", (text, reason, line) => {
        expect(parseToml(text)).toEqual({ success: false, reason, line });
    });

    it.each(["1".repeat(1e7), `0x${"1".repeat(1e7)}`, `1e${"1".repeat(1e7)}`])(
        "refuses a number of ten million digits",
        (number) => {
            expect(parseToml(`a = ${number}`).success).toBe(false);
        },
    );

    it("reads a float of ten million digits", () => {
        expect(parseToml(`a = 1.${"0".repeat(1e7)}`)).toEqual({
            success: true,
            value: { a: 1 },
        });
    });

    it.each([
        (levels: number) => `a = ${"[".repeat(levels)}${"]".repeat(levels)}`,
        (levels: number) =>
            `a = ${"{a=".repeat(levels - 1)}{}${"}".repeat(levels - 1)}`,
        (levels: number) => `[${"a.".repeat(levels - 1)}a]`,
        (levels: number) => `${"a.".repeat(levels)}a = 1`,
        (levels: number) => `[[${"a.".repeat(levels - 2)}a]]`,
        (levels: number) =>
            `[a]\nb = ${"[".repeat(levels - 1)}${"]".repeat(levels - 1)}`,
    ])("allows 500 levels and no more", (nest) => {
        expect(parseToml(nest(499)).success).toBe(true);
        expect(parseToml(nest(500))).toMatchObject({
            success: false,
            reason: "nesting is deeper than 500 levels",
        });
    });
});
