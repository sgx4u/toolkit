import { describe, expect, it, vi } from "vitest";
import { verifyPassword } from "../verify-password/verify-password.js";
import { hashPassword } from "./hash-password.js";

describe("hashPassword", () => {
    it("writes the algorithm, the count, the salt and the hash", async () => {
        const hash = await hashPassword({
            password: "correct horse",
            iterations: 1000,
        });

        expect(hash).toMatch(
            /^\$pbkdf2-sha256\$i=1000\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/,
        );
        expect(
            await hashPassword({ password: "correct horse", iterations: 1000 }),
        ).not.toBe(hash);
    });

    it("uses 600,000 iterations by default", async () => {
        expect(await hashPassword({ password: "a" })).toContain("$i=600000$");
    });

    it("hashes one password the same way in both Unicode forms", async () => {
        const hash = await hashPassword({
            password: "caf\u00e9",
            iterations: 1000,
        });

        expect(
            await verifyPassword({
                password: "cafe\u0301",
                hash,
                iterations: 1000,
            }),
        ).toEqual({
            isValid: true,
            needsRehash: false,
        });
    });

    it.each([0, 999, 1000.5, 10_000_001, Number.NaN, Number.POSITIVE_INFINITY])(
        "rejects %d iterations",
        async (iterations) => {
            await expect(
                hashPassword({ password: "a", iterations }),
            ).rejects.toThrow(/^hashPassword: iterations/);
        },
    );

    it("says so when the runtime refuses the count, and does not lower it", async () => {
        const derive = vi
            .spyOn(crypto.subtle, "deriveBits")
            .mockRejectedValue(
                new Error("iteration counts above 100000 are not supported"),
            );

        await expect(hashPassword({ password: "a" })).rejects.toThrow(
            "hashPassword: this runtime refused 600000 PBKDF2 iterations (iteration counts above 100000 are not supported)",
        );
        expect(derive).toHaveBeenCalledTimes(1);
        derive.mockRestore();
    });

    it("gives the reason also when the runtime throws no Error", async () => {
        const derive = vi
            .spyOn(crypto.subtle, "deriveBits")
            .mockRejectedValue("too many");

        await expect(hashPassword({ password: "a" })).rejects.toThrow(
            "PBKDF2 iterations (too many)",
        );
        derive.mockRestore();
    });

    it("hashes 4096 characters and refuses more", async () => {
        const password = "a".repeat(4096);
        const hash = await hashPassword({ password, iterations: 1000 });

        expect(
            await verifyPassword({ password, hash, iterations: 1000 }),
        ).toMatchObject({ isValid: true });
        expect(
            await verifyPassword({ password: `${password}a`, hash }),
        ).toEqual({ isValid: false, reason: "wrongPassword" });
        await expect(
            hashPassword({ password: `${password}a`, iterations: 1000 }),
        ).rejects.toThrow(
            new RangeError(
                "hashPassword: password must be at most 4096 characters, received 4097",
            ),
        );
    });
});
