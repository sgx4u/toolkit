import { getChoiceLabel, maxChoices } from "../utils/choice.util.js";

/**
 * Writes options as lines labelled `A`, `B`, `C`, for a multiple-choice
 * question.
 *
 * Line breaks inside a choice become spaces, so each choice is one line. No
 * choices give `""`.
 *
 * @throws {@link RangeError} When there are more than 26 choices.
 * @example
 * formatChoices(["Paris", "London"]) // "A. Paris\nB. London"
 * @see {@link parseChoice} Reads which one the answer picked.
 */
export function formatChoices(choices: readonly string[]): string {
    if (choices.length > maxChoices) {
        throw new RangeError(
            `formatChoices: choices must be at most ${maxChoices} items, received ${choices.length}`,
        );
    }

    return choices
        .map(
            (choice, index) =>
                `${getChoiceLabel(index)}. ${choice.replace(/[\r\n]+/g, " ")}`,
        )
        .join("\n");
}
