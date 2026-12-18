import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { replaceBlock, updateTaskBoard } from "./task-board.mjs";

const block = (name) =>
    `<!-- BEGIN GENERATED ${name}: x -->\n<!-- END GENERATED ${name} -->\n`;

/**
 * Writes a docs folder in a temp directory. The brain lists the modules in the
 * given order, and each module is `{ "T-001-first.md": frontmatter }`.
 *
 * @param {string[]} moduleOrder
 * @param {Record<string, Record<string, string>>} modules
 * @returns {string} The docs folder.
 */
function makeDocs(moduleOrder, modules) {
    const docs = mkdtempSync(path.join(tmpdir(), "sgx4u-task-board-"));
    const modulesDirectory = path.join(docs, "brain", "modules");
    const links = moduleOrder
        .map((name) => `- [${name}](./modules/${name}/README.md)`)
        .join("\n");
    mkdirSync(modulesDirectory, { recursive: true });
    writeFileSync(
        path.join(docs, "brain", "README.md"),
        `<h2 id="modules">M</h2>\n\n${links}\n\n<h2 id="next-up">N</h2>\n\n${block("next-up")}`,
    );
    for (const [name, files] of Object.entries(modules)) {
        mkdirSync(path.join(modulesDirectory, name), { recursive: true });
        writeFileSync(
            path.join(modulesDirectory, name, "README.md"),
            block("tasks"),
        );
        for (const [fileName, frontmatter] of Object.entries(files)) {
            writeFileSync(
                path.join(modulesDirectory, name, fileName),
                `---\n${frontmatter}\n---\n\n# Task\n`,
            );
        }
    }
    return docs;
}

const read = (docs, ...parts) =>
    readFileSync(path.join(docs, "brain", ...parts), "utf8");

test("Next up lists ready tasks in the module order of the brain", async () => {
    const docs = makeDocs(["z", "a"], {
        a: { "T-001-one.md": "id: a/T-001\ntitle: A one\nstatus: todo" },
        z: { "T-001-one.md": "id: z/T-001\ntitle: Z one\nstatus: todo" },
    });
    await updateTaskBoard(docs, false);
    const brain = read(docs, "README.md");
    assert.match(brain, /`done 0 · todo 2 · cancelled 0 · ready 2`/u);
    assert.ok(brain.indexOf("z/T-001") < brain.indexOf("a/T-001"));
    assert.match(brain, /\| 🟢 ready · \*\*next\*\* \|/u);
});

test("a task waits for its depends_on tasks, as a list too", async () => {
    const docs = makeDocs(["a"], {
        a: {
            "T-001-one.md": "id: a/T-001\ntitle: One\nstatus: done",
            "T-002-two.md": "id: a/T-002\ntitle: Two\nstatus: todo",
            "T-003-three.md":
                "id: a/T-003\ntitle: Three\nstatus: todo\ndepends_on:\n    - a/T-001\n    - a/T-002",
        },
    });
    await updateTaskBoard(docs, false);
    const brain = read(docs, "README.md");
    assert.match(brain, /ready 1`/u);
    assert.match(brain, /\[a\/T-002\]\(\.\/modules\/a\/T-002-two\.md\)/u);
    assert.doesNotMatch(brain, /\[a\/T-003\]/u);
    assert.match(read(docs, "modules", "a", "README.md"), /⬜ todo/u);
});

test("a module table is written and aligned for Prettier", async () => {
    const docs = makeDocs(["a"], {
        a: {
            "T-001-one.md": 'id: a/T-001\ntitle: "Quoted"\nstatus: done',
            "T-002-two.md": "id: a/T-002\ntitle: Two\nstatus: cancelled",
        },
    });
    const result = await updateTaskBoard(docs, false);
    assert.deepEqual(result, {
        problems: [],
        stale: ["brain/README.md", "brain/modules/a/README.md"],
    });
    assert.match(
        read(docs, "modules", "a", "README.md"),
        /: Quoted \| — +\| ✅ done +\|\n/u,
    );
    assert.deepEqual(await updateTaskBoard(docs, true), {
        problems: [],
        stale: [],
    });
});

test("--check reports a stale block and writes nothing", async () => {
    const docs = makeDocs(["a"], {
        a: { "T-001-one.md": "id: a/T-001\ntitle: One\nstatus: todo" },
    });
    const before = read(docs, "README.md");
    const result = await updateTaskBoard(docs, true);
    assert.deepEqual(result.stale, [
        "brain/README.md",
        "brain/modules/a/README.md",
    ]);
    assert.equal(read(docs, "README.md"), before);
});

test("an unknown status and a missing dependency are reported, and nothing is written", async () => {
    const docs = makeDocs(["a"], {
        a: {
            "T-001-one.md": "id: a/T-001\ntitle: One\nstatus: doing",
            "T-002-two.md":
                "id: a/T-002\ntitle: Two\nstatus: todo\ndepends_on: [a/T-404]",
        },
    });
    const before = read(docs, "README.md");
    const { problems } = await updateTaskBoard(docs, false);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /T-001-one\.md: "status" must be .*"doing"/u);
    assert.match(problems[1], /T-002-two\.md: "depends_on" names a\/T-404/u);
    assert.equal(read(docs, "README.md"), before);
});

test("a wrong id and a missing marker are reported", async () => {
    const docs = makeDocs(["a"], {
        a: { "T-001-one.md": "id: a/T-009\ntitle: One\nstatus: todo" },
    });
    writeFileSync(path.join(docs, "brain", "modules", "a", "README.md"), "x\n");
    const { problems } = await updateTaskBoard(docs, true);
    assert.match(problems.join("\n"), /"id" is a\/T-009/u);
    assert.match(problems.join("\n"), /a\/README\.md: needs one <!-- BEGIN/u);
});

test("replaceBlock keeps the text around the markers and refuses a missing marker", () => {
    const text = replaceBlock(
        "a\n<!-- BEGIN GENERATED tasks: x -->\nold\n<!-- END GENERATED tasks -->\nb\n",
        "tasks",
        "new",
    );
    assert.match(
        text,
        /^a\n<!-- BEGIN GENERATED tasks: x -->\n\n> 🤖[^\n]*\n\nnew\n\n<!-- END GENERATED tasks -->\nb\n$/u,
    );
    assert.equal(replaceBlock("no markers", "tasks", "new"), undefined);
});

test("without docs the script exits cleanly", () => {
    const root = mkdtempSync(path.join(tmpdir(), "sgx4u-task-board-"));
    const result = spawnSync(
        process.execPath,
        [path.resolve("scripts", "task-board.mjs"), "--check"],
        { cwd: root, encoding: "utf8" },
    );
    assert.equal(result.status, 0);
    assert.match(result.stdout, /nothing to do/u);
});

test("a short depends_on id names a task of the same module", async () => {
    const docs = makeDocs(["a"], {
        a: {
            "T-001-one.md": "id: a/T-001\ntitle: One\nstatus: todo",
            "T-002-two.md":
                "id: a/T-002\ntitle: Two\nstatus: todo\ndepends_on: [T-001]",
        },
    });
    const { problems } = await updateTaskBoard(docs, false);

    assert.deepEqual(problems, []);
    assert.match(read(docs, "README.md"), /ready 1`/u);
    assert.match(read(docs, "modules", "a", "README.md"), /a\/T-001 +\|/u);
});

