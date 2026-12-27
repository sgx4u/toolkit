import { describe, expect, it } from "vitest";
import { formatDotenv } from "../format-dotenv/format-dotenv.js";
import { parseDotenv } from "./parse-dotenv.js";

describe("parseDotenv", () => {
    it("skips Unicode whitespace at a line start, as dotenv does", () => {
        expect(parseDotenv("KEY=value\n\uFEFFBAR=2\n")).toEqual({
            KEY: "value",
            BAR: "2",
        });
        expect(parseDotenv("\u00a0KEY=1\n")).toEqual({ KEY: "1" });
    });

    it("reads the dotenv forms", () => {
        expect(parseDotenv("BASIC=basic")).toEqual({ BASIC: "basic" });
        expect(parseDotenv("KEY: value")).toEqual({ KEY: "value" });
        expect(parseDotenv("export KEY=value")).toEqual({ KEY: "value" });
        expect(parseDotenv("FOO= some value ")).toEqual({ FOO: "some value" });
        expect(parseDotenv('MULTILINE="new\\nline"')).toEqual({
            MULTILINE: "new\nline",
        });
        expect(parseDotenv("KEY=value#notcomment")).toEqual({ KEY: "value" });
        expect(parseDotenv("A=1\nA=2")).toEqual({ A: "2" });
        expect(parseDotenv("__proto__=safe")["__proto__"]).toBe("safe");
        expect(Object.getPrototypeOf(parseDotenv("A=1"))).toBe(null);
    });

    it("keeps the line after an export line without a name", () => {
        expect(parseDotenv("export \nexport A=1")).toEqual({ A: "1" });
        expect(parseDotenv("export\nfoo\nB=2")).toEqual({ B: "2" });
        expect(parseDotenv("export\nC=3")).toEqual({ C: "3" });
    });

    it("expands earlier keys and defaults", () => {
        expect(
            parseDotenv({ text: "A=1\nB=$A\nC=${B}", expand: true }),
        ).toEqual({ A: "1", B: "1", C: "1" });
        expect(
            parseDotenv({
                text: "KEY=${MISSING:-default}",
                expand: true,
            }),
        ).toEqual({ KEY: "default" });
        expect(parseDotenv({ text: "A=$A", expand: true })).toEqual({ A: "" });
        for (const [text, value] of [
            ["HOST=${HOST:-localhost}", "db"],
            ["HOST=${HOST}", "db"],
            ["HOST=one\nHOST=$HOST-two", "db-two"],
        ]) {
            expect(
                parseDotenv({
                    text: text!,
                    expand: true,
                    variables: { HOST: "db" },
                }),
            ).toEqual({ HOST: value });
        }
        expect(
            parseDotenv({ text: "HOST=${HOST:-localhost}", expand: true }),
        ).toEqual({ HOST: "localhost" });
        expect(
            parseDotenv({
                text: "KEY=${MISSING:-${MISSING:-z}}",
                expand: true,
            }),
        ).toEqual({ KEY: "z" });
        expect(
            parseDotenv({
                text: "B=$A",
                expand: true,
                variables: { A: "from-var" },
            }),
        ).toEqual({ B: "from-var" });
    });

    it("expands a repeated key from the lines above each of its lines", () => {
        const expandText = (text: string) =>
            Object.entries(parseDotenv({ text, expand: true }));

        // The keys stay in the order of the call without `expand`.
        expect(
            expandText("URL=http://a\nPORT=8080\nURL=http://a:$PORT"),
        ).toEqual([
            ["URL", "http://a:8080"],
            ["PORT", "8080"],
        ]);
        expect(expandText("A=1\nB=$A\nA=2\nC=$A")).toEqual([
            ["A", "2"],
            ["B", "1"],
            ["C", "2"],
        ]);
    });

    it("round-trips formatDotenv", () => {
        const values = {
            PLAIN: "ok",
            HASH: "a # b",
            SPACE: "  x  ",
            EMPTY: "",
            LINE: "a\nb",
            DOLLAR: "$HOME",
            QUOTE: 'say "hi"',
            CR: "a\rb",
        };
        expect(parseDotenv(formatDotenv(values))).toEqual(values);
    });

    it("keeps the backslash of an escaped quote", () => {
        expect(parseDotenv('KEY="say \\"hi\\""')).toEqual({
            KEY: 'say \\"hi\\"',
        });
        expect(parseDotenv("KEY='It\\'s'")).toEqual({ KEY: "It\\'s" });
        expect(parseDotenv("KEY=`say \\`hi\\``")).toEqual({
            KEY: "say \\`hi\\`",
        });
    });

    it("closes a quoted value that ends with a backslash", () => {
        expect(parseDotenv("DIR='C:\\temp\\'")).toEqual({ DIR: "C:\\temp\\" });
        expect(parseDotenv("KEY='it\\'s'")).toEqual({ KEY: "it\\'s" });
        expect(parseDotenv("KEY='foo\\\\'")).toEqual({ KEY: "foo\\\\" });
        expect(parseDotenv('KEY="C:\\temp\\"')).toEqual({ KEY: "C:\\temp\\" });
        expect(parseDotenv("KEY=`C:\\temp\\`")).toEqual({ KEY: "C:\\temp\\" });
        expect(parseDotenv("KEY='foo\\' # c")).toEqual({ KEY: "foo\\" });
        expect(parseDotenv("MULTILINE='foo\nbar\\'")).toEqual({
            MULTILINE: "foo\nbar\\",
        });
    });

    it("reads quoted lines the way the closer rule describes", () => {
        expect(parseDotenv("KEY='foo'")).toEqual({ KEY: "foo" });
        expect(parseDotenv("KEY='foo' # c")).toEqual({ KEY: "foo" });
        expect(parseDotenv("KEY='foo\\'x")).toEqual({ KEY: "'foo\\'x" });
        expect(parseDotenv("KEY='foo\\\\' # c")).toEqual({ KEY: "foo\\\\" });
        expect(parseDotenv("KEY='\\''")).toEqual({ KEY: "\\'" });
        expect(parseDotenv('KEY="foo\\\\"')).toEqual({ KEY: "foo\\\\" });
        expect(parseDotenv("KEY='a\\'b\\'c'")).toEqual({ KEY: "a\\'b\\'c" });
        expect(parseDotenv("MULTILINE='foo\\\nbar'")).toEqual({
            MULTILINE: "foo\\\nbar",
        });
        expect(parseDotenv("KEY='foo\\' \t# comment")).toEqual({
            KEY: "foo\\",
        });
        expect(parseDotenv('KEY="say \\"hi\\""')).toEqual({
            KEY: 'say \\"hi\\"',
        });
        expect(parseDotenv("A='\\t\\'")).toEqual({ A: "\\t\\" });
        expect(parseDotenv("A=' \\\\'")).toEqual({ A: " \\\\" });
        expect(parseDotenv('A="\\"\\\\"')).toEqual({ A: '\\"\\\\' });
        expect(parseDotenv("A='\\'\\\\'")).toEqual({ A: "\\'\\\\" });
        expect(parseDotenv("A=`\\`\\\\`")).toEqual({ A: "\\`\\\\" });
        expect(parseDotenv('KEY="b\\" x')).toEqual({ KEY: '"b\\" x' });
        expect(parseDotenv('KEY="#" # c')).toEqual({ KEY: "#" });
        expect(parseDotenv("KEY='\"#'  ")).toEqual({ KEY: '"#' });
        expect(parseDotenv("KEY='   a ab '")).toEqual({ KEY: "   a ab " });
        expect(parseDotenv("KEY=`#\"'\\\\b\\\\` # c")).toEqual({
            KEY: "#\"'\\\\b\\\\",
        });
        expect(parseDotenv("KEY=`  a\\ `  ")).toEqual({ KEY: "  a\\ " });
        expect(parseDotenv('KEY=" a b\\""  ')).toEqual({ KEY: ' a b\\"' });
        expect(parseDotenv("KEY='#' # c")).toEqual({ KEY: "#" });
        expect(parseDotenv("KEY=`ba` # c")).toEqual({ KEY: "ba" });
        expect(parseDotenv("KEY='foo\\'\nbar'")).toEqual({
            KEY: "foo\\'\nbar",
        });
        expect(parseDotenv("DIR='C:\\temp\\'")).toEqual({ DIR: "C:\\temp\\" });
    });

    it("expands a nested default and alternative", () => {
        expect(
            parseDotenv({
                text: "FOO=\nBAR=\nKEY=${FOO:-${BAR:-z}}",
                expand: true,
            }),
        ).toEqual({ FOO: "", BAR: "", KEY: "z" });
        expect(
            parseDotenv({
                text: "A=yes\nKEY=${A:+${A}}",
                expand: true,
            }),
        ).toEqual({ A: "yes", KEY: "yes" });
        expect(
            parseDotenv({
                text: "BAR=inner\nKEY=${FOO:-${BAR:-z}}",
                expand: true,
            }),
        ).toEqual({ BAR: "inner", KEY: "inner" });
    });

    it("finds an expansion operator only at the top level of the body", () => {
        expect(
            parseDotenv({
                text: "A=1\nB=${A:+${MISSING:-x}}",
                expand: true,
            }),
        ).toEqual({ A: "1", B: "x" });
        expect(
            parseDotenv({
                text: "A=1\nC=y\nB=${A:+${C:-x}}",
                expand: true,
            }),
        ).toEqual({ A: "1", C: "y", B: "y" });
        expect(
            parseDotenv({ text: "A=1\nB=${A:+x:-y}", expand: true }),
        ).toEqual({ A: "1", B: "x:-y" });
        expect(parseDotenv({ text: "A=\nB=${A-x-y}", expand: true })).toEqual({
            A: "",
            B: "",
        });
        expect(parseDotenv({ text: "B=${MISSING-x-y}", expand: true })).toEqual(
            { B: "x-y" },
        );
        expect(parseDotenv({ text: "A=1\nB=${A+alt}", expand: true })).toEqual({
            A: "1",
            B: "alt",
        });
        expect(parseDotenv({ text: "A=\nB=${A+alt}", expand: true })).toEqual({
            A: "",
            B: "alt",
        });
        expect(parseDotenv({ text: "B=${MISSING+alt}", expand: true })).toEqual(
            {
                B: "",
            },
        );
    });

    it("finishes nested expansion on a long hostile value", () => {
        const nested = `${"${A:-".repeat(200)}z${"}".repeat(200)}`;
        const started = performance.now();
        expect(parseDotenv({ text: `KEY=${nested}`, expand: true })).toEqual({
            KEY: "z",
        });
        expect(performance.now() - started).toBeLessThan(1000);
    });

    it("expands 256 levels of nesting and leaves a deeper one as written", () => {
        const nest = (count: number): string =>
            `${"${A:-".repeat(count)}z${"}".repeat(count)}`;
        const read = (count: number): string | undefined =>
            parseDotenv({ text: `KEY=${nest(count)}`, expand: true })["KEY"];

        // The outer `${...}` is not nested, so 257 of them hold 256 levels.
        expect(read(257)).toBe("z");
        expect(read(258)).toBe("${A:-z}");
    });

    it("ends a line only at a line feed or a carriage return", () => {
        expect(parseDotenv("x\u2028A=1")).toEqual({});
        expect(parseDotenv("x\u2029A=1")).toEqual({});
    });

    it("strips matching outer quotes from a dotenv fallback value", () => {
        expect(parseDotenv("KEY='foo'bar'")).toEqual({ KEY: "foo'bar" });
        expect(parseDotenv("KEY='''")).toEqual({ KEY: "'" });
        expect(parseDotenv('KEY="""')).toEqual({ KEY: '"' });
        expect(parseDotenv("KEY=```")).toEqual({ KEY: "`" });
        expect(parseDotenv("KEY='foo'bar' # c")).toEqual({ KEY: "foo'bar" });
        expect(parseDotenv('KEY="foo"bar"')).toEqual({ KEY: 'foo"bar' });
        expect(parseDotenv("KEY=`foo`bar`")).toEqual({ KEY: "foo`bar" });
        expect(parseDotenv("KEY=''''")).toEqual({ KEY: "''" });
        expect(parseDotenv("KEY='hello'world'")).toEqual({
            KEY: "hello'world",
        });
        expect(parseDotenv("export KEY='foo'bar'")).toEqual({
            KEY: "foo'bar",
        });
    });

    it("matches dotenv.parse on representative quoted and fallback lines", () => {
        expect(parseDotenv("KEY='foo'")).toEqual({ KEY: "foo" });
        expect(parseDotenv("DIR='C:\\temp\\'")).toEqual({ DIR: "C:\\temp\\" });
        expect(parseDotenv("KEY='it\\'s'")).toEqual({ KEY: "it\\'s" });
        expect(parseDotenv("KEY='foo\\\\'")).toEqual({ KEY: "foo\\\\" });
        expect(parseDotenv("KEY='foo\\'x")).toEqual({ KEY: "'foo\\'x" });
        expect(parseDotenv('KEY="foo\\nbar"')).toEqual({ KEY: "foo\nbar" });
        expect(parseDotenv("KEY='foo\\nbar'")).toEqual({ KEY: "foo\\nbar" });
        expect(parseDotenv("KEY= 'foo'")).toEqual({ KEY: "foo" });
        expect(parseDotenv("KEY='foo' ")).toEqual({ KEY: "foo" });
        expect(parseDotenv("KEY='foo")).toEqual({ KEY: "'foo" });
        expect(parseDotenv('KEY="\\n"')).toEqual({ KEY: "\n" });
        expect(parseDotenv("KEY=unquoted\\n")).toEqual({ KEY: "unquoted\\n" });
        expect(parseDotenv("MULTILINE='foo\nbar'")).toEqual({
            MULTILINE: "foo\nbar",
        });
        expect(parseDotenv("KEY='foo'bar'baz'")).toEqual({
            KEY: "foo'bar'baz",
        });
        expect(parseDotenv("KEY=  'foo'  ")).toEqual({ KEY: "foo" });
        expect(parseDotenv("KEY='  foo  '")).toEqual({ KEY: "  foo  " });
        expect(parseDotenv("KEY=''' # c")).toEqual({ KEY: "'" });
        expect(parseDotenv('KEY="foo\\rbar"')).toEqual({ KEY: "foo\rbar" });
        expect(parseDotenv("KEY=\n'b'")).toEqual({ KEY: "b" });
        expect(parseDotenv("KEY=\nfoo")).toEqual({ KEY: "" });
        expect(parseDotenv("KEY\n=value")).toEqual({ KEY: "value" });
        expect(parseDotenv("KEY:\nvalue")).toEqual({ KEY: "value" });
        expect(parseDotenv("b\n=`ax")).toEqual({ b: "`ax" });
        expect(parseDotenv("KEY='foo'bar'# c")).toEqual({ KEY: "foo'bar" });
    });

    it("reads a carriage-return escape in a double-quoted value", () => {
        expect(parseDotenv('CR="a\\rb"')).toEqual({ CR: "a\rb" });
        expect(parseDotenv(formatDotenv({ CR: "a\rb" }))).toEqual({
            CR: "a\rb",
        });
    });

    it("keeps a doubling expansion chain bounded and does not throw", () => {
        let text = "A0=xx\n";
        for (let index = 1; index <= 60; index += 1) {
            text += `A${String(index)}=$A${String(index - 1)}$A${String(index - 1)}\n`;
        }
        const started = performance.now();
        const parsed = parseDotenv({ text, expand: true });
        expect(performance.now() - started).toBeLessThan(1000);
        expect(parsed.A0).toBe("xx");
        expect(parsed.A1).toBe("xxxx");
        expect(parsed.A18).toBe("xx".repeat(2 ** 18));
        expect(parsed.A19).toBe("$A18$A18");
        expect(parsed.A60).toBeDefined();
        for (const value of Object.values(parsed)) {
            expect(value.length).toBeLessThanOrEqual(1_000_000);
        }
    });

    it("reads `export` as a key when no key follows it", () => {
        expect(parseDotenv("export = 1")).toEqual({ export: "1" });
        expect(parseDotenv("export\n= 1")).toEqual({ export: "1" });
        expect(parseDotenv("export\nA=1")).toEqual({ A: "1" });
    });

    it("ends a quoted value before any space, as dotenv does", () => {
        expect(parseDotenv('A="a#b"\u00a0\nB="l1\nl2"\u3000# note')).toEqual({
            A: "a#b",
            B: "l1\nl2",
        });
    });
});
