import { Module } from "../common/nest";
import { BookmarksController } from "./bookmarks.controller";
import { BookmarksService } from "./bookmarks.service";

@Module({
    controllers: [BookmarksController],
    providers: [BookmarksService],
    exports: [BookmarksService],
})
export class BookmarksModule {}
