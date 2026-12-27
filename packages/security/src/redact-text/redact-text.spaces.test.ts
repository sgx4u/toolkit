import { describe, expect, it } from "vitest";
import { redactSecrets } from "../redact-secrets/redact-secrets.js";
import { redactText } from "./redact-text.js";

const gaps = [" ".repeat(10), "\t".repeat(12), " \t".repeat(500)];
const key = "abc123def456ghi789";

describe("redactSecrets, runs of spaces and tabs", () => {
    it.each(gaps)("finds a value set %j apart", (gap) => {
        for (const [before, after] of [
            [`Password:${gap}`, ""],
            [`password${gap}=${gap}`, ""],
            [`{"password":${gap}"`, '"}'],
            [`--password${gap}`, ""],
            [`Authorization:${gap}`, ""],
            [`Authorization${gap}:${gap}Bearer${gap}`, ""],
            [`Authorization: Custom${gap}`, ""],
            [`set("authorization",${gap}"`, '")'],
            [`Authorization: Digest a${gap}=${gap}`, ""],
            [`Authorization: X-Api-Key ${key}9 a="1"${gap}; ${key}`, ""],
            [`Bearer${gap}`, ""],
            [`password: string${gap}|${gap}null${gap}=${gap}'`, "'"],
            [`secret: !!str${gap}`, ""],
        ]) {
            const text = `${before}${key}${after}`;
            const written = redactSecrets({
                text,
                isFindingNamedSecrets: true,
            });

            expect(written).not.toContain(key);
        }
    });

    it("finds Basic credentials and a command line", () => {
        const gap = " ".repeat(40);
        expect(redactSecrets(`Basic${gap}dXNlcjpwYXNz`)).toBe(
            `Basic${gap}[REDACTED]`,
        );
        expect(
            redactSecrets({
                text: `Username:  admin\nPassword:${gap}s3cretValue\n`,
                isFindingNamedSecrets: true,
            }),
        ).toBe(`Username:  admin\nPassword:${gap}[REDACTED]\n`);
    });

    it("stays fast on long runs of spaces", () => {
        const start = performance.now();
        for (const piece of [
            "password",
            "--a--a",
            "authorization:",
            "Authorization: Foo ",
            "bearer",
            "Order no",
            "#",
            "$",
            "NINO",
        ]) {
            redactText({
                text: `${piece.repeat(2000)}${" ".repeat(50_000)}x`,
                kinds: ["secret", "namedSecret", "phoneNumber", "nationalId"],
                phoneCountries: ["IN"],
                nationalIdCountries: ["GB"],
            });
        }

        expect(performance.now() - start).toBeLessThan(5000);
    });
});

describe("redactText, numbers after runs of spaces", () => {
    it.each(["Order no:", "SKU", "#", "$", "Rs."])(
        "reads no phone number after %j",
        (label) => {
            const text = `${label}${" ".repeat(12)}98765-43210`;
            expect(
                redactText({ text, phoneCountries: ["IN"] }).findings,
            ).toEqual([]);
        },
    );

    it("finds a number set far from its label", () => {
        const gap = " ".repeat(60);
        expect(
            redactText({
                text: `National${gap}Insurance number:${gap}AB123456C`,
                nationalIdCountries: ["GB"],
            }).text,
        ).toBe(`National${gap}Insurance number:${gap}[NATIONAL_ID_1]`);
    });
});
