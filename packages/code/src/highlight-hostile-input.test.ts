import { describe, expect, it } from "vitest";
import { highlightCode, tokenizeCode } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at 100,000 characters, so the limit tells
 * that apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

/** One language for each scanner and for each way to write strings. */
const languages =
    "tsx html css python bash yaml csharp rust php diff ruby swift powershell r perl lua matlab".split(
        " ",
    );

/** Texts that open something and never close it, or start it again and again. */
const hostileUnits = [
    "a",
    " ",
    "/",
    "/*",
    "=/[",
    "\\",
    '"',
    "`${",
    "{",
    "<a>",
    "<a ",
    "<!--",
    "<?php ",
    "<script>",
    "<style>",
    "#[",
    "$(",
    "a: |\n ",
    "<<A ",
    ',"',
    'r#"',
    'f"{',
    "a='<?",
    "url(",
    "a:",
    '"$(',
    "[a",
    "_[;",
    "_[",
    "<a b\t",
    "- \t",
    "=/[\\/",
    "#include <",
    "<<A\n",
    '"\\(',
    "%w(",
    "s/",
    "m{",
    "q(",
    "--[=",
    "%{\n",
    "\n=a",
    "a.",
    "[a.",
    "$#",
    "😀",
    "\ud800",
    "\r\n",
];

describe.each(languages)("hostile input in %s", (language) => {
    it("finishes 100,000 characters in time and loses none", () => {
        for (const unit of hostileUnits) {
            const code = unit.repeat(Math.ceil(hostileLength / unit.length));
            const started = performance.now();
            const lines = tokenizeCode({ code, language });
            expect(performance.now() - started, unit).toBeLessThan(timeLimitMs);
            expect(joinLines(lines) === code.replaceAll("\r\n", "\n")).toBe(
                true,
            );
        }
        const nested = `{${"(".repeat(hostileLength / 2)}${"`${}`".repeat(hostileLength / 10)}`;
        const started = performance.now();
        tokenizeCode({ code: nested, language });
        highlightCode({ code: "<&".repeat(hostileLength / 2), language });
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    }, 60_000);
});

/** Code of every kind, to be cut off at each character. */
const samples: Record<string, string> = {
    tsx: "const f = <T,>(a: T) => (<A b={`x ${1 + 2}`} c='d'>{/r[/]/g} e</A>); /* f */",
    json: '{"a\\"b": [1.5e3, true, "c"]} // d',
    html: '<!-- a --><b c="d" e=f>&amp;</b><script>`${1}`</script><style>a{b:"c"}</style>',
    css: "@media (a: 1px) { .b:hover { --c: url(d;e) !important; } } /* f */ g: h",
    python: 'x = f"{a!r:>{b}} {{c}}" + rb\'d\' + """e\nf""" # g',
    bash: 'A=1 b --c "d $(e "f") ${g}" <<H\ni\nH\n[[ $j ]]',
    sql: "SELECT 'a''b', \"c\" FROM d WHERE e = $1 /* f */ -- g",
    yaml: "a: &b\n  - !c \"d\"\n  - [e, {f: 1}]\ng: |-\n  h\n\n  i\nj: 'k' # l",
    cpp: "#include <a>\nauto b = R\"c(d)c\"; L'e'; 1'000;",
    csharp: 'var a = $@"b {c(1)} ""d"""; """e""" #f',
    rust: "#[a(b)] fn c<'d>() { r#\"e\"# b'f' '\\n' g!() 0..1 /* h /* i */ */ }",
    php: '<a b="<?= $c ?>"><?php #[D]\necho "e {$f->g}"; // h ?>i',
    ruby: 'a = "b #{c("d")}" # e\n=begin\nf\n=end\ng <<~H.i, :j, @k, %w[l m]\nn\nH\n',
    swift: '@A func b() { "c \\(d("e")) f"; #"g"# /* h /* i */ */ }',
    kotlin: 'fun a() = "b $c ${d("e")} f" + """g"""',
    powershell: '<# a #> [b]$c = "d $(e "f") $g `" h" -eq @\'\ni\n\'@ # j',
    r: "a.b <- c(1L) %in% `d e` # f",
    perl: "my $a = qw(b c); s/d\\/e/f/g; m{g}; <<H;\ni $j\nH\n=k\nl\n=cut\n",
    lua: "--[==[ a ]] ]==] b = [[c]] -- d",
    visualbasic: 'Dim a = $"b {c} d" & "e""f" \' g',
    matlab: "%{\na\n%}\nb = c' * ['d''e' \"f\"]; % g",
    diff: "--- a\n+++ b\n@@ -1 +1 @@\n-c\n+d",
};

it.each(Object.entries(samples))(
    "keeps all the text of %s cut off at any character",
    (language, code) => {
        for (let end = 0; end <= code.length; end += 1) {
            const part = code.slice(0, end);
            expect(joinLines(tokenizeCode({ code: part, language }))).toBe(
                part,
            );
        }
    },
);

/** Puts the lines of pieces back together. */
function joinLines(lines: { text: string }[][]): string {
    return lines
        .map((line) => line.map(({ text }) => text).join(""))
        .join("\n");
}
