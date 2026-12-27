/**
 * The most UTF-16 code units a function creates from a count, such as the
 * padding of `pad` or the indentation of `indent`. A larger request is
 * clamped to this, so no count can exhaust memory.
 */
export const maximumGeneratedLength = 1_000_000;

/**
 * The most cells a function that compares two texts unit by unit fills
 * (the length of one text times the length of the other). Past it the
 * function has no answer.
 */
export const maximumComparisonCells = 16_000_000;
