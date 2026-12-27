import { fileURLToPath } from "node:url";
import { Project, ts } from "ts-morph";
import { describe, expect, it } from "vitest";
import {
    createInMemorySourceFile,
    createInMemorySourceFiles,
} from "../../../../test/in-memory-source-files.js";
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

    it.each(["props?: { x: string }", "{ x }: { x: string } | null = null"])(
        "reads the props of the parameter `%s`",
        (parameter) => {
            expect(
                propsOf(
                    `export function Subject(${parameter}) { return null; }`,
                ),
            ).toEqual([{ name: "x", type: "string" }]);
        },
    );

    it("lists a prop only some types of a union have, as optional", () => {
        expect(
            propsOf(
                [
                    'type Props = { id: string } & ({ kind: "a"; href: string; go: () => void } | { kind: "b"; go?: never; onClick: () => void } | { kind: "c"; href: number });',
                    "export function Subject(props: Props) { return null; }",
                ].join("\n"),
            ),
        ).toEqual([
            { name: "id", type: "string" },
            { name: "kind", type: '"a" | "b" | "c"' },
            { name: "href", type: "number | string", optional: true },
            { name: "go", type: "(() => void) | undefined", optional: true },
            { name: "onClick", type: "() => void", optional: true },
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

    it("leaves out a property that only a package or TypeScript's lib declares", () => {
        const [, , subject] = createInMemorySourceFiles({
            "/repo/node_modules/ui/index.d.ts":
                "export interface LibraryProps { className?: string; onClick?: () => void }",
            "/repo/src/own.ts": "export type OwnProps = { id: string };",
            "/repo/src/subject.tsx": [
                'import type { LibraryProps } from "ui";',
                'import type { OwnProps } from "./own";',
                'type Props = { label: string } & LibraryProps & OwnProps & Pick<string[], "length">;',
                "export function Subject(props: Props) { return null; }",
            ].join("\n"),
        });
        const fn = subject?.getFunctionOrThrow("Subject");
        if (fn === undefined) {
            throw new Error("The subject has a function.");
        }
        expect(readProps(fn)?.map((prop) => prop.name)).toEqual([
            "label",
            "id",
        ]);
    });

    it("leaves out the properties of a React type from @types/react", () => {
        const project = new Project({
            compilerOptions: {
                strict: true,
                jsx: ts.JsxEmit.ReactJSX,
                module: ts.ModuleKind.ESNext,
                moduleResolution: ts.ModuleResolutionKind.Bundler,
                target: ts.ScriptTarget.ES2022,
            },
        });
        const subject = project.createSourceFile(
            fileURLToPath(new URL("subject-react.tsx", import.meta.url)),
            [
                'import type { ComponentProps } from "react";',
                'type Props = { label: string } & ComponentProps<"button">;',
                "export function Subject(props: Props) { return null; }",
            ].join("\n"),
        );
        const fn = subject.getFunctionOrThrow("Subject");
        expect(readProps(fn)?.map((prop) => prop.name)).toEqual(["label"]);
    });
});
