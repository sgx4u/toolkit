import type { MessageNodeType } from "../types/message-node.type.js";

/** What `parseMessage` returns. */
export type ParseMessageResultType =
    | { success: true; nodes: MessageNodeType[] }
    | {
          success: false;
          /** Why the message is refused. */
          reason: string;
          /** Where, as a UTF-16 index into the message. */
          index: number;
      };
