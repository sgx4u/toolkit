import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
    findEscapingLinks,
    linkSpecifierEscapesRepository,
} from "./check-links.mjs";

test("an in-repo file specifier is allowed", () => {
    const rootDirectory = mkdtempSync(path.join(tmpdir(), "sgx4u-links-"));
    const packageDirectory = path.join(rootDirectory, "packages", "example");

    assert.equal(
        linkSpecifierEscapesRepository(
            "file:../core",
            packageDirectory,
            rootDirectory,
        ),
        false,
    );
    assert.equal(
        linkSpecifierEscapesRepository(
            "link:../../../../other-repo",
            packageDirectory,
            rootDirectory,
        ),
        true,
    );
    assert.equal(
        linkSpecifierEscapesRepository(
            "link:../../..inside",
            packageDirectory,
            rootDirectory,
        ),
        false,
    );
});

test("package manifests cannot link outside the repository", () => {
    const rootDirectory = mkdtempSync(
        path.join(tmpdir(), "sgx4u-links-manifest-"),
    );
    const packageDirectory = path.join(rootDirectory, "packages", "example");

    mkdirSync(packageDirectory, { recursive: true });
    writeFileSync(
        path.join(packageDirectory, "package.json"),
        JSON.stringify({
            dependencies: {
                "example-library":
                    "link:../../../../other-repo/packages/example",
            },
        }),
    );

    const findings = findEscapingLinks(rootDirectory);
    assert.equal(findings.length, 1);
    assert.equal(findings[0]?.dependencyName, "example-library");
});
