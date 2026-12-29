import { providerRules } from "../data/provider-rules.data.js";
import type { ProviderRulesType } from "../data/provider-rules.data.js";
import type { ToolSchemaWarningType } from "../types/tool-schema-warning.type.js";
import type {
    ToToolSchemaArgumentsType,
    ToToolSchemaResultType,
} from "./to-tool-schema.type.js";
import { rewriteAnchorReferences } from "../utils/anchor-reference.util.js";
import { escapeSegment, resolvePointer } from "../utils/json-pointer.util.js";
import { readSchemaText } from "../utils/schema-text.util.js";
import { isNode } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";

/** A reference being walked: what it names and the oldest one it reaches. */
type StepType = {
    reference: string;
    inner: string[];
    low: number;
    isSelf: boolean;
};

type ContextType = {
    rules: ProviderRulesType;
    warnings: ToolSchemaWarningType[];
    isRecursive: (reference: string) => boolean;
    /** The schema as it came, which inlined references are copied from. */
    source: NodeType;
    /** References copied into the schema so far. */
    inlined: number;
    /** Objects with properties that are not all known, which stay open. */
    partial: WeakSet<NodeType>;
    counts: {
        depth: number;
        properties: number;
        enumValues: number;
        optional: number;
        unions: number;
    };
};

const depthLimit = 500;

/** Keeps references that combine each other from growing without end. */
const inlineLimit = 1000;

/** Keywords of which the larger value is the stricter one. */
const lowerBoundKeys = new Set([
    "minimum",
    "exclusiveMinimum",
    "minLength",
    "minItems",
    "minProperties",
    "minContains",
]);

/** Keywords of which the smaller value is the stricter one. */
const upperBoundKeys = new Set([
    "maximum",
    "exclusiveMaximum",
    "maxLength",
    "maxItems",
    "maxProperties",
    "maxContains",
]);

/** Keywords that hold a schema for each name. */
const namedSchemaKeys = new Set([
    "properties",
    "patternProperties",
    "$defs",
    "definitions",
]);

/** Keywords that limit no value, so they may sit beside any other. */
const annotationKeys = new Set([
    "title",
    "description",
    "default",
    "$defs",
    "definitions",
]);

/** Keywords that apply a schema to the same object on a condition. */
const conditionKeys = [
    "if",
    "then",
    "else",
    "dependentSchemas",
    "dependencies",
];

/** What a removed keyword asked for; `{}` stands for its value. */
const ruleSentences: Readonly<Record<string, string>> = {
    minLength: "Minimum length: {}.",
    maxLength: "Maximum length: {}.",
    minimum: "Must be at least {}.",
    maximum: "Must be at most {}.",
    exclusiveMinimum: "Must be greater than {}.",
    exclusiveMaximum: "Must be less than {}.",
    multipleOf: "Must be a multiple of {}.",
    minItems: "Minimum number of items: {}.",
    maxItems: "Maximum number of items: {}.",
    minProperties: "Minimum number of properties: {}.",
    maxProperties: "Maximum number of properties: {}.",
    minContains: "Minimum number of matching items: {}.",
    maxContains: "Maximum number of matching items: {}.",
    pattern: "Must match the pattern {}.",
    format: "Must use the format {}.",
    default: "The default value is {}.",
    uniqueItems: "Items must be unique.",
    contains: "Must contain a matching item.",
    patternProperties: "Property names must match the declared patterns.",
    allOf: "Must match every combined schema.",
    not: "Must not match the rejected schema.",
    if: "Must follow the conditional schema.",
    dependentRequired: "Must satisfy the dependent schema.",
    dependentSchemas: "Must satisfy the dependent schema.",
};

/**
 * Converts a JSON Schema into one the provider accepts, and lists what changed.
 *
 * A keyword the provider does not read is removed, and the rule it stated is
 * added to `description` so the model still sees it. The branches of `allOf`
 * are merged into one schema, and a local `$ref` among them is copied in. Of
 * two limits the stricter one is kept. Other values that disagree are left out,
 * with a warning, and a rule that has words, such as a `pattern` or a
 * `multipleOf`, is added to `description`; of two `anyOf` lists the first is
 * kept. Anthropic keeps an `allOf` it accepts when a merge would lose a value.
 * OpenAI and Anthropic close an object when all its properties are known, so a
 * `$ref` beside `properties`, or beside a union that lists some, is merged too,
 * and an `anyOf` beside `properties` is left out, with the properties of its
 * branches listed beside the others. What a branch says of a property listed
 * already is merged into it; what it requires inside stays optional when
 * another branch leaves that property out, unless it is behind a `$ref`. An
 * object whose properties are all in the branches of an `anyOf` keeps the
 * `anyOf` alone. A `$ref` to an `$anchor` is written as a path, and for OpenAI
 * a `$ref` into a property is copied in, so that it does not accept the `null`
 * added there. A local `$ref` whose target the conversion moved or removed gets
 * that schema copied in; a recursive one is removed, with a warning. A `$ref`
 * that names no schema to begin with stays, with a warning. At most 1000
 * references are copied in, so that definitions naming each other cannot grow
 * without end; past that a `$ref` is kept, described or removed, with a
 * warning. For OpenAI and Anthropic a root without a `type`, `$ref`, `anyOf`,
 * `allOf`, `enum` or `const` is an object. A root that is a `$ref`, or a chain
 * of them, first gets the schema it names copied in, for every provider, with
 * the keywords beside each `$ref`. A `$ref` into a property of that definition
 * then names the property of the root, and a definition nothing else names is
 * left out. A plain object with a hidden `~standard`, as `z.toJSONSchema()`
 * returns, is read as the JSON Schema it is, edits included, and `io` does not
 * apply. Where `definitions` moves into `$defs`, a name both give to different
 * schemas is renamed in `definitions`, as `name_2`. A tuple a provider cannot
 * write becomes one schema for all its items, and an empty one has none. OpenAI
 * and Anthropic objects forbid extra properties, except one whose properties
 * are not all known: a `$ref` that is removed, or a property or name pattern
 * under a conditional, dependent, second union or unsupported
 * `patternProperties` keyword that the result does not list. It stays open,
 * with a warning, and the provider may reject it. Where `patternProperties` is
 * removed, `additionalProperties: false` beside it is removed too. In a closed
 * one, OpenAI also lists every property as required and lets the optional ones
 * be null, and gives an object without properties an empty list of them;
 * `restoreToolArguments` removes those nulls from a reply. OpenAI may refuse a
 * property or `items` without a `type`, `$ref`, `anyOf`, `enum` or `const`,
 * such as `{}` or a property of `true`, so each one gets a warning; no type is
 * made up. MCP otherwise gets an unchanged copy. A root that is not an object,
 * and a provider limit passed, only add a warning. `schema` is `undefined`,
 * with one warning, when the argument holds itself or is a library schema that
 * writes no JSON Schema. What is nested more than 500 deep becomes `{}`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * toToolSchema({
 *     schema: { type: "object", properties: { city: { type: "string" } } },
 *     provider: "openai",
 * }).schema
 * // { type: "object", properties: { city: { type: ["string", "null"] } }, additionalProperties: false, required: ["city"] }
 * toToolSchema({ schema: { type: "string", minLength: 2 }, provider: "gemini" }).schema
 * // { type: "string", description: "Minimum length: 2." }
 * @see {@link toTool} Builds the whole tool definition.
 * @see {@link restoreToolArguments} Undoes the nulls in the arguments of a call.
 */
