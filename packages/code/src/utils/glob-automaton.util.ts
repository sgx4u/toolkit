import { isDotListed, writeClassSource } from "./class-source.util.js";
import { foldCase } from "./fold-case.util.js";
import { holdsNegation, parseGlob, stripDotSlash } from "./parse-glob.util.js";
import type { GlobNodeType, GlobOptionsType } from "./parse-glob.util.js";

/** A `.` or `..` segment, tried where a segment starts. */
const dotSegmentPattern = /\.\.?(?![^/])/y;

/** A piece that takes exactly one character. */
type AtomNodeType = Extract<
    GlobNodeType,
    { kind: "literal" | "slash" | "question" | "characterClass" }
>;

/** One step of the automaton. `next` and `targets` are step numbers. */
type InstructionType =
    | { op: "take"; atom: AtomNodeType; next: number; members?: RegExp }
    | { op: "notDots"; next: number }
    | { op: "split"; targets: number[] }
    | { op: "star"; next: number }
    | { op: "globstar"; isSlashed: boolean; next: number }
    | { op: "unless"; probe: number; next: number }
    | { op: "accept" };

/** Alternatives compiled into one program. */
type AutomatonType = {
    program: InstructionType[];
    start: number;
    options: GlobOptionsType;
    /** For each step, the steps that reach it, kept when a `!(…)` needs them. */
    before: number[][] | undefined;
    /** The states met so far, or none for a program with a `!(…)`. */
    states: Map<string, StateType> | undefined;
    /** The state in front of a path, for each kind of first position. */
    firstStates: (StateType | undefined)[];
};

/** The steps that are live at one place, and where each character leads. */
type StateType = {
    steps: number[];
    /** Keyed by the character code and the kind of the position behind it. */
    next: Map<number, StateType>;
};

/** How much more the states of one compiled pattern list may hold. */
type CacheType = { room: number };

/** Everything one run over one path reads. */
type RunType = AutomatonType & {
    path: string;
    /** For each `unless` step, the path indexes at which it may not pass. */
    blocked: Map<number, Uint8Array>;
};

/** One glob of a list, read and compiled. */
type CompiledGlobType = {
    isNegated: boolean;
    matchesEmpty: boolean;
    /** `undefined` when the glob passes a limit. */
    automata: AutomatonType[] | undefined;
};

/**
 * The kinds of position in a path. Every test of a step that takes no
 * character, `!(…)` aside, gives the same answer at two positions of one kind
 * behind the same character, which is why a state can be kept and used again.
 */
const ordinary = 0;
const pathEnd = 1;
const hiddenName = 2;
const dotSegment = 3;
const positionKinds = 4;

/**
 * Reads and compiles one glob or an ordered list with `!` exclusions, and
 * gives the test of a path. `cacheRoom` is how many steps and transitions
 * the tests may keep between them, and `0` keeps none. It changes only how
 * long a test takes.
 */
export function compileGlobs(
    pattern: string | readonly string[],
    options: GlobOptionsType,
    cacheRoom: number,
): (path: string) => boolean {
    const texts = typeof pattern === "string" ? [pattern] : pattern;
    const globs = texts.map((text) =>
        compileGlob(text, options, cacheRoom > 0),
    );
    const startsIncluded =
        globs.length > 0 && globs.every(({ isNegated }) => isNegated);
    const cache: CacheType = { room: cacheRoom };

    return (path) => {
        const text = stripDotSlash(path);
        let isIncluded = startsIncluded;
        for (const { isNegated, matchesEmpty, automata } of globs) {
            if (automata === undefined) {
                if (isNegated) return false;
                continue;
            }

            const isMatch =
                text.length === 0
                    ? matchesEmpty
                    : automata.some((automaton) =>
                          runAutomaton(automaton, text, cache),
                      );
            if (isMatch) isIncluded = !isNegated;
        }

        return isIncluded;
    };
}

/**
 * Compiles one glob. When states are kept, its brace alternatives share one
 * program, so a path is read once for all of them. Without kept states each
 * has its own, which lets the first match end the test. An alternative with
 * a `!(…)` always has its own, so that group only rescans that alternative.
 */
