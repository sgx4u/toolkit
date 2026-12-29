import { rewriteAnchorReferences } from "../utils/anchor-reference.util.js";
import { resolvePointer } from "../utils/json-pointer.util.js";
import { readSchemaText } from "../utils/schema-text.util.js";
import type { RestoreToolArgumentsArgumentsType } from "./restore-tool-arguments.type.js";
import { isNode } from "../utils/node.util.js";
import type { NodeType } from "../utils/node.util.js";

type ApplicableType = {
    /** Schemas the value has to match. */
    all: NodeType[];
    /** Union branches the value may match, one list for each `anyOf`. */
    unions: NodeType[][][];
    /** Every branch of those unions, also the ones the value does not match. */
    branches: unknown[];
    /** Whether a union may sit beside `properties`, as one object for all. */
    isFolded: boolean;
};

/** What is needed to find the schema of one property or item. */
type ChildContextType = {
    /** The child schema one schema names itself. */
    pick: (node: NodeType) => unknown;
    value: unknown;
    root: unknown;
    matches: Map<NodeType, boolean>;
    known: Map<NodeType, unknown>;
    isFolded: boolean;
};

const depthLimit = 500;
// How many schemas may be read: a start, and more for each object and array of
// the arguments. Only a recursive union whose branches cannot be told apart
// comes near it, since its work grows with the cube of the depth.
const startingWork = 3_000_000;
const workPerContainer = 200;
const outOfWork = Symbol("out of work");
// What is left of it in the running call, which is synchronous.
let workLeft = 0;

/**
 * Removes the nulls that a strict OpenAI tool schema made the model send, so
 * the arguments match the original schema.
 *
 * OpenAI strict mode lists every property as required, so the converted schema
 * lets an optional one be `null`. Such a `null` is removed when the original
 * schema does not require the property and does not accept `null` for it: one
 * `allOf` branch or `$ref` target that refuses it is enough. A `null` the
 * schema allows stays, and so does one in a required property or in a property
 * the schema does not list. Strict mode sends every property of the union
 * branch it picked, so a branch that lists other properties than the object
 * holds is left aside, unless the union sits beside `properties` or a second
 * union holds for the same object. A branch that is itself a union is left
 * aside when none of its branches lists what the object holds. So is a branch
 * that gives a property another `type` or fixed value than the object holds,
 * itself or through `$ref`, `allOf`, `anyOf` or `oneOf`. In a union whose
 * branches cannot be told apart, a `null` that one of them allows stays. Each
 * `null` is judged on its own, so two can stay that no single branch allows
 * together.
 *
 * Objects and arrays are followed through `properties`, `patternProperties`,
 * `items`, `prefixItems`, `allOf`, `anyOf`, `oneOf` and local `$ref`, those to
 * an `$anchor` included, to 500 levels. A name that `propertyNames.enum` or
 * `required` gives and `properties` does not is read as a property with the
 * schema of `additionalProperties`, as `toToolSchema` writes a record with
 * named keys.
 *
 * The result is a copy. The arguments come back as they are when the schema
 * cannot be read, and when judging them takes too long: a recursive union whose
 * branches cannot be told apart, with arguments some hundred levels deep.
 * Nothing throws and no input is mutated.
 *
 * @example
 * restoreToolArguments({
 *     schema: {
 *         type: "object",
 *         properties: { city: { type: "string" }, unit: { type: "string" } },
 *         required: ["city"],
 *     },
 *     arguments: { city: "Pune", unit: null },
 * }) // { city: "Pune" }
 * @see {@link toToolSchema} Makes the optional properties nullable.
 * @see {@link readLlmResponse} Reads the tool calls of a reply.
 */
export function restoreToolArguments({
    schema,
    arguments: value,
}: RestoreToolArgumentsArgumentsType): unknown {
    const text = readSchemaText(schema, "input");
    if (text === undefined) return value;
    const root = JSON.parse(text) as unknown;
    rewriteAnchorReferences(root);
    listNamedKeys(root);

    workLeft = startingWork;

    try {
        return restoreValue(value, [root], root, 0);
    } catch (error) {
        if (error !== outOfWork) throw error;

        return value;
    }
}

