import { describe, expect, it } from "vitest";
import { tokenizeCode } from "./tokenize-code.js";
import type { CodeTokenKindType } from "./tokenize-code.type.js";

/** The coloured pieces of a code as `type:text`, without plain ones. */
function listPieces(language: string, code: string): string[] {
    return tokenizeCode({ code, language })
        .flat()
        .filter(({ type }) => type !== "plain" && type !== "operator")
        .map(({ type, text }) => `${type}:${text}`);
}

/** The type of the first piece whose text is `text`. */
function getType(
    language: string,
    code: string,
    text: string,
): CodeTokenKindType | undefined {
    return tokenizeCode({ code, language })
        .flat()
        .find((token) => token.text === text)?.type;
}

describe("lines", () => {
    it("gives one list per line without the line breaks", () => {
        expect(
            tokenizeCode({ code: "let a;\r\n\n// b", language: "js" }),
        ).toEqual([
            [
                { type: "keyword", text: "let" },
                { type: "plain", text: " a;" },
            ],
            [],
            [{ type: "comment", text: "// b" }],
        ]);
    });

    it("splits a piece that goes over several lines", () => {
        expect(tokenizeCode({ code: "/* a\r\nb */", language: "css" })).toEqual(
            [
                [{ type: "comment", text: "/* a" }],
                [{ type: "comment", text: "b */" }],
            ],
        );
    });

    it("gives one empty line for empty code", () => {
        expect(tokenizeCode({ code: "", language: "js" })).toEqual([[]]);
    });

    it.each(["", "klingon", "__proto__", "constructor", " "])(
        "leaves the language %j plain",
        (language) => {
            expect(tokenizeCode({ code: "let a\n1", language })).toEqual([
                [{ type: "plain", text: "let a" }],
                [{ type: "plain", text: "1" }],
            ]);
        },
    );

    it.each(["ts", "TypeScript", "MTS"])("knows %s", (language) => {
        expect(listPieces(language, "enum")).toEqual(["keyword:enum"]);
    });
});

