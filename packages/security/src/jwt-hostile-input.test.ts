import { describe, expect, it } from "vitest";
import { decodeJwt, verifyJwt } from "./index.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this at these sizes.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;
const secret = "a".repeat(32);
const header = "eyJhbGciOiJIUzI1NiJ9";

const texts = ["a", ".", "e30.", "\n", "-----BEGIN ", "\\n", "["].flatMap(
    (piece) => {
        const text = piece.repeat(hostileLength / piece.length);
        const encoded = Buffer.from(text).toString("base64url");

        return [text, `${header}.${encoded}.AA`, `${header}.e30.${encoded}`];
    },
);

describe("hostile input", () => {
    it.each(texts.map((text) => [text.slice(0, 40), text]))(
        "reads a long token that starts with %j in time",
        async (_, token) => {
            const started = performance.now();
            decodeJwt(token);
            await verifyJwt({ token, key: secret, algorithms: ["HS256"] });
            // The key of a caller is text too.
            await verifyJwt({
                token: `${header}.e30.AA`,
                key: `-----BEGIN ${token}`,
                algorithms: ["RS256"],
            }).catch(() => undefined);

            expect(performance.now() - started).toBeLessThan(timeLimitMs);
        },
    );
});
