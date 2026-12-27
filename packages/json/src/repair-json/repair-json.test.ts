import { describe, expect, it } from "vitest";
import { repairJson } from "./repair-json.js";

describe("repairJson", () => {
    it("reads no fenced scalar from inside a broken value", () => {
        expect(
            repairJson('{"note" "x", "n": "\n```\n42\n```\n"}'),
        ).toBeUndefined();
    });

    it.each([
        ["{name: 'Ada', tags: ['x',],}", '{"name":"Ada","tags":["x"]}'],
        ["[True, None", "[true,null]"],
        ["hello world", undefined],
        ["42 is the answer", undefined],
        ["", undefined],
        ['{"a":1} ', '{"a":1}'],
        ['"["', '"["'],
        ["True", "true"],
        ["'hello'", '"hello"'],
        ['"cut off', '"cut off"'],
        ["```json\ntrue\n```", "true"],
        ["{“a”: ‘b’}", '{"a":"b"}'],
        ['{/* c */ a: 1, // d\n b: "x\ny"}', '{"a":1,"b":"x\\ny"}'],
        ['{/* a/b, "c" */ "x": 1}', '{"x":1}'],
        ['"see [1, 2]"', '"see [1, 2]"'],
        ["[False, undefined, NaN, -Infinity]", "[false,null,null,null]"],
        ['{"a": 12', "{}"],
        ['{"a": 12\n', '{"a":12}'],
        ['{"a": 1.', "{}"],
        ['{"a": tr', "{}"],
        ['{"a": 1, "ke', '{"a":1}'],
        ['{"a":"x\\', '{"a":"x"}'],
        ['["\\u00e9\\n\\"\\q\\uzzzz"]', '["é\\n\\"\\\\q\\\\uzzzz"]'],
        ['{"a": [1, 2}', '{"a":[1,2]}'],
        ['{__proto__: {x: 1}, "b": 2}', '{"b":2}'],
        ["[1,,2]", undefined],
        ['{"a" 1}', undefined],
        ['{"a":}', undefined],
        ["[1 /x]", undefined],
        ["[-12.5e2]", "[-1250]"],
        ['{"a": 1 "b": 2\n c: 3}', '{"a":1,"b":2,"c":3}'],
        ['[[1 2] "x" "y"]', '[[1,2],"x","y"]'],
        ['{"a": "x"\n"b": "y"}', '{"a":"x","b":"y"}'],
        ['{"a": "say "hi" now", "b": 1}', '{"a":"say \\"hi\\" now","b":1}'],
        ['{"a": "say "hi""}', '{"a":"say \\"hi\\""}'],
        ["{a: 'it's fine'}", '{"a":"it\'s fine"}'],
        ['{"a": "", "b": "" }', '{"a":"","b":""}'],
        ['{"a": "x" // note\n}', '{"a":"x"}'],
        ['{"a": "x"', '{"a":"x"}'],
    ])("repairs %j", (text, expected) => {
        expect(repairJson(text)).toBe(expected);
    });

    it.each([
        [String.raw`{"p": "C:\ubuntu"}`, { p: String.raw`C:\ubuntu` }],
        [String.raw`["\uabout"]`, [String.raw`\uabout`]],
        [String.raw`{"t": ["a\u1", "b"]}`, { t: [String.raw`a\u1`, "b"] }],
        [String.raw`{"p": "\u12"}`, { p: String.raw`\u12` }],
        [String.raw`["\u00\n"]`, [`\\u00\n`]],
        [String.raw`["\d+\w \sqrt{2}"]`, [String.raw`\d+\w \sqrt{2}`]],
        [String.raw`["C:\Users\Ada"]`, [String.raw`C:\Users\Ada`]],
        [String.raw`{'a\.b': 'it\'s \/ \\ \"'}`, { "a\\.b": `it's / \\ "` }],
    ])("reads the escapes of %s", (text, expected) => {
        expect(JSON.parse(repairJson(text)!)).toEqual(expected);
    });

    it.each(['{"a":1}', 'Here is the file: {"a":1}'])(
        "keeps a code fence inside a string of %j",
        (frame) => {
            for (const code of ["items[0];", "const a = {};", "[1, 2];"]) {
                const object = { content: `\`\`\`\n${code}\n\`\`\`` };
                const json = JSON.stringify(object);
                const text = frame.replace('{"a":1}', () => json);
                expect(repairJson(text)).toBe(json);
            }
        },
    );

    it("stops at 500 levels", () => {
        expect(repairJson("[".repeat(500))).toBeDefined();
        expect(repairJson("[".repeat(20_000))).toBeUndefined();
    });

    it.each([
        ['{\\"a\\":1}', '{"a":1}'],
        ['Here: [\\"x\\", \\"y\\"]', '["x","y"]'],
        ['{"a": `b c`}', '{"a":"b c"}'],
        ['{"a": "b" + "c"}', '{"a":"bc"}'],
        ['{"a": "b" +\n "c" + \'d\', "e": 1}', '{"a":"bcd","e":1}'],
        ['["press "+" to add"]', '["press \\"+\\" to add"]'],
        ["[1, 2, ...]", "[1,2]"],
        ["[1, …, 9]", "[1,9]"],
        ['{"a": [1, ...], ...}', '{"a":[1]}'],
    ])("repairs %j", (text, expected) => {
        expect(repairJson(text)).toBe(expected);
    });

    it.each(["[...]", "{...}", '{"a": ...}', "[..., 1]", "[`a`]", "..."])(
        "does not guess at %j",
        (text) => {
            expect(repairJson(text)).toBeUndefined();
        },
    );

    it("still finds the value after brackets in prose", () => {
        expect(repairJson('See [...] and [`x`](y): {"a": 1}')).toBe('{"a":1}');
    });

    it.each([
        ['{"zip": 02134}', '{"zip":"02134"}'],
        ['{"phone": 0091234567}', '{"phone":"0091234567"}'],
        ["[007.5, -01, 00 ", '["007.5","-01","00"]'],
        ["[0, -0.5, 0e2, 10]", "[0,-0.5,0,10]"],
    ])("keeps the leading zeros of %j", (text, expected) => {
        expect(repairJson(text)).toBe(expected);
    });

    it.each([
        ['{a: "x" b: "y"}', '{"a":"x","b":"y"}'],
        ['{"name": "Ada"\n age: 36}', '{"name":"Ada","age":36}'],
        ['["a" 1]', '["a",1]'],
        ['["a" true , "b" -2.5]', '["a",true,"b",-2.5]'],
        ['{"q": "say "hi" now: ok"}', '{"q":"say \\"hi\\" now: ok"}'],
        ['["a" is required"]', '["a\\" is required"]'],
        ['["x" {"a":1}]', '["x",{"a":1}]'],
        ['["a"\n{"b": "c"},\n"d"]', '["a",{"b":"c"},"d"]'],
        ['["a"\n{b: 1}]', '["a",{"b":1}]'],
        ['["a"\n["b"]]', '["a",["b"]]'],
        ['["a"\r\n[1, 2]]', '["a",[1,2]]'],
        ['["id" ["x","y"]]', '["id",["x","y"]]'],
        ['["a" []]', '["a",[]]'],
        ['{"row": ["pen" {"n": 1}], "n": 3}', '{"row":["pen",{"n":1}],"n":3}'],
        ['["a" 1 "b"]', '["a",1,"b"]'],
        ['["a" true "b"]', '["a",true,"b"]'],
        ['["a" null "b"]', '["a",null,"b"]'],
        ['["a" false\n"b"]', '["a",false,"b"]'],
        ['["a"\n1\n2\n]', '["a",1,2]'],
        ['["see "x" [sic] here"]', '["see \\"x\\" [sic] here"]'],
        ['["the "big" 5" pipe"]', '["the \\"big\\" 5\\" pipe"]'],
        ['["a" + "b"]', '["ab"]'],
    ])("reads past a missing comma after a text in %s", (text, expected) => {
        expect(repairJson(text)).toBe(expected);
    });
});

