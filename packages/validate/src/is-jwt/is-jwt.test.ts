import { describe, expect, it } from "vitest";
import { isJwt } from "./is-jwt.js";

describe("isJwt", () => {
    it("accepts three parts with a header that names an algorithm", () => {
        expect(isJwt("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln")).toBe(true);
        expect(isJwt("eyJhbGciOiJub25lIn0.e30.")).toBe(true);
        // {"alg":"HS256","typ":"JWT"}
        expect(isJwt("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.c2ln")).toBe(
            true,
        );
    });

    it("rejects a header that is not a JSON object with an algorithm", () => {
        expect(isJwt("a.b.c")).toBe(false);
        // {}
        expect(isJwt("e30.e30.c2ln")).toBe(false);
        // {"alg":"HS256","typ":"JWS"}
        expect(isJwt("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXUyJ9.e30.c2ln")).toBe(
            false,
        );
    });

    it("rejects another number of parts and empty text", () => {
        expect(isJwt("eyJhbGciOiJIUzI1NiJ9.e30")).toBe(false);
        expect(isJwt("eyJhbGciOiJIUzI1NiJ9.e30.c2ln.x")).toBe(false);
        expect(isJwt(".e30.c2ln")).toBe(false);
        expect(isJwt("")).toBe(false);
    });
});
