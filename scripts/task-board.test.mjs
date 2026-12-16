import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
    readTask,
    renderTable,
    replaceBlock,
    updateTaskBoard,
    validateTasks,
} from "./task-board.mjs";

function taskText(frontmatter) {
    return `---\n${frontmatter}\n---\n\n# Task\n`;
}

const location = {
    path: "brain/modules/a/T-002-x.md",
    modulePath: "a",
    number: "002",
};

test("depends_on is read in every shape Prettier writes", () => {
    const shapes = [
        "depends_on: [a/T-001, b/T-001]",
        "depends_on:\n    [a/T-001, b/T-001]",
        "depends_on:\n    [\n        a/T-001,\n        b/T-001,\n    ]",
        "depends_on:\n    - a/T-001\n    - b/T-001",
    ];
    for (const shape of shapes) {
        const task = readTask({
            ...location,
            text: taskText(
                `id: a/T-002\ntitle: X\nstatus: todo\n${shape}\nlinks: []`,
            ),
        });
        assert.deepEqual(task.dependsOn, ["a/T-001", "b/T-001"], shape);
    }
    const empty = readTask({
        ...location,
        text: taskText("title: X\nstatus: todo\ndepends_on: []"),
    });
    assert.deepEqual(empty.dependsOn, []);
});

test("a quoted title is unquoted", () => {
    const task = readTask({
        ...location,
        text: taskText('title: "Say \\"hi\\""\nstatus: done'),
    });
    assert.equal(task.title, 'Say "hi"');
});

test("validateTasks names every broken field and accepts a valid done task", () => {
    const problems = validateTasks([
        {
            id: "a/T-001",
            declaredId: "a/T-009",
            path: "p.md",
            modulePath: "a",
            title: "",
            status: "doing",
            dependsOn: ["a/T-404"],
        },
        {
            id: "a/T-002",
            path: "q.md",
            modulePath: "a",
            title: "Done",
            status: "done",
            dependsOn: [],
        },
    ]);
    assert.equal(problems.length, 4);
    assert.doesNotMatch(problems.join("\n"), /q\.md/u);
});

test("renderTable pads emoji cells to two columns", () => {
    assert.equal(
        renderTable([
            ["A", "Status"],
            ["x", "✅ done"],
        ]),
        "| A   | Status  |\n| --- | ------- |\n| x   | ✅ done |",
    );
});

test("replaceBlock keeps the text around the markers and refuses a missing marker", () => {
    const page =
        "a\n<!-- BEGIN GENERATED tasks: x -->\nold\n<!-- END GENERATED tasks -->\nb\n";
    const text = replaceBlock(page, "tasks", "new");
    assert.match(
        text,
        /^a\n<!-- BEGIN GENERATED tasks: x -->\n\n> 🤖[^\n]*\n\nnew\n\n<!-- END GENERATED tasks -->\nb\n$/u,
    );
    assert.equal(replaceBlock("no markers", "tasks", "new"), undefined);
});

test("updateTaskBoard writes the next task and the module table, then finds nothing stale", () => {
    const docs = mkdtempSync(path.join(tmpdir(), "sgx4u-task-board-"));
    const block = (name) =>
        `<!-- BEGIN GENERATED ${name}: x -->\n<!-- END GENERATED ${name} -->\n`;
    mkdirSync(path.join(docs, "brain", "modules", "a"), { recursive: true });
    mkdirSync(path.join(docs, "brain", "modules", "_template"), {
        recursive: true,
    });
    writeFileSync(
        path.join(docs, "brain", "README.md"),
        `<h2 id="modules">M</h2>\n\n- [a](./modules/a/README.md)\n\n${block("next-up")}`,
    );
    writeFileSync(
        path.join(docs, "brain", "modules", "a", "README.md"),
        block("tasks"),
    );
    writeFileSync(
        path.join(docs, "brain", "modules", "_template", "T-000-task-name.md"),
        taskText("title: Template\nstatus: nonsense"),
    );
    writeFileSync(
        path.join(docs, "brain", "modules", "a", "T-001-first.md"),
        taskText("id: a/T-001\ntitle: First\nstatus: done\ndepends_on: []"),
    );
    writeFileSync(
        path.join(docs, "brain", "modules", "a", "T-002-second.md"),
        taskText(
            "id: a/T-002\ntitle: Second\nstatus: todo\ndepends_on: [a/T-001]",
        ),
    );

    const options = { docsDirectory: docs };
    const first = updateTaskBoard({ ...options, check: false });
    assert.deepEqual(first, {
        problems: [],
        stale: ["brain/README.md", "brain/modules/a/README.md"],
    });
    const brain = readFileSync(path.join(docs, "brain", "README.md"), "utf8");
    assert.match(brain, /`done 1 · todo 1 · cancelled 0 · ready 1`/u);
    assert.match(brain, /\[a\/T-002\]\(\.\/modules\/a\/T-002-second\.md\)/u);
    const module = readFileSync(
        path.join(docs, "brain", "modules", "a", "README.md"),
        "utf8",
    );
    assert.match(module, /\| \[a\/T-001\][^\n]*\| ✅ done +\|\n/u);

    assert.deepEqual(updateTaskBoard({ ...options, check: true }), {
        problems: [],
        stale: [],
    });
});
