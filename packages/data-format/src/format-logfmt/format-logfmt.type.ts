/** A value {@link formatLogfmt} can write. */
export type LogfmtValueType = string | number | boolean | null | undefined;

/** A record of logfmt keys to values. */
export type FormatLogfmtRecordType = Readonly<Record<string, LogfmtValueType>>;
