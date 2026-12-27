import type { FeedAttachmentType } from "../types/feed.type.js";

/**
 * The attachment that `itunes:duration` belongs to: the first that is not a
 * picture, else the first.
 */
export function findDurationIndex(attachments: FeedAttachmentType[]): number {
    const index = attachments.findIndex(
        ({ mimeType }) => !mimeType?.toLowerCase().startsWith("image/"),
    );

    return Math.max(index, 0);
}
