import { CurrentAccount } from "../accounts/account";
import type { Account } from "../accounts/account";
import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    Param,
    Patch,
    Post,
    Query,
} from "@nestjs/common";
import type {
    Bookmark,
    CreateBookmarkBody,
    Page,
    UpdateBookmarkBody,
} from "./bookmark.schema";
import { BookmarksService } from "./bookmarks.service";
import { ListBookmarksQueryDto } from "./list-bookmarks-query.dto";

@Controller("bookmarks")
export class BookmarksController {
    constructor(private readonly bookmarks: BookmarksService) {}

    @Post()
    create(
        @CurrentAccount() account: Account,
        @Body() body: CreateBookmarkBody,
    ): Promise<Bookmark> {
        return this.bookmarks.create(account, body);
    }

    @Get()
    list(
        @CurrentAccount() account: Account,
        @Query() query: ListBookmarksQueryDto,
    ): Promise<Page<Bookmark>> {
        return this.bookmarks.list(account, query);
    }

    @Get(":id")
    show(
        @CurrentAccount() account: Account,
        @Param("id") id: string,
    ): Promise<Bookmark> {
        return this.bookmarks.show(account, id);
    }

    @Patch(":id")
    update(
        @CurrentAccount() account: Account,
        @Param("id") id: string,
        @Body() body: UpdateBookmarkBody,
    ): Promise<Bookmark> {
        return this.bookmarks.update(account, id, body);
    }

    @Delete(":id")
    @HttpCode(204)
    remove(
        @CurrentAccount() account: Account,
        @Param("id") id: string,
    ): Promise<void> {
        return this.bookmarks.remove(account, id);
    }
}
