"use client";

import { useBookmarks } from "../../../hooks/use-bookmarks";

/** Tells a visitor what Shelf is, with how many Bookmarks it shows. */
export default function AboutPage() {
    const bookmarks = useBookmarks([]);
    return <p>Shelf keeps {bookmarks.length} Bookmarks.</p>;
}
