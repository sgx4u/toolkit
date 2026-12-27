import { describe, expect, it } from "vitest";
import { quoteShellArgument } from "../quote-shell-argument/quote-shell-argument.js";
import { parseShellCommand } from "./parse-shell-command.js";

/** The arguments of each command of `text`. */
function listArguments(text: string): string[][] | undefined {
    return parseShellCommand(text)?.map((command) => command.arguments);
}

/** The operator after each command of `text`. */
function listOperators(text: string): (string | undefined)[] | undefined {
    return parseShellCommand(text)?.map((command) => command.operator);
}

/** The first command of `text`. */
function parseFirst(text: string) {
    return parseShellCommand(text)?.[0];
}

describe("parseShellCommand", () => {
    it("splits commands at every operator, with or without blanks", () => {
        const text = "a&&b||c|d;e&f";
        expect(listArguments(text)).toEqual([
            ["a"],
            ["b"],
            ["c"],
            ["d"],
            ["e"],
            ["f"],
        ]);
        expect(listOperators(text)).toEqual([
            "&&",
            "||",
            "|",
            ";",
            "&",
            undefined,
        ]);
        expect(listOperators("a;")).toEqual([";"]);
        expect(listOperators("a &\n")).toEqual(["&"]);
    });

    it("reads a line break as ;", () => {
        expect(listOperators("a\nb\n")).toEqual([";", undefined]);
        expect(listArguments("\n\n a \n\n b \n\n")).toEqual([["a"], ["b"]]);
        expect(listOperators("a &&\n\nb |\n c;\nd")).toEqual([
            "&&",
            "|",
            ";",
            undefined,
        ]);
    });

    it("keeps quoted operators as text", () => {
        expect(listArguments(`echo "&&" 'a;b' \\| $'x\\ny'`)).toEqual([
            ["echo", "&&", "a;b", "|", "x\ny"],
        ]);
    });

    it("reads escapes inside double quotes", () => {
        expect(listArguments(String.raw`echo "a\"b\$c\\d\q"`)).toEqual([
            ["echo", String.raw`a"b$c\d\q`],
        ]);
    });

    it("sets hasExpansion for $'...', which dash reads differently", () => {
        for (const text of [
            "a $'--dry-run'",
            "a x$'y'z",
            "A=$'x' a",
            "A=$'x'",
            "a > $'log'",
            "> $'log'",
        ]) {
            expect(parseFirst(text)?.hasExpansion, text).toBe(true);
        }
        expect(parseFirst("a $'--dry-run'")?.arguments).toEqual([
            "a",
            "--dry-run",
        ]);
        expect(parseFirst(`a "$'x'" '$'`)?.hasExpansion).toBe(false);
    });

    it("gives [] for empty, blank and comment-only text", () => {
        for (const text of ["", "  \t ", "\n\n", "# rm -rf /", " \\\n "]) {
            expect(parseShellCommand(text)).toEqual([]);
        }
    });

    it("drops comments and keeps # inside a word", () => {
        expect(listArguments("a # && b\nc;#d\ne#f '#g' \\#h $#")).toEqual([
            ["a"],
            ["c"],
            ["e#f", "#g", "#h", "$#"],
        ]);
        // A comment does not continue onto the next line.
        expect(listArguments("a # b \\\nc")).toEqual([["a"], ["c"]]);
    });

    it("joins lines that end in a backslash", () => {
        expect(listArguments('gi\\\nt pu\\\nsh "a\\\nb" \\\n -f')).toEqual([
            ["git", "push", "ab", "-f"],
        ]);
        expect(listArguments("a && \\\n b")).toEqual([["a"], ["b"]]);
        for (const text of [
            "a &\\\n& b",
            "a |\\\n| b",
            "a >\\\n> b",
            "a $\\\n(b)",
            'a "$\\\n(b)"',
            "a $\\\n\\\n(b)",
            "a &\\\n>>f",
            "a $\\\nx",
        ]) {
            expect(parseShellCommand(text)).toBeUndefined();
        }
    });

    it("reads assignments before the program", () => {
        expect(parseFirst(`A=1 B="x y" C= npm test D=2`)).toMatchObject({
            assignments: [
                { name: "A", value: "1" },
                { name: "B", value: "x y" },
                { name: "C", value: "" },
            ],
            arguments: ["npm", "test", "D=2"],
        });
        expect(parseFirst("A=b=c")?.assignments).toEqual([
            { name: "A", value: "b=c" },
        ]);
        expect(listArguments(`"A=1" x`)).toEqual([["A=1", "x"]]);
        expect(listArguments("A\\=1")).toEqual([["A=1"]]);
        expect(listArguments("1A=1")).toEqual([["1A=1"]]);
    });

    it("reads redirections", () => {
        expect(
            parseFirst("cat<in 2>>log >'a b' >|c 3<>d 2>&1 <&-")?.redirections,
        ).toEqual([
            { operator: "<", target: "in", fileDescriptor: undefined },
            { operator: ">>", target: "log", fileDescriptor: 2 },
            { operator: ">", target: "a b", fileDescriptor: undefined },
            { operator: ">|", target: "c", fileDescriptor: undefined },
            { operator: "<>", target: "d", fileDescriptor: 3 },
            { operator: ">&", target: "1", fileDescriptor: 2 },
            { operator: "<&", target: "-", fileDescriptor: undefined },
        ]);
        expect(listArguments(">out")).toEqual([[]]);
        // Digits that are quoted or apart from the operator are arguments.
        expect(listArguments(`a "2">x 2 >y b2>z`)).toEqual([
            ["a", "2", "2", "b2"],
        ]);
    });

    it("sets hasExpansion for what a shell would change", () => {
        for (const text of [
            "a $X",
            'a "$X"',
            "a ${X}",
            "a ${#X}",
            "a $1",
            "a $?",
            "a $$",
            "$CMD x",
            "A=$X a",
            "a > $X",
            "a *.ts",
            "a x?",
            "a [ab]",
            "a {b,c}",
            "a {1..3}",
            "{rm,-rf}",
            "a ~",
            "a ~/x",
            "A=x:~ a",
            "a --dir=~",
        ]) {
            expect(parseFirst(text)?.hasExpansion, text).toBe(true);
        }
    });

    it("leaves hasExpansion false for plain and quoted text", () => {
        for (const text of [
            "a '$X'",
            "a \\$X",
            "a $",
            'a "a$" b$%',
            "a '*' \"?\" \\[x]",
            "[ -f x ]",
            "find . -exec x {} +",
            "a {b} a~b '~' \"~\"/x",
            "a {'b,c'}",
            "a 1..3",
        ]) {
            expect(parseFirst(text)?.hasExpansion, text).toBe(false);
        }
    });

    it.each(
        "! [[ ]] { } case coproc do done elif else esac fi for function if in select then time until while".split(
            " ",
        ),
    )("does not read a command that starts with %j", (word) => {
        expect(parseShellCommand(`${word} x`)).toBeUndefined();
    });

    it.each([
        "'a",
        '"a',
        "$'a",
        "a\\",
        "a &&",
        "a ||",
        "a |",
        "a |\n",
        "&& a",
        "; a",
        "a ; ; b",
        "a\n&& b",
        "a & ; b",
        "a >",
        "a > # b",
        "a > ;b",
        "a > 1>b",
        "a $(b)",
        'a "$(b)"',
        "a `b`",
        'a "`b`"',
        "a $((1+1))",
        "a $[1]",
        "a <(b)",
        "a >(b)",
        "(a)",
        "a; (b)",
        "f() { b; }",
        "A=(1 2)",
        "a @(b)",
        "{ a; }",
        "if a; then b; fi",
        "for x in y; do z; done",
        "while a; do b; done",
        "case x in a) b;; esac",
        "[[ -f x ]]",
        "! a",
        "time a",
        "a | function f",
        "X=1 then",
        "a <<EOF\nb\nEOF",
        "a <<< b",
        "a &> b",
        "a &>> b",
        "a |& b",
        "a >& file",
        "a >&$X",
        "a >&12",
        "a ;; b",
        "a ;& b",
        "a ${X:-y}",
        'a "${X[0]}"',
        "a ${!X}",
        'a $"b"',
        "A+=1 a",
        "A[0]=1 a",
        "a {fd}>x",
        "{x}>y rm",
        "10>x a",
        "$'ls' -l",
        "a $'\\'' b",
        "a $'\\xff'",
        "a\u0000b",
        "a\r\nb",
        'a "$\r(b)"',
    ])("does not read %j", (text) => {
        expect(parseShellCommand(text)).toBeUndefined();
    });

    it("reads back what quoteShellArgument writes", () => {
        for (const text of ["a b", "it's", "$(x)", "&&", "", "a\nb", "if"]) {
            const line = `echo ${quoteShellArgument(text)}`;
            expect(listArguments(line)).toEqual([["echo", text]]);
        }
    });
});