describe("JavaScript and TypeScript", () => {
    it("tells a regular expression from a division", () => {
        expect(
            listPieces("js", 'a = b / c / d; e = /[/\\]"]+\\/x/gi; f(/"/)'),
        ).toEqual(['regex:/[/\\]"]+\\/x/gi', "function:f", 'regex:/"/']);
        expect(listPieces("js", "(a) / b / 2; x[0] / 3 / y")).toEqual([
            "number:2",
            "number:0",
            "number:3",
        ]);
    });

    it("reads code inside nested templates", () => {
        expect(listPieces("js", "`a ${f(`in ${{ b: 1 }} }`)} c` + 2")).toEqual([
            "string:`a ",
            "function:f",
            "string:`in ",
            "property:b",
            "number:1",
            "string: }`",
            "string: c`",
            "number:2",
        ]);
    });

    it("reads JSX, its attributes and the code in it", () => {
        expect(
            listPieces(
                "tsx",
                'return <><Foo.Bar x="1" {...rest} on={() => <b>it\'s</b>} />{a ? 1 : null} // no</>;',
            ),
        ).toEqual([
            "keyword:return",
            "tag:Foo.Bar",
            "attribute:x",
            'string:"1"',
            "attribute:on",
            "tag:b",
            "tag:b",
            "number:1",
            "constant:null",
        ]);
    });

    it("does not take a comparison or a generic for JSX", () => {
        expect(listPieces("js", "if (a < b && c > 1) d")).toEqual([
            "keyword:if",
            "number:1",
        ]);
        expect(listPieces("tsx", "const f = <T,>(x: T) => 1")).toEqual([
            "keyword:const",
            "type:T",
            "type:T",
            "number:1",
        ]);
        expect(listPieces("tsx", "type F = <T>(x: T) => 1")).toContain(
            "number:1",
        );
        expect(getType("ts", "const a = <Foo>b; 1", "1")).toBe("number");
    });

    it("reads a generic function type and a comment in a tag", () => {
        expect(
            listPieces("tsx", "type F = <Item>(a: Item) => void; let b = 'c'"),
        ).toContain("string:'c'");
        expect(
            listPieces("tsx", "f = <T = unknown>(a: T) => a; let b"),
        ).toContain("keyword:let");
        expect(
            listPieces("tsx", "<a\n // don't > b\n c={1} /* it's */ />; let d"),
        ).toEqual([
            "tag:a",
            "comment:// don't > b",
            "attribute:c",
            "number:1",
            "comment:/* it's */",
            "keyword:let",
        ]);
    });

    it.each([
        "f = <const T extends string[]>(a: T) => a",
        "<Select<Option> value={v} />",
        "a ? <b>x</b> : <Text>(none)</Text>",
        "<Trans>(it's)</Trans>",
    ])("goes on after %s", (start) => {
        expect(
            listPieces("tsx", `x = ${start}; let b = 'c'`).slice(-2),
        ).toEqual(["keyword:let", "string:'c'"]);
    });

    it("divides after a value that is said not to be null", () => {
        expect(listPieces("ts", "a! / b; c / d; e !== /f/")).toEqual([
            "regex:/f/",
        ]);
    });

    it("tells words that are sometimes keywords by their place", () => {
        expect(getType("ts", 'import type { A } from "a"', "type")).toBe(
            "keyword",
        );
        expect(getType("ts", "const type = 1", "type")).toBe(undefined);
        expect(getType("ts", "a = { default: 1 }", "default")).toBe("property");
        expect(getType("ts", "f(); default: g()", "default")).toBe("keyword");
        expect(getType("ts", "a.delete(b)", "delete")).toBe("function");
        expect(getType("ts", "a: string", "string")).toBe("type");
        expect(getType("ts", "string.trim()", "string")).toBe(undefined);
        expect(getType("ts", "x as number", "number")).toBe("type");
        expect(
            listPieces("ts", "f = (a: A, b: B) => ({ c: [d, e], g: (h) })"),
        ).toEqual(["type:A", "type:B", "property:c", "property:g"]);
    });

    it("names types, members, constants and annotations", () => {
        expect(
            listPieces("ts", "@Input() a.b = new Map(MAX_SIZE, ...args)"),
        ).toEqual([
            "annotation:@Input",
            "property:b",
            "keyword:new",
            "type:Map",
            "constant:MAX_SIZE",
        ]);
    });

    it("ends an open string at the line end", () => {
        expect(listPieces("js", "'a\nlet")).toEqual([
            "string:'a",
            "keyword:let",
        ]);
        expect(listPieces("js", "'a\\\r\nb' 1")).toEqual([
            "string:'a\\",
            "string:b'",
            "number:1",
        ]);
    });
});

it("reads JSON names and values", () => {
    expect(
        listPieces("json", '{"a\\"b": ["x: y", -2.5e3, true]} // c'),
    ).toEqual([
        'property:"a\\"b"',
        'string:"x: y"',
        "number:2.5e3",
        "constant:true",
        "comment:// c",
    ]);
});

it("reads HTML with its scripts and styles", () => {
    expect(
        listPieces(
            "html",
            `<!doctype html><!-- <b> --><a href="x" b=c d>T &amp; 1 < 2<br/></a><script>if ("</b>") 1</script><style>a{b:1px}</style><script type="application/json">{"a":1}</script>`,
        ),
    ).toEqual([
        "meta:<!doctype html>",
        "comment:<!-- <b> -->",
        "tag:a",
        "attribute:href",
        'string:"x"',
        "attribute:b",
        "string:c",
        "attribute:d",
        "constant:&amp;",
        "tag:br",
        "tag:a",
        "tag:script",
        "keyword:if",
        'string:"</b>"',
        "number:1",
        "tag:script",
        "tag:style",
        "tag:a",
        "property:b",
        "number:1px",
        "tag:style",
        "tag:script",
        "attribute:type",
        'string:"application/json"',
        'property:"a"',
        "number:1",
        "tag:script",
    ]);
    expect(listPieces("html", '<script lang="ts">enum')).toContain(
        "keyword:enum",
    );
    expect(listPieces("xml", "<?xml version='1'?><![CDATA[<a>]]>")).toEqual([
        "meta:<?xml version='1'?>",
    ]);
});

it("reads the interpolation of SCSS", () => {
    expect(
        listPieces("scss", ".a-#{$b} { width: calc(100% - #{$c}); d: 1 }"),
    ).toEqual([
        "type:.a-",
        "variable:#{$b}",
        "property:width",
        "function:calc",
        "number:100%",
        "variable:#{$c}",
        "property:d",
        "number:1",
    ]);
});