export function toToolSchema({
    schema,
    provider,
    io = "input",
}: ToToolSchemaArgumentsType): ToToolSchemaResultType {
    const text = readSchemaText(schema, io);
    if (text === undefined) {
        const message = "The schema could not be written as JSON Schema.";
        return {
            schema: undefined,
            warnings: [
                { path: "", keyword: "schema", action: "warned", message },
            ],
        };
    }

    const root = JSON.parse(text) as NodeType;
    const source = JSON.parse(text) as NodeType;
    const rules = providerRules[provider];
    if (rules.keywords !== undefined) {
        rewriteAnchorReferences(root);
        rewriteAnchorReferences(source);
    }
    if (rules.definitionsAsDefs) {
        separateDefinitions(root);
        separateDefinitions(source);
    }

    const followed = expandRootReference(root);
    expandRootReference(source);
    dropUnusedDefinitions(root, followed);
    const context: ContextType = {
        rules,
        warnings: [],
        isRecursive: findRecursiveReferences(source),
        source,
        inlined: 0,
        partial: new WeakSet(),
        counts: {
            depth: 0,
            properties: 0,
            enumValues: 0,
            optional: 0,
            unions: 0,
        },
    };
    if (followed.length > 0) {
        const message = "Copied in the referenced schema.";
        warn(context, "", "$ref", "rewritten", message);
    }
    if (rules.keywords !== undefined) {
        convertNode(root, "", 1, 0, context);
        // A copy can move what an earlier `$ref` names, so look again.
        while (settleReferences(root, "", 1, 0, root, context));
        checkLimits(context);
    }

    checkRoot(root, provider === "mcp" && io === "output", context);

    return { schema: root, warnings: context.warnings };
}

/**
 * Renames a name of the root `definitions` that `$defs` gives another schema,
 * and the references to it, so that both stay when the two become one.
 */
function separateDefinitions(root: NodeType): void {
    const { definitions, $defs: others } = root;
    if (!isNode(definitions) || !isNode(others)) return;

    const referrers = listReferrers(root);
    for (const [name, schema] of Object.entries(definitions)) {
        const isClashing =
            Object.hasOwn(others, name) &&
            JSON.stringify(others[name]) !== JSON.stringify(schema);
        if (!isClashing) continue;

        let number = 2;
        while (
            Object.hasOwn(definitions, `${name}_${number}`) ||
            Object.hasOwn(others, `${name}_${number}`)
        ) {
            number += 1;
        }

        const free = `${name}_${number}`;
        for (const node of referrers) {
            const [hash, key, segment, ...rest] = String(node["$ref"]).split(
                "/",
            );
            // The segment may be escaped, so it is read as a pointer reads it.
            const isNamed =
                hash === "#" &&
                key === "definitions" &&
                resolvePointer(`#/${segment}`, { [name]: true }) === true;
            if (!isNamed) continue;

            const parts = [hash, key, escapeSegment(free), ...rest];
            node["$ref"] = parts.join("/");
        }

        definitions[free] = schema;
        delete definitions[name];
    }
}

/**
 * Replaces a root `$ref` with a copy of the schema it names, a chain of them
 * followed, since a tool needs its object at the root. The keywords beside
 * each `$ref` are kept. Returns the references followed: none, and the root as
 * it was, when the chain leads back to itself or to no schema.
 */
function expandRootReference(root: NodeType): string[] {
    const { $ref: first } = root;
    // An `$anchor` is followed as the path of the schema that declares it.
    if (typeof first === "string" && !first.startsWith("#/")) {
        rewriteAnchorReferences(root);
    }

    const chain = [root];
    const followed: string[] = [];
    let schema = root;
    while (typeof schema["$ref"] === "string") {
        const reference = schema["$ref"];
        const target = resolvePointer(reference, root);
        if (!isNode(target) || chain.includes(target)) return [];

        chain.push(target);
        followed.push(reference);
        schema = target;
    }

    if (followed.length === 0) return followed;

    let merged = JSON.parse(JSON.stringify(schema)) as NodeType;
    // The definition keeps its names; a second use of one would clash.
    delete merged["$anchor"];
    delete merged["$id"];
    for (const link of chain.slice(0, -1).reverse()) {
        const { $ref: _, ...beside } = link;
        merged = joinBeside(merged, beside);
    }
    for (const key of Object.keys(root)) delete root[key];
    Object.assign(root, merged);
    pointAtRoot(root, followed);

    return followed;
}

/**
 * One schema of a `$ref` target and the keywords beside the `$ref`. Where the
 * two limit the same keyword differently, both are kept under `allOf`.
 */
function joinBeside(target: NodeType, beside: NodeType): NodeType {
    const entries = Object.entries(beside);
    const isClashing = entries.some(
        ([key, value]) =>
            !isAnnotation(key) &&
            key in target &&
            JSON.stringify(target[key]) !== JSON.stringify(value),
    );
    if (!isClashing) return { ...target, ...beside };

    const annotations = entries.filter(([key]) => isAnnotation(key));
    const limits = entries.filter(([key]) => !isAnnotation(key));

    return {
        ...Object.fromEntries(annotations),
        allOf: [target, Object.fromEntries(limits)],
    };
}

/**
 * Points a `$ref` into a property of a followed definition at the same
 * property of the root, its copy, so that the definition is not kept for it.
 */
function pointAtRoot(root: NodeType, followed: string[]): void {
    for (const node of listReferrers(root)) {
        const current = String(node["$ref"]);
        const from = followed.find((one) =>
            current.startsWith(`${one}/properties/`),
        );
        if (from === undefined) continue;

        const moved = `#${current.slice(from.length)}`;
        if (resolvePointer(moved, root) !== undefined) node["$ref"] = moved;
    }
}

/**
 * Removes the definitions a root `$ref` was expanded from when no other `$ref`
 * names them, so that they are not sent, and counted, twice.
 */
function dropUnusedDefinitions(root: NodeType, followed: string[]): void {
    for (const reference of followed) {
        const match = /^#\/(\$defs|definitions)\/[^/]+$/.exec(reference);
        if (match === null) continue;

        const key = match[1]!;
        const definitions = root[key] as NodeType;
        const target = resolvePointer(reference, root) as NodeType;
        const name = Object.keys(definitions).find(
            (one) => definitions[one] === target,
        )!;
        const { [name]: _, ...others } = definitions;
        root[key] = others;
        const references = listReferrers(root).map((one) =>
            String(one["$ref"]),
        );
        const lost = references.filter(
            (one) => resolvePointer(one, root) === undefined,
        );
        root[key] = definitions;
        const isNamed =
            references.includes(`#${String(target["$anchor"])}`) ||
            lost.some((one) => resolvePointer(one, root) !== undefined);
        if (isNamed) continue;

        if (Object.keys(others).length === 0) delete root[key];
        else root[key] = others;
    }
}

/** Every schema object that has a `$ref`. */
function listReferrers(root: unknown): NodeType[] {
    const referrers: NodeType[] = [];
    const pending: unknown[] = [root];
    for (const value of pending) {
        if (typeof value !== "object" || value === null) continue;

        const node = value as NodeType;
        if (typeof node["$ref"] === "string") referrers.push(node);
        for (const child of Object.values(value)) pending.push(child);
    }

    return referrers;
}

/**
 * Says whether a local reference leads back to itself. Each reference is read
 * once however many are asked about, so a long chain of definitions stays
 * fast.
 */
function findRecursiveReferences(
    root: NodeType,
): (reference: string) => boolean {
    const answers = new Map<string, boolean>();

    return (reference) => {
        if (!answers.has(reference)) groupReferences(reference, root, answers);

        return answers.get(reference)!;
    };
}

