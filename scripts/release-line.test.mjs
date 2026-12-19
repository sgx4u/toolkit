/**
 * Checks the branch and dist-tag names of a release line, and when a release
 * branch may publish.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
    findReleaseBranchProblem,
    followsProduction,
    listReleaseBranches,
    parseReleaseBranch,
    toDistTag,
    toReleaseBranch,
} from "./release-line.mjs";

const script = fileURLToPath(new URL("release-line.mjs", import.meta.url));

/**
 * Runs the script.
 *
 * @param {string[]} commandArguments
 * @returns {{ status: number | null, stdout: string, stderr: string }}
 */
function run(commandArguments) {
    const result = spawnSync(process.execPath, [script, ...commandArguments], {
        encoding: "utf8",
    });
    return {
        status: result.status,
        stdout: result.stdout.replaceAll("\r\n", "\n"),
        stderr: result.stderr,
    };
}

test("a release branch name gives its folder and major", () => {
    assert.deepEqual(parseReleaseBranch("release/array/v1"), {
        folder: "array",
        major: 1,
    });
    assert.deepEqual(parseReleaseBranch("release/date-time/v12"), {
        folder: "date-time",
        major: 12,
    });
    for (const branch of [
        "production",
        "release/array",
        "release/array/1",
        "release/array/v1/extra",
        "release/Array/v1",
        "released/array/v1",
    ]) {
        assert.equal(parseReleaseBranch(branch), undefined, branch);
    }
});

test("a package version names its release branch", () => {
    assert.equal(
        toReleaseBranch({ name: "@sgx4u/array", version: "1.4.2" }),
        "release/array/v1",
    );
    assert.equal(
        toReleaseBranch({ name: "date-time", version: "12.0.0" }),
        "release/date-time/v12",
    );
    assert.throws(() => toReleaseBranch({ name: "@sgx4u/array", version: "" }));
    assert.throws(() =>
        toReleaseBranch({ name: "@sgx4u/Bad Name", version: "1.0.0" }),
    );
});

test("published packages give one branch per library and major", () => {
    assert.deepEqual(
        listReleaseBranches(
            JSON.stringify([
                { name: "@sgx4u/array", version: "1.4.2" },
                { name: "@sgx4u/string", version: "2.0.0" },
                { name: "@sgx4u/array", version: "1.4.3" },
            ]),
        ),
        ["release/array/v1", "release/string/v2"],
    );
    assert.deepEqual(listReleaseBranches("[]"), []);
});

test("production publishes latest and a release branch publishes latest-v<major>", () => {
    assert.equal(toDistTag("production"), "latest");
    assert.equal(toDistTag("release/array/v1"), "latest-v1");
    assert.throws(() => toDistTag("develop"));
});

test("a release branch may not publish while production holds its major", () => {
    const branch = "release/array/v1";
    assert.match(
        findReleaseBranchProblem({
            branch,
            productionVersion: "1.4.2",
            changesetCount: 1,
        }) ?? "",
        /^release\/array\/v1 follows production while 1\.x is the newest major of array\./,
    );
    for (const state of [
        { branch, productionVersion: "1.4.2", changesetCount: 0 },
        { branch, productionVersion: "2.0.0", changesetCount: 1 },
        { branch, productionVersion: undefined, changesetCount: 1 },
    ]) {
        assert.equal(findReleaseBranchProblem(state), undefined);
    }
    assert.match(
        findReleaseBranchProblem({
            branch: "release/array",
            productionVersion: "1.0.0",
            changesetCount: 0,
        }) ?? "",
        /is not named release/,
    );
});

test("a release branch follows production while production holds its major", () => {
    const branch = "release/array/v1";
    assert.equal(
        followsProduction({ branch, productionVersion: "1.4.2" }),
        true,
    );
    assert.equal(
        followsProduction({ branch, productionVersion: "2.0.0" }),
        false,
    );
    assert.equal(
        followsProduction({ branch, productionVersion: undefined }),
        false,
    );
    assert.equal(
        followsProduction({ branch: "production", productionVersion: "1.0.0" }),
        false,
    );
});

test("the commands print the dist-tag and the branches", () => {
    assert.deepEqual(run(["dist-tag", "release/array/v1"]), {
        status: 0,
        stdout: "latest-v1\n",
        stderr: "",
    });
    assert.deepEqual(
        run(["branches", '[{"name":"@sgx4u/array","version":"1.0.1"}]']),
        { status: 0, stdout: "release/array/v1\n", stderr: "" },
    );
    assert.equal(run(["dist-tag", "develop"]).status, 1);
    assert.equal(run(["unknown"]).status, 1);
});
