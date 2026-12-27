import prettierConfig from "@sgx4u/prettier-config";
import { format } from "prettier";
import { describe, expect, it } from "vitest";
import { CodemapNotesError } from "../codemap-notes-error/codemap-notes-error.js";
import { addNoteStubs } from "./add-note-stubs.js";

const target = { kind: "file", file: "src/a.ts" } as const;

function stubs(
    text: string | undefined,
    nodeIds: readonly string[],
    fileStub = true,
): string | undefined {
    return addNoteStubs({
        text,
        notesFilePath: "/notes/src/a.ts.yml",
        target,
        fileStub,
        nodeIds,
    });
}

function nodeStub(id: string): string[] {
    return [
        `    "${id}":`,
        "        summary:",
        "        inputs: {}",
        "        outputs:",
        "        rules: []",
    ];
}

const agentText = [
    "schema: 1",
    "file:",
    "    summary: Prices with tax.",
    "nodes:",
    '    "src/a.ts#zeta":',
    "        summary: A long sentence an agent wrote, well past the eighty characters Prettier wraps prose at.",
    "        reviewed: { body: 012345678901, facts: abcdefabcdef }",
    "    # Kept above its entry.",
    '    "src/a.ts#beta": # and beside it',
    "        summary: Kept where the agent put it, after zeta.",
    "        rules:",
    "            - One rule.",
    "",
].join("\n");

describe("addNoteStubs with CRLF", () => {
    it("inserts stubs with the file's own line ending, so none is mixed", () => {
        const text = [
            "schema: 1",
            "file:",
            "    summary: A.",
            "nodes:",
            '    "src/a.ts#b":',
            "        summary: B.",
            "",
        ].join("\r\n");
        const result = stubs(text, ["src/a.ts#a", "src/a.ts#c"]);
        expect(result).toBeDefined();
        expect(result?.replaceAll("\r\n", "")).not.toContain("\n");
        expect(result?.startsWith(text.slice(0, 20))).toBe(true);
        expect(
            stubs("schema: 1\r\nfile:\r\n    summary: A.", ["src/a.ts#a"]),
        ).toSatisfy(
            (written: string) => !written.replaceAll("\r\n", "").includes("\n"),
        );
    });
});