/**
 * Lists in `properties` the names a schema gives for its extra properties, as
 * the conversion does for a record with named keys.
 */
function listNamedKeys(root: unknown): void {
    const pending = [root];
    for (const value of pending) {
        if (typeof value !== "object" || value === null) continue;

        for (const child of Object.values(value)) pending.push(child);
        const node = value as NodeType;
        const { additionalProperties: extra, propertyNames } = node;
        if (!isNode(extra)) continue;

        const keys = isNode(propertyNames) ? propertyNames["enum"] : undefined;
        const names = [node["required"], keys].flatMap((list) =>
            Array.isArray(list) ? (list as unknown[]) : [],
        );
        if (names.length === 0) continue;

        const listed = isNode(node["properties"]) ? node["properties"] : {};
        node["properties"] = Object.fromEntries([
            ...names.map((name) => [String(name), extra]),
            ...Object.entries(listed),
        ]);
    }
}

/** Copies a value, without the added nulls, under the schemas that describe it. */
function restoreValue(
    value: unknown,
    schemas: unknown[],
    root: unknown,
    depth: number,
): unknown {
    if (typeof value !== "object" || value === null || depth >= depthLimit) {
        return value;
    }

    workLeft += workPerContainer;
    const applicable: ApplicableType = {
        all: [],
        unions: [],
        branches: [],
        isFolded: false,
    };
    collectSchemas(schemas, value, root, applicable);
    const nodes = [...applicable.all, ...applicable.unions.flat(2)];
    const matches = new Map<NodeType, boolean>();
    const { isFolded } = applicable;
    const childrenOf = (pick: (node: NodeType) => unknown): unknown[] => {
        const known = new Map<NodeType, unknown>();
        const context = { pick, value, root, matches, known, isFolded };

        return schemas
            .map((schema) => readChildSchema(schema, context))
            .filter((child) => child !== undefined);
    };
    if (Array.isArray(value)) {
        return value.map((item, index) =>
            restoreValue(
                item,
                childrenOf((node) => readItemSchema(node, index)),
                root,
                depth + 1,
            ),
        );
    }

    const entries: [string, unknown][] = [];
    for (const [name, item] of Object.entries(value)) {
        const declared = childrenOf((node) => {
            const { properties } = node;

            return isNode(properties) && Object.hasOwn(properties, name)
                ? properties[name]
                : undefined;
        });
        const matched = nodes.flatMap((node) =>
            listPatternSchemas(node["patternProperties"], name),
        );
        const isAdded =
            item === null &&
            (declared.length > 0
                ? !isRequired(name, applicable) &&
                  !declared.every((one) => acceptsNull(one, root, new Map()))
                : isFolded &&
                  matched.length === 0 &&
                  isListed(name, applicable.branches, root));
        if (isAdded) continue;

        const under = [...declared, ...matched];
        entries.push([name, restoreValue(item, under, root, depth + 1)]);
    }

    return Object.fromEntries(entries);
}

/** Gathers the schemas and those they refer to or combine, for one value. */
function collectSchemas(
    schemas: unknown[],
    value: object,
    root: unknown,
    applicable: ApplicableType,
): void {
    // Each schema is looked at once: unions that refer to each other would
    // otherwise take exponential time.
    const matches = new Map<NodeType, boolean>();
    const seen = new Set<NodeType>();
    const lists = new Set<string>();
    const pending = [...schemas];
    for (const schema of pending) {
        spendWork();
        if (!isNode(schema) || seen.has(schema)) continue;

        seen.add(schema);
        applicable.all.push(schema);
        pending.push(...listCombined(schema, root));
    }

    // OpenAI gets a union beside `properties`, and two unions that hold for
    // the same object, as one list of all their properties.
    const isUnion = (node: NodeType): boolean =>
        Array.isArray(node["anyOf"] ?? node["oneOf"]);
    applicable.isFolded =
        applicable.all.some((node) => isNode(node["properties"])) ||
        applicable.all.filter(isUnion).length > 1;
    for (const schema of applicable.all) {
        for (const union of [schema["anyOf"], schema["oneOf"]]) {
            if (!Array.isArray(union) || isRepeated(union, lists)) continue;

            for (const branch of union) applicable.branches.push(branch);
            const { isFolded } = applicable;
            const branches = chooseBranches(
                union,
                value,
                root,
                matches,
                isFolded,
            );
            applicable.unions.push(
                branches.map((branch) =>
                    collectBranch(branch, value, root, matches),
                ),
            );
        }
    }
}

