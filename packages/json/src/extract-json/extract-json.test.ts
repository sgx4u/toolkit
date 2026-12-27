import { describe, expect, it } from "vitest";
import { extractJson } from "./extract-json.js";

describe("extractJson", () => {
    it.each([
        ['Sure: {"a": 1} Done.', '{"a": 1}'],
        ["```json\n[1, 2", "[1, 2"],
        ["No data", undefined],
        ['Source [1]: {"a":1}', '{"a":1}'],
        ["Pick [2]", "[2]"],
        ['press "[" then {"a":1}', '{"a":1}'],
        ["", undefined],
        ['Ignore {"skip": 1}\n```json\n{"use": 1}\n```', '{"use": 1}'],
        ['```\n{"a": 1}\n```', '{"a": 1}'],
        ['```json {"a": 1} ```', '{"a": 1}'],
        ["```ts\ncall()\n```\nthen [1]", "[1]"],
        ['see [todo] then {"a":1}', '{"a":1}'],
        ["Use {braces} then [2]", "[2]"],
        ["see [note: x] ok", undefined],
        ["{a: 'it', b: True,}", "{a: 'it', b: True,}"],
        ['{"code": "```js\\nx\\n```"}', '{"code": "```js\\nx\\n```"}'],
        ['x {"a": "cut', '{"a": "cut'],
        ['{"c":"```\\nitems[0]\\n```"}', '{"c":"```\\nitems[0]\\n```"}'],
        ['{"c":"```json"}', '{"c":"```json"}'],
        ['{x} then ```json\n{"a":1}\n```', '{"a":1}'],
        ["- ```\n[2, 3]\n  ```", "[2, 3]"],
        ['Set tags[] to {"a":1}', '{"a":1}'],
        ['- [ ] task\n{"a":1}', '{"a":1}'],
        ['Read data["name"] of {"a":1}', '{"a":1}'],
        ['m[0]["x"] then [1, 2]', "[1, 2]"],
        ['Music from the [’90s] is back. {"a": 1}', '{"a": 1}'],
        ['The set {\'a, b} is small. {"a": 1}', '{"a": 1}'],
        ['Note: ["a" is required]. {"a": 1}', '{"a": 1}'],
        ["see ['a, b] here", "['a, b] here"],
        ["{'name': 'Ad {x}", "{'name': 'Ad {x}"],
        ['{"a": {"b": 1}, oops}', undefined],
        ['As noted [1, 2], the data: {"a": 1}', '{"a": 1}'],
        ["See [3, 4, 5]: [[1]]", "[[1]]"],
        ["Pick [1, 2]", "[1, 2]"],
        ["[1] then [1, 2]", "[1, 2]"],
        ['{"a": 12\n', '{"a": 12\n'],
        ['only data["name"] here', '["name"]'],
        ["Source [1] gives []", "[]"],
        [`[1] ${"[".repeat(600)}${"]".repeat(600)}`, "[1]"],
    ])("reads %j", (text, expected) => {
        expect(extractJson(text)).toBe(expected);
    });
});