describe("addNoteStubs", () => {
    it("turns an empty `nodes: {}` into a block of stubs", () => {
        expect(
            addNoteStubs({
                text: "schema: 1\nnodes: {} # none yet\nextra: 1\n",
                notesFilePath: "/notes/a.ts.yml",
                target: { kind: "file", file: "a.ts" },
                nodeIds: ["a.ts#a"],
            }),
        ).toBe(
            'schema: 1\nnodes: # none yet\n    "a.ts#a":\n        summary:\n        inputs: {}\n        outputs:\n        rules: []\nextra: 1\n',
        );
    });

    it("writes a new file with a file stub and sorted node stubs", () => {
        expect(
            stubs(undefined, ["src/a.ts#b", "src/a.ts#A", "src/a.ts#b"]),
        ).toBe(
            [
                "schema: 1",
                "file:",
                "    summary:",
                "nodes:",
                ...nodeStub("src/a.ts#A"),
                ...nodeStub("src/a.ts#b"),
                "",
            ].join("\n"),
        );
        expect(stubs(undefined, [], true)).toBe(
            "schema: 1\nfile:\n    summary:\n",
        );
        expect(stubs(undefined, [], false)).toBeUndefined();
    });

    it("keeps every byte of an agent's file and adds only what is missing, before the first id that sorts after it", () => {
        const result = stubs(agentText, [
            "src/a.ts#zeta",
            "src/a.ts#beta",
            "src/a.ts#alpha",
            "src/a.ts#omega",
            "src/a.ts#zz",
        ]);

        expect(result).toBe(
            [
                "schema: 1",
                "file:",
                "    summary: Prices with tax.",
                "nodes:",
                ...nodeStub("src/a.ts#alpha"),
                ...nodeStub("src/a.ts#omega"),
                '    "src/a.ts#zeta":',
                "        summary: A long sentence an agent wrote, well past the eighty characters Prettier wraps prose at.",
                "        reviewed: { body: 012345678901, facts: abcdefabcdef }",
                "    # Kept above its entry.",
                '    "src/a.ts#beta": # and beside it',
                "        summary: Kept where the agent put it, after zeta.",
                "        rules:",
                "            - One rule.",
                ...nodeStub("src/a.ts#zz"),
                "",
            ].join("\n"),
        );
    });

    it("changes nothing when every note exists", () => {
        expect(
            stubs(agentText, ["src/a.ts#zeta", "src/a.ts#beta"]),
        ).toBeUndefined();
    });

    it("adds a file stub before nodes, and nodes after an empty nodes key or at the end", () => {
        expect(stubs("schema: 1\nnodes:\n", ["src/a.ts#A"], true)).toBe(
            [
                "schema: 1",
                "file:",
                "    summary:",
                "nodes:",
                ...nodeStub("src/a.ts#A"),
                "",
            ].join("\n"),
        );
        expect(stubs("schema: 1", ["src/a.ts#A"], true)).toBe(
            [
                "schema: 1",
                "file:",
                "    summary:",
                "nodes:",
                ...nodeStub("src/a.ts#A"),
                "",
            ].join("\n"),
        );
        expect(
            stubs(
                'schema: 1\nnodes:\n  "src/a.ts#B":\n    summary: Two-space indent.\n',
                ["src/a.ts#A"],
                false,
            ),
        ).toBe(
            [
                "schema: 1",
                "nodes:",
                '  "src/a.ts#A":',
                "      summary:",
                "      inputs: {}",
                "      outputs:",
                "      rules: []",
                '  "src/a.ts#B":',
                "    summary: Two-space indent.",
                "",
            ].join("\n"),
        );
    });

    it.each(["~", "null", "Null", "NULL"])(
        "reads nodes: %s as empty, and replaces it with the stubs",
        (empty) => {
            expect(
                stubs(
                    `schema: 1\nnodes: ${empty} # later\n`,
                    ["src/a.ts#A"],
                    false,
                ),
            ).toBe(
                [
                    "schema: 1",
                    "nodes: # later",
                    ...nodeStub("src/a.ts#A"),
                    "",
                ].join("\n"),
            );
            expect(
                stubs(`schema: 1\nnodes: ${empty}\n`, [], false),
            ).toBeUndefined();
        },
    );

    it("leaves an empty or flow mapping alone when no stub goes into it", () => {
        expect(stubs("schema: 1\nnodes: {}\n", [], false)).toBeUndefined();
        expect(
            stubs(
                'schema: 1\nnodes: { "src/a.ts#A": { summary: A. } }\n',
                ["src/a.ts#A"],
                false,
            ),
        ).toBeUndefined();
    });

    it("quotes an id with characters YAML would read otherwise", () => {
        expect(
            stubs(
                undefined,
                ["src/app/[id]/page.tsx#default", 'src/a.ts#"odd"'],
                false,
            ),
        ).toContain('    "src/a.ts#\\"odd\\"":\n');
    });

    it("writes a folder or project file once, with an empty summary and rules", () => {
        for (const kind of [
            { kind: "folder", folder: "src" },
            { kind: "project" },
        ] as const) {
            expect(
                addNoteStubs({
                    text: undefined,
                    notesFilePath: "/n.yml",
                    target: kind,
                }),
            ).toBe("schema: 1\nsummary:\nrules: []\n");
            expect(
                addNoteStubs({
                    text: "schema: 1\n",
                    notesFilePath: "/n.yml",
                    target: kind,
                }),
            ).toBeUndefined();
        }
    });

    it("throws CodemapNotesError for text that is not a block mapping with block nodes", () => {
        for (const text of [
            "schema: [1",
            "- a list",
            "{ schema: 1 }",
            'schema: 1\nnodes: { "src/a.ts#B": {} }\n',
            "schema: 1\nnodes: text\n",
        ]) {
            expect(() => stubs(text, ["src/a.ts#A"])).toThrow(
                CodemapNotesError,
            );
        }
    });

    it("writes text that Prettier with the repository config leaves alone", async () => {
        const texts = [
            stubs(undefined, ["src/app/[id]/page.tsx#default", "src/a.ts#A"]),
            stubs(agentText, ["src/a.ts#alpha", "src/a.ts#zz"]),
            addNoteStubs({
                text: undefined,
                notesFilePath: "/n.yml",
                target: { kind: "project" },
            }),
        ];
        for (const text of texts) {
            expect(text).toBeDefined();
            expect(
                await format(text ?? "", { ...prettierConfig, parser: "yaml" }),
            ).toBe(text);
        }
    });

    it("indents a stub like the line of the first key, also a `? key` one", () => {
        const text =
            'schema: 1\nnodes:\n    ? "src/a.ts#a"\n    : summary: Text.\n';

        const result = stubs(text, ["src/a.ts#b"], false) ?? "";

        expect(result).toBe(`${text}${nodeStub("src/a.ts#b").join("\n")}\n`);
        expect(stubs(result, ["src/a.ts#b"], false)).toBeUndefined();
    });

    it.each(["\n", "\r\n"])(
        "keeps the blank lines a >+ value ends with, using %j",
        (ending) => {
            const lines = [
                "schema: 1",
                "nodes:",
                '    "src/a.ts#a":',
                "        rules:",
                "            - >+",
                "              Text.",
                "",
                "",
            ];
            const text = lines.join(ending);

            const result = stubs(text, ["src/a.ts#b"], false);

            expect(result).toBe(
                text + [...nodeStub("src/a.ts#b"), ""].join(ending),
            );
        },
    );
});

