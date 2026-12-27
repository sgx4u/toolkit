import { describe, expect, it } from "vitest";
import { getRateLimitReset } from "../get-rate-limit-reset/get-rate-limit-reset.js";
import { HttpError } from "./http-error.js";

describe("HttpError", () => {
    it("names the status when statusText is empty, as over HTTP/2", () => {
        const error = new HttpError({ status: 404, statusText: "" });

        expect(error.statusText).toBe("Not Found");
        expect(error.message).toBe("404 Not Found");
    });

    it("fills the phrase and the message from the status", () => {
        const error = new HttpError({ status: 404 });

        expect(error).toBeInstanceOf(Error);
        expect(error.name).toBe("HttpError");
        expect(error.statusText).toBe("Not Found");
        expect(error.message).toBe("404 Not Found");
        expect(error.headers).toEqual({});
        expect(error.details).toBeUndefined();
        expect(error.cause).toBeUndefined();
    });

    it("keeps what it is given", () => {
        const cause = new Error("inner");
        const error = new HttpError({
            status: 429,
            statusText: "Slow Down",
            message: "Too fast",
            headers: new Headers({ "Retry-After": "2" }),
            details: { id: 1 },
            cause,
        });

        expect(error.message).toBe("Too fast");
        expect(error.statusText).toBe("Slow Down");
        expect(error.details).toEqual({ id: 1 });
        expect(error.cause).toBe(cause);
        expect(getRateLimitReset({ headers: error.headers })).toBe(2000);
    });

    it("leaves the phrase of an unregistered status empty", () => {
        expect(new HttpError({ status: 599 }).message).toBe("599");
    });
});