describe("extractJson and a broken value", () => {
    it.each([
        '{"name" "Ada", "address": {"city":"Paris"}}',
        '[{"id":1}, {"id": 2 oops}, {"id":3}]',
        '{"ok": false, "error": "bad "x": y", "data": {"ok": true}}',
        '{"a": oops, "b": {"c": 1}}',
        "{'a': oops, 'b': [3]}",
        '{"a" = 1, "b": {"c": 1}}',
        "[[1, 2 oops], [3]]",
        '[[1 oops], {"a": 1}]',
        '{"a": "x", "items"" [{"b": 1}, {"c": 2}]}',
        '{"items""[{"b": 1}, {"c": 2}]}',
        '{"a"" {"b": 1}, "c": {"d": 1}}',
        '[[1, 2}], {"a": 1}]',
        '{"a": 1 {"b": 2}}',
        '{"a": oops, /* } a/b } */ "c": {"d": 1}}',
        '{"a": oops, "b": "}", "c": {}}',
        '{"a": oops, // }\n "c": {"d": 1}}',
        '{"a": oops, "b": {"c": 1}',
        String.raw`{\"a\": oops, \"b\": [1]}`,
        '```json\n{"a": oops, "b": {"c": 1}}\n```',
        '["x", {"a" 1}, {"c": 1}]',
        "{a: oops, b: {c: 1}}",
        "{a: oops, b: {c: 1}",
        "{user_id-2$: oops, b: [1]}",
        '{"a" true, "b": {"c": 1}}',
        '{"a" true, "b": {"c": 1}',
        '{"a" tru',
        '{name": "Ada", "address": {"city": "Paris"}}',
        '["Ada", unknown, {"c": 1}]',
        '{"a": [1]], "b": {"c": 1}}',
        '[{"a": 1}}, {"b": 2}]',
        '{"highlights":["The "best", by far",{"id":3}],"total":3,"meta":{"page":1}}',
        '{"summary":["The "best", by far",{"id":3}],"items":3,"meta":{"id":4}}',
        '{"a":[1,"x "y", z",[6,"t u"]],"b":[9],"c":5}',
        '["The 5", by far",{"id":3}]',
        '{"h":["The "best", by far ",{"id":3}],"m":{"p":1}}',
        '```json\n{\n  "h": [\n    "The "best", by far",\n    {"id": 3}\n  ],\n  "meta": {"page": 1}\n}\n```',
    ])("finds nothing in %j", (text) => {
        expect(extractJson(text)).toBeUndefined();
    });

    it.each([
        '{"a": oops, "b": {"c": 1}} Fixed: {"ok":true}',
        '["a" is required]. {"ok":true}',
        '{"a" and "b"} are keys: {"ok":true}',
        '{curly} [see below] {"ok":true}',
        '{"a" true story} {"ok":true}',
        '{user.name: text} {"ok":true}',
        'press :[} then {"ok":true}',
        'Return {} if none. Result: {"ok":true}',
        '```\nitems[0]\n```\nResult: {"ok":true}',
        '```\nconst first = data["name"];\n```\n{"ok":true}',
        '```\nx = []\n```\nThen: {"ok":true}',
        '```\nconst x = {};\n```\nResult: {"ok":true}',
        '```\nif (ready) {\n```\nResult: {"ok":true}',
    ])("finds the value in %j", (text) => {
        expect(extractJson(text)).toBe('{"ok":true}');
    });

    it("returns an unquoted object that reads well", () => {
        expect(extractJson("Take {a: 1, b: [2]} now")).toBe("{a: 1, b: [2]}");
    });

    it("keeps an empty object while nothing fuller follows", () => {
        expect(extractJson("Return {} if none.")).toBe("{}");
        expect(extractJson("```\n[]\n```")).toBe("[]");
    });

    it("reads past a code fence inside a text of the value", () => {
        const value = '{"readme": "```\n[1]\n```"}';
        expect(extractJson(value)).toBe(value);
        expect(extractJson(`Here: ${value}`)).toBe(value);
        const code = '{"code": "a\n```\n", "b": 1}';
        expect(extractJson(`\`\`\`json\n${code}\n\`\`\``)).toBe(code);
        expect(extractJson('Set {a} so:\n```json\n{"a": 1}\n```')).toBe(
            '{"a": 1}',
        );
    });

    it("keeps a fence that belongs to a cut-off value in it", () => {
        for (const value of [
            '{"answer": "Run:\n```\n[1, 2]\n',
            '{"answer": "Run:\n```json\n[1]\n```\nand\n```json\n[2]\n',
            '["Run:\n```\n[1, 2]\n',
        ]) {
            expect(extractJson(value)).toBe(value);
        }
        const separated = '{"a":"```\u2028[1]", "b": "cu';
        expect(extractJson(separated)).toBe(separated);
    });

    it("takes no block from inside a broken value", () => {
        const broken =
            '{"answer": "Use:\n```json\n{"port": 80}\n```\nbye", "ok": true}';
        expect(extractJson(broken)).toBeUndefined();
        expect(extractJson(`${broken}\n\`\`\`json\n{"a": 1}\n\`\`\``)).toBe(
            '{"a": 1}',
        );
    });
});

it("returns no inner array of an escaped array", () => {
    expect(extractJson(String.raw`[\"a\",[1,2]]`)).toBeUndefined();
    expect(extractJson(String.raw`Match [\n] in {"a":1}`)).toBe('{"a":1}');
});

describe("extractJson and an interval in prose", () => {
    const fence = "`".repeat(3);

    it.each([
        "[0, 1)",
        "[1, 10)",
        "[0, ∞)",
        "[0, n),",
        "[-1.5, +inf).",
        "[1]",
        "[0, 1) and [1, 2)",
        `${fence}\nx in [0, 1)\n${fence}`,
    ])("finds the value after %s", (prose) => {
        const block = `${fence}json\n{"a":1}\n${fence}`;
        const fenced = extractJson(`Range ${prose} gives:\n${block}`);

        expect(fenced?.trim()).toBe('{"a":1}');
        expect(extractJson(`Range ${prose} gives {"a":1}`)).toBe('{"a":1}');
    });

    it.each([
        '[1, 2), {"a":1}]',
        '[1, 2), [3, 4], {"a":1}]',
        '[0, 1) {"a":1} (0, 1]',
        `${"[0, 1) ".repeat(11)}{"a":1}`,
    ])("takes no part of %s", (text) => {
        expect(extractJson(text)).toBeUndefined();
    });
});

it("takes the first value, also when a later one has a code fence in a text", () => {
    const later = '{"content": "```\n[[7]]\n```"}';
    expect(extractJson(`{"a": 1} then ${later}`)).toBe('{"a": 1}');
});