test("a task that waits on a cancelled task is not ready", async () => {
    const docs = makeDocs(["a"], {
        a: {
            "T-001-one.md": "id: a/T-001\ntitle: One\nstatus: cancelled",
            "T-002-two.md":
                "id: a/T-002\ntitle: Two\nstatus: todo\ndepends_on: [a/T-001]",
        },
    });
    const { problems } = await updateTaskBoard(docs, false);

    assert.deepEqual(problems, []);
    assert.match(read(docs, "README.md"), /cancelled 1 · ready 0`/u);
});

test("a depends_on entry that is no task id is reported", async () => {
    const docs = makeDocs(["a"], {
        a: {
            "T-001-one.md":
                "id: a/T-001\ntitle: One\nstatus: todo\ndepends_on: [not-a-task]",
        },
    });
    const { problems } = await updateTaskBoard(docs, false);

    assert.deepEqual(problems, [
        'a/T-001-one.md: "depends_on" names not-a-task, which is no task',
    ]);
});

test("a task file with Windows line endings is read", async () => {
    const docs = makeDocs(["a"], {
        a: { "T-001-one.md": "id: a/T-001\r\ntitle: One\r\nstatus: todo" },
    });
    writeFileSync(
        path.join(docs, "brain", "modules", "a", "T-001-one.md"),
        "---\r\nid: a/T-001\r\ntitle: One\r\nstatus: todo\r\n---\r\n\r\n# Task\r\n",
    );
    const { problems } = await updateTaskBoard(docs, false);

    assert.deepEqual(problems, []);
});

test("a task in a folder without a README, and a task file with no slug, are reported", async () => {
    const docs = makeDocs(["a"], {
        a: { "T-001-one.md": "id: a/T-001\ntitle: One\nstatus: todo" },
    });
    const modules = path.join(docs, "brain", "modules");
    mkdirSync(path.join(modules, "b"));
    writeFileSync(
        path.join(modules, "b", "T-001-lost.md"),
        "---\nid: b/T-001\ntitle: Lost\nstatus: todo\n---\n",
    );
    writeFileSync(path.join(modules, "a", "T-002.md"), "---\n---\n");
    const { problems } = await updateTaskBoard(docs, false);

    assert.deepEqual(problems.sort(), [
        "a/T-002.md: a task file is named T-nnn-<slug>.md, with three digits and a slug",
        "b/T-001-lost.md: its module has no README.md, so the task is on no board",
    ]);
});

test("a module's sub-modules come right after it, in the order its README links them", async () => {
    const task = (id) => `id: ${id}\ntitle: ${id}\nstatus: todo`;
    const docs = makeDocs(["a", "z"], {
        a: {},
        "a/late": { "T-001-x.md": task("a/late/T-001") },
        "a/early": { "T-001-x.md": task("a/early/T-001") },
        z: { "T-001-x.md": task("z/T-001") },
    });
    const parent = path.join(docs, "brain", "modules", "a", "README.md");
    writeFileSync(
        parent,
        `- [late](./late/README.md)\n- [early](./early/README.md)\n\n${readFileSync(parent, "utf8")}`,
    );
    await updateTaskBoard(docs, false);
    const brain = read(docs, "README.md");

    assert.deepEqual(
        [...brain.matchAll(/\[([a-z/]+\/T-001)\]/gu)].map((match) => match[1]),
        ["a/late/T-001", "a/early/T-001", "z/T-001"],
    );
});
