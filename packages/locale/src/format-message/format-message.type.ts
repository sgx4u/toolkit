import type { MessageNodeType } from "../types/message-node.type.js";
import type { MessageValueType } from "../types/message.type.js";

/** The arguments of `formatMessage`. */
export type FormatMessageArgumentsType = {
    /** The message, or the nodes `parseMessage` gave for it. */
    message: string | readonly MessageNodeType[];
    /** The BCP 47 tag of the language the message is written in. */
    locale: string;
    /** The values of the arguments, by name. */
    values?: Readonly<Record<string, MessageValueType>>;
    /** A function for each tag, which gets the text inside it. */
    tags?: Readonly<Record<string, (children: string) => string>>;
    /**
     * The time zone of dates and times, such as `Asia/Kolkata`.
     *
     * @defaultValue the runtime's time zone
     */
    timeZone?: string;
};
