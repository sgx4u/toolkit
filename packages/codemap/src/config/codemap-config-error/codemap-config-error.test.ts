import { expect, it } from "vitest";
import { CodemapConfigError } from "./codemap-config-error.js";

it("carries the config path and the problems", () => {
    const issues = [{ path: "root", message: "is required" }];
    const error = new CodemapConfigError("bad config", {
        configPath: "/repo/codemap.config.json",
        issues,
    });

    expect(error.name).toBe("CodemapConfigError");
    expect(error.configPath).toBe("/repo/codemap.config.json");
    expect(error.issues).toEqual(issues);
});
