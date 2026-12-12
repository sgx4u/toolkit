import { assertOptionsContract } from "@sgx4u/vitest-config";
import { describe, it } from "vitest";
import { createRedactor, redact, restore } from "./index.js";
import {
    createRedactionStream,
    createRestorationStream,
} from "./stream/index.js";

describe("arguments that are not an object", () => {
    it("are rejected by every function that takes an arguments object", async () => {
        const parameter = "argumentsObject";
        await assertOptionsContract([
            { name: "redact", parameter, call: redact },
            { name: "restore", parameter, call: restore },
            { name: "createRedactor", parameter, call: createRedactor },
            {
                name: "createRedactionStream",
                parameter,
                call: createRedactionStream,
            },
            {
                name: "createRestorationStream",
                parameter,
                call: createRestorationStream,
            },
        ]);
    });
});