it("reads CSS selectors, declarations and nesting", () => {
    expect(
        listPieces(
            "css",
            '@media (min-width: 600px) { .a:hover > b[href^="x"], #id::before { --gap: 1.5rem; color: var(--gap, #FFaa00) !important; background: url(data:image/png;base64,AA==); &:focus { top: -4px } // c\n} }',
        ),
    ).toEqual([
        "keyword:@media",
        "number:600px",
        "type:.a",
        "keyword::hover",
        "tag:b",
        "attribute:href",
        'string:"x"',
        "type:#id",
        "keyword:::before",
        "variable:--gap",
        "number:1.5rem",
        "property:color",
        "function:var",
        "variable:--gap",
        "constant:#FFaa00",
        "keyword:!important",
        "property:background",
        "function:url",
        "string:data:image/png;base64,AA==",
        "keyword::focus",
        "property:top",
        "number:-4px",
        "comment:// c",
    ]);
});

it("reads Python strings with prefixes and soft keywords", () => {
    expect(
        listPieces(
            "python",
            '@app.get("/")\nasync def f(self) -> str:\n  """D\n  d"""\n  match x:\n    case 1: return f"{a + 2:>{w}} {{n}}" + r"\\d" # c\nmatch = None',
        ),
    ).toEqual([
        "annotation:@app.get",
        'string:"/"',
        "keyword:async",
        "keyword:def",
        "function:f",
        "constant:self",
        "type:str",
        'string:"""D',
        'string:  d"""',
        "keyword:match",
        "keyword:case",
        "number:1",
        "keyword:return",
        'string:f"',
        "number:2",
        'string: {{n}}"',
        'string:r"\\d"',
        "comment:# c",
        "constant:None",
    ]);
});

it("reads the format of a Python string", () => {
    expect(listPieces("py", 'f"{n:#x}" + 1')).toEqual([
        'string:f"',
        'string:"',
        "number:1",
    ]);
});

describe("Bash", () => {
    it("reads commands, flags, variables and nested strings", () => {
        expect(
            listPieces(
                "bash",
                '#!/bin/sh\nA=1 git commit -m \'x\' --all=y && echo "a $B $(cat "$c") ${d:-1}" # e',
            ),
        ).toEqual([
            "comment:#!/bin/sh",
            "variable:A",
            "function:git",
            "attribute:-m",
            "string:'x'",
            "attribute:--all",
            "function:echo",
            'string:"a ',
            "variable:$B",
            "string: ",
            "function:cat",
            'string:"',
            "variable:$c",
            'string:"',
            "string: ",
            "variable:${d:-1}",
            'string:"',
            "comment:# e",
        ]);
    });

    it("reads keywords, a prompt and a text after <<", () => {
        expect(
            listPieces(
                "sh",
                "for f in *.ts; do (ls 3); done\ncat <<'END' > x\na $b\nEND\n$ npm i a#b",
            ),
        ).toEqual([
            "keyword:for",
            "keyword:in",
            "keyword:do",
            "function:ls",
            "number:3",
            "keyword:done",
            "function:cat",
            "string:a $b",
            "meta:$",
            "function:npm",
        ]);
        for (const code of [
            'a <<< "b"',
            "((a << b))",
            "c=$((1<<b))",
            "a $'it\\'s'",
            "a <<END-B\nit's\nEND-B",
            "a <<\\END\nit's\nEND of\nEND",
        ]) {
            expect(listPieces("sh", `${code}\nif`).at(-1)).toBe("keyword:if");
        }
        expect(listPieces("sh", "cat <<A\nx\ny")).toEqual([
            "function:cat",
            "string:x",
            "string:y",
        ]);
    });
});

it("reads SQL in any case", () => {
    expect(
        listPieces(
            "sql",
            `select COUNT(*) FROM "Users" WHERE Name = 'it''s' and id > $1 -- c\n`,
        ),
    ).toEqual([
        "keyword:select",
        "function:COUNT",
        "keyword:FROM",
        'string:"Users"',
        "keyword:WHERE",
        "string:'it''s'",
        "keyword:and",
        "variable:$1",
        "comment:-- c",
    ]);
    for (const text of [
        "'the users\\' data'",
        "'O\\'Brien\\''",
        "'c:\\' AS a",
        "('c:\\')",
    ]) {
        expect(listPieces("sql", `${text};\nselect`).at(-1)).toBe(
            "keyword:select",
        );
    }
    expect(
        listPieces("sql", "'it\\'s' ESCAPE '\\' FROM #a # don't\n1"),
    ).toEqual([
        "string:'it\\'s'",
        "string:'\\'",
        "keyword:FROM",
        "comment:# don't",
        "number:1",
    ]);
});

