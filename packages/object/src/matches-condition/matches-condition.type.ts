/** The tests a condition can put on one value. Every test listed must hold. */
export type ConditionOperatorsType = {
    /** The value equals this, as `isEqual` compares. */
    $eq?: unknown;
    /** The value does not equal this, or is missing. */
    $ne?: unknown;
    /** The value is greater than this. */
    $gt?: number | string | Date;
    /** The value is greater than or equal to this. */
    $gte?: number | string | Date;
    /** The value is less than this. */
    $lt?: number | string | Date;
    /** The value is less than or equal to this. */
    $lte?: number | string | Date;
    /** The value equals one of these. */
    $in?: readonly unknown[];
    /** The value equals none of these, or is missing. */
    $nin?: readonly unknown[];
    /** Whether the path has to exist. */
    $exists?: boolean;
    /** The value is a list with an equal item, or text with this text in it. */
    $contains?: unknown;
    /** The value is text that starts with this. */
    $startsWith?: string;
    /** The value is text that ends with this. */
    $endsWith?: string;
};

/**
 * A condition written as plain data. Each key is a path or one of `$and`, `$or` and `$not`, and
 * every key must hold. A path holds a value it has to equal, or a `ConditionOperatorsType`.
 */
export type ConditionType = {
    /** Every condition in the list holds. */
    $and?: readonly ConditionType[];
    /** At least one condition in the list holds. */
    $or?: readonly ConditionType[];
    /** The condition does not hold. */
    $not?: ConditionType;
    /** A test on the value at this path, such as `"user.age"`. */
    [path: string]: unknown;
};

/** The arguments of `matchesCondition`. */
export type MatchesConditionArgumentsType = {
    /** The value to test. */
    object: unknown;
    /** What has to be true about it. */
    condition: ConditionType;
};
