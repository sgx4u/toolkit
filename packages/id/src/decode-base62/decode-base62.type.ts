/** Arguments of {@link decodeBase62} when bytes are wanted. */
export type DecodeBase62ArgumentsType = {
    /** The Base62 text. */
    text: string;
    /** How many bytes the text holds, 0 or more, such as 16 for a UUID. */
    byteLength: number;
};
