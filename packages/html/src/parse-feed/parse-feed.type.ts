import type { FeedType } from "../types/feed.type.js";

export type ParseFeedArgumentsType = {
    /** The text of the feed, already decoded from its bytes. */
    text: string;

    /**
     * The address the feed was fetched from. Relative addresses in the feed
     * are resolved against it.
     */
    url?: string;
};

export type ParseFeedResultType =
    | {
          success: true;
          /** The format the text was in. `rss1` is RSS 1.0 or 0.90. */
          format: "rss" | "rss1" | "atom" | "json";
          feed: FeedType;
      }
    | {
          success: false;
          /**
           * `html` for a web page, `malformed` for XML or JSON that cannot be
           * read, and `notFeed` for anything else.
           */
          reason: "html" | "malformed" | "notFeed";
      };