function compileGlob(
    glob: string,
    options: GlobOptionsType,
    isCached: boolean,
): CompiledGlobType {
    const { isNegated, matchesEmpty, alternatives } = parseGlob(glob);
    if (alternatives === undefined) {
        return { isNegated, matchesEmpty, automata: undefined };
    }

    const shared: GlobNodeType[][] = [];
    const automata: AutomatonType[] = [];
    for (const nodes of alternatives) {
        if (isCached && !holdsNegation(nodes)) shared.push(nodes);
        else automata.push(compileAutomaton([nodes], options, isCached));
    }

    if (shared.length > 0) {
        automata.unshift(compileAutomaton(shared, options, isCached));
    }

    return { isNegated, matchesEmpty, automata };
}

/** Compiles alternatives into one program that matches any of them. */
function compileAutomaton(
    alternatives: GlobNodeType[][],
    options: GlobOptionsType,
    isCached: boolean,
): AutomatonType {
    const program: InstructionType[] = [{ op: "accept" }];
    const targets = alternatives.map((nodes) =>
        compileSequence(program, nodes, 0, options),
    );
    const start =
        targets.length === 1
            ? (targets[0] as number)
            : program.push({ op: "split", targets }) - 1;
    const isNegating = program.some(({ op }) => op === "unless");

    return {
        program,
        start,
        options,
        before: isNegating ? listEpsilonSources(program) : undefined,
        states: isCached && !isNegating ? new Map() : undefined,
        firstStates: [],
    };
}

/**
 * Appends the steps for `nodes` followed by the step `next`, and gives the
 * first one. Steps are built from the end, so a step's `next` exists.
 */
function compileSequence(
    program: InstructionType[],
    nodes: GlobNodeType[],
    next: number,
    options: GlobOptionsType,
): number {
    let entry = next;
    for (let index = nodes.length - 1; index >= 0; index -= 1) {
        entry = compileNode(
            program,
            nodes[index] as GlobNodeType,
            entry,
            options,
        );
    }

    return entry;
}

/** Runs one program over a whole path. */
function runAutomaton(
    automaton: AutomatonType,
    path: string,
    cache: CacheType,
): boolean {
    const run: RunType = { ...automaton, path, blocked: new Map() };
    blockNegatedGroups(run);
    if (run.states !== undefined) return followStates(run, run.states, cache);

    return simulate(run, close(run, [run.start], 0), 0);
}

/**
 * Finds, for every `!(…)`, the indexes from which its options and the rest
 * of the segment match. One backward pass over the path for each.
 */
function blockNegatedGroups(run: RunType): void {
    const { path, program, before } = run;
    if (before === undefined) return;
    // A group only reads groups that were compiled before it.
    program.forEach((instruction, step) => {
        if (instruction.op !== "unless") return;
        const found = new Uint8Array(path.length + 1);
        let later: Uint8Array = new Uint8Array(program.length);
        for (let index = path.length; index >= 0; index -= 1) {
            const current = reachSegmentEnd(run, before, later, index);
            found[index] = current[instruction.probe] as number;
            later = current;
        }

        run.blocked.set(step, found);
    });
}

/**
 * Runs the automaton by looking up the states of earlier paths, and keeps
 * the ones it has to work out. Once there is no room it simulates the rest
 * of the path.
 */
function followStates(
    run: RunType,
    states: Map<string, StateType>,
    cache: CacheType,
): boolean {
    const { path } = run;
    let position = readPosition(path, 0);
    let state = run.firstStates[position];
    if (state === undefined) {
        const steps = close(run, [run.start], 0);
        state = keepState(states, cache, steps, position);
        if (state === undefined) return simulate(run, steps, 0);
        run.firstStates[position] = state;
    }

    for (let index = 0; index < path.length; index += 1) {
        position = readPosition(path, index + 1);
        const key = path.charCodeAt(index) * positionKinds + position;
        let following: StateType | undefined = state.next.get(key);
        if (following === undefined) {
            const steps = advance(run, state.steps, index);
            following = keepState(states, cache, steps, position);
            if (following === undefined) {
                return simulate(run, steps, index + 1);
            }

            state.next.set(key, following);
            cache.room -= 1;
        }

        state = following;
        if (state.steps.length === 0) return false;
    }

    return state.steps.includes(0);
}

/** The kind of the position in front of `path[index]`. */
function readPosition(path: string, index: number): number {
    if (index === path.length) return pathEnd;
    const isStart = index === 0 || path.charAt(index - 1) === "/";
    if (!isStart || path.charAt(index) !== ".") return ordinary;
    dotSegmentPattern.lastIndex = index;

    return dotSegmentPattern.test(path) ? dotSegment : hiddenName;
}

