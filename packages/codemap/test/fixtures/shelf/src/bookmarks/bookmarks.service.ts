import type { Account } from "../accounts/account";
import { Injectable } from "@nestjs/common";
import { normaliseTags } from "./bookmark.schema";
import type {
    Bookmark,
    CreateBookmarkBody,
    ListBookmarksQuery,
    Page,
    UpdateBookmarkBody,
} from "./bookmark.schema";

@Injectable()
export class BookmarksService {
    private readonly bookmarks = new Map<string, Bookmark>();

    async create(
        account: Account,
        body: CreateBookmarkBody,
    ): Promise<Bookmark> {
        const bookmark: Bookmark = {
            id: String(this.bookmarks.size + 1),
            accountId: account.id,
            url: body.url,
            title: body.title ?? body.url,
            tags: normaliseTags(body.tags ?? []),
            createdAt: new Date(0).toISOString(),
        };
        this.bookmarks.set(bookmark.id, bookmark);
        return bookmark;
    }

    async list(
        account: Account,
        query: ListBookmarksQuery,
    ): Promise<Page<Bookmark>> {
        const items = [...this.bookmarks.values()].filter(
            (bookmark) =>
                bookmark.accountId === account.id &&
                (query.tag === undefined || bookmark.tags.includes(query.tag)),
        );
        return { items: items.slice(0, query.limit ?? 50), nextCursor: null };
    }

    async show(account: Account, id: string): Promise<Bookmark> {
        return this.find(account, id);
    }

    async update(
        account: Account,
        id: string,
        body: UpdateBookmarkBody,
    ): Promise<Bookmark> {
        const bookmark = this.find(account, id);
        const updated = {
            ...bookmark,
            ...body,
            tags: normaliseTags(body.tags ?? bookmark.tags),
        };
        this.bookmarks.set(id, updated);
        return updated;
    }

    async remove(account: Account, id: string): Promise<void> {
        this.find(account, id);
        this.bookmarks.delete(id);
    }

    private find(account: Account, id: string): Bookmark {
        const bookmark = this.bookmarks.get(id);
        if (bookmark === undefined || bookmark.accountId !== account.id) {
            throw new Error("Bookmark not found");
        }
        return bookmark;
    }
}
