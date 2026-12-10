"use client";

import { forwardRef, memo } from "react";
import type { ReactNode } from "react";
import type { Bookmark } from "../bookmarks/bookmark.schema";

export interface TagListProps {
    tags: readonly string[];
}

/** Lists Tags; memo keeps it from re-rendering for the same Tags. */
export const TagList = memo(function TagList({ tags }: TagListProps) {
    return <ul>{tags.map(renderTag)}</ul>;
});

export interface SearchBoxProps {
    placeholder?: string;
}

/** A search field whose input element the parent can focus. */
export const SearchBox = forwardRef<HTMLInputElement, SearchBoxProps>(
    ({ placeholder }, ref) => <input ref={ref} placeholder={placeholder} />,
);

export interface ItemListProps<Item> {
    items: readonly Item[];
    renderItem: (item: Item) => ReactNode;
}

/** Shows any Bookmark-like items in a list. */
export function ItemList<Item extends Bookmark>({
    items,
    renderItem,
}: ItemListProps<Item>) {
    return <ol>{items.map((item) => renderItem(item))}</ol>;
}

/** Returns JSX, but its lower-case name makes it a plain function. */
function renderTag(tag: string) {
    return <li key={tag}>{tag}</li>;
}
