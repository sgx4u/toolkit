import { describe, expect, it } from "vitest";
import { destroySource } from "./destroy-source.util.js";

describe("destroySource", () => {
    it("calls destroy on the source itself", () => {
        const source = {
            isDestroyed: false,
            destroy() {
                this.isDestroyed = true;
            },
        };
        destroySource(source);
        expect(source.isDestroyed).toBe(true);
    });

    it.each(["text", ["a"], {}])("leaves %j alone", (source) => {
        expect(() => destroySource(source)).not.toThrow();
    });
});
