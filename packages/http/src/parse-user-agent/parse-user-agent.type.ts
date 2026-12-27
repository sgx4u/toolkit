/** What a `User-Agent` header says. Unknown parts are left out. */
export type UserAgentEntryType = {
    /** The browser, such as `Chrome`, `Safari`, `Firefox` or `Edge`. */
    browser?: string;
    /** The version of the browser, as written. */
    browserVersion?: string;
    /** `Windows`, `macOS`, `iOS`, `Android`, `ChromeOS` or `Linux`. */
    operatingSystem?: string;
    /** The version of the system, with `.` between parts. */
    operatingSystemVersion?: string;
    /** The kind of device. */
    deviceType?: "desktop" | "mobile" | "tablet";
    /** A crawler, a link preview, a monitor or a command line client. */
    isBot: boolean;
};
