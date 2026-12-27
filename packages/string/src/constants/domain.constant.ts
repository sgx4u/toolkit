/**
 * A top-level domain label: ASCII letters, or an international name in its
 * `xn--` form.
 */
export const topLevelLabelExpression: RegExp =
    /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,58}[a-z0-9])$/i;
