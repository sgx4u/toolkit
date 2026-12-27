/**
 * The key that marks an `HttpError`. It is a registered symbol, so every copy
 * of the package and every realm has the same one.
 */
export const httpErrorKey: unique symbol = /* @__PURE__ */ Symbol.for(
    "@sgx4u/http.HttpError",
);

/**
 * Marks an `HttpError` that holds what another server answered. Registered, so
 * that another copy of the package reads the same mark.
 */
export const upstreamErrorKey: unique symbol = /* @__PURE__ */ Symbol.for(
    "@sgx4u/http.UpstreamError",
);