/** Rewrites one schema object, and those inside it, for the provider. */
function convertNode(
    node: NodeType,
    path: string,
    depth: number,
    level: number,
    context: ContextType,
): void {
    if (depth > depthLimit) {
        for (const key of Object.keys(node)) delete node[key];
        warn(context, path, "nesting", "dropped", "Nested too deeply.");
        return;
    }

    delete node["$schema"];
    const isOwnNullable = node["nullable"] === true;
    delete node["nullable"];
    // Read before the merge, which loses the keywords that disagree.
    const names = readCombinedNames(node, context);
    inlinePropertyReference(node, path, context);
    mergeReferenceWithProperties(node, context);
    const conflicts = mergeAllOf(node, path, context);
    // A merged `allOf` may bring a `nullable` of its own.
    const nullable = isOwnNullable || node["nullable"] === true;
    delete node["nullable"];
    rewriteKeywords(node, path, context);
    openUnion(node, names, context);
    foldUnion(node, path, context);
    listRequiredNames(node, path, context);
    markUnreadParts(node, names, context);
    const sentences = [
        ...new Set([...conflicts, ...removeKeywords(node, path, context)]),
    ];
    const ownLevel = countLevel(node, level);
    context.counts.depth = Math.max(context.counts.depth, ownLevel);
    convertChildren(node, path, depth, ownLevel, context);
    // Before the object is closed, which hides a schema in a null union.
    warnMissingTypes(node, path, context);
    moveDefinitions(node, path, context);
    closeObject(node, path, context);

    if (sentences.length > 0) {
        const existing = node["description"];
        const text = sentences.join(" ");
        node["description"] =
            typeof existing === "string" ? `${existing} ${text}` : text;
    }

    wrapReference(node, path, context);
    if (nullable) {
        allowNull(node);
        const message = "Rewrote nullable to a null union.";
        warn(context, path, "nullable", "rewritten", message);
    }

    countNode(node, path, context);
}

/**
 * The property names a schema may get from the keywords that combine it with
 * others. Empty where there is nothing to combine.
 */
function readCombinedNames(node: NodeType, context: ContextType): Set<string> {
    const links = ["$ref", "anyOf", "properties"].filter((key) => key in node);
    const isCombined =
        links.length > 1 ||
        "patternProperties" in node ||
        conditionKeys.some((key) => key in node) ||
        "allOf" in node ||
        "oneOf" in node;

    return context.rules.closedObjects && isCombined
        ? readNames(node, context)
        : new Set();
}

/**
 * Copies in the target of a `$ref` that points into a property, where OpenAI
 * would otherwise make both accept the `null` of the optional one.
 */
function inlinePropertyReference(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    if (!context.rules.requireEveryProperty) return;

    let reference = node["$ref"];
    while (isPropertyReference(reference)) {
        const target = context.isRecursive(reference)
            ? undefined
            : copyTarget(reference, context);
        if (target === undefined) {
            const message =
                "This $ref points into a property, so it may accept null too.";
            warn(context, path, "$ref", "warned", message);
            return;
        }

        const { $ref: _, allOf, ...own } = node;
        delete node["$ref"];
        const branches = Array.isArray(allOf) ? (allOf as unknown[]) : [];
        if (branches.length === 0 && Object.keys(own).every(isAnnotation)) {
            Object.assign(node, target, own);
        } else {
            node["allOf"] = [...branches, target];
        }

        warn(
            context,
            path,
            "$ref",
            "rewritten",
            "Copied in the referenced schema.",
        );
        reference = node["$ref"];
    }
}

/**
 * Has a `$ref` beside keywords that bring properties merged like `allOf`:
 * closed one by one, each would forbid the properties of the other.
 */
function mergeReferenceWithProperties(
    node: NodeType,
    context: ContextType,
): void {
    const { $ref: reference, ...beside } = node;
    if (
        context.rules.closedObjects &&
        typeof reference === "string" &&
        isNode(resolvePointer(reference, context.source)) &&
        (isNode(beside["properties"]) ||
            readNames(beside, context).size > 0 ||
            // A union lists nothing: the names of the target are still merged.
            (("anyOf" in beside || "oneOf" in beside) &&
                readBranch(node, context).properties.length > 0))
    ) {
        node["allOf"] ??= [];
    }
}

/**
 * Merges the branches of `allOf` into the schema, and returns the rules of
 * the values that disagreed, to be described.
 */
function mergeAllOf(
    node: NodeType,
    path: string,
    context: ContextType,
): string[] {
    const { allOf } = node;
    if (!Array.isArray(allOf)) return [];

    delete node["allOf"];
    const message = "Merged allOf into the schema.";
    warn(context, path, "allOf", "rewritten", message);
    const only = allOf.length === 1 ? (allOf[0] as unknown) : undefined;
    // One branch beside annotations only is that branch, `$ref` and all,
    // unless the branch has parts of its own to merge first.
    if (isNode(only)) mergeReferenceWithProperties(only, context);
    if (
        isNode(only) &&
        !("allOf" in only) &&
        Object.keys(node).every(isAnnotation) &&
        !mustBeCopied(only["$ref"], context)
    ) {
        const texts = [node["description"], only["description"]];
        Object.assign(node, only, { ...node });
        if (texts.every((text) => typeof text === "string")) {
            node["description"] = [...new Set(texts)].join(" ");
        }

        // A recursive `$ref` into a property stays, with a warning.
        inlinePropertyReference(node, path, context);
        return [];
    }

    const sentences: string[] = [];
    const branches: NodeType[] = [];
    const own = { ...node };
    if (typeof own["$ref"] === "string") {
        delete node["$ref"];
        allOf.unshift({ $ref: own["$ref"] });
    }

    for (const branch of allOf) {
        const seen = new Set<string>();
        if (
            !collectBranches(branch, path, seen, branches, sentences, context)
        ) {
            context.partial.add(node);
        }
    }

    foldSecondUnions(node, branches, path, context);
    const nulls = takeNullable(node, branches);
    // Each keyword that disagreed, and whether a sentence describes it.
    const conflicts = new Map<string, boolean>();
    for (const branch of branches) {
        for (const [key, value] of Object.entries(branch)) {
            mergeKeyword(node, key, value, conflicts, sentences);
        }
    }

    settleConstant(node, conflicts, sentences);
    if (conflicts.size > 0 && canStayApart(allOf, context)) {
        for (const key of Object.keys(node)) delete node[key];
        Object.assign(node, own, { allOf });
        context.warnings.pop();
        return [];
    }
    if (nulls === "kept") node["nullable"] = true;
    if (nulls === "dropped") {
        const message = "Not every allOf branch accepts null.";
        warn(context, path, "nullable", "dropped", message);
    }

    for (const [key, isDescribed] of conflicts) {
        const removed = isDescribed ? "described" : "dropped";
        const action = key in node ? "warned" : removed;
        const disagreement = `The allOf branches disagree on ${key}.`;
        warn(context, path, key, action, disagreement);
    }

    return sentences;
}

/** Writes `oneOf`, `const` and tuples the way the provider reads them. */
function rewriteKeywords(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    const { rules } = context;
    if (Array.isArray(node["oneOf"]) && node["anyOf"] === undefined) {
        node["anyOf"] = node["oneOf"];
        delete node["oneOf"];
        warn(context, path, "oneOf", "rewritten", "Rewrote oneOf to anyOf.");
    }
    if (rules.constAsEnum && "const" in node && !("enum" in node)) {
        node["enum"] = [node["const"]];
        delete node["const"];
        warn(context, path, "const", "rewritten", "Rewrote const to enum.");
    }

    rewriteTuple(node, path, context);
}

