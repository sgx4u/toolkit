import type { RestoreTextArgumentsType } from "./restore-text.type.js";

/**
 * Puts the original values back where their placeholders stand.
 *
 * A placeholder is a name in square brackets that the vault holds. Any other
 * bracketed text stays. The text is read once, so a restored value that looks
 * like a placeholder is left as it is. Nothing throws and no input is mutated.
 *
 * @example
 * restoreText({ text: "Hi [EMAIL_1]", vault: { "[EMAIL_1]": "a@b.co" } })
 * // "Hi a@b.co"
 * restoreText({ text: "[EMAIL_2]", vault: {} }) // "[EMAIL_2]"
 * @see {@link redactText} Writes the placeholders and the vault.
 * @see {@link createRestorationStream} Restores text that arrives in chunks.
 */
export function restoreText({ text, vault }: RestoreTextArgumentsType): string {
    return text.replace(/\[[^[\]]+\]/g, (placeholder) =>
        Object.hasOwn(vault, placeholder)
            ? (vault[placeholder] as string)
            : placeholder,
    );
}