/**
 * The schema one property or item of a value has to match under a schema, or
 * `undefined` when the schema says nothing about it. What `allOf`, `$ref` and
 * the schema itself say all holds; of a union, one branch that speaks of it.
 */
function readChildSchema(schema: unknown, context: ChildContextType): unknown {
    const { pick, value, root, matches, known } = context;
    spendWork();
    if (!isNode(schema)) return undefined;
    if (known.has(schema)) return known.get(schema);

    // A schema that leads back to itself adds no rule.
    known.set(schema, undefined);
    const read = (one: unknown): unknown => readChildSchema(one, context);
    const isSaid = (one: unknown): boolean => one !== undefined;
    const all = [pick(schema), ...listCombined(schema, root).map(read)].filter(
        isSaid,
    );
    for (const union of [schema["anyOf"], schema["oneOf"]]) {
        if (!Array.isArray(union)) continue;

        const options = chooseBranches(
            union,
            value as object,
            root,
            matches,
            context.isFolded || isNode(schema["properties"]),
        )
            .map(read)
            .filter(isSaid);
        if (options.length === 1) all.push(options[0]);
        else if (options.length > 1) all.push({ anyOf: options });
    }

    const child = all.length > 1 ? { allOf: all } : all[0];
    known.set(schema, child);

    return child;
}

/** Counts one schema read, and gives up when no work is left. */
function spendWork(): void {
    workLeft -= 1;
    if (workLeft < 0) throw outOfWork;
}

/** The schema of one position of an array. */
function readItemSchema(node: NodeType, index: number): unknown {
    const { items, prefixItems, additionalItems } = node;
    if (Array.isArray(items)) return items[index] ?? additionalItems;
    if (Array.isArray(prefixItems)) return prefixItems[index] ?? items;

    return items;
}

/** The schemas of the `patternProperties` whose pattern a name matches. */
function listPatternSchemas(patterns: unknown, name: string): unknown[] {
    if (!isNode(patterns)) return [];

    return Object.entries(patterns)
        .filter(([pattern]) => isNameMatched(pattern, name))
        .map(([, schema]) => schema);
}

/** Whether every way of matching the schemas asks for the property. */
function isRequired(name: string, { all, unions }: ApplicableType): boolean {
    const asks = (node: NodeType): boolean =>
        Array.isArray(node["required"]) && node["required"].includes(name);

    return (
        all.some(asks) ||
        unions.some((branches) => branches.every((nodes) => nodes.some(asks)))
    );
}

/** Whether a schema accepts `null`; a schema that cannot be followed does. */
function acceptsNull(
    schema: unknown,
    root: unknown,
    known: Map<unknown, boolean>,
): boolean {
    spendWork();
    if (schema === false) return false;
    if (!isNode(schema)) return true;
    const answer = known.get(schema);
    if (answer !== undefined) return answer;

    // A schema that leads back to itself adds no rule.
    known.set(schema, true);
    const result = readsNull(schema, root, known);
    known.set(schema, result);

    return result;
}

/** Whether any of the schemas, or one they lead to, lists a property. */
function isListed(name: string, schemas: unknown[], root: unknown): boolean {
    return listReached(schemas, root).some(
        ({ properties }) =>
            isNode(properties) && Object.hasOwn(properties, name),
    );
}

/** Every schema reached through `$ref`, `allOf`, `anyOf` and `oneOf`. */
function listReached(schemas: unknown[], root: unknown): NodeType[] {
    const seen = new Set<NodeType>();
    const pending = [...schemas];
    for (const schema of pending) {
        spendWork();
        if (!isNode(schema) || seen.has(schema)) continue;

        seen.add(schema);
        pending.push(...listCombined(schema, root));
        for (const one of [schema["anyOf"], schema["oneOf"]].flat()) {
            pending.push(one);
        }
    }

    return [...seen];
}

