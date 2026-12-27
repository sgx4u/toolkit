import { BookmarkCard } from "../../../components/bookmark-card";
import type { Bookmark } from "../../../bookmarks/bookmark.schema";

interface BookmarkPageProps {
    params: Promise<{ id: string }>;
}

async function loadBookmark(id: string): Promise<Bookmark> {
    return {
        id,
        accountId: "a1",
        url: "https://example.com",
        title: "Example",
        tags: [],
        createdAt: new Date(0).toISOString(),
    };
}

export default async function BookmarkPage({ params }: BookmarkPageProps) {
    const { id } = await params;
    const bookmark = await loadBookmark(id);
    return <BookmarkCard bookmark={bookmark} />;
}
