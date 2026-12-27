import { describe, expect, it } from "vitest";
import { HTTP_STATUS } from "../constants/http-status.constant.js";
import { statusTexts } from "../data/status-texts.data.js";
import { getStatusText } from "./get-status-text.js";

describe("getStatusText", () => {
    it("has a phrase for every code of HTTP_STATUS and no other", () => {
        expect(Object.values(HTTP_STATUS).sort()).toEqual(
            Object.keys(statusTexts).map(Number).sort(),
        );
    });

    it.each([
        [200, "OK"],
        [404, "Not Found"],
        [503, "Service Unavailable"],
    ])("reads %i", (status, text) => {
        expect(getStatusText(status)).toBe(text);
    });

    it.each([0, -1, 299, 529, 1.5, Number.NaN])(
        "gives undefined for %d",
        (status) => {
            expect(getStatusText(status)).toBeUndefined();
        },
    );
});