it("reads numbers that start or end with a point", () => {
    expect(repairJson('{"a": .5, "b": 5., "c": -.5e1}')).toBe(
        '{"a":0.5,"b":5,"c":-5}',
    );
    expect(repairJson('{"a": 1, "b": .')).toBe('{"a":1}');
    expect(repairJson('{"a": .}')).toBeUndefined();
    expect(repairJson('{"a": 1.2.3}')).toBeUndefined();
});

it("returns no part of JSON whose quotes are escaped", () => {
    expect(repairJson(String.raw`{\"a\":1,\"tags\":[1,2]}`)).toBe(
        '{"a":1,"tags":[1,2]}',
    );
});

it.each([
    [["]", []]],
    [["}", [1]]],
    [[["}"], [1]]],
    [{ "}": [] }],
    [{ "]": { a: 1 } }],
])("reads escaped JSON with a text that starts with a closer: %j", (value) => {
    const escaped = JSON.stringify(JSON.stringify(value)).slice(1, -1);

    expect(repairJson(escaped)).toBe(JSON.stringify(value));
});

it("keeps a word after a quote that was not escaped", () => {
    expect(repairJson('{"a":["12" pipe", 3]}')).toBe(
        String.raw`{"a":["12\" pipe",3]}`,
    );
    expect(repairJson('["5" disk, large", 1]')).toBe(
        String.raw`["5\" disk, large",1]`,
    );
    expect(repairJson('{"a":"The "big" one and", "b":1}')).toBe(
        String.raw`{"a":"The \"big\" one and","b":1}`,
    );
    expect(repairJson('{"a":"x" and", "b":1}')).toBe(
        String.raw`{"a":"x\" and","b":1}`,
    );
});

it("reads escaped JSON over several lines", () => {
    const value = { a: "x\ny", b: [1, '\t"q"'] };
    const escaped = JSON.stringify(JSON.stringify(value, null, 2)).slice(1, -1);
    expect(repairJson(escaped)).toBe(JSON.stringify(value));
});

