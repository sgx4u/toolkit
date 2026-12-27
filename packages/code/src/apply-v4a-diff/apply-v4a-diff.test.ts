import { describe, expect, it } from "vitest";
import { applyV4aDiff } from "./apply-v4a-diff.js";

/** Applies the diff whose lines are `lines` to `text`. */
function apply(text: string, ...lines: string[]) {
    return applyV4aDiff({ text, diff: lines.join("\n") });
}

/** The result of a diff that applies. */
function done(text: string) {
    return { applied: true, text };
}

/** The result of a section with no place or no sense. */
function failed(reason: "invalid" | "not-found", hunkIndex = 0) {
    return { applied: false, hunkIndex, reason };
}

/** The result of a section that fits `matchCount` places. */
function ambiguous(matchCount: number, hunkIndex = 0) {
    return { applied: false, hunkIndex, reason: "ambiguous", matchCount };
}

describe("applyV4aDiff", () => {
    it("applies a section with context", () => {
        expect(
            apply("line1\nline2\nline3\n", "@@ line1", "-line2", "+up"),
        ).toEqual(done("line1\nup\nline3\n"));
        expect(apply("keep\ngone\nstay", " keep", "-gone", " stay")).toEqual(
            done("keep\nstay"),
        );
    });

    it("reads an empty line as a kept empty line, and a CRLF diff", () => {
        expect(apply("a\n\nb\n", " a", "", "-b", "+c")).toEqual(
            done("a\n\nc\n"),
        );
        expect(
            applyV4aDiff({ text: "a\n", diff: "@@\r\n-a\r\n+b\r\n" }),
        ).toEqual(done("b\n"));
    });

    it("returns the text for an empty diff or one without changes", () => {
        expect(apply("a\n", "")).toEqual(done("a\n"));
        expect(apply("", "")).toEqual(done(""));
        expect(apply("Legacy content", " Legacy content")).toEqual(
            done("Legacy content"),
        );
    });

    it("applies sections in order and nothing when one fails", () => {
        const text = "a\nb\nc\n";
        expect(apply(text, "@@", "-a", "+A", "@@", "-c", "+C")).toEqual(
            done("A\nb\nC\n"),
        );
        expect(apply(text, "@@", "-c", "+C", "@@", "-a", "+A")).toEqual(
            failed("not-found", 1),
        );
    });

    it("fails when lines fit several places and no @@ line chose", () => {
        expect(apply("x\ny\nx\n", "@@", "-x", "+z")).toEqual(ambiguous(2));
        expect(apply("a\na\na", "@@", " a", "-a")).toEqual(ambiguous(2));
        expect(apply("x\ny\nx\n", "@@ y", "-x", "+z")).toEqual(
            done("x\ny\nz\n"),
        );
        expect(apply("f\nx\nx\n", "@@ f", "-x", "+z")).toEqual(
            done("f\nz\nx\n"),
        );
        expect(apply("x\ny\n", "@@ missing", "-x", "+z")).toEqual(
            done("z\ny\n"),
        );
        expect(apply("x\nx\n", "@@ missing", "-x", "+z")).toEqual(ambiguous(2));
    });

    it("stacks @@ lines and requires each of them", () => {
        const text = "class A\n  run():\n    p\nclass B\n  run():\n    p\n";
        expect(
            apply(text, "@@ class B", "@@   run():", "-    p", "+    q"),
        ).toEqual(done("class A\n  run():\n    p\nclass B\n  run():\n    q\n"));
        expect(apply(text, "@@ class B", "@@ stop():", "-    p")).toEqual(
            failed("not-found"),
        );
        expect(apply(text, "@@ class C", "@@", "-    p")).toEqual(
            failed("not-found"),
        );
        expect(apply("class A\n  p\n", "@@ class A", "@@", "-  p")).toEqual(
            done("class A\n"),
        );
    });

    it("places added lines only where one place is named", () => {
        expect(apply("a\nb\n", "@@", "+c")).toEqual(ambiguous(3));
        expect(apply("a\nb\n", "@@ a", "+c")).toEqual(done("a\nc\nb\n"));
        expect(apply("a\nb\n", "@@ z", "+c")).toEqual(failed("not-found"));
        expect(apply("a\nb\n", "@@", "-b", "@@", "+c")).toEqual(done("a\nc\n"));
    });

    it("ties *** End of File to the end of the text", () => {
        const end = "*** End of File";
        expect(apply("a\nb\n", "@@", "+c", end)).toEqual(done("a\nb\nc\n"));
        expect(apply("a\nb", "@@", "+c", end)).toEqual(done("a\nb\nc"));
        expect(apply("a\n\n", "@@", "+b", end)).toEqual(done("a\n\nb\n"));
        expect(apply("x\nfoo\ny\nfoo\n", " foo", "+z", end)).toEqual(
            done("x\nfoo\ny\nfoo\nz\n"),
        );
        expect(apply("a\nb\n", "@@", "-a", end)).toEqual(failed("not-found"));
        expect(apply("a\n", "@@", " a", " b", end)).toEqual(
            failed("not-found"),
        );
        expect(
            apply("a\nb\n", "@@", " a", "-b", "@@", "-b", "+c", end),
        ).toEqual(failed("not-found", 1));
        expect(apply("a \nb\t\n", "@@", "-b", "+c", end)).toEqual(
            done("a \nc\n"),
        );
    });

    it("writes a new file", () => {
        expect(apply("", "+hello", "+world")).toEqual(done("hello\nworld"));
        expect(apply("", "+hello", "+world", "+")).toEqual(
            done("hello\nworld\n"),
        );
        expect(apply("", "@@", "+hello")).toEqual(done("hello\n"));
        expect(apply("", "hello")).toEqual(failed("invalid"));
    });

    it("ignores white space only when nothing matches as written", () => {
        expect(apply("  a  \nb\n", "-a", "+c")).toEqual(done("c\nb\n"));
        expect(apply("a \na\n", "-a", "+c")).toEqual(done("a \nc\n"));
        expect(apply("a \na\t\n", "-a", "+c")).toEqual(ambiguous(2));
    });

    it.each([
        ["alpha\r\nbeta\r\n", " alpha", "+x", "alpha\r\nx\r\nbeta\r\n"],
        ["alpha\r\nbeta", " beta", "+x", "alpha\r\nbeta\r\nx"],
    ])("keeps CRLF: %j", (text, kept, added, expected) => {
        expect(apply(text, "@@", kept, added)).toEqual(done(expected));
    });

    it("keeps mixed line ends and a byte order mark", () => {
        expect(
            apply("one\r\ntwo\nz", "-one", "-two", "+1", "+2", "+3"),
        ).toEqual(done("1\r\n2\n3\nz"));
        expect(apply("keep\none\r\ntwo", "-one", "-two", "+last")).toEqual(
            done("keep\nlast"),
        );
        expect(apply("\uFEFFa\n", "-a", "+b")).toEqual(done("\uFEFFb\n"));
        expect(apply("a\n", "-a")).toEqual(done(""));
    });

    it.each([
        ["*** Begin Patch"],
        ["-a", "*** End Patch"],
        ["-a", "*** End of File", "-b"],
        ["@@x", "-a"],
        ["@@"],
        ["@@", "*** End of File"],
        ["oops"],
    ])("cannot read %j", (...lines) => {
        expect(apply("a\nb\n", ...lines)).toMatchObject({
            applied: false,
            reason: "invalid",
        });
    });

    it("keeps a passed @@ line and refuses a second candidate", () => {
        const text = "group\na\nsetup\nb\nother\na\ngroup\na\n";
        const first = ["@@ setup", "-b", "+B"];
        expect(apply(text, ...first, "@@ group", "-a", "+A")).toEqual(
            ambiguous(2, 1),
        );
        expect(apply(text, ...first, "@@", " group", "-a", "+A")).toEqual(
            done("group\na\nsetup\nB\nother\na\ngroup\nA\n"),
        );
        expect(
            apply("group\na\nb\ngroup\nc", "@@ group", "-a", "@@ group", "-b"),
        ).toEqual(done("group\ngroup\nc"));
    });

    it("narrows a passed @@ line with a second one", () => {
        expect(
            apply(
                "group\na\nchild\nb\ngroup\nb\n",
                "@@ group",
                "-a",
                "+A",
                "@@ group",
                "@@ child",
                "-b",
                "+B",
            ),
        ).toEqual(done("group\nA\nchild\nB\ngroup\nb\n"));
    });

    it("prefers an exact @@ line to a trimmed one", () => {
        const text = "  group\na\nb\ngroup\nb\n";
        const first = ["@@", "-a", "+A"];
        expect(apply(text, ...first, "@@ group", "-b", "+B")).toEqual(
            done("  group\nA\nb\ngroup\nB\n"),
        );
        expect(apply(text, ...first, "@@  group", "-b", "+B")).toEqual(
            ambiguous(2, 1),
        );
    });

    it("reads unified diff headers as @@ lines that are not found", () => {
        expect(
            apply("one\ntwo\n", "@@ -1,2 +1,2 @@", " one", "-two", "+2"),
        ).toEqual(done("one\n2\n"));
    });

    it("stays fast with many sections and repeated lines", () => {
        const lines = Array.from({ length: 8000 }, (_, index) => `l${index}`);
        const diff = lines
            .filter((_, index) => index % 2 === 0)
            .map((line) => `@@\n-${line}\n+x\n`)
            .join("");
        const started = performance.now();
        expect(
            applyV4aDiff({ text: lines.join("\n"), diff }).applied,
        ).toBeTruthy();
        apply("a\n".repeat(50_000), "@@ a\n-a\n".repeat(10_000));
        apply("a\n".repeat(50_000), "@@ z\n-a\n".repeat(10_000));
        expect(performance.now() - started).toBeLessThan(2000);
    });
});
