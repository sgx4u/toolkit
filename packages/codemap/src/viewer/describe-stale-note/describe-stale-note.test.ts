import { expect, it } from "vitest";
import type { GraphNodeType } from "../../graph/build-graph/build-graph.type.js";
import { describeStaleNote } from "./describe-stale-note.js";

const node: GraphNodeType = {
    id: "src/a.ts#run",
    kind: "function",
    label: "run",
    group: "src/a.ts",
};

it("names the hash that changed, both values and the commands to run", () => {
    const stale = describeStaleNote({
        ...node,
        attention: "stale",
        stale: [{ hash: "body", reviewed: "aaaa", current: "bbbb" }],
    });

    expect(stale?.changes).toEqual([
        {
            hash: "bodyHash",
            reason: "The body changed since this note was reviewed.",
            reviewed: "aaaa",
            current: "bbbb",
        },
    ]);
    expect(stale?.steps.map(({ command }) => command)).toEqual([
        "codemap update",
        "codemap ack --all-edited",
        "codemap ack src/a.ts#run",
        "codemap check",
    ]);
});

it("says nothing for a note that is missing or fresh", () => {
    expect(
        describeStaleNote({ ...node, attention: "missing" }),
    ).toBeUndefined();
    expect(describeStaleNote({ ...node, stale: [] })).toBeUndefined();
});

it("quotes an id so that no shell expands it", () => {
    const stale = describeStaleNote({
        ...node,
        id: "src/a$(curl x|sh).ts#it's `f`",
        stale: [{ hash: "facts", reviewed: "aaaa", current: "bbbb" }],
    });

    expect(stale?.steps[2]?.command).toBe(
        "codemap ack 'src/a$(curl x|sh).ts#it'\\''s `f`'",
    );
});

it("quotes an id with a space, a bracket, or a leading dash or hash", () => {
    const commands = [
        "src/my file.ts#run",
        "app/[id]/page.tsx#default",
        "a!.ts",
        "-a.ts",
        "#a.ts",
    ].map(
        (id) =>
            describeStaleNote({
                ...node,
                id,
                stale: [{ hash: "facts", reviewed: "aaaa", current: "bbbb" }],
            })?.steps[2]?.command,
    );

    expect(commands).toEqual([
        'codemap ack "src/my file.ts#run"',
        'codemap ack "app/[id]/page.tsx#default"',
        "codemap ack 'a!.ts'",
        'codemap ack "-a.ts"',
        'codemap ack "#a.ts"',
    ]);
});
