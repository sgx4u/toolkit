/**
 * Checks the browser smoke without starting Chrome: where it looks for
 * Chrome, how it compares results, and that its list covers every entry.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
    compareOutcomes,
    findChrome,
    listBuiltEntries,
    readSmokeCalls,
} from "./browser-smoke.mjs";
import { listWorkspacePackages } from "./workspace-packages.mjs";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const scriptPath = fileURLToPath(
    new URL("./browser-smoke.mjs", import.meta.url),
);

test("CHROME_PATH wins over the usual places", () => {
    assert.equal(
        findChrome({
            environment: { CHROME_PATH: "/opt/chrome" },
            platform: "linux",
            exists: () => true,
        }),
        "/opt/chrome",
    );
});

test("a CHROME_PATH without a file is an error, not a skip", () => {
    assert.throws(
        () =>
            findChrome({
                environment: { CHROME_PATH: "/opt/chrome" },
                exists: () => false,
            }),
        { message: "CHROME_PATH names no file: /opt/chrome." },
    );
});

test("Chrome is found in the usual place of each platform", () => {
    const windowsPath =
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
    const environment = { PROGRAMFILES: "C:\\Program Files" };
    for (const [platform, file] of /** @type {const} */ ([
        ["win32", windowsPath],
        [
            "darwin",
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ],
        ["linux", "/usr/bin/chromium"],
    ])) {
        assert.equal(
            findChrome({
                environment,
                platform,
                exists: (candidate) => candidate === file,
            }),
            file,
        );
        assert.equal(
            findChrome({ environment, platform, exists: () => false }),
            undefined,
        );
    }
});

test("an entry fails on an error, another result, or no report", () => {
    const call = { call: "entry.read()", expected: [1, { a: 2 }] };
    assert.deepEqual(
        compareOutcomes(
            { ".": call, "./other": call, "./broken": call, "./silent": call },
            {
                ".": { value: [1, { a: 2 }] },
                "./other": { value: [1] },
                "./broken": { error: "TypeError: no module" },
            },
        ),
        [
            { entry: ".", problem: undefined },
            {
                entry: "./other",
                problem: 'entry.read() returned [1], expected [1,{"a":2}]',
            },
            { entry: "./broken", problem: "TypeError: no module" },
            {
                entry: "./silent",
                problem: "the page did not report this entry",
            },
        ],
    );
});

test("the list covers every built entry of every universal package", () => {
    const calls = readSmokeCalls();
    const expected = Object.fromEntries(
        listWorkspacePackages(repositoryRoot)
            .filter(({ directory }) =>
                readFileSync(
                    path.join(directory, "turbo.json"),
                    "utf8",
                ).includes("runtime:universal"),
            )
            .map((workspacePackage) => [
                path.basename(workspacePackage.directory),
                Object.keys(listBuiltEntries(workspacePackage)),
            ])
            // `internal` has no built entry. Other packages inline its source.
            .filter(([, entries]) => entries.length > 0),
    );
    assert.deepEqual(
        Object.fromEntries(
            Object.entries(calls).map(([name, entries]) => [
                name,
                Object.keys(entries),
            ]),
        ),
        expected,
    );
});

const unlistedPackage = listWorkspacePackages(repositoryRoot).find(
    ({ directory }) => readSmokeCalls()[path.basename(directory)] === undefined,
);

test(
    "the command fails for a package that is not listed",
    { skip: unlistedPackage === undefined && "no package is left unlisted" },
    () => {
        const name = path.basename(unlistedPackage.directory);
        const result = spawnSync(process.execPath, [scriptPath, name], {
            encoding: "utf8",
        });
        assert.equal(result.status, 1);
        assert.ok(
            result.stderr.startsWith(
                `scripts/browser-smoke.json has no call for ${unlistedPackage.name}.`,
            ),
            result.stderr,
        );
    },
);
