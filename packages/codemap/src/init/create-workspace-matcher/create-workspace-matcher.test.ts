import { expect, it } from "vitest";
import { createWorkspaceMatcher } from "./create-workspace-matcher.js";

it.each([
    ["packages/api", ["packages/*"], true],
    ["packages/api/deep", ["packages/*"], false],
    ["packages/api/deep", ["packages/**"], true],
    ["apps/web", ["./apps/web/"], true],
    ["apps/web-old", ["apps/web"], false],
    ["libs/a/b/core", ["libs/**/core"], true],
    ["libs/core", ["**/core"], true],
    ["tools/lint", ["{apps,tools}/*"], true],
    ["packages/api.v2", ["packages/api.v?"], true],
    ["packages/apixv2", ["packages/api.v2"], false],
    ["packages/api/test/app", ["packages/**", "!**/test/**"], false],
    ["packages/api", ["!packages/web"], false],
    ["packages/api", ["!packages/api", "packages/*"], false],
])("matches %s against %j: %s", (folder, globs, expected) => {
    expect(createWorkspaceMatcher(globs)(folder)).toBe(expected);
});
