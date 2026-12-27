import { describe, expect, it } from "vitest";
import { matchesCondition } from "./matches-condition.js";
import type { ConditionType } from "./matches-condition.type.js";

const object = Object.freeze({
    plan: "pro",
    seats: 5,
    owner: null,
    createdAt: new Date("2026-03-01T00:00:00Z"),
    user: Object.freeze({ age: 30, email: "ann@example.com" }),
    tags: Object.freeze(["beta", "eu"]),
    items: Object.freeze([Object.freeze({ sku: "A1" })]),
});

function check(condition: unknown): boolean | undefined {
    return matchesCondition({
        object,
        condition: condition as ConditionType,
    });
}

describe("matchesCondition", () => {
    it.each<unknown>([
        {},
        { plan: "pro", seats: 5 },
        { "user.age": 30 },
        { "items[0].sku": "A1" },
        { items: [{ sku: "A1" }] },
        { user: { age: 30, email: "ann@example.com" } },
        { owner: null },
        { plan: { $eq: "pro", $ne: "free" } },
        { seats: { $gt: 4, $gte: 5, $lt: 6, $lte: 5 } },
        { plan: { $gt: "free" } },
        { createdAt: { $gte: new Date("2026-01-01T00:00:00Z") } },
        { plan: { $in: ["team", "pro"] }, seats: { $nin: [1, 2] } },
        { owner: { $exists: true }, missing: { $exists: false } },
        { missing: { $ne: 1, $nin: [1] } },
        { tags: { $contains: "eu" } },
        { items: { $contains: { sku: "A1" } } },
        { "user.email": { $contains: "@", $startsWith: "ann" } },
        { "user.email": { $endsWith: "@example.com" } },
        { $and: [{ plan: "pro" }, { seats: 5 }] },
        { $or: [{ plan: "free" }, { seats: 5 }] },
        { $not: { plan: "free" } },
        { $and: [] },
    ])("holds for %j", (condition) => {
        expect(check(condition)).toBe(true);
    });

    it.each<unknown>([
        { plan: "free" },
        { plan: "pro", seats: 4 },
        { tags: "beta" },
        { user: { age: 30 } },
        { missing: null },
        { missing: { $eq: null } },
        { missing: { $lt: 1 } },
        { missing: { $in: [null] } },
        { seats: { $gt: 5 } },
        { seats: { $lt: 5 } },
        { seats: { $gt: "1" } },
        { seats: { $gt: new Date(0) } },
        { createdAt: { $gt: 0 } },
        { createdAt: { $gt: "2026-01-01" } },
        { owner: { $lt: 1 } },
        { seats: { $contains: 5 } },
        { seats: { $contains: "5" } },
        { plan: { $contains: "x" } },
        { "user.email": { $contains: 1 } },
        { seats: { $startsWith: "5" } },
        { plan: { $startsWith: "PRO" } },
        { "constructor.name": "Object" },
        { toString: { $exists: true } },
        { __proto__x: 1 },
        { $or: [] },
        { $not: {} },
    ])("does not hold for %j", (condition) => {
        expect(check(condition)).toBe(false);
    });

    it.each<unknown>([
        null,
        [],
        "plan",
        { plan: { $regex: "(a+)+$" } },
        { plan: { $where: "return true" } },
        { plan: { $constructor: 1 } },
        { plan: { $eq: "pro", other: 1 } },
        { plan: { $eq: undefined } },
        { plan: undefined },
        { seats: { $gt: null } },
        { seats: { $gt: Number.NaN } },
        { seats: { $gt: new Date("nope") } },
        { plan: { $in: "pro" } },
        { plan: { $nin: [undefined] } },
        { plan: { $exists: 1 } },
        { plan: { $startsWith: 1 } },
        { plan: { $endsWith: null } },
        { $nor: [] },
        { $and: {} },
        { $or: [null] },
        { $or: [{ seats: 5 }, { plan: { $bad: 1 } }] },
        { seats: 4, plan: { $bad: 1 } },
        { $not: { plan: { $bad: 1 } } },
        { missing: { $gt: true } },
        { "": 1 },
        { ".": 1 },
    ])("is not valid: %j", (condition) => {
        expect(check(condition)).toBeUndefined();
    });

    it("reads a condition parsed from JSON without touching prototypes", () => {
        const condition = JSON.parse(
            '{"__proto__": {"$exists": false}}',
        ) as ConditionType;

        expect(check(condition)).toBe(true);
        expect(check({ "__proto__.polluted": { $exists: true } })).toBe(false);
    });

    it("rejects a condition that contains itself or nests too deep", () => {
        const circular: ConditionType = {};
        circular.$and = [circular, circular];
        let deep: ConditionType = {};
        for (let level = 1; level < 500; level += 1) deep = { $not: deep };

        expect(check(circular)).toBeUndefined();
        expect(check(deep)).toBe(false);
        expect(check({ $not: deep })).toBeUndefined();
    });

    it("gives false for a value that has no order", () => {
        const values = { count: Number.NaN, at: new Date("nope"), none: null };

        expect(
            matchesCondition({
                object: values,
                condition: { count: { $gte: 1 } },
            }),
        ).toBe(false);
        expect(
            matchesCondition({
                object: values,
                condition: { at: { $gte: new Date(0) } },
            }),
        ).toBe(false);
        expect(
            matchesCondition({
                object: values,
                condition: { none: { $gte: new Date(0) } },
            }),
        ).toBe(false);
    });

    it("counts nested rules and not a long list of them", () => {
        const rules = Array.from({ length: 600 }, (_, seats) => ({ seats }));

        expect(check({ $or: rules })).toBe(true);
    });

    it("allows one condition in two places", () => {
        const rule = { seats: 5 };

        expect(check({ $and: [rule, rule] })).toBe(true);
    });

    it("takes a condition written as const", () => {
        const condition = {
            $and: [{ plan: { $in: ["pro"], $nin: ["free"] } }],
            $or: [{ plan: "pro" }],
        } as const;

        expect(matchesCondition({ object: { plan: "pro" }, condition })).toBe(
            true,
        );
    });

    it("checks a rule used in many places once", () => {
        let rule: ConditionType = { seats: 5 };
        for (let level = 0; level < 40; level += 1) {
            rule = { $and: [rule, rule] };
        }

        expect(check(rule)).toBe(true);
    });

    it("does not look for a number in text", () => {
        expect(
            matchesCondition({
                object: { code: "A1" },
                condition: { code: { $contains: 1 } },
            }),
        ).toBe(false);
    });
});
