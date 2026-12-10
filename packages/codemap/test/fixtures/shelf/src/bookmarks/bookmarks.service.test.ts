// A test file: the default exclude list keeps it out of the map.
import { BookmarksService } from "./bookmarks.service";

export async function savesABookmark(): Promise<boolean> {
    const service = new BookmarksService();
    const saved = await service.create(
        { id: "a1", email: "reader@example.com" },
        { url: "https://example.com" },
    );
    return saved.title === "https://example.com";
}
