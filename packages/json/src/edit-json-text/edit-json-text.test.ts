import { describe, expect, it } from "vitest";
import type { JsonValueType } from "../types/json-value.type.js";
import { editJsonText } from "./edit-json-text.js";

const config = `{
    // Compiler settings.
    "compilerOptions": {
        "strict": true, // always
        "target": "ES2020",
        "lib": ["ES2020"], /* runtime */
    },

    "include": ["src"]
}
`;

/** Edits `config` and returns the lines that changed, as `-` and `+`. */
function changedLines(pointer: string, value?: unknown): string[] {
    const edited = editJsonText({
        text: config,
        edits: [{ pointer, value: value as never }],
    })!;
    const before = config.split("\n");
    const after = edited.split("\n");

    return [
        ...before.filter((line) => !after.includes(line)).map((l) => `-${l}`),
        ...after.filter((line) => !before.includes(line)).map((l) => `+${l}`),
    ];
}

describe("editJsonText", () => {
    it("replaces a value and keeps the rest of the line", () => {
        expect(changedLines("/compilerOptions/strict", false)).toEqual([
            '-        "strict": true, // always',
            '+        "strict": false, // always',
        ]);
    });

    it("keeps a list on one line when it was on one", () => {
        expect(changedLines("/include", ["src", "test"])).toEqual([
            '-    "include": ["src"]',
            '+    "include": ["src", "test"]',
        ]);
        expect(changedLines("/include/-", { a: [1, 2], b: {} })).toEqual([
            '-    "include": ["src"]',
            '+    "include": ["src", { "a": [1, 2], "b": {} }]',
        ]);
        expect(changedLines("/include/1", "x")).toEqual([
            '-    "include": ["src"]',
            '+    "include": ["src", "x"]',
        ]);
    });

    it("adds a key after the last one, with the indentation of the file", () => {
        expect(changedLines("/exclude", ["dist"])).toEqual([
            '-    "include": ["src"]',
            '+    "include": ["src"],',
            '+    "exclude": [',
            '+        "dist"',
            "+    ]",
        ]);
    });

    it("keeps a trailing comma and a comment after the last item", () => {
        expect(changedLines("/compilerOptions/noEmit", true)).toEqual([
            '+        "noEmit": true,',
        ]);
        expect(
            editJsonText({
                text: '{\n  "a": 1 // one\n}',
                edits: [{ pointer: "/b", value: 2 }],
            }),
        ).toBe('{\n  "a": 1, // one\n  "b": 2\n}');
    });

    it("adds the objects that are missing on the way", () => {
        expect(
            editJsonText({
                text: '{\n\t"name": "x"\n}\n',
                edits: [
                    { pointer: "/scripts/build", value: "tsc" },
                    { pointer: "/files/-", value: "dist" },
                ],
            }),
        ).toBe(
            '{\n\t"name": "x",\n\t"scripts": {\n\t\t"build": "tsc"\n\t},\n\t"files": [\n\t\t"dist"\n\t]\n}\n',
        );
    });

    it("removes a line with its comment, and the comma that is left over", () => {
        expect(changedLines("/compilerOptions/strict")).toEqual([
            '-        "strict": true, // always',
        ]);
        expect(
            editJsonText({
                text: '{\n  "a": 1, // one\n  "b": 2\n}',
                edits: [{ pointer: "/b" }],
            }),
        ).toBe('{\n  "a": 1 // one\n}');
        expect(changedLines("/compilerOptions/lib")).toEqual([
            '-        "lib": ["ES2020"], /* runtime */',
        ]);
    });

    it("leaves an empty object when the last key goes", () => {
        expect(
            editJsonText({
                text: '{\n  "a": {\n    "b": 1\n  }\n}',
                edits: [{ pointer: "/a/b" }],
            }),
        ).toBe('{\n  "a": {}\n}');
        expect(
            editJsonText({
                text: '{\n  // note\n  "a": 1\n}',
                edits: [{ pointer: "/a" }],
            }),
        ).toBe("{\n  // note\n}");
    });

    it.each([
        ['{"a": 1, "b": 2, "c": 3}', "/a", '{"b": 2, "c": 3}'],
        ['{"a": 1, "b": 2, "c": 3}', "/b", '{"a": 1, "c": 3}'],
        ['{"a": 1, "b": 2, "c": 3}', "/c", '{"a": 1, "b": 2}'],
        ["[1,2,3]", "/1", "[1,3]"],
        ["[1,2,3]", "/2", "[1,2]"],
        ["[1]", "/0", "[]"],
        ["[1]", "/7", "[1]"],
        ["{}", "/a/b", "{}"],
        ['{"a": 1, "a": 2}', "/a", "{}"],
        ['{"a": 1, "b": 2, "a": 3}', "/a", '{"b": 2}'],
        ['{"b": 0, "a": 1, "c": 2, "a": 3}', "/a", '{"b": 0, "c": 2}'],
        ['{"a": 1, "a": 2, "b": 3,}', "/a", '{"b": 3,}'],
        ['{\n  "a": 1,\n  "b": 2,\n  "a": 3\n}', "/a", '{\n  "b": 2\n}'],
        ['{\n  "a": 1, "a": 2\n}', "/a", "{}"],
        ["[\n  1, 2,\n  3\n]", "/1", "[\n  1,\n  3\n]"],
        ["[\r\n  1, 2,\r\n  3\r\n]", "/1", "[\r\n  1,\r\n  3\r\n]"],
        ["[\n  1, 2\n]", "/1", "[\n  1\n]"],
    ])("removes from %s at %s", (text, pointer, expected) => {
        expect(editJsonText({ text, edits: [{ pointer }] })).toBe(expected);
    });

    it.each([
        ["{}", '{"a":{"b":[1]}}'],
        ["{ }\n", '{"a":{"b":[1]}}\n'],
        ['{"x":1}', '{"x":1,"a":{"b":[1]}}'],
        ['{"x": 1}', '{"x": 1, "a": { "b": [1] }}'],
        [
            "{\n  // empty\n}",
            '{\n  // empty\n  "a": {\n    "b": [\n      1\n    ]\n  }\n}',
        ],
        [
            "{\r\n}",
            '{\r\n  "a": {\r\n    "b": [\r\n      1\r\n    ]\r\n  }\r\n}',
        ],
    ])("adds to %j", (text, expected) => {
        const edits = [{ pointer: "/a", value: { b: [1] } }];
        expect(editJsonText({ text, edits })).toBe(expected);
    });

    it("runs the edits in order and reads escaped keys", () => {
        expect(
            editJsonText({
                text: '\ufeff{"a/b": {"\\u0063": 1}, "list": []}',
                edits: [
                    { pointer: "/a~1b/c", value: null },
                    { pointer: "/list/-", value: "[ x\n ]" },
                    { pointer: "/list/0" },
                    { pointer: "/list/0", value: 5 },
                ],
            }),
        ).toBe('\ufeff{"a/b": {"\\u0063": null}, "list": [5]}');
    });

    it("replaces the whole document, and edits the last of two equal keys", () => {
        const edits = [{ pointer: "", value: [1] }];
        expect(editJsonText({ text: "/* a */ {} // b", edits })).toBe(
            "/* a */ [1] // b",
        );
        expect(
            editJsonText({
                text: '{"a":1,"a":2}',
                edits: [{ pointer: "/a", value: 3 }],
            }),
        ).toBe('{"a":1,"a":3}');
    });

    it.each([
        ["{", "/a"],
        ["", "/a"],
        ['{"a" 1}', "/a"],
        ['{"a": 1 "b": 2}', "/a"],
        ["{a: 1}", "/a"],
        ['{"a": 01}', "/a"],
        ['{"a": 1} x', "/a"],
        ['{"a": /* }', "/a"],
        ["{,}", "/a"],
        ["{}", "a"],
        ["[1]", "/2"],
        ["[1]", "/x"],
        ['{"a": 1}', "/a/b"],
        ["{}", "/__proto__"],
    ])("returns undefined for %j at %s", (text, pointer) => {
        const edits = [{ pointer, value: 1 }];
        expect(editJsonText({ text, edits })).toBeUndefined();
    });

    it("cannot remove the document or a part of a number", () => {
        const text = '{"a": 1}';
        expect(editJsonText({ text, edits: [{ pointer: "" }] })).toBe(
            undefined,
        );
        expect(editJsonText({ text, edits: [{ pointer: "/a/b" }] })).toBe(
            undefined,
        );
    });

    it("checks the text when there is no edit", () => {
        expect(editJsonText({ text: "{ }", edits: [] })).toBe("{ }");
        expect(editJsonText({ text: "{ ", edits: [] })).toBeUndefined();
    });

    it.each([
        ['{\n  "a": 1, // about a\n  "b": 2 }', '{\n  "a": 1 // about a\n  }'],
        [
            '{\n  "a": 1,\n  // Why b is needed.\n  "b": 2 }',
            '{\n  "a": 1\n  // Why b is needed.\n  }',
        ],
        [
            '{\n  "a": 1,\n  // own\n  /* why */ "b": 2\n}',
            '{\n  "a": 1\n  // own\n  /* why */ \n}',
        ],
        ['{"a": 1, "b": 2 }', '{"a": 1 }'],
    ])("keeps the comments before a removed item of %j", (text, expected) => {
        const edited = editJsonText({ text, edits: [{ pointer: "/b" }] });
        expect(edited).toBe(expected);
        expect(editJsonText({ text: edited!, edits: [] })).toBe(edited);
    });

    it("reads a very long string", () => {
        const text = JSON.stringify({ a: `\n${"x".repeat(20_000_000)}`, b: 1 });
        expect(
            editJsonText({ text, edits: [{ pointer: "/b", value: 2 }] }),
        ).toHaveLength(text.length);
    });
});

