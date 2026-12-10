import type { Bookmark, Page } from "../../../bookmarks/bookmark.schema";

/** Lists the caller's Bookmarks as JSON. */
export async function GET(request: Request): Promise<Response> {
    const tag = new URL(request.url).searchParams.get("tag");
    const page: Page<Bookmark> = { items: [], nextCursor: tag };
    return Response.json(page);
}

/** Echoes a new Bookmark back as JSON. */
export async function POST(request: Request): Promise<Response> {
    return Response.json(await request.json(), { status: 201 });
}
