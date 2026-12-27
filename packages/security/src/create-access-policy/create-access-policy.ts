import type {
    AccessPolicyType,
    AccessRoleType,
    AccessRuleType,
    CreateAccessPolicyArgumentsType,
} from "./create-access-policy.type.js";

/** A rule ready to be compared. */
type RuleType<Context> = {
    parts: string[];
    when: ((context: Context) => boolean) | undefined;
};

/** A role ready to be compared. */
type RoleType<Context> = {
    inherits: readonly string[];
    allows: RuleType<Context>[];
    denies: RuleType<Context>[];
};

/**
 * Creates the rules of who may do what, from the roles of an app.
 *
 * A permission is text in parts, such as `"post:update"`. In a rule, a `*` at
 * the end stands for one or more parts and a `*` elsewhere for exactly one, so
 * `"*"` is everything and `"*:read"` is reading anything. Without a rule the
 * answer is no. A denial wins over every permission, whichever role each comes
 * from. A rule with `when` holds only in some cases; without the `context` it
 * needs, the answer is no. Ask on the server: a check in the browser only
 * decides what to show.
 *
 * @throws {RangeError} When a rule has an empty part or a part such as `po*`,
 * or `inherits` names a role that does not exist.
 *
 * @example
 * const policy = createAccessPolicy<{ userId: string; authorId: string }>({
 *     roles: {
 *         viewer: { allows: ["post:read"] },
 *         author: {
 *             inherits: ["viewer"],
 *             allows: [{ permission: "post:update", when: ({ userId, authorId }) => userId === authorId }],
 *         },
 *         admin: { allows: ["*"], denies: ["billing:*"] },
 *     },
 * });
 * policy.can({ roles: ["author"], permission: "post:read" }) // true
 * policy.can({ roles: ["author"], permission: "post:update", context: { userId: "1", authorId: "2" } }) // false
 * policy.can({ roles: ["admin"], permission: "billing:refund" }) // false
 */
export function createAccessPolicy<Context = unknown>({
    roles,
}: CreateAccessPolicyArgumentsType<Context>): AccessPolicyType<Context> {
    const prepared = new Map(
        Object.entries(roles).map(([name, role]) => [name, prepareRole(role)]),
    );
    for (const [name, { inherits }] of prepared) {
        const missing = inherits.find((parent) => !prepared.has(parent));
        if (missing === undefined) continue;

        throw new RangeError(
            `createAccessPolicy: inherits of "${name}" must name a role of the policy, received "${missing}"`,
        );
    }

    return {
        can: ({ roles: names, permission, context }) => {
            const parts = splitPermission("can", permission);
            if (parts.includes("*")) {
                throw new RangeError(
                    `can: permission must be one permission without *, received "${permission}"`,
                );
            }

            const held = listRoles(prepared, names);
            // Written so that a condition with no clear answer means no.
            const isDenied = held.some(({ denies }) =>
                denies.some(
                    (rule) =>
                        matchesParts(rule.parts, parts) &&
                        (rule.when === undefined ||
                            context === undefined ||
                            rule.when(context) !== false),
                ),
            );
            if (isDenied) return false;

            return held.some(({ allows }) =>
                allows.some(
                    (rule) =>
                        matchesParts(rule.parts, parts) &&
                        (rule.when === undefined ||
                            (context !== undefined &&
                                rule.when(context) === true)),
                ),
            );
        },
    };
}

/** Reads the rules of one role. */
function prepareRole<Context>({
    inherits = [],
    allows = [],
    denies = [],
}: AccessRoleType<Context>): RoleType<Context> {
    return {
        inherits: [...inherits],
        allows: allows.map(prepareRule),
        denies: denies.map(prepareRule),
    };
}

/**
 * Reads one rule.
 *
 * @throws {RangeError} When a part is empty or has a `*` beside other text.
 */
function prepareRule<Context>(
    rule: AccessRuleType<Context>,
): RuleType<Context> {
    const { permission, when } =
        typeof rule === "string" ? { permission: rule, when: undefined } : rule;

    return { parts: splitPermission("createAccessPolicy", permission), when };
}

/**
 * Splits a permission or a pattern at its colons.
 *
 * @throws {RangeError} When a part is empty or has a `*` beside other text.
 */
function splitPermission(functionName: string, permission: string): string[] {
    const parts = permission.split(":");
    const isValid = parts.every(
        (part) => part === "*" || (part !== "" && !part.includes("*")),
    );
    if (isValid) return parts;

    throw new RangeError(
        `${functionName}: permission must be parts joined by ":", each a name or a single *, received "${permission}"`,
    );
}

/** The named roles that exist and all they inherit from, each one once. */
function listRoles<Context>(
    roles: ReadonlyMap<string, RoleType<Context>>,
    names: readonly string[],
): RoleType<Context>[] {
    // A set also visits what is added while it is walked.
    const found = new Set(names);
    const held: RoleType<Context>[] = [];
    for (const name of found) {
        const role = roles.get(name);
        if (role === undefined) continue;

        held.push(role);
        for (const parent of role.inherits) found.add(parent);
    }

    return held;
}

/** Whether the parts of a rule cover the parts of a permission. */
function matchesParts(
    pattern: readonly string[],
    parts: readonly string[],
): boolean {
    const isOpenEnded = pattern.at(-1) === "*";
    if (
        isOpenEnded
            ? parts.length < pattern.length
            : parts.length !== pattern.length
    ) {
        return false;
    }

    return pattern.every(
        (part, index) => part === "*" || part === parts[index],
    );
}
