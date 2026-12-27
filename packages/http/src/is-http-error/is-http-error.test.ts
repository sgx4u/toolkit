import { describe, expect, it } from "vitest";
import { HttpError } from "../http-error/http-error.js";
import { isHttpError } from "./is-http-error.js";

describe("isHttpError", () => {
    it("knows an HttpError and a copy of one", () => {
        expect(isHttpError(new HttpError({ status: 500 }))).toBe(true);
        expect(
            isHttpError({
                name: "HttpError",
                status: 500,
                statusText: "",
                headers: {},
            }),
        ).toBe(true);
    });

    it("knows a subclass that has a name of its own", () => {
        class NotFoundError extends HttpError {
            override name = "NotFoundError";
        }

        expect(isHttpError(new NotFoundError({ status: 404 }))).toBe(true);
    });

    it.each([
        undefined,
        null,
        "HttpError",
        404,
        new Error("x"),
        { status: 404 },
    ])("gives false for %o", (value) => {
        expect(isHttpError(value)).toBe(false);
    });

    it.each([
        { name: "HttpError", statusText: "", headers: {} },
        { name: "HttpError", status: 500, headers: {} },
        { name: "HttpError", status: 500, statusText: "" },
        { name: "Error", status: 500, statusText: "", headers: {} },
    ])("refuses %o, which lacks a part", (value) => {
        expect(isHttpError(value)).toBe(false);
    });
});
