import type { TaskType } from "../collect-tasks/collect-tasks.type.js";
import { findReadyTasks } from "../find-ready-tasks/find-ready-tasks.js";
import { orderModules } from "../order-modules/order-modules.js";
import type { DocType } from "../read-docs/read-docs.type.js";
import { renderNextUp } from "../render-next-up/render-next-up.js";
import { renderTaskTable } from "../render-task-table/render-task-table.js";
import type { GeneratedBlockType } from "./render-blocks.type.js";

/**
 * Renders every generated block of the docs: the **Next up** list of
 * `brain/README.md`, and the task table of each module README.
 */
export function renderBlocks(options: {
    docs: readonly DocType[];
    tasks: readonly TaskType[];
    repositoryUrl: string | undefined;
}): GeneratedBlockType[] {
    const { docs, tasks, repositoryUrl } = options;
    const ordered = orderModules(docs).flatMap((modulePath) =>
        tasks.filter((task) => task.modulePath === modulePath),
    );
    const readyTasks = findReadyTasks(ordered);
    const readyIds = new Set(readyTasks.map(({ id }) => id));

    return docs.flatMap((doc): GeneratedBlockType[] => {
        if (doc.kind === "brain") {
            return [
                {
                    path: doc.path,
                    name: "next-up",
                    content: renderNextUp({ tasks: ordered, readyTasks }),
                },
            ];
        }

        return doc.kind === "module"
            ? [
                  {
                      path: doc.path,
                      name: "tasks",
                      content: renderTaskTable({
                          tasks: ordered.filter(
                              (task) => task.modulePath === doc.modulePath,
                          ),
                          readyIds,
                          repositoryUrl,
                      }),
                  },
              ]
            : [];
    });
}
