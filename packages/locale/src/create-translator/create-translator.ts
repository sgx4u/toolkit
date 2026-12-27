import { parseMessage } from "../parse-message/parse-message.js";
import type { ParseMessageResultType } from "../parse-message/parse-message.type.js";
import type { MessageNodeType } from "../types/message-node.type.js";
import type { MessageValueType } from "../types/message.type.js";
import { assertTimeZone } from "../utils/assert-locale.util.js";
import {
    findMessages,
    listCandidates,
    pickFormatLocale,
} from "../utils/message-catalog.util.js";
import { renderMessage } from "../utils/message-renderer.util.js";
import type {
    CreateTranslatorArgumentsType,
    TranslatorType,
} from "./create-translator.type.js";

/** A tag handler of either form. */
type TagsType = Readonly<Record<string, (children: never) => unknown>>;

/**
 * Makes a translator for one locale that never fails on a bad translation.
 *
 * `translate` and `translateParts` try the messages that `getMessage` would
 * find, best locale first. A message in the language and script of `locale` is
 * formatted with `locale` when that names a region, so `en-IN` gets Indian
 * dates and digit grouping from an `en` catalog. Any other message is formatted
 * with the locale of its catalog.
 *
 * An invalid message, or one that cannot be formatted with the values and tags
 * given, is reported to `onIssue` and the next locale is tried; when none is
 * left, the result is the key. A key that no catalog has is reported as
 * `missing-key`. A key that is only `""` everywhere gives empty text.
 *
 * Each message is parsed once, when it is first used. The functions can be
 * passed around on their own. `MessageKeyType` of your source catalog, as the
 * type parameter, limits the keys to the ones it has. `locale` is usually the
 * pick of `negotiateLanguage` of `@sgx4u/http`.
 *
 * @throws `RangeError` at creation for a `locale`, `fallbackLocale` or catalog
 * name, such as `pt_BR`, that is not a BCP 47 language tag, or a `timeZone` that
 * `Intl` does not know. An error of a tag handler or of `onIssue` passes through
 * `translate`.
 *
 * @decision A message in the user's own language is formatted for the user's region, because the plural categories of a language are the same in its regions.
 *
 * @example
 * const { translate } = createTranslator({
 *     catalogs: { en: { hi: "Hi {name}" }, fr: { hi: "Salut {name" } },
 *     locale: "fr",
 *     fallbackLocale: "en",
 * });
 * translate("hi", { name: "Ada" });
 * // "Hi Ada", after an "invalid-message" issue for fr
 * translate("bye");
 * // "bye"
 *
 * @see {@link getMessage}
 * @see {@link checkTranslations}
 */
export function createTranslator<KeyType extends string = string>({
    catalogs,
    locale,
    fallbackLocale,
    timeZone,
    onIssue,
}: CreateTranslatorArgumentsType): TranslatorType<KeyType> {
    const candidates = listCandidates(
        "createTranslator",
        catalogs,
        locale,
        fallbackLocale,
    );
    assertTimeZone("createTranslator", timeZone);
    const parsed = new Map<string, ParseMessageResultType>();

    return {
        locale,
        has: (key) => findMessages(catalogs, key, candidates).length > 0,
        translate: (key, values, tags) =>
            write(key, tags, key, (message, formatLocale, guarded) =>
                renderMessage({
                    functionName: "translate",
                    message,
                    locale: formatLocale,
                    values,
                    tags: guarded,
                    timeZone,
                    isTextOnly: true,
                }).join(""),
            ),
        translateParts: <NodeType>(
            key: KeyType,
            values?: Readonly<
                Record<string, MessageValueType | NoInfer<NodeType>>
            >,
            tags?: Readonly<
                Record<string, (children: (string | NodeType)[]) => NodeType>
            >,
        ) =>
            write<(string | NodeType)[]>(
                key,
                tags,
                [key],
                (message, formatLocale, guarded) =>
                    renderMessage({
                        functionName: "translateParts",
                        message,
                        locale: formatLocale,
                        values,
                        tags: guarded,
                        timeZone,
                        isTextOnly: false,
                    }) as (string | NodeType)[],
            ),
    };

    /** Formats the first message of a key that works, or gives the fallback. */
    function write<Result>(
        key: string,
        tags: TagsType | undefined,
        fallback: Result,
        format: (
            message: MessageNodeType[],
            formatLocale: string,
            guarded: TagsType | undefined,
        ) => Result,
    ): Result {
        const found = findMessages(catalogs, key, candidates);
        if (found.length === 0) {
            onIssue?.({
                type: "missing-key",
                key,
                locale,
                reason: "No catalog has this key.",
            });
        }

        // An error of the caller's own handler is theirs, not a bad message.
        let hasHandlerFailed = false;
        const guarded =
            tags &&
            (Object.fromEntries(
                Object.entries(tags).map(([name, handler]) => [
                    name,
                    (children: never) => {
                        try {
                            return handler(children);
                        } catch (error) {
                            hasHandlerFailed = true;
                            throw error;
                        }
                    },
                ]),
            ) as TagsType);

        for (const { message, locale: messageLocale } of found) {
            let read = parsed.get(message);
            if (read === undefined) {
                read = parseMessage(message);
                parsed.set(message, read);
            }

            if (!read.success) {
                onIssue?.({
                    type: "invalid-message",
                    key,
                    locale: messageLocale,
                    reason: read.reason,
                });
                continue;
            }

            try {
                return format(
                    read.nodes,
                    pickFormatLocale(messageLocale, candidates),
                    guarded,
                );
            } catch (error) {
                if (hasHandlerFailed) throw error;
                onIssue?.({
                    type: "format-error",
                    key,
                    locale: messageLocale,
                    reason: (error as Error).message,
                });
            }
        }

        return fallback;
    }
}