describe("YAML", () => {
    it("reads keys, values, references and flow lists", () => {
        expect(
            listPieces(
                "yaml",
                "---\n# c\non: { push: [main, \"dev\"], x: 1 }\nurl: http://a.b/c#d # e\nok: true\nat: 2024-01-01\nb: &b !!str x\n<<: *b\n\"q k\": 'it''s'\n- a: b c",
            ),
        ).toEqual([
            "meta:---",
            "comment:# c",
            "property:on",
            "property:push",
            "string:main",
            'string:"dev"',
            "property:x",
            "number:1",
            "property:url",
            "string:http://a.b/c#d",
            "comment:# e",
            "property:ok",
            "constant:true",
            "property:at",
            "number:2024-01-01",
            "property:b",
            "variable:&b",
            "type:!!str",
            "string:x",
            "property:<<",
            "variable:*b",
            'property:"q k"',
            "string:'it''s'",
            "property:a",
            "string:b c",
        ]);
    });

    it("ends a block text at the indent of its key", () => {
        expect(
            listPieces("yml", "- run: |\n    a: b\n  env: 1\n- |\n  c\n- d"),
        ).toEqual([
            "property:run",
            "string:    a: b",
            "property:env",
            "number:1",
            "string:  c",
            "string:d",
        ]);
        expect(
            listPieces("yml", "a:\n  run: |-\n    x: 1\n\n    # y\n  b: 2"),
        ).toEqual([
            "property:a",
            "property:run",
            "string:    x: 1",
            "string:    # y",
            "property:b",
            "number:2",
        ]);
        expect(listPieces("yml", "a: |\nb: >\n")).toEqual([
            "property:a",
            "property:b",
        ]);
    });
});

it("reads Java text blocks and annotations", () => {
    expect(
        listPieces(
            "java",
            '@Override public List<String> f() { char c = \'\\\'\'; return """\n a "b" """; }',
        ),
    ).toEqual([
        "annotation:@Override",
        "keyword:public",
        "type:List",
        "type:String",
        "function:f",
        "type:char",
        "string:'\\''",
        "keyword:return",
        'string:"""',
        'string: a "b" """',
    ]);
});

it("reads C and C++ directives, sized types and raw strings", () => {
    expect(
        listPieces(
            "c",
            "#include <a.h>\n  #define A 0xFFu\nuint8_t *p; p->next;",
        ),
    ).toEqual([
        "annotation:#include",
        "string:<a.h>",
        "annotation:#define",
        "type:A",
        "number:0xFFu",
        "type:uint8_t",
        "property:next",
    ]);
    expect(
        listPieces("c++", 'auto s = R"x(a )" b)x"; int n = 1\'000; L"w"'),
    ).toEqual([
        "keyword:auto",
        'string:R"x(a )" b)x"',
        "type:int",
        "number:1'000",
        'string:L"w"',
    ]);
});

it("reads the strings of C#", () => {
    expect(
        listPieces(
            "c#",
            '#region a\nvar a = $"x {b + 1} {{c}}"; var d = @"c:\\""q"""; var e = $@"{f}\\"; """a "b" """',
        ),
    ).toEqual([
        "annotation:#region",
        "keyword:var",
        'string:$"x ',
        "number:1",
        'string: {{c}}"',
        "keyword:var",
        'string:@"c:\\""q"""',
        "keyword:var",
        'string:$@"',
        'string:\\"',
        'string:"""a "b" """',
    ]);
});

it("reads Go receivers and raw strings", () => {
    expect(
        listPieces(
            "go",
            "func (r *Repo) Get(id int64) error { return `a\n\\` }",
        ),
    ).toEqual([
        "keyword:func",
        "type:Repo",
        "function:Get",
        "type:int64",
        "type:error",
        "keyword:return",
        "string:`a",
        "string:\\`",
    ]);
});

