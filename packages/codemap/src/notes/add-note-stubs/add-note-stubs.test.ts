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

describe("addNoteStubs", () => {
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
            "schema: 1\nnodes: { }\n",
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
});