/**
 * Keeps the branches of an `anyOf` from forbidding a name that a keyword beside
 * it adds and that is lost. A union of objects gets a list of `properties`, so
 * that it is folded into an object that stays open. In any other union the
 * branches stay open.
 */
function openUnion(
    node: NodeType,
    names: Set<string>,
    context: ContextType,
): void {
    const { anyOf, properties, type } = node;
    if (!Array.isArray(anyOf) || isNode(properties)) return;
    if (!losesNames(node, names, context)) return;

    const isObjects =
        type === "object" ||
        anyOf.every(
            (branch) => readBranch(branch, context).properties.length > 0,
        );
    if (isObjects) node["properties"] = {};
    else for (const branch of anyOf.filter(isNode)) context.partial.add(branch);
}

/**
 * Replaces an `anyOf` beside `properties` in a closed object. The properties
 * of its branches are listed beside the others, as optional ones unless every
 * branch requires them, so that the closed object does not forbid them. What
 * the branches say of an object that is listed already is merged into it.
 */
function foldUnion(node: NodeType, path: string, context: ContextType): void {
    const { anyOf, properties, required } = node;
    if (
        !context.rules.closedObjects ||
        !Array.isArray(anyOf) ||
        !isNode(properties)
    ) {
        return;
    }

    const branches = anyOf.map((branch) => readBranch(branch, context));
    // Recursive unions would otherwise copy each other without end.
    context.inlined += branches.reduce((sum, one) => sum + one.followed, 0);
    if (branches.some((one) => one.isPartial)) context.partial.add(node);
    const listed = new Map(Object.entries(properties));
    const found = new Map<string, Map<string, unknown>>();
    for (const [name, schema] of branches.flatMap((one) => one.properties)) {
        const schemas = found.get(name) ?? new Map<string, unknown>();
        found.set(name, schemas.set(JSON.stringify(schema), schema));
    }

    const asked = new Set(Array.isArray(required) ? required : []);
    for (const [name, schemas] of found) {
        // A branch without the name takes any value of a property listed
        // already, so what the others require inside it does not always hold.
        const isOptional =
            listed.has(name) &&
            !branches.every((one) =>
                one.properties.some(([other]) => other === name),
            );
        const distinct = [...schemas.keys()].map(
            (text) =>
                JSON.parse(text, (key, value: unknown) =>
                    isOptional && key === "required" && Array.isArray(value)
                        ? undefined
                        : value,
                ) as unknown,
        );
        const union = distinct.length === 1 ? distinct[0] : { anyOf: distinct };
        if (!listed.has(name)) listed.set(name, union);
        // Limits of a plain value may be lost, but not the parts of an object.
        else if (distinct.some(hasInnerSchema)) {
            listed.set(name, combineSchemas(listed.get(name), union));
        }
    }
    for (const name of listed.keys()) {
        const isAsked = branches.every((one) => one.required.has(name));
        if (branches.length > 0 && isAsked) asked.add(name);
    }

    delete node["anyOf"];
    if (found.size > 0) node["properties"] = Object.fromEntries(listed);
    if (asked.size > 0) node["required"] = [...asked];
    warn(
        context,
        path,
        "anyOf",
        "dropped",
        "anyOf cannot sit beside properties.",
    );
}

/**
 * Lists the names a closed object requires and does not list, which it would
 * otherwise forbid. They come from a record with named keys, such as
 * `z.record(z.enum(["a", "b"]), z.number())`, whose keys all take the schema of
 * the extra properties. Without that schema the names are no longer required.
 */
function listRequiredNames(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    const { required, propertyNames, additionalProperties: extra } = node;
    const isOpen = ["$ref", "anyOf", "oneOf", "allOf"].some((k) => k in node);
    // A branch of a kept `allOf` lists only part of the object's properties.
    const isPart = /\/allOf\/\d+$/.test(path);
    if (!context.rules.closedObjects || isOpen || isPart) return;

    const listed = isNode(node["properties"]) ? node["properties"] : {};
    const asked = Array.isArray(required) ? (required as unknown[]) : [];
    const named = isNode(propertyNames) ? propertyNames["enum"] : undefined;
    const keys = isNode(extra) && Array.isArray(named) ? named : [];
    const missing = [...new Set([...asked, ...(keys as unknown[])])]
        .map(String)
        .filter((name) => !Object.hasOwn(listed, name));
    if (missing.length === 0) return;

    if (isNode(extra)) {
        node["properties"] = Object.fromEntries([
            ...Object.entries(listed),
            ...missing.map((name) => [name, structuredClone(extra)]),
        ]);
        if (keys.length > 0) {
            delete node["additionalProperties"];
            delete node["propertyNames"];
        }

        const message = "Listed the named keys of the record as properties.";
        warn(context, path, "properties", "rewritten", message);
        return;
    }

    node["required"] = asked.filter((name) => !missing.includes(String(name)));
    const message = `Not listed in properties: ${missing.join(", ")}.`;
    warn(context, path, "required", "dropped", message);
}

/**
 * Marks an object whose properties are not all known: a `$ref` that is removed
 * or a keyword that is lost may bring some that nothing else lists.
 */
function markUnreadParts(
    node: NodeType,
    names: Set<string>,
    context: ContextType,
): void {
    if (!context.rules.closedObjects) return;

    const { $ref: reference } = node;
    const isUnread =
        (reference !== undefined &&
            whyReferenceRemoved(reference, context) !== undefined) ||
        losesNames(node, names, context);
    if (isUnread) context.partial.add(node);
}

/** Removes what the provider cannot read and returns the rules to describe. */
function removeKeywords(
    node: NodeType,
    path: string,
    context: ContextType,
): string[] {
    const sentences: string[] = [];
    for (const [key, value] of Object.entries(node)) {
        const reason = whyRemoved(node, key, context);
        if (reason === undefined) {
            if (key === "$ref") warnIfRecursive(value, path, context);
            continue;
        }

        delete node[key];
        const sentence = describeRule(key, value);
        if (sentence !== undefined) sentences.push(sentence);
        const action = sentence === undefined ? "dropped" : "described";
        warn(context, path, key, action, reason);
        // Without the patterns, `false` would forbid every name they allow.
        if (
            key === "patternProperties" &&
            node["additionalProperties"] === false
        ) {
            delete node["additionalProperties"];
            const message =
                "Removed, as it would forbid the names the patterns allow.";
            warn(context, path, "additionalProperties", "dropped", message);
        }
    }

    return sentences;
}

/** The levels of nesting with this schema: plain values are not a level. */
function countLevel(node: NodeType, level: number): number {
    const isLevel =
        ["object", "array"].some((type) =>
            [node["type"]].flat().includes(type),
        ) ||
        "properties" in node ||
        "items" in node ||
        "prefixItems" in node;

    return isLevel ? level + 1 : level;
}

/** Whether a `$ref` points into a property. */
function isPropertyReference(reference: unknown): reference is string {
    return typeof reference === "string" && reference.includes("/properties/");
}

/** A copy of the schema a local `$ref` names, while the limit allows one. */
function copyTarget(
    reference: string,
    context: ContextType,
): NodeType | undefined {
    if (reference !== "#" && !reference.startsWith("#/")) return undefined;
    const target = resolvePointer(reference, context.source);
    if (!isNode(target) || context.inlined >= inlineLimit) return undefined;
    context.inlined += 1;

    return JSON.parse(JSON.stringify(target)) as NodeType;
}

