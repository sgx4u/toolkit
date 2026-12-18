/**
 * Writes the task board of the docs: the **Next up** list in
 * `docs/brain/README.md` and the task table of every module README.
 *
 * Each sits between `<!-- BEGIN GENERATED next-up … -->` and
 * `<!-- END GENERATED next-up -->` (or `tasks`) markers and is made from the
 * frontmatter of the task files, `docs/brain/modules/<module>/T-nnn-<slug>.md`.
 * Modules are searched in the order the links of the brain's **Modules**
 * section name them, and inside a module its own tasks come first, then its
 * sub-modules in the order its README links them; a module that is not linked
 * comes after its linked siblings, by name. The next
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
    const found = { modulePaths: [], tasks: [], problems: [] };
    readModules(modulesDirectory, "", found);
    const { tasks } = found;
    const problems = [
        ...found.problems,
        ...tasks
            .filter((task) => !found.modulePaths.includes(task.modulePath))
            .map(
                (task) =>
                    `${task.modulePath}/${task.fileName}: its module has no README.md, so the task is on no board`,
            ),
        ...validateTasks(tasks),
    ];
    const modulePaths = orderModules(
        found.modulePaths,
        readFileSync(brainFile, "utf8"),
        modulesDirectory,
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

/**
 * Collects module paths and tasks below a directory into `found`. Folders
 * that start with `_`, such as `_template`, hold examples, not modules.
 *
 * @param {string} directory
 * @param {string} modulePath Module path of `directory`, empty at the top.
 * @param {{ modulePaths: string[], tasks: object[], problems: string[] }} found Filled in. `problems` gets each file that starts like a task file and is not named as one.
 */
function readModules(directory, modulePath, found) {
    // The engine does not promise an order for a folder's entries, and task
    // order is the order to work them, so entries are read by name.
    const entries = readdirSync(directory, { withFileTypes: true }).sort(
        (left, right) => (left.name < right.name ? -1 : 1),
    );
    for (const entry of entries) {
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
        } else if (/^T-\d.*\.md$/u.test(entry.name)) {
            found.problems.push(
                `${childPath}: a task file is named T-nnn-<slug>.md, with three digits and a slug`,
            );
        }
    }
}

/**
 * Reads a task file's frontmatter, which is flat `key: value` lines.
 * `depends_on` is `[a, b]` or an indented `- a` list. Every entry is kept: a
 * short `T-nnn` names a task of the same module, and an entry that is no task
 * id stays as written, so the check reports it. Windows line endings are read
 * as Unix ones.
 *
 * @param {string} text
 * @param {string} fileName
 * @param {string} modulePath
 * @param {string} number The three digits of the file name.
 * @returns {Task & { declaredId?: string }}
 */