it.each([
    ["a", [1, 2]],
    ["total", [10, 20]],
    ["a", "b", []],
    ["a", {}],
    ["ok", [true, false]],
    [1, "a"],
    [null, "a"],
    [[1], "a"],
    [1, [2], "a"],
    [[], [1], "a"],
])("reads an escaped array as a whole: %j", (...value: unknown[]) => {
    for (const space of [0, 2]) {
        const json = JSON.stringify(value, null, space);
        const escaped = JSON.stringify(json).slice(1, -1);
        expect(repairJson(escaped)).toBe(JSON.stringify(value));
        expect(repairJson(`Here: ${escaped} Done.`)).toBe(
            JSON.stringify(value),
        );
    }
});

it.each([
    ["{café: 1}", '{"café":1}'],
    ["{名前: 'x', नाम: 2}", '{"名前":"x","नाम":2}'],
    ['{a: "x" città: "y"}', '{"a":"x","città":"y"}'],
    ['{"a": "x"\n  año: 2}', '{"a":"x","año":2}'],
])("reads unquoted keys in any script: %j", (text, expected) => {
    expect(repairJson(text)).toBe(expected);
});

it("ends a text at a quote that a separator or a closer follows", () => {
    expect(repairJson('{"a": "Click "Save", then close."}')).toBeUndefined();
});

it.each([
    `{"w": 6', "h": 2}`,
    `{"w": 6' , "h": 2}`,
    `{"h": 2, "w": 6'}`,
    `{"height": 5'11", "weight": 70}`,
    `Tall: {"height": 5'11", "size": [1]} is the answer`,
    `{"a": 5'11", "b": 5'2"}`,
    `{"a": "x" 's car, "b": 2}`,
    "[1, 2', 3]",
    "[5', 6']",
    '[11", 12"]',
    `[2', {"a": 1}]`,
])("takes no quote after a value for the start of an item: %s", (text) => {
    expect(repairJson(text)).toBeUndefined();
});

it.each(['{"a": "x" # note\n}', '["a" # note\n]', '{"a": "x")} Done.'])(
    "takes no closer of the value into a text: %j",
    (text) => {
        expect(repairJson(text)).toBeUndefined();
    },
);

it.each(["In the [’90s] era. It's done.", "In the ['90s] era. It's done."])(
    "finds the value after the quotes of %j",
    (prose) => {
        const json = '{"name":"Ada","tags":["x"]}';
        expect(repairJson(`${prose} ${json}`)).toBe(json);
    },
);

it("takes no part of a value that it may not go back for", () => {
    const text =
        '90s] {x} ["name" is required]. Fixed: {"firstName":"Ada","tags":["x"]}';
    expect(repairJson(`[’${text}`)).toBe(JSON.stringify([text]));
    expect(
        repairJson('The [’90s] and [’80s]: {"name":"Ada","tags":["x"]}'),
    ).toBeUndefined();
});

it("keeps a cut-off text with a quote and brackets in it", () => {
    expect(repairJson('{"a": "the "big" one [1] and')).toBe(
        String.raw`{"a":"the \"big\" one [1] and"}`,
    );
});

it("still adds a comma that is missing before a text", () => {
    expect(repairJson(`[1"a" 'b']`)).toBe('[1,"a","b"]');
    expect(repairJson(`{'a':1'b':2}`)).toBe('{"a":1,"b":2}');
    expect(repairJson('[1 "cut off')).toBe('[1,"cut off"]');
    expect(repairJson('{"a": 1 "b')).toBe('{"a":1}');
    expect(repairJson('["a"\n"see [1] for')).toBe('["a","see [1] for"]');
});

it.each([
    '{user": {"id": 1}, "admin": {"id": 2}}',
    '{"items"": [{"id": 1}, {"id": 2}]}',
    '{""user": {"id": 1}}',
    '{"name: "Ada", "tags": ["x", "y"]}',
    '{"user: {"name": "Ada"}, "pet": {"name": "Rex"}}',
    '{"tags: [["a"], "b"], "pet": {"name": "Rex"}}',
    `{"tags': ["a", "b"], "pet": {"name": "Rex"}}`,
    `{'status": "done", "meta": {"a": ["b"]}}`,
    '{"a": 1, "b: 2}',
    `{"items": [{'id": 1}, {"id": 2}]}`,
    `[1, 2, 'x"]`,
])("returns no part of %s, which has a wrong quote", (text) => {
    expect(repairJson(text)).toBeUndefined();
    expect(repairJson(`Here: ${text}\nDone.`)).toBeUndefined();
});

it("keeps what came before a key that was cut off at a bracket in it", () => {
    expect(repairJson('{"a": 1, "b[0]')).toBe('{"a":1}');
    expect(repairJson('{"a": 1, "1]')).toBe('{"a":1}');
});

it("skips a byte order mark at the start", () => {
    expect(repairJson('\ufeff{"a": 1}')).toBe('{"a":1}');
    expect(repairJson("\ufefftrue")).toBe("true");
});
