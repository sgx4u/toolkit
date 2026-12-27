/**
 * The functions of the README section "Diffs and patches". Only the tests that
 * call every function of a topic import it.
 */
export { applyTextEdits } from "../apply-text-edits/apply-text-edits.js";
export { applyUnifiedDiff } from "../apply-unified-diff/apply-unified-diff.js";
export { applyV4aDiff } from "../apply-v4a-diff/apply-v4a-diff.js";
export { diffText } from "../diff-text/diff-text.js";
export { formatUnifiedDiff } from "../format-unified-diff/format-unified-diff.js";
export { getDiffRows } from "../get-diff-rows/get-diff-rows.js";
export { getUnifiedDiffRows } from "../get-unified-diff-rows/get-unified-diff-rows.js";
export { parseUnifiedDiff } from "../parse-unified-diff/parse-unified-diff.js";
export { revertUnifiedDiff } from "../revert-unified-diff/revert-unified-diff.js";
export { stringifyUnifiedDiff } from "../stringify-unified-diff/stringify-unified-diff.js";
