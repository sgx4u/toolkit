import { describe, expect, it } from "vitest";
import { createInMemorySourceFile } from "../../../../test/in-memory-source-files.js";
import { readProps } from "./read-props.js";

function propsOf(text: string): ReturnType<typeof readProps> {
    const fn = createInMemorySourceFile(
        text,
        "/repo/src/subject.tsx",
    ).getFunctionOrThrow("Subject");
    return readProps(fn);
}

describe("readProps", () => {
    it("reads each property of the first parameter's type, with optional", () => {
        expect(
            propsOf(
                "type Props = { title: string; count?: number };\nexport function Subject({ title }: Props, ignored: string) { return null; }",
            ),
        ).toEqual([
            { name: "title", type: "string" },
            { name: "count", type: "number | undefined", optional: true },
        ]);
    });

    it("gives a prop the constraint of the generic parameter its type names", () => {
        expect(
            propsOf(
                [
                    "interface Base { id: string }",
                    "type Props<A, B, $C> = { first: A[]; second: B; third: $C; plain: string };",
                    "export function Subject<A extends Base, B, $C extends number>(props: Props<A, B, $C>) { return null; }",
                ].join("\n"),
            ),
        ).toEqual([
            { name: "first", type: "A[]", constraint: "Base" },
            { name: "second", type: "B" },
            { name: "third", type: "$C", constraint: "number" },
            { name: "plain", type: "string" },
        ]);
    });

    it("flags a prop whose type did not resolve, keeping the written type", () => {
        expect(
            propsOf(
                'import type { Missing } from "not-installed";\nexport function Subject(props: { value: Missing }) { return null; }',
            ),
        ).toEqual([{ name: "value", type: "Missing", unresolved: true }]);
    });

    it("gives undefined for a component without parameters", () => {
        expect(
            propsOf("export function Subject() { return null; }"),
        ).toBeUndefined();
    });
});