/** Whether a JSON Schema pattern matches a name; a broken one does not. */
function isNameMatched(pattern: string, name: string): boolean {
    for (const flags of ["u", ""]) {
        try {
            return new RegExp(pattern, flags).test(name);
        } catch {
            // Without the `u` flag more patterns can be read.
        }
    }

    return false;
}

/** The schemas a schema refers to with `$ref` or joins with `allOf`. */
function listCombined(node: NodeType, root: unknown): unknown[] {
    const { $ref: reference, allOf } = node;
    const target =
        typeof reference === "string" ? [resolvePointer(reference, root)] : [];

    return Array.isArray(allOf) ? target.concat(allOf) : target;
}

/** Whether a union lists the same references as one already gathered. */
function isRepeated(union: unknown[], lists: Set<string>): boolean {
    const references = union.map((branch) =>
        isNode(branch) && Object.keys(branch).length === 1
            ? branch["$ref"]
            : undefined,
    );
    if (references.some((one) => typeof one !== "string")) return false;
    const list = JSON.stringify(references);
    const isKnown = lists.has(list);
    lists.add(list);

    return isKnown;
}

/**
 * The branches of a union that leave room for the value, or else all. Of
 * those, the ones whose properties are not the value's keys are left aside,
 * unless none would stay or the union was folded into one object.
 */
function chooseBranches(
    union: unknown[],
    value: object,
    root: unknown,
    matches: Map<NodeType, boolean>,
    isFolded: boolean,
): unknown[] {
    const matching = union.filter((branch) =>
        isMatching(branch, value, root, matches),
    );
    const candidates = matching.length > 0 ? matching : union;
    if (isFolded || Array.isArray(value)) return candidates;
    const fitting = candidates.filter((branch) =>
        mayHoldKeys(branch, value, root, matches),
    );

    return fitting.length > 0 ? fitting : candidates;
}

/**
 * Whether an object with these keys can come from a strict branch. Its
 * properties, with those of `$ref` and `allOf`, are exactly the keys. A union
 * alone takes what one of its own branches takes, and a union beside
 * properties, or a second union, adds the properties of all its branches. A
 * branch with `patternProperties` or no properties may hold any keys.
 */
function mayHoldKeys(
    branch: unknown,
    value: object,
    root: unknown,
    matches: Map<NodeType, boolean>,
    tried = new Set<unknown>(),
): boolean {
    // Tried before, so it held no such keys or leads back to itself.
    if (tried.has(branch)) return false;

    tried.add(branch);
    spendWork();
    const own = new Set<NodeType>();
    const pending = [branch];
    for (const schema of pending) {
        if (!isNode(schema) || own.has(schema)) continue;

        own.add(schema);
        pending.push(...listCombined(schema, root));
    }

    let nodes = [...own];
    const unions = nodes
        .flatMap((node) => [node["anyOf"], node["oneOf"]])
        .filter((union) => Array.isArray(union)) as unknown[][];
    if (unions.length > 0) {
        if (unions.length === 1 && !nodes.some((node) => node["properties"])) {
            return unions[0]!.some(
                (one) =>
                    isMatching(one, value, root, matches) &&
                    mayHoldKeys(one, value, root, matches, tried),
            );
        }

        nodes = listReached(nodes, root);
    }
    if (nodes.some((node) => node["patternProperties"])) return true;

    const keys = Object.keys(value);
    const lists = nodes.map((node) => node["properties"]).filter(isNode);
    const listed = new Set(lists.flatMap((list) => Object.keys(list)));

    return (
        lists.length === 0 ||
        (keys.length === listed.size && keys.every((key) => listed.has(key)))
    );
}

/** Whether a schema, with all it refers to and combines, may hold the value. */
function isMatching(
    schema: unknown,
    value: object,
    root: unknown,
    matches: Map<NodeType, boolean>,
): boolean {
    spendWork();
    if (!isNode(schema)) return true;
    const known = matches.get(schema);
    if (known !== undefined) return known;

    // A schema that leads back to itself adds no rule.
    matches.set(schema, true);
    const holds = (one: unknown): boolean =>
        isMatching(one, value, root, matches);
    const result =
        mayMatch(schema, value, root) &&
        listCombined(schema, root).every(holds) &&
        [schema["anyOf"], schema["oneOf"]].every(
            (union) => !Array.isArray(union) || union.some(holds),
        );
    matches.set(schema, result);

    return result;
}