it("reads Rust lifetimes, macros, raw strings and nested comments", () => {
    expect(
        listPieces(
            "rust",
            "#[derive(Debug)]\nfn f<'a>(x: &'a str) { let c = 'x'; b'\\n'; println!(\"{}\", x); r#\"a \"b\" \"#; 0..10 /* a /* b */ c */ a != b }",
        ),
    ).toEqual([
        "annotation:#[derive(Debug)]",
        "keyword:fn",
        "function:f",
        "type:'a",
        "type:'a",
        "type:str",
        "keyword:let",
        "string:'x'",
        "string:b'\\n'",
        "function:println!",
        'string:"{}"',
        'string:r#"a "b" "#',
        "number:0",
        "number:10",
        "comment:/* a /* b */ c */",
    ]);
});

it("reads PHP inside a page and on its own", () => {
    expect(
        listPieces(
            "php",
            '<a class="x <?= $c ?> y"><?php #[A]\nreturn $this->a["k"] . "hi $x"; // c ?></a>',
        ),
    ).toEqual([
        "tag:a",
        "attribute:class",
        'string:"x ',
        "meta:<?=",
        "variable:$c",
        "meta:?>",
        'string: y"',
        "meta:<?php",
        "annotation:#[A]",
        "keyword:return",
        "variable:$this",
        "property:a",
        'string:"k"',
        'string:"hi ',
        "variable:$x",
        'string:"',
        "comment:// c ",
        "meta:?>",
        "tag:a",
    ]);
    expect(
        listPieces("php", "$a = <<<SQL\n it's\n SQL . 'b';\nreturn"),
    ).toEqual(["variable:$a", "string: it's", "string:'b'", "keyword:return"]);
    expect(listPieces("php", "$a = <<<'HTML'\n it's\n HTML;\nreturn")).toEqual([
        "variable:$a",
        "string: it's",
        "keyword:return",
    ]);
    expect(listPieces("php", "echo $a;")).toEqual([
        "keyword:echo",
        "variable:$a",
    ]);
});

it("reads a decorator after a line that ends with a value", () => {
    expect(listPieces("python", "a = b\n@c\ndef d(): e @ f")).toEqual([
        "annotation:@c",
        "keyword:def",
        "function:d",
    ]);
});

it("reads the symbols, variables, lists and texts of Ruby", () => {
    expect(
        listPieces(
            "ruby",
            'def self.a(b)\n  @c = {d: 1, "e" => :f?}\n  x = b / 2 / 3 if b =~ /g/i\n  "h #{b.map { |i| "j#{i}" }} k"\nend',
        ),
    ).toEqual([
        "keyword:def",
        "constant:self",
        "function:a",
        "variable:@c",
        "property:d",
        "number:1",
        'string:"e"',
        "constant::f?",
        "number:2",
        "number:3",
        "keyword:if",
        "regex:/g/i",
        'string:"h ',
        "property:map",
        'string:"j',
        'string:"',
        'string: k"',
        "keyword:end",
    ]);
    expect(
        listPieces(
            "ruby",
            "a(<<~B.c)\n  d\nB\n=begin\ne\n=end\n%w[f g]; H::I ? 1 : $j",
        ),
    ).toEqual([
        "function:a",
        "string:  d",
        "comment:=begin",
        "comment:e",
        "comment:=end",
        "string:%w[f g]",
        "type:H",
        "type:I",
        "number:1",
        "variable:$j",
    ]);
});

it("reads the code inside the strings of Swift", () => {
    expect(
        listPieces(
            "swift",
            'import A\n@B func c(d: Int) { "e \\(f("g") + (1)) h"; #"i\\"#; nil } /* j /* k */ */',
        ),
    ).toEqual([
        "keyword:import",
        "type:A",
        "annotation:@B",
        "keyword:func",
        "function:c",
        "type:Int",
        'string:"e ',
        "function:f",
        'string:"g"',
        "number:1",
        'string: h"',
        'string:#"i\\"#',
        "constant:nil",
        "comment:/* j /* k */ */",
    ]);
});

