/**
 * Writes the task board of the docs: the **Next up** list in
 * `docs/brain/README.md` and the task table of every module README.
 *
 * Both sit between `<!-- BEGIN GENERATED next-up … -->` and
 * `<!-- END GENERATED next-up -->` (or `tasks`) markers and are made from the
 * frontmatter of the task files, `docs/brain/modules/<module>/T-nnn-<slug>.md`.
 * Modules are ordered by the links in the brain's **Modules** section and in
 * each module's **Sub-modules** section; a module no list names comes last,
 * by path. The next task is the first `todo` task, in that order, whose
 * `depends_on` tasks are all `done`.
 *
 * `pnpm tasks` runs `node scripts/task-board.mjs`, which rewrites the blocks.
 * `pnpm check` runs it with `--check`, which writes nothing and exits with 1
 * when a block is stale or a task file is wrong: a missing title, a status
 * other than `todo`, `done` or `cancelled`, an id that does not match its
 * path, or a `depends_on` id with no task.
 */

import {
    existsSync,
    readdirSync,
    readFileSync,
    statSync,
    writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(scriptDirectory, "..");

const statuses = new Set(["todo", "done", "cancelled"]);
const warning =
    "> 🤖 Generated from the task files by `pnpm tasks`. Do not edit by hand.";

/**
 * @typedef {object} Task
 * @property {string} id Module path and number, such as `codemap/cli/T-001`.
 * @property {string} path Page path from `docs/`, such as `brain/modules/x/T-001-y.md`.
 * @property {string} modulePath Module path, such as `codemap/cli`.
 * @property {string} title Task title.
 * @property {string} status `todo`, `done` or `cancelled`.
 * @property {string[]} dependsOn Ids of the tasks this one waits for.
 */

/**
 * @typedef {object} Page
 * @property {string} path Page path from `docs/`.
 * @property {string} filePath Absolute file path.
 * @property {"brain" | "module"} kind The brain entry or a module README.
 * @property {string} modulePath Module path; empty for the brain.
 * @property {string} text Page text.
 */

/**
 * Reads the docs, renders every block and writes the pages that changed,
 * or, with `check`, only reports them.
 *
 * @param {object} options
 * @param {string} options.docsDirectory The `docs` folder.
 * @param {boolean} options.check True to write nothing.
 * @returns {{ problems: string[], stale: string[] }} Task file problems, and the pages whose blocks changed or are stale.
 */
export function updateTaskBoard({ docsDirectory, check }) {
    const { pages, tasks } = readDocs(docsDirectory);
    const problems = validateTasks(tasks);
    const ordered = orderModules(pages).flatMap((modulePath) =>
        tasks.filter((task) => task.modulePath === modulePath),
    );
    const readyTasks = findReadyTasks(ordered);
    const readyIds = new Set(readyTasks.map(({ id }) => id));

    const stale = [];
    for (const page of pages) {
        const name = page.kind === "brain" ? "next-up" : "tasks";
        const content =
            page.kind === "brain"
                ? renderNextUp(ordered, readyTasks)
                : renderTaskTable(
                      ordered.filter(
                          (task) => task.modulePath === page.modulePath,
                      ),
                      readyIds,
                  );
        const text = replaceBlock(page.text, name, content);
        if (text === undefined) {
            problems.push(
                `${page.path}: there must be one <!-- BEGIN GENERATED ${name} … --> marker and one <!-- END GENERATED ${name} --> after it`,
            );
        } else if (text !== page.text) {
            stale.push(page.path);
            if (!check && problems.length === 0) {
                writeFileSync(page.filePath, text);
            }
        }
    }
    return { problems, stale };
}

/**
 * Lists the brain entry, every module README and every task file.
 * A folder whose name starts with `_`, such as `_template`, is skipped.
 *
 * @param {string} docsDirectory The `docs` folder.
 * @returns {{ pages: Page[], tasks: Task[] }} Pages with blocks, and the tasks.
 */
export function readDocs(docsDirectory) {
    const brainPath = path.join(docsDirectory, "brain", "README.md");
    /** @type {Page[]} */
    const pages = [
        {
            path: "brain/README.md",
            filePath: brainPath,
            kind: "brain",
            modulePath: "",
            text: readFileSync(brainPath, "utf8"),
        },
    ];
    /** @type {Task[]} */
    const tasks = [];

    const walk = (modulePath) => {
        const directory = path.join(
            docsDirectory,
            "brain",
            "modules",
            ...modulePath.split("/"),
        );
        for (const name of readdirSync(directory).sort()) {
            const filePath = path.join(directory, name);
            const pagePath = `brain/modules/${modulePath}/${name}`;
            if (statSync(filePath).isDirectory()) {
                if (!name.startsWith("_")) {
                    walk(`${modulePath}/${name}`);
                }
            } else if (name === "README.md") {
                pages.push({
                    path: pagePath,
                    filePath,
                    kind: "module",
                    modulePath,
                    text: readFileSync(filePath, "utf8"),
                });
            } else {
                const number = /^T-(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/u.exec(
                    name,
                )?.[1];
                if (number !== undefined) {
                    tasks.push(
                        readTask({
                            text: readFileSync(filePath, "utf8"),
                            path: pagePath,
                            modulePath,
                            number,
                        }),
                    );
                }
            }
        }
    };
    const modulesDirectory = path.join(docsDirectory, "brain", "modules");
    for (const name of readdirSync(modulesDirectory).sort()) {
        if (
            !name.startsWith("_") &&
            statSync(path.join(modulesDirectory, name)).isDirectory()
        ) {
            walk(name);
        }
    }
    return { pages, tasks };
}

/**
 * Reads the frontmatter keys a block needs from one task file.
 *
 * @param {object} options
 * @param {string} options.text Page text.
 * @param {string} options.path Page path from `docs/`.
 * @param {string} options.modulePath Module path.
 * @param {string} options.number Task number, three digits.
 * @returns {Task & { declaredId: string | undefined }} The task, with the `id` the file declares.
 */
export function readTask({ text, path: pagePath, modulePath, number }) {
    const frontmatter =
        /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*\r?$/mu.exec(text)?.[1] ?? "";
    const lines = frontmatter.split(/\r?\n/u);
    const value = (key) => {
        const line = lines.find((entry) => entry.startsWith(`${key}:`));
        return line === undefined
            ? undefined
            : unquote(line.slice(key.length + 1).trim());
    };

    const dependsOn = [];
    const start = lines.findIndex((line) => line.startsWith("depends_on:"));
    if (start !== -1) {
        // Prettier may wrap a long `[a, b]` list over the next lines.
        let inline = lines[start].slice("depends_on:".length).trim();
        if (inline === "" && /^\s+\[/u.test(lines[start + 1] ?? "")) {
            for (const line of lines.slice(start + 1)) {
                inline += line.trim();
                if (line.includes("]")) {
                    break;
                }
            }
        }
        if (inline.startsWith("[")) {
            dependsOn.push(
                ...inline
                    .slice(1, inline.indexOf("]"))
                    .split(",")
                    .map((entry) => unquote(entry.trim()))
                    .filter((entry) => entry !== ""),
            );
        } else {
            for (const line of lines.slice(start + 1)) {
                const item = /^\s+-\s+(.+)$/u.exec(line)?.[1];
                if (item === undefined) {
                    break;
                }
                dependsOn.push(unquote(item.trim()));
            }
        }
    }

    return {
        id: `${modulePath}/T-${number}`,
        declaredId: value("id"),
        path: pagePath,
        modulePath,
        title: value("title") ?? "",
        status: value("status") ?? "",
        dependsOn,
    };
}

function unquote(text) {
    const quoted = /^"(.*)"$|^'(.*)'$/u.exec(text);
    if (quoted === null) {
        return text;
    }
    return quoted[1] !== undefined
        ? quoted[1].replaceAll('\\"', '"').replaceAll("\\\\", "\\")
        : quoted[2].replaceAll("''", "'");
}

/**
 * Lists what is wrong in the task files.
 *
 * @param {(Task & { declaredId?: string })[]} tasks Every task.
 * @returns {string[]} One `path: message` line per problem.
 */
export function validateTasks(tasks) {
    const ids = new Set(tasks.map(({ id }) => id));
    const problems = [];
    for (const task of tasks) {
        const report = (message) => problems.push(`${task.path}: ${message}`);
        if (task.declaredId !== undefined && task.declaredId !== task.id) {
            report(
                `"id" is ${task.declaredId}, but the path makes it ${task.id}`,
            );
        }
        if (task.title === "") {
            report('"title" is missing');
        }
        if (!statuses.has(task.status)) {
            report(
                `"status" must be todo, done or cancelled, not "${task.status}"`,
            );
        }
        for (const id of task.dependsOn) {
            if (!ids.has(id)) {
                report(`"depends_on" names ${id}, which is no task`);
            }
        }
    }
    return problems;
}

/**
 * Orders the module paths: the brain's **Modules** list first, then each
 * module's own **Sub-modules** list, depth first.
 *
 * @param {Page[]} pages The brain entry and the module READMEs.
 * @returns {string[]} Module paths in search order.
 */
export function orderModules(pages) {
    const modules = pages.filter(({ kind }) => kind === "module");
    const brain = pages.find(({ kind }) => kind === "brain");
    const childrenOf = (parent) => {
        const list =
            parent === ""
                ? listLinkedModules(brain, "modules")
                : listLinkedModules(
                      modules.find(({ modulePath }) => modulePath === parent),
                      "sub-modules",
                  );
        const place = (modulePath) => {
            const index = list.indexOf(modulePath);
            return index === -1 ? list.length : index;
        };
        return modules
            .map(({ modulePath }) => modulePath)
            .filter(
                (modulePath) =>
                    modulePath.split("/").slice(0, -1).join("/") === parent,
            )
            .sort(
                (left, right) =>
                    place(left) - place(right) ||
                    (left < right ? -1 : left > right ? 1 : 0),
            );
    };
    const walk = (parent) =>
        childrenOf(parent).flatMap((child) => [child, ...walk(child)]);
    return walk("");
}

function listLinkedModules(page, sectionId) {
    if (page === undefined) {
        return [];
    }
    const heading = new RegExp(
        `<h2\\b[^>]*\\bid="${sectionId}"[^>]*>`,
        "u",
    ).exec(page.text);
    if (heading === null) {
        return [];
    }
    const next = page.text.indexOf("<h2", heading.index + 3);
    const section = page.text.slice(
        heading.index,
        next === -1 ? page.text.length : next,
    );
    const prefix = "brain/modules/";
    const targets = [...section.matchAll(/\]\(([^)\s#]+)(?:#[^)\s]*)?\)/gu)]
        .map(([, target]) =>
            path.posix.join(path.posix.dirname(page.path), target),
        )
        .filter(
            (target) =>
                target.startsWith(prefix) &&
                target.endsWith("/README.md") &&
                target !== page.path,
        )
        .map((target) => target.slice(prefix.length, -"/README.md".length));
    return [...new Set(targets)];
}

/**
 * The `todo` tasks whose `depends_on` tasks are all `done`, in order.
 *
 * @param {Task[]} tasks Every task, in search order.
 * @returns {Task[]} The ready tasks.
 */
export function findReadyTasks(tasks) {
    const done = new Set(
        tasks.filter(({ status }) => status === "done").map(({ id }) => id),
    );
    return tasks.filter(
        ({ status, dependsOn }) =>
            status === "todo" && dependsOn.every((id) => done.has(id)),
    );
}

/**
 * Renders the **Next up** block: the counts, then the ready tasks.
 *
 * @param {Task[]} tasks Every task, in search order.
 * @param {Task[]} readyTasks The ready tasks.
 * @returns {string} Block content.
 */
export function renderNextUp(tasks, readyTasks) {
    const count = (status) =>
        tasks.filter((task) => task.status === status).length;
    const todo = count("todo");
    const counts = `\`done ${count("done")} · todo ${todo} · cancelled ${count("cancelled")} · ready ${readyTasks.length}\``;
    if (readyTasks.length === 0) {
        const reason =
            todo === 0
                ? "there is no task left to do"
                : "every `todo` task depends on one that is not `done`";
        return `${counts}\n\nNothing is ready: ${reason}.`;
    }
    const table = renderTable([
        ["Order", "Task", "Title", "Depends on", "Status"],
        ...readyTasks.map((task, index) => [
            String(index + 1),
            `[${task.id}](${task.path.replace(/^brain\//u, "./")})`,
            task.title,
            formatDependencies(task),
            index === 0 ? "🟢 ready · **next**" : "🟢 ready",
        ]),
    ]);
    return `${counts}\n\n${table}`;
}

/**
 * Renders one module's task table.
 *
 * @param {Task[]} tasks The module's own tasks, by number.
 * @param {Set<string>} readyIds Ids of the ready tasks.
 * @returns {string} Block content.
 */
export function renderTaskTable(tasks, readyIds) {
    if (tasks.length === 0) {
        return "No tasks yet.";
    }
    return renderTable([
        ["ID", "Task", "Depends on", "Status"],
        ...tasks.map((task) => [
            `[${task.id}](./${path.posix.basename(task.path)})`,
            task.title,
            formatDependencies(task),
            formatStatus(task, readyIds),
        ]),
    ]);
}

function formatDependencies(task) {
    return task.dependsOn.length === 0 ? "—" : task.dependsOn.join(", ");
}

function formatStatus(task, readyIds) {
    switch (task.status) {
        case "todo":
            return readyIds.has(task.id) ? "🟢 ready" : "⬜ todo";
        case "cancelled":
            return "⛔️ cancelled";
        default:
            return "✅ done";
    }
}

/**
 * Renders a Markdown table padded to Prettier's column widths.
 *
 * @param {string[][]} rows Header row, then the body rows.
 * @returns {string} The table.
 */
export function renderTable(rows) {
    const cells = rows.map((row) =>
        row.map((text) =>
            text.replaceAll(/\s+/gu, " ").trim().replaceAll("|", "\\|"),
        ),
    );
    const widths = cells[0].map((_, column) =>
        Math.max(3, ...cells.map((row) => textWidth(row[column] ?? ""))),
    );
    const formatRow = (row) =>
        `| ${row.map((cell, column) => cell + " ".repeat(widths[column] - textWidth(cell))).join(" | ")} |`;
    const [header, ...body] = cells;
    return [
        formatRow(header),
        `| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`,
        ...body.map(formatRow),
    ].join("\n");
}

const emoji =
    /[#*0-9]️?⃣|\p{Regional_Indicator}{2}|(?:(?![#*0-9])\p{Emoji})(?:\p{Emoji_Modifier}|️)?(?:‍\p{Emoji}(?:\p{Emoji_Modifier}|️)?)*/gu;
const textPictograph = /^(?!\p{Emoji_Modifier_Base})\P{Emoji_Presentation}$/u;
const zeroWidth = /[\p{Mn}\p{Me}\p{Cc}]/gu;
const wide =
    /[ᄀ-ᅟ⺀-〾ぁ-꓏ꥠ-ꥼ가-힣豈-﫿︐-︙︰-﹫！-｠￠-￦\u{20000}-\u{3FFFD}]/gu;

/**
 * The width Prettier gives a table cell: an emoji or a wide character counts two.
 *
 * @param {string} text Cell text.
 * @returns {number} Width in columns.
 */
export function textWidth(text) {
    return [
        ...text
            .replaceAll(emoji, (match) =>
                textPictograph.test(match) ? " " : "  ",
            )
            .replaceAll(zeroWidth, "")
            .replaceAll(wide, "  "),
    ].length;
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
            new RegExp(`<!-- BEGIN GENERATED ${name}(?=[:\\s])[^>]*-->`, "gu"),
        ),
    ];
    const ends = [
        ...text.matchAll(new RegExp(`<!-- END GENERATED ${name} -->`, "gu")),
    ];
    if (
        begins.length !== 1 ||
        ends.length !== 1 ||
        ends[0].index < begins[0].index
    ) {
        return undefined;
    }
    const start = begins[0].index + begins[0][0].length;
    const end = ends[0].index;
    const block = `\n\n${warning}\n\n${content}\n\n`;
    if (text.slice(start, end).replaceAll("\r\n", "\n") === block) {
        return text;
    }
    const first = text.indexOf("\n");
    const windows = first > 0 && text[first - 1] === "\r";
    return (
        text.slice(0, start) +
        (windows ? block.replaceAll("\n", "\r\n") : block) +
        text.slice(end)
    );
}

function main() {
    const check = process.argv.includes("--check");
    const docsDirectory = path.join(repositoryRoot, "docs");
    if (!existsSync(path.join(docsDirectory, "brain", "README.md"))) {
        console.log("task-board: no docs/brain/README.md, nothing to do.");
        return;
    }
    const { problems, stale } = updateTaskBoard({
        docsDirectory,
        check,
    });
    for (const problem of problems) {
        console.error(`task-board: docs/${problem}`);
    }
    if (problems.length > 0) {
        console.error("task-board: nothing was written.");
        process.exitCode = 1;
        return;
    }
    if (check) {
        for (const page of stale) {
            console.error(`task-board: docs/${page} is stale; run pnpm tasks.`);
        }
        console.log(`task-board: ${stale.length} stale block(s).`);
        process.exitCode = stale.length > 0 ? 1 : 0;
        return;
    }
    console.log(`task-board: ${stale.length} block(s) updated.`);
    for (const page of stale) {
        console.log(`    docs/${page}`);
    }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
    main();
}
