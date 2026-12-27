/** How many choices have a letter. */
export const maxChoices = 26;

/** The letter of the choice at `index`: `A` for 0. */
export function getChoiceLabel(index: number): string {
    return String.fromCharCode(65 + index);
}