it.each([
    ["kotlin", 'fun a() = "b $c ${d("e")} f"', "keyword:fun", "function:a"],
    ["scala", 'def a = "b $c ${d("e")} f"', "keyword:def", "function:a"],
    ["dart", 'void a() => "b $c ${d("e")} f";', "type:void", "function:a"],
])("reads the variables and code inside a string of %s", (...row) => {
    const [language, code, ...start] = row;

    expect(listPieces(language, code)).toEqual([
        ...start,
        'string:"b ',
        "variable:$c",
        "string: ",
        "function:d",
        'string:"e"',
        'string: f"',
    ]);
});

it("reads the commands, flags, types and texts of PowerShell", () => {
    expect(
        listPieces(
            "powershell",
            "<# a #>\nparam([X()][string]$B)\nIF ($b -eq 'c:\\') { Get-Item -Path \"d $($e[\"f\"]) `\" $g\" }\n@'\nh'\n'@ # i",
        ),
    ).toEqual([
        "comment:<# a #>",
        "keyword:param",
        "function:X",
        "type:[string]",
        "variable:$B",
        "keyword:IF",
        "variable:$b",
        "keyword:-eq",
        "string:'c:\\'",
        "function:Get-Item",
        "attribute:-Path",
        'string:"d ',
        "variable:$e",
        'string:"f"',
        'string: `" ',
        "variable:$g",
        'string:"',
        "string:@'",
        "string:h'",
        "string:'@",
        "comment:# i",
    ]);
});

it("reads the names with dots and the operators of R", () => {
    expect(
        listPieces("r", "a.b <- function(x) is.na(x) %in% c(1L, TRUE) # c"),
    ).toEqual([
        "keyword:function",
        "function:is.na",
        "function:c",
        "number:1L",
        "constant:TRUE",
        "comment:# c",
    ]);
});

it("reads the quotes, patterns and documents of Perl", () => {
    expect(
        listPieces(
            "perl",
            "my @a = qw(b c);\n$d =~ s/e\\/f/g/i; $h{i} / 2 / $#a;\nprint <<\"J\";\nk's\nJ\nsplit /,/;\n\n=head1 L\n\nm's\n\n=cut\n\nsub n { q{o's} }",
        ),
    ).toEqual([
        "keyword:my",
        "variable:@a",
        "string:qw(b c)",
        "variable:$d",
        "regex:s/e\\/f/g/i",
        "variable:$h",
        "number:2",
        "variable:$#a",
        "keyword:print",
        "string:k's",
        "keyword:split",
        "regex:/,/",
        "comment:=head1 L",
        "comment:m's",
        "comment:=cut",
        "keyword:sub",
        "function:n",
        "string:q{o's}",
    ]);
});

it("reads the long comments and strings of Lua", () => {
    expect(
        listPieces("lua", '--[=[ a ]]\nb ]=] local c = [[d "e]] -- f\ng:h()'),
    ).toEqual([
        "comment:--[=[ a ]]",
        "comment:b ]=]",
        "keyword:local",
        'string:[[d "e]]',
        "comment:-- f",
        "function:h",
    ]);
});

it("reads Visual Basic in any case, with its quotes", () => {
    expect(
        listPieces(
            "vb",
            'public Sub A() \' b\nDim c As String = "d:\\" & "e ""f""" & $"g {h} i"',
        ),
    ).toEqual([
        "keyword:public",
        "keyword:Sub",
        "function:A",
        "comment:' b",
        "keyword:Dim",
        "keyword:As",
        "type:String",
        'string:"d:\\"',
        'string:"e ""f"""',
        'string:$"g ',
        'string: i"',
    ]);
});

it("tells a string of MATLAB from a matrix that is turned over", () => {
    expect(
        listPieces(
            "matlab",
            "%{\na\n%}\nB = c' * D.'; e = ['it''s' \"f\"]; % g",
        ),
    ).toEqual([
        "comment:%{",
        "comment:a",
        "comment:%}",
        "string:'it''s'",
        'string:"f"',
        "comment:% g",
    ]);
});

it("reads a diff, with a removed line that starts with --", () => {
    expect(
        listPieces(
            "diff",
            "diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n same\n-old\n--- note\n+new",
        ),
    ).toEqual([
        "meta:diff --git a/x b/x",
        "meta:--- a/x",
        "meta:+++ b/x",
        "meta:@@ -1 +1 @@",
        "deleted:-old",
        "deleted:--- note",
        "inserted:+new",
    ]);
});
