import type {
    ConfigFileInputType,
    ConfigFileOutputType,
} from "./config-schema.type.js";
// This file imports only `zod`, so `scripts/build-schema.mjs` can load it
// with Node's type stripping, which does not map `.js` specifiers to `.ts`.
import * as z from "zod";

/** The smallest `layout.maxNodesPerLayer`: a member, the layer's opener and the `+N more` node. */
export const MINIMUM_NODES_PER_LAYER = 3;

const severitySchema = z.enum(["error", "warning"], {
    error: 'must be "error" or "warning"',
});

/** What `require.summary` can list: the node kinds, and two words for groups of them. */
const requiredKindSchema = z.enum(
    [
        "file",
        "folder",
        "exported",
        "internal-function",
        "function",
        "class",
        "method",
        "type",
        "const",
        "react-component",
        "hook",
        "next-page",
        "next-layout",
        "next-route-handler",
        "nest-module",
        "nest-controller",
        "nest-provider",
        "nest-route",
        "nest-dto",
    ],
    {
        error: (issue) =>
            `${JSON.stringify(issue.input)} is not a node kind, "exported" or "internal-function"`,
    },
);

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

/**
 * The shape of `codemap.config.json`, with the defaults for `require`,
 * `staleness`, `cycles`, `prose` and `layout`.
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
            .superRefine((packages, context) => {
                const seen = new Set<string>();
                packages.forEach(({ id }, index) => {
                    if (seen.has(id)) {
                        context.addIssue({
                            code: "custom",
                            path: [index, "id"],
                            message: `must be unique, "${id}" is already used`,
                        });
                    }

                    seen.add(id);
                });
            })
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
                    .array(requiredKindSchema)
                    .default((): z.infer<typeof requiredKindSchema>[] => [
                        "exported",
                        "nest-route",
                        "react-component",
                        "next-page",
                        "file",
                        "folder",
                    ]),
            })
            .prefault({})
            .describe("Which node kinds must have a note."),
        staleness: z
            .strictObject({
                facts: severitySchema.default("error"),
                body: severitySchema.default("warning"),
            })
            .prefault({})
            .describe("How a stale note is reported."),
        cycles: z
            .enum(["off", "warning", "error"], {
                error: 'must be "off", "warning" or "error"',
            })
            .default("warning")
            .describe("How `check` reports files that import each other."),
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
                    .min(
                        MINIMUM_NODES_PER_LAYER,
                        `must be at least ${MINIMUM_NODES_PER_LAYER}`,
                    )
                    .default(300),
            })
            .prefault({})
            .describe("Limits for the drawn map."),
    })
    .describe("codemap config: what to map in a repository.");

/** The JSON Schema of `codemap.config.json`, as the text committed in `schema/config.json`. */
export function configJsonSchemaText(): string {
    const jsonSchema = z.toJSONSchema(configSchema, { io: "input" });

    return `${JSON.stringify(jsonSchema, null, 4)}\n`;
}