/** Every schema one union branch leads to. */
function collectBranch(
    branch: unknown,
    value: object,
    root: unknown,
    matches: Map<NodeType, boolean>,
): NodeType[] {
    const nodes = new Set<NodeType>();
    const lists = new Set<string>();
    const pending = [branch];
    for (const schema of pending) {
        spendWork();
        if (!isNode(schema) || nodes.has(schema)) continue;

        nodes.add(schema);
        pending.push(...listCombined(schema, root));
        for (const union of [schema["anyOf"], schema["oneOf"]]) {
            if (!Array.isArray(union) || isRepeated(union, lists)) continue;
            const isFolded = isNode(schema["properties"]);
            pending.push(
                ...chooseBranches(union, value, root, matches, isFolded),
            );
        }
    }

    return [...nodes];
}

/**
 * Whether the types and the fixed values of a schema leave room for a value. A
 * required property that does not accept `null` leaves none for a `null`.
 */
function mayMatch(node: NodeType, value: object, root: unknown): boolean {
    const { type, properties, required } = node;
    if (!isOfType(value, type)) return false;
    if (!isNode(properties)) return true;

    return Object.entries(value).every(([name, item]) => {
        const property = Object.hasOwn(properties, name) && properties[name];
        if (!isNode(property)) return true;
        if (item === null) {
            const isAsked = Array.isArray(required) && required.includes(name);
            return !isAsked || acceptsNull(property, root, new Map());
        }

        return mayTake(property, item, root, new Map());
    });
}

/**
 * Whether the types and the fixed values of a schema, and of those it refers to
 * or combines, leave room for a value.
 */
function mayTake(
    schema: unknown,
    value: unknown,
    root: unknown,
    known: Map<NodeType, boolean>,
): boolean {
    spendWork();
    if (!isNode(schema)) return schema !== false;
    const answer = known.get(schema);
    if (answer !== undefined) return answer;

    // A schema that leads back to itself adds no rule.
    known.set(schema, true);
    const takes = (one: unknown): boolean => mayTake(one, value, root, known);
    const allowed = "const" in schema ? [schema["const"]] : schema["enum"];
    const result =
        isOfType(value, schema["type"]) &&
        (!Array.isArray(allowed) || allowed.includes(value)) &&
        listCombined(schema, root).every(takes) &&
        [schema["anyOf"], schema["oneOf"]].every(
            (union) => !Array.isArray(union) || union.some(takes),
        );
    known.set(schema, result);

    return result;
}

/** Whether a JSON value is of a `type` keyword; any value is when not set. */
function isOfType(value: unknown, type: unknown): boolean {
    if (type === undefined) return true;
    const types = [type].flat();
    const kind = Array.isArray(value) ? "array" : typeof value;

    return (
        types.includes(kind) ||
        (Number.isInteger(value) && types.includes("integer"))
    );
}

/** Whether the keywords of one schema leave room for `null`. */
function readsNull(
    schema: NodeType,
    root: unknown,
    known: Map<unknown, boolean>,
): boolean {
    const accepts = (one: unknown): boolean => acceptsNull(one, root, known);
    const { type, nullable, enum: values, anyOf, oneOf, allOf } = schema;
    if (nullable === true) return true;
    if (type !== undefined && ![type].flat().includes("null")) return false;
    if (Array.isArray(values) && !values.includes(null)) return false;
    if ("const" in schema && schema["const"] !== null) return false;
    if (Array.isArray(anyOf) && !anyOf.some(accepts)) return false;
    // `oneOf` rejects a value that two of its branches take.
    if (Array.isArray(oneOf) && oneOf.filter(accepts).length !== 1) {
        return false;
    }
    if (Array.isArray(allOf) && !allOf.every(accepts)) return false;
    const { $ref: reference } = schema;

    return (
        typeof reference !== "string" ||
        accepts(resolvePointer(reference, root))
    );
}