/**
 * The kept state for `steps` at a position of one kind, made if need be, or
 * `undefined` when there is no room for it.
 */
function keepState(
    states: Map<string, StateType>,
    cache: CacheType,
    steps: number[],
    position: number,
): StateType | undefined {
    // A set too large to keep is not sorted and written out either.
    if (steps.length >= cache.room) return undefined;

    const key = `${position}:${steps.sort((left, right) => left - right).join()}`;
    let state = states.get(key);
    if (state === undefined) {
        state = { steps, next: new Map() };
        states.set(key, state);
        cache.room -= steps.length + 1;
    }

    return state;
}

/** Runs the automaton forward from `steps`, which are live at `from`. */
function simulate(run: RunType, steps: number[], from: number): boolean {
    let live = steps;
    for (let index = from; index < run.path.length; index += 1) {
        live = advance(run, live, index);
        if (live.length === 0) return false;
    }

    return live.includes(0);
}

/** The steps that are live after `steps` take the character at `index`. */
function advance(run: RunType, steps: number[], index: number): number[] {
    const taken: number[] = [];
    for (const step of steps) {
        const next = stepAfter(run, step, index);
        if (next >= 0) taken.push(next);
    }

    return close(run, taken, index + 1);
}

/** Appends the steps for one node followed by `next`. */
function compileNode(
    program: InstructionType[],
    node: GlobNodeType,
    next: number,
    options: GlobOptionsType,
): number {
    if (node.kind === "group") {
        return compileGroup(program, node, next, options);
    }
    if (node.kind === "notDots") {
        return program.push({ op: "notDots", next }) - 1;
    }
    if (node.kind === "characterClass") {
        const flags = options.ignoreCase ? "i" : "";
        const members = new RegExp(writeClassSource(node), flags);

        return program.push({ op: "take", atom: node, next, members }) - 1;
    }
    if (node.kind === "star") {
        return program.push({ op: "star", next }) - 1;
    }
    if (node.kind === "starSegment") {
        const rest = program.push({ op: "star", next }) - 1;

        return (
            program.push({
                op: "take",
                atom: { kind: "question" },
                next: rest,
            }) - 1
        );
    }
    if (node.kind === "globstar" || node.kind === "globstarSlash") {
        const isSlashed = node.kind === "globstarSlash";

        return program.push({ op: "globstar", isSlashed, next }) - 1;
    }

    return program.push({ op: "take", atom: node, next }) - 1;
}

/** For each step, the steps that reach it without taking a character. */
function listEpsilonSources(program: InstructionType[]): number[][] {
    const sources: number[][] = program.map(() => []);
    program.forEach((instruction, step) => {
        if (instruction.op === "split") {
            for (const target of instruction.targets) {
                sources[target]?.push(step);
            }
        } else if (
            instruction.op === "star" ||
            instruction.op === "unless" ||
            instruction.op === "notDots"
        ) {
            sources[instruction.next]?.push(step);
        }
    });

    return sources;
}

/**
 * The steps from which the end of the current path segment can be reached
 * at the end of its pattern segment, starting at `index`.
 */
function reachSegmentEnd(
    run: RunType,
    before: number[][],
    later: Uint8Array,
    index: number,
): Uint8Array {
    const { path, program } = run;
    const reached = new Uint8Array(program.length);
    const stack: number[] = [];
    const mark = (step: number): void => {
        if (reached[step] === 1) return;
        reached[step] = 1;
        stack.push(step);
    };
    const isSegmentEnd = index === path.length || path.charAt(index) === "/";
    program.forEach((instruction, step) => {
        if (isSegmentEnd) {
            if (endsSegment(instruction)) mark(step);
            return;
        }

        const next = stepAfter(run, step, index);
        if (next >= 0 && later[next] === 1) mark(step);
    });
    while (stack.length > 0) {
        const step = stack.pop() as number;
        for (const source of before[step] as number[]) {
            if (canPass(run, source, index)) mark(source);
        }
    }

    return reached;
}

/** The steps that take a character, reachable from `seeds` at `index`. */
function close(run: RunType, seeds: number[], index: number): number[] {
    const seen = new Set<number>();
    const stack = seeds.slice();
    const result: number[] = [];
    while (stack.length > 0) {
        const step = stack.pop() as number;
        if (seen.has(step)) continue;
        seen.add(step);
        const instruction = run.program[step] as InstructionType;
        if (instruction.op === "split") {
            for (const target of instruction.targets) stack.push(target);
            continue;
        }
        if (instruction.op !== "take" && instruction.op !== "accept") {
            if (canPass(run, step, index)) stack.push(instruction.next);
        }
        if (instruction.op !== "unless") result.push(step);
    }

    return result;
}

