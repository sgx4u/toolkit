/** A feed in one shape, whatever format it was read from or is written to. */
export type FeedType = {
    /** The name of the feed, or `""` when it has none. */
    title: string;
    /** The permanent id of the feed. Atom only. */
    id?: string;
    /** The address of the website of the feed. */
    url?: string;
    /** The address of the feed itself. */
    feedUrl?: string;
    /** The address of the feed with the next, older items. */
    nextUrl?: string;
    /** The WebSub hubs that announce updates. */
    hubUrls?: string[];
    /** What the feed is about, as plain text. */
    description?: string;
    /** The language tag of the feed, such as `en-IN`. */
    language?: string;
    /** The copyright notice. */
    copyright?: string;
    /** The program that made the feed. */
    generator?: string;
    /** The address of the picture of the feed. */
    image?: string;
    /** The address of the small square icon of the feed. */
    icon?: string;
    /** When the feed last changed. */
    updatedAt?: Date;
    /** Who writes the feed. */
    authors?: FeedAuthorType[];
    /** The subjects of the feed. */
    categories?: string[];
    /** What a podcast says about itself. */
    podcast?: FeedPodcastType;
    /** The entries, in the order of the feed. */
    items: FeedItemType[];
};

/** One entry of a feed, such as an article or an episode. */
export type FeedItemType = {
    /** The permanent id of the item. */
    id?: string;
    /** The address of the page of the item. */
    url?: string;
    /** The address of the page elsewhere that the item is about. */
    externalUrl?: string;
    /** The address of the comments. */
    commentsUrl?: string;
    /** The title, as plain text. */
    title?: string;
    /** A short description, as plain text. */
    summary?: string;
    /** The content as plain text. */
    contentText?: string;
    /** The content as HTML. It is not sanitized: do not show it as it is. */
    contentHtml?: string;
    /** The address of the picture of the item. */
    image?: string;
    /** The language tag of the item. */
    language?: string;
    /** When the item was published. */
    publishedAt?: Date;
    /** When the item last changed. */
    updatedAt?: Date;
    /** Who wrote the item. */
    authors?: FeedAuthorType[];
    /** The subjects of the item. */
    categories?: string[];
    /** The files of the item, such as the audio of an episode. */
    attachments?: FeedAttachmentType[];
    /** What a podcast says about the episode. */
    episode?: FeedEpisodeType;
};

/** A person or group that wrote a feed or an item. */
export type FeedAuthorType = {
    /** The name to show. */
    name?: string;
    /** The email address. */
    email?: string;
    /** The address of their page. */
    url?: string;
    /** The address of their picture. JSON Feed only. */
    avatar?: string;
};

/** A file of an item. */
export type FeedAttachmentType = {
    /** The address of the file. */
    url: string;
    /** The media type, such as `audio/mpeg`. */
    mimeType?: string;
    /** The name of the file. */
    title?: string;
    /** The size of the file, a whole number of bytes. */
    sizeInBytes?: number;
    /** How long it plays, in seconds. */
    durationInSeconds?: number;
};

/** What a podcast says about itself, in the Apple and Podcast Index tags. */
export type FeedPodcastType = {
    /** Whether the show has explicit content. */
    isExplicit?: boolean;
    /** The Apple categories of the show. */
    categories?: {
        /** The category, such as `Arts`. */
        name: string;
        /** The subcategory, such as `Books`. */
        subcategory?: string;
    }[];
    /** Whether the newest episode comes first or the episodes run in order. */
    type?: "episodic" | "serial";
    /** Who directories may contact about the show. */
    owner?: {
        /** The name of the owner. */
        name?: string;
        /** The email address of the owner. */
        email?: string;
    };
    /** Whether no more episodes will come. */
    isComplete?: boolean;
    /** Whether directories should not list the show. */
    isBlocked?: boolean;
    /** Whether other hosts may not import the feed. */
    isLocked?: boolean;
    /** The id of the show across feeds and hosts. */
    guid?: string;
    /** The address the feed has moved to. */
    newFeedUrl?: string;
    /** Where listeners can give money. */
    fundings?: {
        /** The address of the page. */
        url: string;
        /** The words of the link. */
        text: string;
    }[];
};

/** What a podcast says about one episode. */
export type FeedEpisodeType = {
    /** The episode number, a whole number of 1 or more. */
    number?: number;
    /** The season number, a whole number of 1 or more. */
    season?: number;
    /** Whether it is a full episode, a trailer or a bonus. */
    type?: "full" | "trailer" | "bonus";
    /** Whether the episode has explicit content. */
    isExplicit?: boolean;
    /** Whether directories should not list the episode. */
    isBlocked?: boolean;
    /** The address of the chapters file. */
    chaptersUrl?: string;
    /** The transcripts of the episode. */
    transcripts?: {
        /** The address of the transcript. */
        url: string;
        /** The media type, such as `text/vtt`. */
        mimeType: string;
        /** The language tag of the transcript. */
        language?: string;
    }[];
};
