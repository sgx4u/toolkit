/**
 * Writes the task board of the docs: the **Next up** list in
 * `docs/brain/README.md` and the task table of every module README.
 *
 * Each sits between `<!-- BEGIN GENERATED next-up … -->` and
 * `<!-- END GENERATED next-up -->` (or `tasks`) markers and is made from the
 * frontmatter of the task files, `docs/brain/modules/<module>/T-nnn-<slug>.md`.
 * Modules are searched in the order the links of the brain's **Modules**
 * section name them; a module it does not link comes last, by path. The next
 * task is the first `todo` task in that order whose `depends_on` tasks are all
 * `done`.
 *
 * `pnpm tasks` runs `node scripts/task-board.mjs`, which rewrites the blocks.
 * `--check` writes nothing and exits with 1 when a block is stale or a task
 * file is wrong. Blocks are formatted with Prettier, so `prettier --check`
 * accepts what is written.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { format, resolveConfig } from "prettier";

const statuses = ["todo", "done", "cancelled"];
const statusLabels = {
    todo: "⬜ todo",
    done: "✅ done",
    cancelled: "⛔️ cancelled",
};
const warning =
    "> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.";

/**
 * @typedef {object} Task
 * @property {string} id Module path and number, such as `array/T-001`.
 * @property {string} fileName File name, such as `T-001-verify-array.md`.
 * @property {string} modulePath Module path, such as `array`.
 * @property {string} title Task title.
 * @property {string} status `todo`, `done` or `cancelled`.
 * @property {string[]} dependsOn Ids of the tasks this one waits for.
 */

/**
 * Renders every block and writes the pages that changed, or, with `check`,
 * only reports them.
 *
 * @param {string} docsDirectory The `docs` folder.
 * @param {boolean} check True to write nothing.
 * @returns {Promise<{ problems: string[], stale: string[] }>} What is wrong in the task files and markers, and the pages whose block is stale.
 */
export async function updateTaskBoard(docsDirectory, check) {
    const modulesDirectory = path.join(docsDirectory, "brain", "modules");
    const brainFile = path.join(docsDirectory, "brain", "README.md");
    const found = { modulePaths: [], tasks: [] };
    readModules(modulesDirectory, "", found);
    const { tasks } = found;
    const problems = validateTasks(tasks);
    const modulePaths = orderModules(
        found.modulePaths,
        readFileSync(brainFile, "utf8"),
    );
    const ordered = modulePaths.flatMap((modulePath) =>
        tasks.filter((task) => task.modulePath === modulePath),
    );
    const readyIds = findReadyIds(ordered);

    const pages = [
        {
            file: brainFile,
            name: "next-up",
            content: renderNextUp(ordered, readyIds),
        },
        ...modulePaths.map((modulePath) => ({
            file: path.join(modulesDirectory, modulePath, "README.md"),
            name: "tasks",
            content: renderTaskTable(
                ordered.filter((task) => task.modulePath === modulePath),
                readyIds,
            ),
        })),
    ];
    const updates = [];
    for (const { file, name, content } of pages) {
        const text = readFileSync(file, "utf8");
        const block = await formatMarkdown(content, file);
        const updated = replaceBlock(text, name, block);
        const page = path.relative(docsDirectory, file).replaceAll("\\", "/");
        if (updated === undefined) {
            problems.push(
                `${page}: needs one <!-- BEGIN GENERATED ${name} … --> marker, then one <!-- END GENERATED ${name} -->`,
            );
        } else if (updated !== text) {
            updates.push({ file, page, updated });
        }
    }
    if (!check && problems.length === 0) {
        for (const { file, updated } of updates) {
            writeFileSync(file, updated);
        }
    }
    return { problems, stale: updates.map(({ page }) => page) };
}

// Folders that start with `_`, such as `_template`, hold examples, not modules.
function readModules(directory, modulePath, found) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const childPath =
            modulePath === "" ? entry.name : `${modulePath}/${entry.name}`;
        const match = /^T-(\d{3})-.+\.md$/u.exec(entry.name);
        if (entry.isDirectory() && !entry.name.startsWith("_")) {
            readModules(path.join(directory, entry.name), childPath, found);
        } else if (entry.name === "README.md" && modulePath !== "") {
            found.modulePaths.push(modulePath);
        } else if (match !== null) {
            const text = readFileSync(path.join(directory, entry.name), "utf8");
            found.tasks.push(readTask(text, entry.name, modulePath, match[1]));
        }
    }
}

// The frontmatter is flat `key: value` lines. `depends_on` is `[a, b]` or an
// indented `- a` list; the ids are found in the lines under the key.
function readTask(text, fileName, modulePath, number) {
    const frontmatter = /^---\n([\s\S]*?)\n---/u.exec(text)?.[1] ?? "";
    const value = (key) =>
        new RegExp(`^${key}:[ \\t]*(.*)$`, "mu")
            .exec(frontmatter)?.[1]
            .replace(/^"(.*)"$/u, "$1");
    const dependsOn =
        /^depends_on:(.*(?:\n[ \t].*)*)/mu
            .exec(frontmatter)?.[1]
            .match(/[\w-]+(?:\/[\w-]+)*\/T-\d{3}/gu) ?? [];
    return {
        id: `${modulePath}/T-${number}`,
        declaredId: value("id"),
        fileName,
        modulePath,
        title: value("title") ?? "",
        status: value("status") ?? "",
        dependsOn,
    };
}

