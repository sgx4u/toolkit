import type { Bookmark } from "../bookmarks/bookmark.schema";

export interface BookmarkCardProps {
    bookmark: Bookmark;
    onRemove?: (id: string) => void;
}

/** Shows one Bookmark with its Tags and a remove button. */
export function BookmarkCard({ bookmark, onRemove }: BookmarkCardProps) {
    return (
        <article>
            <a href={bookmark.url}>{bookmark.title}</a>
            <ul>
                {bookmark.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                ))}
            </ul>
            {onRemove !== undefined && (
                <button type="button" onClick={() => onRemove(bookmark.id)}>
                    Remove
                </button>
            )}
        </article>
    );
}
