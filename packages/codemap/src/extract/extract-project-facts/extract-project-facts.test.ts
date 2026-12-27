import path from "node:path";
import { expect, it } from "vitest";
import { writeFiles } from "../../../test/cli-project.js";
import { createTemporaryDirectory } from "../../../test/temporary-directory.js";
import { loadConfig } from "../../config/load-config/load-config.js";
import type { FileFactsType } from "../extract-file-facts/extract-file-facts.type.js";
import { extractProjectFacts } from "./extract-project-facts.js";

it("lists each source file of the fixture project once", async () => {
    const config = await loadConfig({
        configPath: path.resolve(
            import.meta.dirname,
            "../../../test/fixtures/shelf/docs/graph/codemap.config.json",
        ),
    });
    const files = extractProjectFacts(config).map((facts) => facts.file);

    expect(files).toContain("src/bookmarks/bookmarks.service.ts");
    expect(new Set(files).size).toBe(files.length);
}, 20_000);

const SHAPES = [
    "export interface Cat { kind: 'cat' }",
    "export interface Dog { kind: 'dog' }",
    "export interface First { id: string }",
    "export interface Second { id: string }",
    "export class Cow { speak() {} }",
    "export class Pig { speak() {} milk() {} }",
].join("\n");

const SUBJECT = [
    'import type { Cat, Dog, First, Second } from "./shapes";',
    'import { Cow, Pig } from "./shapes";',
    'import * as shapes from "./shapes";',
    'export function set(value: "up" | "down"): "up" | "down" { return value; }',
    'export function pick(up: boolean) { return up ? "up" : "down"; }',
    'export const list = ["up", "down"] as ("up" | "down")[];',
    'export function mapped() { return {} as { [Key in "d" | "c"]: number }; }',
    "export function animal(cat: Cat, dog: Dog) { return Math.random() ? cat : dog; }",
    "export function alike(a: First, b: Second) { return Math.random() ? a : b; }",
    "export function spread(cat: Cat, dog: Dog) { return { ...(Math.random() ? cat : dog), z: 1 }; }",
    "export function keys() { return null! as keyof { n: 1; m: 2 }; }",
    "export function speak(animal: Cow | Pig) { animal.speak(); }",
    "export function module() { return shapes; }",
    'export const modes = { mode: "on" as "on" | "off" };',
].join("\n");

const COMPONENTS = [
    "type All = { q: string; p: number; r: boolean };",
    'export function Omitted(props: Omit<All, "r">) { return <div /> }',
    'export function Keyed(props: Record<"w" | "v", string>) { return <div /> }',
    'export function Either(props: { side: "b" } | { side: "a" }) { return <div /> }',
].join("\n");

/** Names every literal and type of the subject, in the reverse order. */
const NEIGHBOUR = [
    'import type { Cat, Dog, First, Second } from "./shapes";',
    'import { Cow, Pig } from "./shapes";',
    'export const literals: ["off", "on", "v", "w", "c", "d", "m", "n", "down", "up", "p", "q", "a", "b"] = null!;',
    "export function use(a: Second | First, b: Dog | Cat, c: Pig | Cow) { c.speak(); return [a.id, b.kind]; }",
].join("\n");

async function extractSample(neighbour?: string): Promise<FileFactsType[]> {
    const directory = await createTemporaryDirectory();
    await writeFiles(directory, {
        "codemap.config.json": JSON.stringify({
            schema: 1,
            root: ".",
            tsconfig: "tsconfig.json",
            packages: [{ id: "pkg:app", name: "app", path: "." }],
            include: ["src/**/*.ts", "src/**/*.tsx"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
        }),
        "tsconfig.json": JSON.stringify({
            compilerOptions: { strict: true, jsx: "preserve" },
            include: ["src"],
        }),
        "src/shapes.ts": SHAPES,
        "src/subject.ts": SUBJECT,
        "src/components.tsx": COMPONENTS,
        ...(neighbour === undefined ? {} : { [`src/${neighbour}`]: NEIGHBOUR }),
    });
    const config = await loadConfig({
        configPath: path.join(directory, "codemap.config.json"),
    });
    return extractProjectFacts(config)
        .filter(({ file }) => file !== `src/${neighbour}`)
        .sort((left, right) => left.file.localeCompare(right.file));
}

it("gives the same facts with and without an unrelated file, first or last", async () => {
    const alone = await extractSample();

    expect(await extractSample("0.ts")).toEqual(alone);
    expect(await extractSample("zz.ts")).toEqual(alone);
    const text = JSON.stringify(alone);
    expect(text).toContain('"returns":"typeof shapes"');
    expect(text).not.toContain("codemap-test-");
}, 60_000);

it("knows a DTO from a controller of another package", async () => {
    const directory = await createTemporaryDirectory();
    const tsconfig = JSON.stringify({
        compilerOptions: { experimentalDecorators: true },
        include: ["src"],
    });
    const entry = (name: string) => ({ id: `pkg:${name}`, name, path: name });
    await writeFiles(directory, {
        "codemap.config.json": JSON.stringify({
            schema: 1,
            root: ".",
            tsconfig: "tsconfig.json",
            packages: [entry("dto"), entry("api")],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
        }),
        "dto/tsconfig.json": tsconfig,
        "dto/src/create.ts": "export class Create {}",
        "api/tsconfig.json": tsconfig,
        "api/src/api.ts": [
            'import { Body, Controller } from "@nestjs/common";',
            'import { Create } from "../../dto/src/create";',
            "@Controller()",
            "export class Api { add(@Body() body: Create) { return body; } }",
        ].join("\n"),
    });
    const config = await loadConfig({
        configPath: path.join(directory, "codemap.config.json"),
    });

    const kinds = extractProjectFacts(config).flatMap((facts) =>
        facts.nodes.map(({ id, kind }) => [id, kind]),
    );

    expect(kinds).toContainEqual(["dto/src/create.ts#Create", "nest-dto"]);
}, 20_000);

it("names the file that TypeScript fails on", async () => {
    const directory = await createTemporaryDirectory();
    await writeFiles(directory, {
        "tsconfig.json": '{ "include": ["src"] }',
        "src/twice.ts":
            "export default function foo() {}\nexport { foo as default };\n",
        "codemap.config.json": JSON.stringify({
            schema: 1,
            root: ".",
            tsconfig: "tsconfig.json",
            packages: [{ id: "pkg:sample", name: "sample", path: "." }],
            include: ["src/**/*.ts"],
            exclude: [],
            out: { facts: "facts", notes: "notes", view: "view" },
        }),
    });
    const config = await loadConfig({
        configPath: path.join(directory, "codemap.config.json"),
    });

    expect(() => extractProjectFacts(config)).toThrow(
        /^Cannot read src\/twice\.ts: /u,
    );
});
