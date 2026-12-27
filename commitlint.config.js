/**
 * Commit message rules for this repository.
 *
 * Conventional Commits. A message that starts with `chore: version packages`
 * skips the rules because the release workflow generates that commit.
 */
export default {
    extends: ["@commitlint/config-conventional"],
    ignores: [
        (commitMessage) => commitMessage.startsWith("chore: version packages"),
    ],
};