/** Whether a `$ref` into a property can be, and has to be, copied in. */
function mustBeCopied(reference: unknown, context: ContextType): boolean {
    return (
        context.rules.requireEveryProperty === true &&
        isPropertyReference(reference) &&
        !context.isRecursive(reference)
    );
}

/**
 * Adds a branch to the list, its `$ref` and its own `allOf` opened up. Returns
 * whether every one of them could be copied in.
 */
function collectBranches(
    branch: unknown,
    path: string,
    seen: Set<string>,
    branches: NodeType[],
    sentences: string[],
    context: ContextType,
): boolean {
    if (!isNode(branch)) return true;

    let isWhole = true;
    const { $ref: reference, allOf, ...own } = branch;
    if (typeof reference === "string" && !seen.has(reference)) {
        const target = copyTarget(reference, context);
        if (target === undefined) {
            isWhole = false;
            sentences.push(`Must also match ${reference}.`);
            const message = "This $ref in allOf could not be copied in.";
            warn(context, path, "$ref", "described", message);
        } else {
            const inner = new Set(seen).add(reference);
            isWhole = collectBranches(
                target,
                path,
                inner,
                branches,
                sentences,
                context,
            );
        }
    }

    for (const inner of Array.isArray(allOf) ? allOf : []) {
        if (!collectBranches(inner, path, seen, branches, sentences, context)) {
            isWhole = false;
        }
    }

    branches.push(own);

    return isWhole;
}

/**
 * Lists the properties of two or more object unions of an `allOf` in a closed
 * object, where only one `anyOf` could stay and would forbid the others.
 */
function foldSecondUnions(
    node: NodeType,
    branches: NodeType[],
    path: string,
    context: ContextType,
): void {
    if (!context.rules.closedObjects) return;

    const unions = [node, ...branches].filter((one) => {
        const union = one["anyOf"] ?? one["oneOf"];

        return (
            Array.isArray(union) &&
            union.some(
                (branch) => readBranch(branch, context).properties.length > 0,
            )
        );
    });
    if (unions.length < 2) return;

    for (const one of unions) {
        one["anyOf"] ??= one["oneOf"];
        delete one["oneOf"];
        one["properties"] ??= {};
        foldUnion(one, path, context);
    }
}

/**
 * Takes `nullable` out of the branches. It is kept when every schema that
 * gives a type accepts `null`.
 */
function takeNullable(
    node: NodeType,
    branches: NodeType[],
): "kept" | "dropped" | undefined {
    if (!branches.some((branch) => branch["nullable"] === true)) {
        return undefined;
    }

    const typed = [node, ...branches].filter((one) => "type" in one);
    const isKept =
        typed.length > 0 &&
        typed.every(
            (one) =>
                one["nullable"] === true ||
                [one["type"]].flat().includes("null"),
        );
    for (const branch of branches) delete branch["nullable"];

    return isKept ? "kept" : "dropped";
}

/** Adds one keyword of a branch to the merged schema. */
function mergeKeyword(
    node: NodeType,
    key: string,
    value: unknown,
    conflicts: Map<string, boolean>,
    sentences: string[],
): void {
    const current = node[key];
    const isLeftOut = conflicts.has(key) && current === undefined;
    if (current === undefined && !isLeftOut) {
        node[key] = value;
        return;
    }
    if (JSON.stringify(current) === JSON.stringify(value)) return;

    const combined = isLeftOut ? undefined : combineValues(key, current, value);
    if (combined !== undefined) {
        node[key] = combined;
        return;
    }

    let isDescribed = conflicts.get(key) === true;
    // A second list of choices cannot be added: the first one stays.
    if (key !== "anyOf" && key !== "oneOf") {
        // A value left out before is described already: only the new one is.
        for (const one of isLeftOut ? [value] : [current, value]) {
            const sentence = describeRule(key, one);
            if (sentence === undefined) continue;
            sentences.push(sentence);
            isDescribed = true;
        }

        delete node[key];
    }

    conflicts.set(key, isDescribed);
}

/** Keeps `const` alone when `enum` allows it, and neither when it does not. */
function settleConstant(
    node: NodeType,
    conflicts: Map<string, boolean>,
    sentences: string[],
): void {
    const { enum: values } = node;
    if (!("const" in node) || !Array.isArray(values)) return;

    const constant = JSON.stringify(node["const"]);
    delete node["enum"];
    if (values.some((one) => JSON.stringify(one) === constant)) return;

    delete node["const"];
    conflicts.set("enum", true);
    sentences.push(`Must be ${constant} and one of ${JSON.stringify(values)}.`);
}

/** Whether the provider accepts these branches as they are. */
function canStayApart(branches: unknown[], context: ContextType): boolean {
    if (!context.rules.keywords!.includes("allOf")) return false;

    const nested = ["$ref", "anyOf", "allOf", "properties"];
    const nodes = branches.filter(isNode);
    const types = new Set(nodes.map((branch) => branch["type"]));
    types.delete(undefined);

    return (
        nodes.length === branches.length &&
        types.size <= 1 &&
        nodes.every((branch) => nested.every((key) => !(key in branch)))
    );
}

/** One value that keeps both, or `undefined` when they disagree. */
function combineValues(key: string, current: unknown, value: unknown): unknown {
    if (lowerBoundKeys.has(key) || upperBoundKeys.has(key)) {
        if (typeof current !== "number" || typeof value !== "number") return;
        const pick = lowerBoundKeys.has(key) ? Math.max : Math.min;
        return pick(current, value);
    }
    if (key === "required") {
        return [...new Set([current, value].flat())];
    }
    if (key === "type") return combineTypes(current, value);
    if (key === "enum") {
        if (!Array.isArray(current) || !Array.isArray(value)) return;
        const texts = new Set(value.map((one) => JSON.stringify(one)));
        const shared = current.filter((one) => texts.has(JSON.stringify(one)));
        return shared.length > 0 ? shared : undefined;
    }
    if (key === "description") return `${String(current)} ${String(value)}`;
    if (isAnnotation(key) && !namedSchemaKeys.has(key)) return current;
    if (key === "uniqueItems") return current === true || value === true;
    if (namedSchemaKeys.has(key)) {
        if (!isNode(current) || !isNode(value)) return;
        const named = new Map(Object.entries(current));
        for (const [name, schema] of Object.entries(value)) {
            named.set(
                name,
                named.has(name)
                    ? combineSchemas(named.get(name), schema)
                    : schema,
            );
        }

        return Object.fromEntries(named);
    }
    if (key === "items" || key === "additionalProperties") {
        return Array.isArray(current) || Array.isArray(value)
            ? undefined
            : combineSchemas(current, value);
    }

    return undefined;
}

/** Whether a schema holds others, which a closed object has to list. */
function hasInnerSchema(schema: unknown): boolean {
    const keys = [
        "properties",
        "items",
        "prefixItems",
        "additionalProperties",
        "$ref",
        "allOf",
        "anyOf",
        "oneOf",
    ];

    return isNode(schema) && keys.some((key) => key in schema);
}

/** A schema that asks for both, left to be merged when it is converted. */
function combineSchemas(current: unknown, value: unknown): unknown {
    if (current === false || value === false) return false;
    if (!isNode(value)) return current;
    if (!isNode(current)) return value;

    return JSON.stringify(current) === JSON.stringify(value)
        ? current
        : { allOf: [current, value] };
}

/** The types both allow, where `integer` is a `number`. */
function combineTypes(current: unknown, value: unknown): unknown {
    const first = [current].flat();
    const second = [value].flat();
    const shared = new Set(
        [...first, ...second].filter((type) =>
            [first, second].every(
                (types) =>
                    types.includes(type) ||
                    (type === "integer" && types.includes("number")),
            ),
        ),
    );
    if (shared.size === 0) return undefined;

    return shared.size === 1 ? [...shared][0] : [...shared];
}

