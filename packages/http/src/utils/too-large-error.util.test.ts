import { expect, it } from "vitest";
import { ResponseBodyError } from "../response-body-error/response-body-error.js";
import { createTooLargeError } from "./too-large-error.util.js";

it("names the limit in the message and the details", () => {
    const error = createTooLargeError(5);
    expect(error).toBeInstanceOf(ResponseBodyError);
    expect(error).toMatchObject({
        message: "The body is larger than 5 bytes",
        details: { reason: "too-large", maximumSize: 5 },
    });
});
