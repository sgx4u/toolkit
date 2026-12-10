// This file imports only `zod`, so `scripts/build-schema.mjs` can load it
// with Node's type stripping, which does not map `.js` specifiers to `.ts`.
import * as z from "zod";

const severitySchema = z.enum(["error", "warning"], {
    error: 'must be "error" or "warning"',
});

const nonEmptyStringSchema = z.string().min(1, "must not be empty");

const packageSchema = z.strictObject({
    id: z
        .string()
        .startsWith("pkg:", 'must start with "pkg:"')
        .min(5, 'must name the package after "pkg:"')
        .describe("Node id of the package, such as pkg:shelf."),
    name: nonEmptyStringSchema.describe("Package name shown on the map."),
    path: nonEmptyStringSchema.describe(
        "Package folder, relative to root. Use . for a single-package repository.",
    ),
});

type SeverityType = "error" | "warning";

type PackageEntryType = { id: string; name: string; path: string };

/**
 * `codemap.config.json` as written: keys with a default may be left out.
 *
 * Written out rather than inferred because `isolatedDeclarations` needs an
 * explicit type on {@link configSchema}. The annotation there makes
 * TypeScript check that the schema fits these types; the tests check the
 * defaults and the generated JSON Schema.
 */
export type ConfigFileInputType = {
    $schema?: string | undefined;
    schema: 1;
    root: string;
    tsconfig: string;
    packages: PackageEntryType[];
    include: string[];
    exclude: string[];
    out: { facts: string; notes: string; view: string };
    require?:
        | {
              summary?: string[] | undefined;
              optional?: string[] | undefined;
          }
        | undefined;
    staleness?:
        | {
              facts?: SeverityType | undefined;
              body?: SeverityType | undefined;
          }
        | undefined;
    prose?:
        | {
              maxSentenceLength?: number | undefined;
              forbid?: string[] | undefined;
          }
        | undefined;
    layout?: { maxNodesPerLayer?: number | undefined } | undefined;
};

/** `codemap.config.json` after parsing, with every default filled. */
export type ConfigFileOutputType = {
    $schema?: string | undefined;
    schema: 1;
    root: string;
    tsconfig: string;
    packages: PackageEntryType[];
    include: string[];
    exclude: string[];
    out: { facts: string; notes: string; view: string };
    require: { summary: string[]; optional: string[] };
    staleness: { facts: SeverityType; body: SeverityType };
    prose: { maxSentenceLength: number; forbid: string[] };
    layout: { maxNodesPerLayer: number };
};

/**
 * The shape of `codemap.config.json`, with the defaults for `require`,
 * `staleness`, `prose` and `layout`.
 *
 * Every object rejects unknown keys, so a misspelt key fails instead of
 * being ignored. The JSON Schema in `schema/config.json` is generated from
 * this schema by {@link configJsonSchemaText}.
 */
export const configSchema: z.ZodType<
    ConfigFileOutputType,
    ConfigFileInputType
> = z
    .strictObject({
        $schema: z
            .string()
            .optional()
            .describe("Where editors find this JSON Schema."),
        schema: z
            .literal(1, "must be 1, the only config format version")
            .describe("Config format version."),
        root: nonEmptyStringSchema.describe(
            "Repository root, relative to this file.",
        ),
        tsconfig: nonEmptyStringSchema.describe(
            "Each package's tsconfig, relative to the package folder.",
        ),
        packages: z
            .array(packageSchema)
            .min(1, "must list at least one package")
            .describe("The packages to map."),
        include: z
            .array(nonEmptyStringSchema)
            .min(1, "must list at least one glob")
            .describe("Source globs, relative to each package folder."),
        exclude: z
            .array(nonEmptyStringSchema)
            .describe("Globs to leave out, relative to each package folder."),
        out: z
            .strictObject({
                facts: nonEmptyStringSchema,
                notes: nonEmptyStringSchema,
                view: nonEmptyStringSchema,
            })
            .describe("Output folders, relative to this file."),
        require: z
            .strictObject({
                summary: z
                    .array(nonEmptyStringSchema)
                    .default(() => [
                        "exported",
                        "nest-route",
                        "react-component",
                        "next-page",
                        "file",
                        "folder",
                    ]),
                optional: z
                    .array(nonEmptyStringSchema)
                    .default(() => ["internal-function", "const", "type"]),
            })
            .prefault({})
            .describe("Which node kinds must have a note, and which may."),
        staleness: z
            .strictObject({
                facts: severitySchema.default("error"),
                body: severitySchema.default("warning"),
            })
            .prefault({})
            .describe("How a stale note is reported."),
        prose: z
            .strictObject({
                maxSentenceLength: z
                    .int("must be a whole number")
                    .positive("must be greater than 0")
                    .default(140),
                forbid: z
                    .array(nonEmptyStringSchema)
                    .default(() => ["`", "=>", ";", "{", "}", "if ("]),
            })
            .prefault({})
            .describe("Rules for the sentences in notes."),
        layout: z
            .strictObject({
                maxNodesPerLayer: z
                    .int("must be a whole number")
                    .positive("must be greater than 0")
                    .default(300),
            })
            .prefault({})
            .describe("Limits for the drawn map."),
    })
    .describe("codemap config: what to map in a repository.");

/**
 * The JSON Schema of `codemap.config.json`, as the text committed in
 * `schema/config.json`.
 *
 * Generated from {@link configSchema} for the input shape, so keys with a
 * default are optional. Tab-indented with a final newline, like the files
 * codemap writes.
 *
 * @returns The JSON Schema text.
 */
export function configJsonSchemaText(): string {
    const jsonSchema = z.toJSONSchema(configSchema, { io: "input" });
    return `${JSON.stringify(jsonSchema, null, "\t")}\n`;
}