/** Whether a keyword limits no value. */
function isAnnotation(key: string): boolean {
    return annotationKeys.has(key);
}

/** Writes a tuple as `prefixItems`, or as one schema for all its items. */
function rewriteTuple(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    const keyword = Array.isArray(node["items"]) ? "items" : "prefixItems";
    const positions = node[keyword];
    if (!Array.isArray(positions)) return;

    const keepsTuples = context.rules.keywords!.includes("prefixItems");
    if (keyword === "prefixItems" && keepsTuples) return;

    const restKey = keyword === "items" ? "additionalItems" : "items";
    const rest = node[restKey];
    delete node[keyword];
    delete node[restKey];
    if (keepsTuples) {
        node["prefixItems"] = positions;
        if (rest !== undefined) node["items"] = rest;
        const message = "Rewrote the list in items to prefixItems.";
        warn(context, path, "items", "rewritten", message);
        return;
    }

    const schemas = isNode(rest) ? [...positions, rest] : positions;
    const distinct = [
        ...new Set(schemas.map((one) => JSON.stringify(one))),
    ].map((text) => JSON.parse(text) as unknown);
    // An empty tuple has no item schema: an `anyOf` may not be empty.
    if (distinct.length === 1) node["items"] = distinct[0];
    else if (distinct.length > 1) node["items"] = { anyOf: distinct };
    else if (rest === false) node["maxItems"] = 0;
    if (distinct.length > 1) {
        const order = `The first ${positions.length} items follow the listed schemas in order.`;
        node["description"] =
            typeof node["description"] === "string"
                ? `${node["description"]} ${order}`
                : order;
    }

    const message = "Rewrote the tuple to one schema for all its items.";
    warn(context, path, keyword, "rewritten", message);
}

/**
 * The properties one union branch can hold, and those it requires, its `$ref`,
 * `allOf` and inner unions followed.
 */
function readBranch(
    branch: unknown,
    context: ContextType,
): {
    properties: [string, unknown][];
    required: Set<unknown>;
    /** References followed. */
    followed: number;
    /** Whether a `$ref` could not be followed. */
    isPartial: boolean;
} {
    const properties: [string, unknown][] = [];
    const required = new Set<unknown>();
    const seen = new Set<string>();
    const pending: [unknown, boolean][] = [[branch, true]];
    let isPartial = false;
    for (const [schema, isAlwaysMet] of pending) {
        if (!isNode(schema)) continue;

        const { $ref: reference, allOf, anyOf, oneOf } = schema;
        if (typeof reference === "string" && !seen.has(reference)) {
            const target =
                context.inlined + seen.size < inlineLimit
                    ? resolvePointer(reference, context.source)
                    : undefined;
            if (target === undefined) isPartial = true;
            else {
                seen.add(reference);
                pending.push([target, isAlwaysMet]);
            }
        }

        for (const one of [allOf].flat()) pending.push([one, isAlwaysMet]);
        for (const one of [anyOf, oneOf].flat()) pending.push([one, false]);
        if (isNode(schema["properties"])) {
            properties.push(...Object.entries(schema["properties"]));
        }
        if (isAlwaysMet && Array.isArray(schema["required"])) {
            for (const name of schema["required"]) required.add(name);
        }
    }

    return { properties, required, followed: seen.size, isPartial };
}

/**
 * The property names and name patterns a schema speaks of for its own object,
 * through every keyword that applies to the same object, `$ref` included. A
 * name starts with `:` and a pattern with `/`. The names that only `required`
 * gives are read below the schema itself, whose own are listed or reported.
 */
function readNames(schema: unknown, context: ContextType): Set<string> {
    const names = new Set<string>();
    const seen = new Set<string>();
    const pending: unknown[] = [schema];
    for (const one of pending) {
        if (!isNode(one)) continue;

        const { properties, patternProperties, required } = one;
        for (const name of Object.keys(isNode(properties) ? properties : {})) {
            names.add(`:${name}`);
        }

        const patterns = isNode(patternProperties) ? patternProperties : {};
        for (const pattern of Object.keys(patterns)) names.add(`/${pattern}`);
        if (one !== schema && Array.isArray(required)) {
            for (const name of required) names.add(`:${String(name)}`);
        }

        const { $ref: reference, allOf, anyOf, oneOf } = one;
        if (
            typeof reference === "string" &&
            !seen.has(reference) &&
            seen.size < inlineLimit
        ) {
            seen.add(reference);
            pending.push(resolvePointer(reference, context.source));
        }

        const parts = [allOf, anyOf, oneOf];
        for (const key of conditionKeys) {
            const value = one[key];
            const isKeyed = key.startsWith("depend") && isNode(value);
            parts.push(isKeyed ? Object.values(value) : value);
        }
        for (const part of parts) {
            for (const inner of [part].flat()) pending.push(inner);
        }
    }

    return names;
}

/**
 * Whether the conversion loses one of the names: only `properties`, a pattern
 * the provider reads, `anyOf` and `$ref` carry names into the result.
 */
function losesNames(
    node: NodeType,
    names: Set<string>,
    context: ContextType,
): boolean {
    if (names.size === 0) return false;

    const { properties, patternProperties, anyOf, $ref } = node;
    const keepsPatterns = context.rules.keywords!.includes("patternProperties");
    const kept = readNames(
        {
            properties,
            patternProperties: keepsPatterns ? patternProperties : undefined,
            anyOf,
            $ref,
        },
        context,
    );

    return [...names].some((name) => !kept.has(name));
}

