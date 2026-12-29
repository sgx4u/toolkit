import type { DocsFindingType } from "../find-doc-files/find-doc-files.type.js";
import type { DocType } from "../read-docs/read-docs.type.js";
import { readHeaderBadges } from "../read-header-badges/read-header-badges.js";

/**
 * Checks a task's three header badges: its number, its module and its status,
 * each against the file's place or its frontmatter.
 */
export function checkHeaderBadges(doc: DocType): DocsFindingType[] {
    if (doc.kind !== "task" || doc.frontmatter.kind === "problem") {
        return [];
    }

    const { status } = doc.frontmatter.values;

    const badges = readHeaderBadges(doc.maskedText);
    const idBadge = badges.find(({ text }) => /^T--\d+$/u.test(text));
    const statusBadge = badges.find(({ text }) => text.startsWith("STATUS_-_"));
    const moduleBadge = badges.find(
        (badge) => badge !== idBadge && badge !== statusBadge,
    );

    const expectations = [
        { name: "id", badge: idBadge, expected: `T--${doc.taskNumber}` },
        {
            name: "module",
            badge: moduleBadge,
            expected: doc.modulePath
                .toUpperCase()
                .replaceAll("-", "--")
                .replaceAll("/", "_"),
        },
        ...(typeof status === "string"
            ? [
                  {
                      name: "status",
                      badge: statusBadge,
                      expected: `STATUS_-_${status.toUpperCase()}`,
                  },
              ]
            : []),
    ];

    return expectations.flatMap(({ name, badge, expected }) => {
        if (badge === undefined) {
            return [
                {
                    path: doc.path,
                    message: `the header has no ${name} badge "${expected}"`,
                },
            ];
        }

        return badge.text === expected
            ? []
            : [
                  {
                      path: doc.path,
                      line: badge.line,
                      message: `the ${name} badge must be "${expected}", not "${badge.text}"`,
                  },
              ];
    });
}
