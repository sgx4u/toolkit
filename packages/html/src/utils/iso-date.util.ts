/** An RFC 3339 date-time in UTC, with milliseconds only when there are some. */
export function writeIsoDate(date: Date): string {
    return date.toISOString().replace(".000Z", "Z");
}
