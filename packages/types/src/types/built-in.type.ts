import type { IsEqual } from "../is-equal/is-equal.type.js";

/*
 * The built-ins no type here walks into. The package README lists them for the
 * reader: keep the two lists the same. Only the names the project's `lib` or
 * installed types declare count, so no type here needs the DOM library.
 */

/** Classes that are globals, when the runtime's types declare them. */
type GlobalNameType =
    | "URL"
    | "URLSearchParams"
    | "Blob"
    | "File"
    | "CryptoKey"
    | "ImageData"
    | "WebSocket"
    | "FormData"
    | "Headers"
    | "Request"
    | "Response"
    | "AbortController"
    | "AbortSignal"
    | "ReadableStream"
    | "WritableStream"
    | "TransformStream"
    | "Event"
    | "EventTarget"
    | "XMLHttpRequest"
    | "XMLHttpRequestUpload"
    | "FileReader"
    | "EventSource"
    | "Worker"
    | "SharedWorker"
    | "ServiceWorker"
    | "BroadcastChannel"
    | "MessagePort"
    | "Window"
    | "MediaStream"
    | "MediaStreamTrack"
    | "Notification"
    | "IDBDatabase"
    | "IDBRequest"
    | "IDBOpenDBRequest"
    | "IDBTransaction"
    | "Node"
    | "SharedArrayBuffer"
    | "WeakRef"
    | "TextEncoder"
    | "TextDecoder"
    | "DOMException";

/** Classes of the `Intl` namespace. */
type IntlNameType =
    | "Collator"
    | "DateTimeFormat"
    | "DisplayNames"
    | "ListFormat"
    | "Locale"
    | "NumberFormat"
    | "PluralRules"
    | "RelativeTimeFormat"
    | "Segmenter";

/** Classes of the `Temporal` namespace. */
type TemporalNameType =
    | "Instant"
    | "ZonedDateTime"
    | "PlainDate"
    | "PlainTime"
    | "PlainDateTime"
    | "PlainYearMonth"
    | "PlainMonthDay"
    | "Duration";

/** An object of a global class, or `never` when the class is not declared. */
type GlobalInstanceType<Name extends string> = Name extends unknown
    ? typeof globalThis extends Record<Name, { prototype: infer Instance }>
        ? DeclaredType<Instance>
        : never
    : never;

/** An object of an `Intl` class, or `never` when the class is not declared. */
type IntlInstanceType<Name extends string> = Name extends unknown
    ? typeof Intl extends Record<
          Name,
          abstract new (...args: never[]) => infer Instance
      >
        ? DeclaredType<Instance>
        : never
    : never;

/**
 * An object of a `Temporal` class, or `never` when the class is not declared.
 * `Temporal` is read from the globals, so the `lib` need not have it.
 */
type TemporalInstanceType<Name extends string> = Name extends unknown
    ? typeof globalThis extends {
          Temporal: Record<Name, { prototype: infer Instance }>;
      }
        ? DeclaredType<Instance>
        : never
    : never;

/**
 * An object of an event class: a global whose name ends in `Event` and that is
 * an `Event`, such as `CustomEvent` or `MouseEvent`.
 */
type EventInstanceType = Extract<
    GlobalInstanceType<Extract<keyof typeof globalThis, `${string}Event`>>,
    GlobalInstanceType<"Event">
>;

/** Drops an empty declaration, which every object would match. */
type DeclaredType<Instance> =
    Record<never, never> extends Instance ? never : Instance;

/**
 * Values with no own data to walk into: primitives, functions, collections and
 * built-ins that no subclass turns into data. `IsOpaqueClassType` answers for
 * classes.
 */
export type ClosedType =
    | string
    | number
    | boolean
    | bigint
    | symbol
    | null
    | undefined
    | Date
    | RegExp
    | PromiseLike<unknown>
    | ReadonlyMap<unknown, unknown>
    | ReadonlySet<unknown>
    | WeakMap<object, unknown>
    | WeakSet<object>
    | ArrayBuffer
    | BinaryViewType
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type -- a property typed `Function` is one too
    | Function;

/**
 * A typed array or a `DataView`. `ArrayBufferView` alone has three data fields,
 * which a plain object may have too.
 */
export type BinaryViewType = ArrayBufferView & {
    readonly [Symbol.toStringTag]: string;
};

/** The listed classes and the event classes the project declares. */
type ClassType =
    | GlobalInstanceType<GlobalNameType>
    | EventInstanceType
    | IntlInstanceType<IntlNameType>
    | TemporalInstanceType<TemporalNameType>;

/**
 * Whether the data of a value of this type is outside its own properties: a DOM
 * node, or a listed class with no member of its own. A subclass of another
 * listed class with its own members holds data.
 */
export type IsOpaqueClassType<Value> =
    // One question to the whole union answers for an ordinary object.
    Value extends ClassType
        ? Value extends GlobalInstanceType<"Node">
            ? true
            : AddsNoMemberType<Value, ClassType>
        : false;

/** Whether the type is one of the classes, without a member of its own. */
type AddsNoMemberType<Value, Class> = true extends (
    Class extends unknown
        ? Value extends Class
            ? [Exclude<keyof Value, keyof Class>] extends [never]
                ? true
                : never
            : never
        : never
)
    ? true
    : false;

/**
 * Whether the type is `Error` or `AggregateError` as the `lib` declares it. A
 * plain object with `name`, `message` and `stack` is data, so only an identical
 * type counts. An error class that adds no member is identical. Without `cause`
 * in the `lib` an error cannot be told from data, so nothing counts.
 */
export type IsErrorType<Value> = "cause" extends keyof Error
    ? IsEqualToOneType<Value, GlobalInstanceType<"Error" | "AggregateError">>
    : false;

/** Whether the type is identical to one member of a union. */
type IsEqualToOneType<Value, Union> = true extends (
    Union extends unknown ? IsEqual<Value, Union> : never
)
    ? true
    : false;

/** Whether the type is a closed value, an opaque class or `Error`. */
export type IsBuiltInType<Value> = Value extends ClosedType
    ? true
    : IsOpaqueClassType<Value> extends true
      ? true
      : IsErrorType<Value>;
