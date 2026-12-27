import type { ConfigFileInputType } from "../config-schema/config-schema.type.js";

/** What {@link loadConfig} reads. */
export type LoadConfigOptionsType = {
    /**
     * The config file, absolute or relative to `cwd`.
     * @defaultValue `"docs/graph/codemap.config.json"`
     */
    configPath?: string;

    /**
     * The folder a relative `configPath` is resolved against.
     * @defaultValue `process.cwd()`
     */
    cwd?: string;
};

/** `codemap.config.json` as written, before defaults are filled. */
export type CodemapConfigInputType = ConfigFileInputType;

/** `"error"` fails `codemap check`; `"warning"` only reports. */
export type ConfigSeverityType = "error" | "warning";

/** One package of the config, with its folders resolved. */
export type ResolvedPackageType = {
    /** Node id, such as `pkg:shelf`. */
    id: string;

    /** Name shown on the map. */
    name: string;

    /** The package folder relative to the repository root, with `/`; `.` for the root itself. */
    path: string;

    /** The package folder as an absolute path. `include` and `exclude` are relative to it. */
    directory: string;

    /** The package's tsconfig as an absolute path. */
    tsconfig: string;
};

/** A loaded config: defaults filled, and every path absolute. */
export type CodemapConfigType = {
    /** The config file, absolute. */
    configPath: string;

    /** The repository root, absolute. */
    root: string;

    /** The packages to map, in config order. */
    packages: ResolvedPackageType[];

    /** Source globs with `/`, relative to each package folder. */
    include: string[];

    /** Globs to leave out, with `/`, relative to each package folder. */
    exclude: string[];

    /** Output folders, absolute. */
    out: { facts: string; notes: string; view: string };

    /** Node kinds that must have a note. */
    require: { summary: string[] };

    /** How a stale note is reported: by its facts hash, and by its file body hash. */
    staleness: { facts: ConfigSeverityType; body: ConfigSeverityType };

    /** How `check` reports files that import each other; `"off"` leaves them out. */
    cycles: ConfigSeverityType | "off";

    /** Rules for the sentences in notes. */
    prose: { maxSentenceLength: number; forbid: string[] };

    /** Limits for the drawn map. */
    layout: { maxNodesPerLayer: number };
};
