/** The PBKDF2-SHA-256 count the OWASP Password Storage Cheat Sheet gives. */
export const defaultPasswordIterations = 600_000;

/**
 * The most iterations a hash may ask for. It keeps a hash written by someone
 * else from holding the processor for minutes.
 */
export const maximumPasswordIterations = 10_000_000;

/**
 * The most characters a password may have. Unicode normalization of a hostile
 * text takes seconds above this, and no person types a longer password.
 */
export const maximumPasswordLength = 4096;