describe("editJsonText with several comments at a line end", () => {
    it.each([
        '{\n  "a": 1,\n  "b": 2 /* b */ // bb\n}',
        '{\n  "a": 1,\n  "b": 2 /* b\n  more */\n}',
    ])("takes them all with the removed line of %j", (text) => {
        expect(editJsonText({ text, edits: [{ pointer: "/b" }] })).toBe(
            '{\n  "a": 1\n}',
        );
    });

    it("adds a key after them", () => {
        const text = '{\n  "a": 1 /* a */ /* aa */\n}';

        expect(
            editJsonText({ text, edits: [{ pointer: "/b", value: 2 }] }),
        ).toBe('{\n  "a": 1, /* a */ /* aa */\n  "b": 2\n}');
    });

    it("refuses a value that would not be written as given", () => {
        const loop: Record<string, never> = {};
        Object.assign(loop, { loop });
        for (const value of [Number.NaN, Infinity, loop]) {
            const edits = [{ pointer: "/a", value }];

            expect(editJsonText({ text: '{"a": 1}', edits })).toBeUndefined();
        }
    });
});

it.each([
    ["[\n  1\n  // own\n  ,\n  2\n]", "/0", "[\n  2\n]"],
    ['{\n  "a":\n  // own\n  1,\n  "b": 2\n}', "/a", '{\n  "b": 2\n}'],
])(
    "removes a comment inside the removed member of %j",
    (text, pointer, left) => {
        expect(editJsonText({ text, edits: [{ pointer }] })).toBe(left);
    },
);