describe("addNoteStubs on a file it cannot append to", () => {
    it.each([
        "schema: 1\nfile:\n    summary: File.\n...\n",
        "  schema: 1\n  file:\n      summary: File.\n",
    ])("throws rather than write invalid YAML: %j", (text) => {
        expect(() => stubs(text, ["src/a.ts#a"])).toThrow(CodemapNotesError);
    });
});

describe("addNoteStubs after a kept block with no final newline", () => {
    it.each(["|+", ">+"])("starts the stub on a new line after %s", (mark) => {
        const text = `schema: 1\nnodes:\n    "src/a.ts#b":\n        summary: ${mark}\n            Line.`;
        expect(stubs(text, ["src/a.ts#c"], false)).toBe(
            [text, ...nodeStub("src/a.ts#c"), ""].join("\n"),
        );
    });
});

describe("addNoteStubs after a note whose lines start with #", () => {
    const block = (mark: string, indent: string): string[] => [
        `${indent}summary: ${mark}`,
        `${indent}    Handles the ticket numbered`,
        `${indent}    #123 and its copies.`,
    ];

    it.each([">-", "|", "|+", '"'])(
        "puts a node stub after the whole %s value",
        (mark) => {
            const note = block(mark, "        ");
            const text = [
                "schema: 1",
                "nodes:",
                '    "src/a.ts#a":',
                ...note.slice(0, -1),
                `${note.at(-1) ?? ""}${mark === '"' ? '"' : ""}`,
                "    # About c.",
                '    "src/a.ts#c":',
                "        summary: Gives two.",
                "",
            ];

            expect(stubs(text.join("\n"), ["src/a.ts#b"], false)).toBe(
                [
                    ...text.slice(0, 6),
                    ...nodeStub("src/a.ts#b"),
                    ...text.slice(6),
                ].join("\n"),
            );
        },
    );

    it("puts a file stub before nodes and after the whole value above", () => {
        const text = [
            "schema: 1",
            "extra: |",
            "    #123",
            "# About the nodes.",
            "nodes: {}",
            "",
        ];

        expect(stubs(text.join("\n"), [])).toBe(
            [
                ...text.slice(0, 3),
                "file:",
                "    summary:",
                ...text.slice(3),
            ].join("\n"),
        );
    });

    it("throws rather than write a file that reads differently", () => {
        expect(() =>
            stubs("schema: 1\nnodes:\n    ~\n", ["src/a.ts#a"], false),
        ).toThrow("so it was left as it is");
    });
});
