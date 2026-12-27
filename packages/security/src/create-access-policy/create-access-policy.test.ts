import { describe, expect, expectTypeOf, it } from "vitest";
import { createAccessPolicy } from "./create-access-policy.js";

type ContextType = { userId: string; authorId: string; isLocked?: boolean };

const policy = createAccessPolicy<ContextType>({
    roles: {
        viewer: { allows: ["post:read", "comment:read"] },
        author: {
            inherits: ["viewer"],
            allows: [
                "post:create",
                {
                    permission: "post:update",
                    when: ({ userId, authorId }) => userId === authorId,
                },
            ],
        },
        editor: {
            inherits: ["author"],
            allows: ["post:*"],
            denies: [
                {
                    permission: "post:delete",
                    when: ({ isLocked }) => isLocked === true,
                },
            ],
        },
        admin: { allows: ["*"], denies: ["billing:*"] },
        auditor: { allows: ["*:read"] },
        empty: {},
    },
});
const own = { userId: "1", authorId: "1" };
const other = { userId: "1", authorId: "2" };

/** Asks without a context. */
function can(roles: string[], permission: string): boolean {
    return policy.can({ roles, permission });
}

describe("createAccessPolicy", () => {
    it("allows only what a rule allows", () => {
        expect(can(["viewer"], "post:read")).toBe(true);
        expect(can(["viewer"], "post:update")).toBe(false);
        expect(can(["empty"], "post:read")).toBe(false);
        expect(can([], "post:read")).toBe(false);
    });

    it("gives the rules of inherited roles, through several steps", () => {
        expect(can(["author"], "comment:read")).toBe(true);
        expect(can(["editor"], "comment:read")).toBe(true);
        expect(can(["viewer"], "post:create")).toBe(false);
    });

    it("adds up the roles of a user", () => {
        expect(can(["auditor", "author"], "invoice:read")).toBe(true);
        expect(can(["auditor", "author"], "post:create")).toBe(true);
    });

    it("gives nothing for a role it does not know", () => {
        expect(can(["ghost"], "post:read")).toBe(false);
        expect(can(["constructor", "__proto__"], "post:read")).toBe(false);
        expect(can(["ghost", "viewer"], "post:read")).toBe(true);
    });

    it("reads a last * as one or more parts and another * as one", () => {
        expect(can(["admin"], "post")).toBe(true);
        expect(can(["admin"], "post:comment:delete")).toBe(true);
        expect(can(["editor"], "post:comment:delete")).toBe(true);
        expect(can(["editor"], "post")).toBe(false);
        expect(can(["editor"], "posts:read")).toBe(false);
        expect(can(["auditor"], "invoice:read")).toBe(true);
        expect(can(["auditor"], "invoice:line:read")).toBe(false);
        expect(can(["auditor"], "invoice:update")).toBe(false);
    });

    it("asks the condition of a permission", () => {
        const check = { roles: ["author"], permission: "post:update" };

        expect(policy.can({ ...check, context: own })).toBe(true);
        expect(policy.can({ ...check, context: other })).toBe(false);
        expect(policy.can(check)).toBe(false);
    });

    it("asks the condition of a denial, and denies without a context", () => {
        const check = { roles: ["editor"], permission: "post:delete" };

        expect(policy.can({ ...check, context: own })).toBe(true);
        expect(
            policy.can({ ...check, context: { ...own, isLocked: true } }),
        ).toBe(false);
        expect(policy.can(check)).toBe(false);
    });

    it("lets a denial win over a permission of any role", () => {
        const denying = createAccessPolicy({
            roles: {
                suspended: { denies: ["*"] },
                member: { allows: ["post:read"] },
                child: { inherits: ["suspended"], allows: ["post:read"] },
            },
        });
        const permission = "post:read";

        expect(can(["admin"], "billing:refund")).toBe(false);
        expect(denying.can({ roles: ["member"], permission })).toBe(true);
        expect(
            denying.can({ roles: ["member", "suspended"], permission }),
        ).toBe(false);
        expect(denying.can({ roles: ["child"], permission })).toBe(false);
    });

    it("answers no when a condition gives a promise", () => {
        const when = (async () => false) as unknown as () => boolean;
        const careless = createAccessPolicy({
            roles: {
                allowed: { allows: [{ permission: "a", when }] },
                denied: { allows: ["a"], denies: [{ permission: "a", when }] },
            },
        });
        const check = { permission: "a", context: {} };

        expect(careless.can({ ...check, roles: ["allowed"] })).toBe(false);
        expect(careless.can({ ...check, roles: ["denied"] })).toBe(false);
    });

    it("passes on an error of a condition", () => {
        const failing = createAccessPolicy({
            roles: {
                a: {
                    allows: [
                        {
                            permission: "a",
                            when: () => {
                                throw new Error("no record");
                            },
                        },
                    ],
                },
            },
        });

        expect(() =>
            failing.can({ roles: ["a"], permission: "a", context: {} }),
        ).toThrow("no record");
    });

    it("finishes for roles that inherit from each other and a long chain", () => {
        const roles: Record<string, { inherits: string[]; allows: string[] }> =
            {};
        const count = 20_000;
        for (let index = 0; index < count; index += 1) {
            roles[`r${index}`] = {
                inherits: [`r${(index + 1) % count}`],
                allows: [`p${index}`],
            };
        }
        const chain = createAccessPolicy({ roles });

        expect(chain.can({ roles: ["r1"], permission: "p0" })).toBe(true);
        expect(chain.can({ roles: ["r1"], permission: "q" })).toBe(false);
    });

    it("keeps its rules when the caller changes the lists later", () => {
        const allows = ["a"];
        const inherits: string[] = [];
        const kept = createAccessPolicy({
            roles: { a: { allows, inherits }, b: { allows: ["b"] } },
        });
        allows.push("c");
        inherits.push("b");

        expect(kept.can({ roles: ["a"], permission: "c" })).toBe(false);
        expect(kept.can({ roles: ["a"], permission: "b" })).toBe(false);
    });

    it.each(["", "post:", ":read", "a::b", "po*", "post:re*d", "**"])(
        "refuses the rule %j",
        (permission) => {
            const create = (role: object) => () =>
                createAccessPolicy({ roles: { a: role } });

            expect(create({ allows: [permission] })).toThrow(RangeError);
            expect(create({ denies: [permission] })).toThrow(RangeError);
            expect(
                create({ allows: [{ permission, when: () => true }] }),
            ).toThrow(RangeError);
        },
    );

    it("refuses an inherited role that does not exist", () => {
        expect(() =>
            createAccessPolicy({ roles: { author: { inherits: ["viewr"] } } }),
        ).toThrow(
            new RangeError(
                'createAccessPolicy: inherits of "author" must name a role of the policy, received "viewr"',
            ),
        );
    });

    it.each(["*", "post:*", "", "post:"])(
        "refuses to check the permission %j",
        (permission) => {
            expect(() => can(["admin"], permission)).toThrow(RangeError);
        },
    );

    it("types the context of a check", () => {
        expectTypeOf(policy.can)
            .parameter(0)
            .toHaveProperty("context")
            .toEqualTypeOf<ContextType | undefined>();
    });
});
