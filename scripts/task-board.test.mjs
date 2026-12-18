import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { replaceBlock, updateTaskBoard } from "./task-board.mjs";

const block = (name) =>
    `<!-- BEGIN GENERATED ${name}: x -->\n<!-- END GENERATED ${name} -->\n`;

// Writes a docs folder: the brain lists the modules in the given order, and
// each module is `{ "T-001-first.md": frontmatter }`.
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
        /\| Quoted \| — {10}\| ✅ done {6}\|\n/u,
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