it("removes every copy of a key when two stand side by side at the end", () => {
    const text = '{"b": 1, "a": 1, "a": 2}';
    expect(editJsonText({ text, edits: [{ pointer: "/a" }] })).toBe('{"b": 1}');
});

it("adds a key on a line of its own after a comment in an empty object", () => {
    const edits = [{ pointer: "/a", value: 1 }];
    expect(editJsonText({ text: "{/* c */}", edits })).toBe(
        '{/* c */\n  "a":1\n}',
    );
});

it("writes an array for a missing `0` or `-` on the way", () => {
    for (const token of ["0", "-"]) {
        const edits = [{ pointer: `/a/${token}`, value: 1 }];
        expect(editJsonText({ text: "{}", edits })).toBe('{"a":[1]}');
    }
});

it("adds an item on a line of its own after a comment at the end", () => {
    const edits = [{ pointer: "/-", value: 1 }];
    expect(editJsonText({ text: "[1, // k\n 2]", edits })).toBe(
        "[1, // k\n 2,\n 1]",
    );
});

it("changes nothing when a value on the way is not a container", () => {
    const edits = [{ pointer: "/0/x", value: 1 }];
    expect(editJsonText({ text: "[1]", edits })).toBeUndefined();
});

it("writes a container over several lines unless it was on one", () => {
    const text =
        '{\n  "a": {\n    "b": 1\n  },\n  "c": {},\n  "d": { "e": 1 }\n}';
    const edit = (pointer: string) =>
        editJsonText({ text, edits: [{ pointer, value: { x: 2 } }] });

    expect(edit("/a")).toBe(text.replace('"b": 1', '"x": 2'));
    expect(edit("/c")).toBe(text.replace("{}", '{\n    "x": 2\n  }'));
    expect(edit("/d")).toBe(text.replace('"e": 1', '"x": 2'));
});

it("applies no edit after one that cannot apply", () => {
    const edits = [
        { pointer: "/a/b", value: 1 },
        { pointer: "/c", value: 1 },
    ];
    expect(editJsonText({ text: '{"a": "x"}', edits })).toBeUndefined();
});

it("returns undefined for a value nested too deep to write", () => {
    let value: JsonValueType = 1;
    for (let level = 0; level < 200_000; level += 1) value = [value];
    const edits = [{ pointer: "/a", value }];

    expect(editJsonText({ text: "{\n}", edits })).toBeUndefined();
});