function validateTasks(tasks) {
    const problems = [];
    const seen = new Set();
    for (const task of tasks) {
        const report = (message) =>
            problems.push(`${task.modulePath}/${task.fileName}: ${message}`);
        if (seen.has(task.id)) {
            report(`a second file with the number of ${task.id}`);
        }
        seen.add(task.id);
        if (task.declaredId !== task.id) {
            report(
                `"id" is ${task.declaredId}, but the path makes it ${task.id}`,
            );
        }
        if (task.title === "") {
            report('"title" is missing');
        }
        if (!statuses.includes(task.status)) {
            report(
                `"status" must be ${statuses.join(", ")}, not "${task.status}"`,
            );
        }
    }
    for (const task of tasks) {
        for (const id of task.dependsOn.filter((id) => !seen.has(id))) {
            problems.push(
                `${task.modulePath}/${task.fileName}: "depends_on" names ${id}, which is no task`,
            );
        }
    }
    return problems;
}

// The links in the brain's **Modules** section, in order; the rest by path.
function orderModules(modulePaths, brainText) {
    const section = /id="modules"[\s\S]*?(?=<h2|$)/u.exec(brainText)?.[0] ?? "";
    const linked = [
        ...section.matchAll(/\]\(\.\/modules\/([^)#]+)\/README\.md\)/gu),
    ].map((match) => match[1]);
    const place = (modulePath) =>
        linked.includes(modulePath)
            ? linked.indexOf(modulePath)
            : linked.length;
    return modulePaths.sort(
        (left, right) =>
            place(left) - place(right) ||
            (left < right ? -1 : left > right ? 1 : 0),
    );
}

function findReadyIds(tasks) {
    const done = new Set(
        tasks.filter(({ status }) => status === "done").map(({ id }) => id),
    );
    return new Set(
        tasks
            .filter(
                ({ status, dependsOn }) =>
                    status === "todo" && dependsOn.every((id) => done.has(id)),
            )
            .map(({ id }) => id),
    );
}

function renderNextUp(tasks, readyIds) {
    const count = (status) =>
        tasks.filter((task) => task.status === status).length;
    const ready = tasks.filter((task) => readyIds.has(task.id));
    const counts = `\`done ${count("done")} · todo ${count("todo")} · cancelled ${count("cancelled")} · ready ${ready.length}\``;
    if (ready.length === 0) {
        const reason =
            count("todo") === 0
                ? "there is no task left to do"
                : "every `todo` task depends on one that is not `done`";
        return `${counts}\n\nNothing is ready: ${reason}.`;
    }
    const rows = ready.map((task, index) => [
        String(index + 1),
        `[${task.id}](./modules/${task.modulePath}/${task.fileName})`,
        task.title,
        formatDependencies(task),
        index === 0 ? "🟢 ready · **next**" : "🟢 ready",
    ]);
    return `${counts}\n\n${renderTable(["Order", "Task", "Title", "Depends on", "Status"], rows)}`;
}

function renderTaskTable(tasks, readyIds) {
    if (tasks.length === 0) {
        return "No tasks yet.";
    }
    return renderTable(
        ["ID", "Task", "Depends on", "Status"],
        tasks.map((task) => [
            `[${task.id}](./${task.fileName})`,
            task.title,
            formatDependencies(task),
            readyIds.has(task.id)
                ? "🟢 ready"
                : (statusLabels[task.status] ?? task.status),
        ]),
    );
}

function formatDependencies(task) {
    return task.dependsOn.length === 0 ? "—" : task.dependsOn.join(", ");
}

// Plain rows; Prettier aligns the columns afterwards.
function renderTable(header, rows) {
    const line = (cells) => `| ${cells.join(" | ")} |`;
    return [
        line(header),
        line(header.map(() => "---")),
        ...rows.map((cells) =>
            line(cells.map((cell) => cell.replaceAll("|", "\\|"))),
        ),
    ].join("\n");
}

async function formatMarkdown(markdown, file) {
    const config = await resolveConfig(file);
    return (await format(markdown, { ...config, parser: "markdown" })).trim();
}

/**
 * Puts `content` between the block's markers, keeping every other byte.
 *
 * @param {string} text Page text.
 * @param {string} name Block name, `next-up` or `tasks`.
 * @param {string} content Block content.
 * @returns {string | undefined} The new text, or undefined when the markers are missing or repeated.
 */
export function replaceBlock(text, name, content) {
    const begins = [
        ...text.matchAll(
            new RegExp(`<!-- BEGIN GENERATED ${name}\\b.*?-->`, "gu"),
        ),
    ];
    const end = `<!-- END GENERATED ${name} -->`;
    const endIndex = text.indexOf(end);
    if (
        begins.length !== 1 ||
        endIndex === -1 ||
        endIndex !== text.lastIndexOf(end) ||
        endIndex < begins[0].index
    ) {
        return undefined;
    }
    const start = begins[0].index + begins[0][0].length;
    return `${text.slice(0, start)}\n\n${warning}\n\n${content}\n\n${text.slice(endIndex)}`;
}

async function main() {
    const check = process.argv.includes("--check");
    const docsDirectory = path.resolve("docs");
    if (!existsSync(path.join(docsDirectory, "brain", "README.md"))) {
        console.log("task-board: no docs/brain/README.md, nothing to do.");
        return;
    }
    const { problems, stale } = await updateTaskBoard(docsDirectory, check);
    for (const problem of problems) {
        console.error(`task-board: docs/${problem}`);
    }
    if (problems.length > 0) {
        console.error("task-board: nothing was written.");
        process.exitCode = 1;
        return;
    }
    for (const page of stale) {
        console.log(
            `task-board: docs/${page} ${check ? "is stale; run pnpm tasks." : "updated."}`,
        );
    }
    process.exitCode = check && stale.length > 0 ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
    await main();
}
