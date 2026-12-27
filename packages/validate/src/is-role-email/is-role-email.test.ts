import { describe, expect, it } from "vitest";
import { isRoleEmail } from "./is-role-email.js";

describe("isRoleEmail", () => {
    it("accepts a role local part, ignoring case and a +tag", () => {
        expect(isRoleEmail("admin@example.com")).toBe(true);
        expect(isRoleEmail("Admin+news@example.com")).toBe(true);
        expect(isRoleEmail("noreply@example.com")).toBe(true);
        expect(isRoleEmail("no-reply@example.com")).toBe(true);
        expect(isRoleEmail("support@example.co.uk")).toBe(true);
    });

    it("rejects a person, a refused address and empty text", () => {
        expect(isRoleEmail("jane.doe@example.com")).toBe(false);
        expect(isRoleEmail("not-an-email")).toBe(false);
        expect(isRoleEmail("")).toBe(false);
        expect(isRoleEmail("admin@localhost")).toBe(false);
    });
});