it("searches the JSON block, not a block of another language before it", () => {
    const text = '```ts\n{ "b": 2 }\n```\n```json\n{"a": 1}\n```';
    expect(extractJson(text)).toBe('{"a": 1}');
    expect(extractJson('{"a": 1}\n```ts\n[["x"]]\n```')).toBe('{"a": 1}');
});

it("takes a block after a cut-off text that prose comes before", () => {
    expect(extractJson('["a\n```\n[[1]]\n```')).toBe('["a\n```\n[[1]]\n```');
    expect(extractJson('So ["a\n```\n[[1]]\n```')).toBe("[[1]]");
});

it("takes no part of a list that goes on after a closer too many", () => {
    expect(extractJson('["a"], {"b": 1}]')).toBeUndefined();
});

it("takes nothing after a value that is too deep", () => {
    const deep = "[".repeat(501);
    expect(
        extractJson(`${deep}\n\`\`\`json\n{"a": 1}\n\`\`\``),
    ).toBeUndefined();
});

it("reads a comment that ends in two stars", () => {
    expect(extractJson("[1 /** c **/, 2]")).toBe("[1 /** c **/, 2]");
    expect(extractJson('Note [see /* a */ b] {"ok": true}')).toBe(
        '{"ok": true}',
    );
});

it.each([
    '{"q": "call f({"a": 1}) now", "w": {"k": 1}}',
    '{"items": "[{"id": 1}, {"id": 2}]", "total": 2}',
    '{"code": "const a = {"x": 1};", "w": {"k": 1}}',
    '[{"a": 1}, "b": 2}, {"a": 3}]',
    '{"a": [1], "b"], "c": {"d": 1}}',
    '{"q": "type {"id"} then press enter", "w": 2}',
    '{"q": "set {"x"} here"}',
    '{"items": [{"id": 1}}], "total": 1}',
    '{"items": [1, 2}], "total": 2}',
    '{"rows": [["a", "b"}], {"id": 2}], "total": 2}',
    '{"data": {"items": [{"id": 1}}]}, "meta": {"total": 1}}',
])("takes no part of the broken value %s", (text) => {
    expect(extractJson(text)).toBeUndefined();
});

it.each([
    ['{"a": "b"} then "c"', '{"a": "b"}'],
    ['{"a": "b"} and {"c": "d"}', '{"a": "b"}'],
    ['Set {"a": "b"} for "x", or {"c": 1}', '{"a": "b"}'],
    ['{"a" 1} then {"b": 2}', '{"b": 2}'],
    ['{"q": "say "hi" {name}", "x" 1} Fixed: {"q": "hi"}', '{"q": "hi"}'],
    ['{"q": "say "hi" [a, b]", "x" 1} Fixed: {"q": "hi"}', '{"q": "hi"}'],
    ['He said " {"a": "b"} " }', '{"a": "b"}'],
    ['In [0, 1) use } or {"a": [1]}', '{"a": [1]}'],
    ['[see {"a": "b"}], or [2, "c"]', '{"a": "b"}'],
    ['[see {"a": "b"}], [2, "c"]', '{"a": "b"}'],
])("still finds a whole value in %s", (text, value) => {
    expect(extractJson(text)).toBe(value);
});

it.each([
    `Wrap it in '[' and ']'. {"ok": true}`,
    `Split on '[' or ']' then: {"ok": true}`,
    'Type “{” first. {"ok": true}',
    'Type ‘{’ and ‘}’. {"ok": true}',
    'It is [6\' tall].\n```json\n{"ok": true}\n```',
    'It is [5\' 10"].\n```json\n{"ok": true}\n```',
])("passes over the quote marks of the prose in %j", (text) => {
    expect(extractJson(text)).toBe('{"ok": true}');
});

it.each(["{'a': 1}", "['a', 'b']", '{"a": 1}', "{“a”: 1}"])(
    "reads the value %s inside each kind of quotes",
    (value) => {
        for (const [open, close] of ["''", '""', "‘’", "“”"]) {
            expect(extractJson(`${open}${value}${close}`)).toBe(value);
        }
    },
);

it.each([
    [
        '结果是[{"id": 1}, {"id": 2}]。设置：{"page": 1}',
        '[{"id": 1}, {"id": 2}]',
    ],
    ['結果は[[1, 2], [3, 4]]です。{"page": 1}', "[[1, 2], [3, 4]]"],
    ['result[{"id": 1}] and {"page": 1}', '[{"id": 1}]'],
    ['Use df[["name", "age"]] for {"page": 1}', '{"page": 1}'],
    ['读取 data["name"]：{"page": 1}', '{"page": 1}'],
    ['标签["a", "b"]：{"page": 1}', '{"page": 1}'],
])("tells a list after a word from code in %s", (text, value) => {
    expect(extractJson(text)).toBe(value);
});

it("skips a byte order mark at the start", () => {
    expect(extractJson('\ufeff{"a": 1}')).toBe('{"a": 1}');
});