function readTask(text, fileName, modulePath, number) {
    const frontmatter =
        /^---\n([\s\S]*?)\n---/u.exec(text.replaceAll("\r\n", "\n"))?.[1] ?? "";
    const value = (key) =>
        new RegExp(`^${key}:[ \\t]*(.*)$`, "mu")
            .exec(frontmatter)?.[1]
            .replace(/^"(.*)"$/u, "$1");
    const dependsOn = (
        /^depends_on:(.*(?:\n[ \t].*)*)/mu.exec(frontmatter)?.[1] ?? ""
    )
        .replace(/[[\],"']/gu, " ")
        .split(/\s+/u)
        .filter((entry) => entry !== "" && entry !== "-")
        .map((entry) =>
            /^T-\d{3}$/u.test(entry) ? `${modulePath}/${entry}` : entry,
        );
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

/**
 * Finds what is wrong in the task files.
 *
 * @param {(Task & { declaredId?: string })[]} tasks
 * @returns {string[]} One message per problem.
 */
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

/**
 * Orders modules as the next-task rule searches them: top-level modules by
 * the links in the brain's **Modules** section, and inside a module its own
 * path first, then its sub-modules by the links in its README. A module that
 * is not linked comes after its linked siblings, by name.
 *
 * @param {string[]} modulePaths
 * @param {string} brainText
 * @param {string} modulesDirectory The `brain/modules` folder.
 * @returns {string[]}
 */
function orderModules(modulePaths, brainText, modulesDirectory) {
    const section = /id="modules"[\s\S]*?(?=<h2|$)/u.exec(brainText)?.[0] ?? "";
    /** @type {Map<string, string[]>} */
    const linkedChildren = new Map([
        [
            "",
            [
                ...section.matchAll(
                    /\]\(\.\/modules\/([^)#/]+)\/README\.md\)/gu,
                ),
            ].map((match) => match[1]),
        ],
    ]);
    /** Reads the sub-modules a module's README links, in order. */
    const readLinkedChildren = (parentPath) => {
        if (!linkedChildren.has(parentPath)) {
            const readme = path.join(modulesDirectory, parentPath, "README.md");
            const text = existsSync(readme) ? readFileSync(readme, "utf8") : "";
            linkedChildren.set(
                parentPath,
                [...text.matchAll(/\]\(\.\/([^)#/]+)\/README\.md\)/gu)].map(
                    (match) => match[1],
                ),
            );
        }
        return linkedChildren.get(parentPath) ?? [];
    };
    /** The place of each segment among its siblings, then its name. */
    const sortKey = (modulePath) =>
        modulePath.split("/").map((segment, depth, segments) => {
            const linked = readLinkedChildren(
                segments.slice(0, depth).join("/"),
            );
            const place = linked.indexOf(segment);
            return [place === -1 ? linked.length : place, segment];
        });
    const keys = new Map(modulePaths.map((name) => [name, sortKey(name)]));

    return modulePaths.sort((left, right) => {
        const leftKey = keys.get(left) ?? [];
        const rightKey = keys.get(right) ?? [];
        for (let depth = 0; depth < leftKey.length; depth += 1) {
            // A module comes before its own sub-modules.
            if (depth >= rightKey.length) return 1;
            const [leftPlace, leftName] = leftKey[depth];
            const [rightPlace, rightName] = rightKey[depth];
            if (leftPlace !== rightPlace) return leftPlace - rightPlace;
            if (leftName !== rightName) return leftName < rightName ? -1 : 1;
        }
        return leftKey.length - rightKey.length;
    });
}

/**
 * Finds the `todo` tasks whose `depends_on` tasks are all `done`.
 *
 * A `cancelled` dependency is not `done`, so a task that waits on one stays
 * off the list. The work it waited for was never built, and only the Owner
 * can say whether the waiting task still makes sense: the Owner removes the
 * entry from `depends_on` or cancels the waiting task too.
 *
 * @param {Task[]} tasks
 * @returns {Set<string>} Task ids.
 */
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

/**
 * Renders the **Next up** block: the counts and the table of ready tasks.
 *
 * @param {Task[]} tasks
 * @param {Set<string>} readyIds
 * @returns {string}
 */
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
    // Rows are in the order to work them; the table stays at three columns.
    const rows = ready.map((task, index) => [
        `[${task.id}](./modules/${task.modulePath}/${task.fileName}): ${task.title}`,
        formatDependencies(task),
        index === 0 ? "🟢 ready · **next**" : "🟢 ready",
    ]);
    return `${counts}\n\n${renderTable(["Task", "Depends on", "Status"], rows)}`;
}

/**
 * Renders the task table of one module.
 *
 * @param {Task[]} tasks
 * @param {Set<string>} readyIds
 * @returns {string}
 */
function renderTaskTable(tasks, readyIds) {
    if (tasks.length === 0) {
        return "No tasks yet.";
    }
    return renderTable(
        ["Task", "Depends on", "Status"],
        tasks.map((task) => [
            `[${task.id}](./${task.fileName}): ${task.title}`,
            formatDependencies(task),
            readyIds.has(task.id)
                ? "🟢 ready"
                : (statusLabels[task.status] ?? task.status),
        ]),
    );
}

/**
 * Lists a task's dependencies, or a dash when it has none.
 *
 * @param {Task} task
 * @returns {string}
 */
function formatDependencies(task) {
    return task.dependsOn.length === 0 ? "—" : task.dependsOn.join(", ");
}

/**
 * Renders a Markdown table in plain rows; Prettier aligns the columns later.
 *
 * @param {string[]} header
 * @param {string[][]} rows
 * @returns {string}
 */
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

/**
 * Formats Markdown with the Prettier config that applies to `file`.
 *
 * @param {string} markdown
 * @param {string} file
 * @returns {Promise<string>}
 */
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

/** Writes the blocks, or with `--check` only reports the stale ones. */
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
