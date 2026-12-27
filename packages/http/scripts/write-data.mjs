/**
 * Writes `src/data/public-suffixes.data.ts` from the Public Suffix List and
 * records its hash in `scripts/data-hash.json`, so a test can tell that the
 * file was edited by hand.
 *
 * Run it from anywhere: `node packages/http/scripts/write-data.mjs [list-file]`.
 * Without a list file the pinned one is downloaded. The pin is in
 * scripts/sources.json: the commit of the list, its date and its SHA-256. To
 * update, set `commit`, `date` and `checked`, run the script and set `sha256`
 * to the hash it reports.
 */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const sources = new URL("sources.json", import.meta.url);
const { commit, date, sha256 } = JSON.parse(
    readFileSync(sources, "utf8"),
).publicSuffixList;
const address = `https://raw.githubusercontent.com/publicsuffix/list/${commit}/public_suffix_list.dat`;

const hashOf = (text) => createHash("sha256").update(text).digest("hex");

async function readList() {
    if (process.argv[2] !== undefined) {
        return readFileSync(process.argv[2], "utf8");
    }
    const response = await fetch(address);
    if (!response.ok) throw new Error(`${response.status} for ${address}`);

    return response.text();
}

/**
 * The rules of one part of the list in ASCII, grouped by what follows the
 * first label: `uk:ac,co jp:*`. A top-level rule has an empty group name.
 */
function compact(part) {
    const groups = new Map();
    for (const line of part.split("\n")) {
        const rule = line.trim().split(/\s/)[0];
        if (rule === "" || rule.startsWith("//")) continue;

        const mark = /^(?:!|\*\.)?/.exec(rule)[0];
        const name = new URL(`http://${rule.slice(mark.length)}`).hostname;
        const [first, ...rest] = `${mark}${name}`.split(".");
        const parent = rest.join(".");
        groups.set(parent, [...(groups.get(parent) ?? []), first]);
    }

    return [...groups.keys()]
        .sort()
        .map((parent) => `${parent}:${groups.get(parent).sort().join(",")}`)
        .join(" ");
}

const list = (await readList()).replaceAll("\r\n", "\n");
if (hashOf(list) !== sha256) {
    throw new Error(
        `The list has the SHA-256 ${hashOf(list)}, not the pinned one. Review it, then set it in scripts/sources.json.`,
    );
}

const [icann, privatePart] = list.split("===BEGIN PRIVATE DOMAINS===");
if (privatePart === undefined) {
    throw new Error("The list has no private part.");
}

const data = `/**
 * Public Suffix List (https://publicsuffix.org), commit
 * ${commit} of ${date}.
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 *
 * Changed: comments are removed, names are written in ASCII and the rules are
 * grouped by what follows their first label.
 *
 * Written by scripts/write-data.mjs. Do not edit by hand.
 */

/** The rules of the ICANN part, as \`parent:label,label\` groups. */
export const icannPublicSuffixes: string =
    "${compact(icann)}";

/** The rules of the private part, such as \`github.io\`, in the same form. */
export const privatePublicSuffixes: string =
    "${compact(privatePart)}";
`;

writeFileSync(
    new URL("../src/data/public-suffixes.data.ts", import.meta.url),
    data,
);
writeFileSync(
    new URL("data-hash.json", import.meta.url),
    `${JSON.stringify({ "public-suffixes.data.ts": hashOf(data) }, undefined, 4)}\n`,
);