/** Says why the provider cannot read one keyword, or `undefined` if it can. */
function whyRemoved(
    node: NodeType,
    key: string,
    context: ContextType,
): string | undefined {
    const { rules } = context;
    const value = node[key];
    const unsupported = `The provider does not support ${key}.`;
    if (key === "definitions" && rules.definitionsAsDefs) return undefined;
    if (!rules.keywords!.includes(key)) return unsupported;

    if (
        key === "format" &&
        rules.formats?.includes(value as string) === false
    ) {
        return `The provider does not support this format.`;
    }
    if (
        key === "pattern" &&
        rules.plainPatterns &&
        typeof value === "string" &&
        /\\[1-9bBk]|\(\?<?[=!]/.test(value.replaceAll("\\\\", ""))
    ) {
        return "The provider rejects backreferences, lookaround and word boundaries.";
    }
    if (
        key === "minItems" &&
        rules.minItemsValues?.includes(value as number) === false
    ) {
        return "The provider accepts a minItems of 0 or 1 only.";
    }
    if (
        (key === "enum" || key === "const") &&
        rules.primitiveValuesOnly &&
        [value].flat().some((one) => typeof one === "object" && one !== null)
    ) {
        return "The provider accepts no object or array here.";
    }
    if (key === "$ref") return whyReferenceRemoved(value, context);

    return rules.anyOfStandsAlone || rules.requireEveryProperty
        ? whyUnionConflicts(node, key, context)
        : undefined;
}

/** Reports a recursive `$ref` kept for a provider that may reject it. */
function warnIfRecursive(
    reference: unknown,
    path: string,
    context: ContextType,
): void {
    if (
        context.rules.recursion === "warned" &&
        context.isRecursive(reference as string)
    ) {
        const message =
            "This $ref is recursive: keep the property out of required, or the provider may reject it.";
        warn(context, path, "$ref", "warned", message);
    }
}

/** The sentence that keeps the rule of a removed keyword, if it has one. */
function describeRule(key: string, value: unknown): string | undefined {
    // OpenAPI 3.0 writes these as a flag beside `minimum` and `maximum`.
    if (key.startsWith("exclusive") && typeof value === "boolean") {
        return undefined;
    }

    // Zod writes the safe integer limits on every integer: no rule is lost.
    const isSafeLimit =
        typeof value === "number" &&
        Math.abs(value) === Number.MAX_SAFE_INTEGER;
    if (isSafeLimit || value === false || !Object.hasOwn(ruleSentences, key)) {
        return undefined;
    }

    return ruleSentences[key]!.replace("{}", () =>
        typeof value === "string" && key !== "default"
            ? value
            : JSON.stringify(value),
    );
}

/** Says why a `$ref` cannot be sent. */
function whyReferenceRemoved(
    reference: unknown,
    context: ContextType,
): string | undefined {
    if (
        typeof reference !== "string" ||
        (reference !== "#" && !reference.startsWith("#/"))
    ) {
        return "The $ref does not point inside this schema.";
    }

    return context.rules.recursion === "removed" &&
        context.isRecursive(reference)
        ? "The provider does not support a recursive $ref."
        : undefined;
}

/**
 * Says why a keyword beside `anyOf` cannot stay. Anthropic takes none. OpenAI
 * would close an object whose properties are all in the branches, and so
 * forbid them.
 */
function whyUnionConflicts(
    node: NodeType,
    key: string,
    context: ContextType,
): string | undefined {
    const branches = node["anyOf"];
    if (
        !Array.isArray(branches) ||
        isNode(node["properties"]) ||
        key === "anyOf" ||
        annotationKeys.has(key)
    ) {
        return undefined;
    }

    const isClashing =
        context.rules.anyOfStandsAlone ||
        (["type", "required", "additionalProperties"].includes(key) &&
            branches.some(
                (branch) => readBranch(branch, context).properties.length > 0,
            ));

    return isClashing ? `${key} cannot sit beside anyOf.` : undefined;
}

/** Converts every schema held by this one. */
function convertChildren(
    node: NodeType,
    path: string,
    depth: number,
    level: number,
    context: ContextType,
): void {
    for (const [segment, child] of listChildren(node)) {
        convertNode(child, `${path}/${segment}`, depth + 1, level, context);
    }
}

/** The schemas a schema holds, each with its path from it. */
function listChildren(node: NodeType): [string, NodeType][] {
    return Object.entries(node).flatMap(([key, value]) => {
        let children: [string, unknown][] = [];
        if (namedSchemaKeys.has(key) && isNode(value)) {
            children = Object.entries(value).map(([name, child]) => [
                `${key}/${escapeSegment(name)}`,
                child,
            ]);
        } else if (["anyOf", "allOf", "prefixItems"].includes(key)) {
            children = [value]
                .flat()
                .map((child, index) => [`${key}/${index}`, child]);
        } else if (key === "items" || key === "additionalProperties") {
            children = [[key, value]];
        }

        return children.filter((entry): entry is [string, NodeType] =>
            isNode(entry[1]),
        );
    });
}

/**
 * Warns of a property or `items` that does not say which values it takes,
 * such as `{}`, where the provider may ask for a type.
 */
function warnMissingTypes(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    if (!context.rules.requireTypes) return;

    const says = ["type", "$ref", "anyOf", "enum", "const"];
    const { properties } = node;
    // A property written as `true` says nothing either.
    const open: [string, NodeType][] = Object.entries(
        isNode(properties) ? properties : {},
    )
        .filter(([, schema]) => schema === true)
        .map(([name]) => [`properties/${escapeSegment(name)}`, {}]);
    for (const [segment, child] of [...listChildren(node), ...open]) {
        const isChecked =
            segment === "items" || segment.startsWith("properties/");
        if (!isChecked || says.some((key) => key in child)) continue;

        const message = "The provider may reject a schema without a type.";
        warn(context, `${path}/${segment}`, "type", "warned", message);
    }
}

/** Moves `definitions` into `$defs` and points the references there. */
function moveDefinitions(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    if (!context.rules.definitionsAsDefs) return;

    const reference = node["$ref"];
    if (typeof reference === "string") {
        node["$ref"] = reference.replace("#/definitions/", "#/$defs/");
    }

    const { definitions } = node;
    if (!isNode(definitions)) return;

    node["$defs"] = { ...definitions, ...(node["$defs"] as object) };
    delete node["definitions"];
    const message = "Moved definitions into $defs.";
    warn(context, path, "definitions", "rewritten", message);
}

/** Forbids extra properties, and lists every property where that is needed. */
function closeObject(node: NodeType, path: string, context: ContextType): void {
    const { rules } = context;
    const says = ["type", "$ref", "anyOf", "allOf", "enum", "const"];
    if (
        path === "" &&
        rules.closedObjects &&
        !says.some((key) => key in node)
    ) {
        node["type"] = "object";
        warn(
            context,
            path,
            "type",
            "rewritten",
            "Set the root type to object.",
        );
    }
    // A branch of a kept `allOf` lists only part of the object's properties.
    if (/\/allOf\/\d+$/.test(path)) return;

    const isObject =
        [node["type"]].flat().includes("object") ||
        isNode(node["properties"]) ||
        "additionalProperties" in node;
    if (!rules.closedObjects || !isObject || "$ref" in node) return;
    if (context.partial.has(node)) {
        const message =
            "Left open, as not all of its properties are known: the provider may reject it.";
        warn(context, path, "additionalProperties", "warned", message);
        return;
    }

    const extra = node["additionalProperties"];
    if (extra !== false) {
        node["additionalProperties"] = false;
        const isSchema = isNode(extra);
        const message = isSchema
            ? "Removed the schema of extra properties: only listed ones are allowed."
            : "Set additionalProperties to false.";
        const action = isSchema ? "dropped" : "rewritten";
        warn(context, path, "additionalProperties", action, message);
    }
    if (!rules.requireEveryProperty) return;

    if (!("type" in node || "anyOf" in node)) node["type"] = "object";
    if (!("properties" in node || "anyOf" in node)) {
        node["properties"] = {};
        node["required"] = [];
        const message = "Added an empty list of properties.";
        warn(context, path, "properties", "rewritten", message);
    }

    const { properties } = node;
    if (!isNode(properties)) return;

    const names = Object.keys(properties);
    const required = new Set(
        Array.isArray(node["required"]) ? node["required"] : [],
    );
    for (const name of names) {
        const property = properties[name];
        if (required.has(name) || !isNode(property)) continue;

        allowNull(property);
        const message = "Optional, so it is required and accepts null.";
        const propertyPath = `${path}/properties/${escapeSegment(name)}`;
        warn(context, propertyPath, "type", "rewritten", message);
    }

    node["required"] = names;
}

/** Moves a `$ref` that has neighbours into an `anyOf` of its own. */
function wrapReference(
    node: NodeType,
    path: string,
    context: ContextType,
): void {
    const { rules } = context;
    if (
        !rules.refStandsAlone ||
        (path === "" && rules.objectRoot) ||
        !("$ref" in node) ||
        "anyOf" in node ||
        Object.keys(node).every((key) => key.startsWith("$"))
    ) {
        return;
    }

    node["anyOf"] = [{ $ref: node["$ref"] }];
    delete node["$ref"];
}

/** Makes a schema accept null. */
function allowNull(node: NodeType): void {
    const limits = Object.keys(node).filter((key) => !annotationKeys.has(key));
    if (limits.length === 0) return;

    if (
        "$ref" in node ||
        "allOf" in node ||
        !["type", "enum", "const", "anyOf"].some((key) => key in node)
    ) {
        const branch = Object.fromEntries(
            limits.map((key) => [key, node[key]]),
        );
        for (const key of limits) delete node[key];
        node["anyOf"] = [branch, { type: "null" }];
        return;
    }

    const types = [node["type"]].flat();
    if (node["type"] !== undefined && !types.includes("null")) {
        node["type"] = [...types, "null"];
    }
    if ("const" in node && node["const"] !== null) {
        node["enum"] = [node["const"], null];
        delete node["const"];
    }

    const { enum: values, anyOf } = node;
    if (Array.isArray(values) && !values.includes(null)) values.push(null);
    if (
        Array.isArray(anyOf) &&
        !anyOf.some(
            (branch) =>
                isNode(branch) && [branch["type"]].flat().includes("null"),
        )
    ) {
        anyOf.push({ type: "null" });
    }
}

/** Adds one schema to the totals the limits are checked against. */
function countNode(node: NodeType, path: string, context: ContextType): void {
    const { counts, rules } = context;
    if (Array.isArray(node["enum"])) counts.enumValues += node["enum"].length;
    if (rules.requireItems && [node["type"]].flat().includes("array")) {
        if (!isNode(node["items"])) {
            const message = "The provider may reject an array without items.";
            warn(context, path, "items", "warned", message);
        }
    }

    const { properties } = node;
    if (!isNode(properties)) return;

    const required = new Set(
        Array.isArray(node["required"]) ? node["required"] : [],
    );
    for (const [name, property] of Object.entries(properties)) {
        counts.properties += 1;
        if (!required.has(name)) counts.optional += 1;
        if (
            isNode(property) &&
            (Array.isArray(property["anyOf"]) ||
                Array.isArray(property["type"]))
        ) {
            counts.unions += 1;
        }
    }
}

/** Records one change at a keyword. */
function warn(
    context: ContextType,
    path: string,
    keyword: string,
    action: ToolSchemaWarningType["action"],
    message: string,
): void {
    context.warnings.push({
        path: `${path}/${keyword}`,
        keyword,
        action,
        message,
    });
}

/**
 * Makes every local `$ref` of the converted schema point at a schema. The
 * conversion moves, renames and removes schemas, so a target that is gone is
 * copied from the source schema. Returns whether anything changed.
 */
function settleReferences(
    node: NodeType,
    path: string,
    depth: number,
    level: number,
    root: NodeType,
    context: ContextType,
): boolean {
    let isChanged = false;
    while (
        isBroken(node["$ref"], root) &&
        restoreTarget(node, path, depth, level, context)
    ) {
        isChanged = true;
    }

    const ownLevel = countLevel(node, level);
    for (const [segment, child] of listChildren(node)) {
        const at = `${path}/${segment}`;
        if (settleReferences(child, at, depth + 1, ownLevel, root, context)) {
            isChanged = true;
        }
    }

    return isChanged;
}

/** Whether a local `$ref` names no schema. */
function isBroken(reference: unknown, root: NodeType): boolean {
    return (
        typeof reference === "string" &&
        (reference === "#" || reference.startsWith("#/")) &&
        !isNode(resolvePointer(reference, root))
    );
}

/**
 * Puts the converted target in the place of a broken `$ref`, or removes it.
 * A `$ref` that named no schema to begin with stays, and `false` is returned.
 */
function restoreTarget(
    node: NodeType,
    path: string,
    depth: number,
    level: number,
    context: ContextType,
): boolean {
    let reference = node["$ref"] as string;
    // `definitions` may have been renamed in the reference and not the source.
    if (!isNode(resolvePointer(reference, context.source))) {
        reference = reference.replace("#/$defs/", "#/definitions/");
    }
    if (!isNode(resolvePointer(reference, context.source))) {
        const at = `${path}/$ref`;
        if (!context.warnings.some((warning) => warning.path === at)) {
            warn(context, path, "$ref", "warned", "This $ref names no schema.");
        }

        return false;
    }

    const isRecursive = context.isRecursive(reference);
    const target = isRecursive ? undefined : copyTarget(reference, context);
    const { $ref: _, ...own } = node;
    delete node["$ref"];
    if (target === undefined) {
        const message = isRecursive
            ? "The target of this recursive $ref is gone, so it was removed."
            : "The target of this $ref could not be copied in, so it was removed.";
        warn(context, path, "$ref", "dropped", message);
        return true;
    }

    for (const key of Object.keys(own)) delete node[key];
    Object.assign(
        node,
        Object.keys(own).every(isAnnotation)
            ? { ...target, ...own }
            : { allOf: [target, own] },
    );
    warn(
        context,
        path,
        "$ref",
        "rewritten",
        "Copied in the referenced schema.",
    );
    convertNode(node, path, depth, level, context);

    return true;
}

/** Warns for each provider limit the whole schema passes. */
function checkLimits(context: ContextType): void {
    const { counts, rules } = context;
    const limits = [
        ["nesting", "levels", counts.depth, rules.maximumDepth],
        [
            "properties",
            "properties",
            counts.properties,
            rules.maximumProperties,
        ],
        ["enum", "enum values", counts.enumValues, rules.maximumEnumValues],
        [
            "required",
            "optional properties",
            counts.optional,
            rules.maximumOptional,
        ],
        ["anyOf", "union properties", counts.unions, rules.maximumUnions],
    ] as const;
    for (const [keyword, noun, count, maximum] of limits) {
        if (maximum === undefined || count <= maximum) continue;

        const message = `${count} ${noun}; the provider may reject more than ${maximum}.`;
        context.warnings.push({
            path: "",
            keyword,
            action: "warned",
            message,
        });
    }
}

/** Warns for a root that does not describe the arguments of a tool. */
function checkRoot(
    root: NodeType,
    isAnyRootAllowed: boolean,
    context: ContextType,
): void {
    const isObject =
        root["type"] === "object" &&
        !(context.rules.objectRoot && "anyOf" in root);
    if (isObject || isAnyRootAllowed) return;

    context.warnings.push({
        path: "",
        keyword: "type",
        action: "warned",
        message:
            "The root should be an object without anyOf, or the provider may reject it.",
    });
}

/**
 * Answers for `first` and every reference it reaches that has no answer yet,
 * by Tarjan's strongly connected components: a reference is recursive when it
 * shares a cycle with another or names itself. Walks without recursion, since
 * a chain can be longer than the call stack.
 */
function groupReferences(
    first: string,
    root: NodeType,
    answers: Map<string, boolean>,
): void {
    const order = new Map<string, number>();
    const open: string[] = [];
    const path: StepType[] = [];
    function enter(reference: string): void {
        const low = order.size;
        order.set(reference, low);
        open.push(reference);
        const referrers = listReferrers(resolvePointer(reference, root));
        const inner = referrers.map((node) => String(node["$ref"]));
        const isSelf = inner.includes(reference);
        path.push({ reference, inner, low, isSelf });
    }

    enter(first);
    while (path.length > 0) {
        const step = path.at(-1)!;
        const next = step.inner.pop();
        if (next !== undefined) {
            if (answers.has(next)) continue;

            const seen = order.get(next);
            if (seen === undefined) enter(next);
            else step.low = Math.min(step.low, seen);

            continue;
        }

        path.pop();
        const parent = path.at(-1);
        if (parent !== undefined) parent.low = Math.min(parent.low, step.low);
        if (step.low !== order.get(step.reference)) continue;

        const group = open.splice(open.lastIndexOf(step.reference));
        for (const one of group) {
            answers.set(one, group.length > 1 || step.isSelf);
        }
    }
}
