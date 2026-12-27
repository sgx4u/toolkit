import type { ParameterDecoratorType } from "./account.types";

/** Someone who keeps Bookmarks on Shelf. */
export interface Account {
    id: string;
    email: string;
}

/** Hands the calling Account to a route handler. */
export function CurrentAccount(): ParameterDecoratorType {
    return () => undefined;
}
