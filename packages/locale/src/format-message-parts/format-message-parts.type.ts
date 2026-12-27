import type { MessageNodeType } from "../types/message-node.type.js";
import type { MessageValueType } from "../types/message.type.js";

/** The arguments of `formatMessageParts`. */
export type FormatMessagePartsArgumentsType<NodeType> = {
    /** The message, or the nodes `parseMessage` gave for it. */
    message: string | readonly MessageNodeType[];
    /** The BCP 47 tag of the language the message is written in. */
    locale: string;
    /**
     * The values of the arguments, by name; your own objects pass through. The
     * type of the parts is taken from the tag handlers, not from here; when
     * they return different types, give their union as the type argument.
     */
    values?: Readonly<Record<string, MessageValueType | NoInfer<NodeType>>>;
    /** A function for each tag, which gets the parts inside it. */
    tags?: Readonly<
        Record<string, (children: (string | NodeType)[]) => NodeType>
    >;
    /**
     * The time zone of dates and times, such as `Asia/Kolkata`.
     *
     * @defaultValue the runtime's time zone
     */
    timeZone?: string;
};