/** The step that follows when `step` takes the character at `index`, or `-1`. */
function stepAfter(run: RunType, step: number, index: number): number {
    const instruction = run.program[step] as InstructionType;
    const character = run.path.charAt(index);
    if (instruction.op === "take") {
        const takes = atomTakes(run, instruction, index);

        return takes ? instruction.next : -1;
    }
    if (instruction.op === "star") {
        return character !== "/" && !isHidden(run, index) ? step : -1;
    }
    if (instruction.op === "globstar") {
        return isHidden(run, index) || startsDotSegment(run, index) ? -1 : step;
    }

    return -1;
}

/** Appends the steps for an extended group followed by `next`. */
function compileGroup(
    program: InstructionType[],
    node: Extract<GlobNodeType, { kind: "group" }>,
    next: number,
    options: GlobOptionsType,
): number {
    const { mark } = node;
    const compileOptions = (after: number): number[] =>
        node.options.map((nodes) =>
            compileSequence(program, nodes, after, options),
        );
    if (mark === "@" || mark === "?") {
        const targets = compileOptions(next);
        if (mark === "?") targets.push(next);

        return program.push({ op: "split", targets }) - 1;
    }
    if (mark === "!") {
        // Like picomatch: any run of characters, unless an option followed
        // by the rest of the segment matches from here.
        const targets = compileOptions(next);
        const probe = program.push({ op: "split", targets }) - 1;
        const star = program.push({ op: "star", next }) - 1;

        return program.push({ op: "unless", probe, next: star }) - 1;
    }

    const loop: InstructionType = { op: "split", targets: [] };
    const loopStep = program.push(loop) - 1;
    const bodies = compileOptions(loopStep);
    loop.targets = [...bodies, next];

    return mark === "*"
        ? loopStep
        : program.push({ op: "split", targets: bodies }) - 1;
}

/** Whether a step is where a pattern segment ends. */
function endsSegment(instruction: InstructionType): boolean {
    return (
        instruction.op === "accept" ||
        instruction.op === "globstar" ||
        (instruction.op === "take" && instruction.atom.kind === "slash")
    );
}

/** Whether a step may be left at `index` without taking a character. */
function canPass(run: RunType, step: number, index: number): boolean {
    const instruction = run.program[step] as InstructionType;
    if (instruction.op === "star") return !isHidden(run, index);
    if (instruction.op === "notDots") return !startsDotSegment(run, index);
    if (instruction.op === "unless") {
        return run.blocked.get(step)?.[index] !== 1;
    }
    if (instruction.op === "globstar") {
        const isAfterSlash = index === 0 || run.path.charAt(index - 1) === "/";
        if (instruction.isSlashed) return isAfterSlash;

        return isAfterSlash || index === run.path.length;
    }

    return instruction.op === "split";
}

/** Whether a one-character step takes the character at `index`. */
function atomTakes(
    run: RunType,
    { atom, members }: Extract<InstructionType, { op: "take" }>,
    index: number,
): boolean {
    const character = run.path.charAt(index);
    if (atom.kind === "slash") return character === "/";
    if (atom.kind === "question") {
        return character !== "/" && !isHidden(run, index);
    }
    // A hidden name starts only where the pattern writes the dot itself.
    if (atom.kind === "literal") {
        return (
            atom.value === character ||
            (run.options.ignoreCase &&
                foldCase(atom.value) === foldCase(character))
        );
    }
    if (isHidden(run, index) && !isDotListed(atom)) return false;

    return members?.test(character) === true;
}

/** Whether `index` starts a hidden name that wildcards must leave alone. */
function isHidden(run: RunType, index: number): boolean {
    return (
        !run.options.dot &&
        run.path.charAt(index) === "." &&
        (index === 0 || run.path.charAt(index - 1) === "/")
    );
}

/** Whether a `.` or `..` segment starts at `index`. */
function startsDotSegment({ path }: RunType, index: number): boolean {
    if (index > 0 && path.charAt(index - 1) !== "/") return false;
    dotSegmentPattern.lastIndex = index;

    return dotSegmentPattern.test(path);
}
