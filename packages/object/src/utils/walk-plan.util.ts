import { maxDepth } from "../constants/limit.constant.js";

/** Says which objects a walk goes into, and from where. */
export type WalkPlanType<Node> = {
    /** Says whether a value is within `maxDepth` levels by its shortest way. */
    isInReach: (node: Node) => boolean;
    /** Says whether a value is entered only once. */
    isLinked: (node: Node) => boolean;
    /** Says whether the walk goes into `node`, met inside `holder`. The root has no holder. */
    enter: (node: Node, holder?: Node) => boolean;
};

/** One object of the walked data. */
type StepType<Node> = {
    node: Node;
    /** The object that holds this one on its shortest way, or nothing for the root. */
    holder: StepType<Node> | undefined;
    children: StepType<Node>[];
    /** The levels above it: first on its shortest way, then on the longest way a walk can take. */
    above: number;
    /** The most levels a walk can go below it. */
    below: number;
    /** Whether it is entered only once, from its `holder`. */
    isLinked: boolean;
    isEntered: boolean;
};

/**
 * Plans a walk that goes down one branch before the next.
 *
 * An object that is part of a loop, or on a way longer than `maxDepth` levels, is entered only once,
 * from the object that holds it on its shortest way. Any other object is entered each time it is met. So the walk ends,
 * and it reaches everything that some way of at most `maxDepth` levels leads to: without a plan it
 * could meet a record of a list at the end of a long chain of links and be cut inside it.
 *
 * `listChildren` gives the objects directly inside one, and gives each object as the same value
 * every time.
 */
export function planWalk<Node>(
    root: Node,
    listChildren: (node: Node) => Node[],
): WalkPlanType<Node> {
    const { steps, hasRepeats } = findSteps(root, listChildren);
    // In a tree each object has one way to it.
    if (hasRepeats) {
        markLoops(steps.get(root)!);
        markLongWays(steps);
    }

    return {
        isInReach: (node) => steps.has(node),
        isLinked: (node) => steps.get(node)?.isLinked === true,
        enter: (node, holder) => {
            const step = steps.get(node);
            if (step === undefined || !step.isLinked) return step !== undefined;
            if (step.isEntered || step.holder?.node !== holder) return false;

            step.isEntered = true;

            return true;
        },
    };
}

/** Says whether an object within `maxDepth` levels of `root` contains itself. */
export function hasLoop<Node>(
    root: Node,
    listChildren: (node: Node) => Node[],
): boolean {
    const { steps, hasRepeats } = findSteps(root, listChildren);
    if (!hasRepeats) return false;

    markLoops(steps.get(root)!);

    return [...steps.values()].some(({ isLinked }) => isLinked);
}

/** Finds every object within `maxDepth` levels, nearest first, so each is found on its shortest way. */
function findSteps<Node>(
    root: Node,
    listChildren: (node: Node) => Node[],
): { steps: Map<Node, StepType<Node>>; hasRepeats: boolean } {
    const steps = new Map<Node, StepType<Node>>();
    let hasRepeats = false;
    addStep(root, undefined);
    // The loop also visits the steps that are added while it runs.
    for (const step of steps.values()) {
        for (const child of listChildren(step.node)) {
            const known = steps.get(child);
            if (known !== undefined) {
                hasRepeats = true;
                step.children.push(known);
            } else if (step.above + 1 < maxDepth) {
                step.children.push(addStep(child, step));
            } else {
                step.below = maxDepth;
            }
        }
    }

    return { steps, hasRepeats };

    /** Records an object that is found for the first time. */
    function addStep(
        node: Node,
        holder: StepType<Node> | undefined,
    ): StepType<Node> {
        const step: StepType<Node> = {
            node,
            holder,
            children: [],
            above: holder === undefined ? 0 : holder.above + 1,
            below: 0,
            isLinked: false,
            isEntered: false,
        };
        steps.set(node, step);

        return step;
    }
}

/**
 * Marks the objects that are part of a loop, by Tarjan's search for strongly connected components.
 * It keeps its own list of open objects, because a chain of links can be too long for recursion.
 */
function markLoops<Node>(root: StepType<Node>): void {
    type VisitType = {
        step: StepType<Node>;
        index: number;
        /** The lowest index this object leads back to. */
        lowest: number;
        nextChild: number;
        isClosed: boolean;
    };
    const visits = new Map<StepType<Node>, VisitType>();
    const unclosed: VisitType[] = [];
    const route: VisitType[] = [open(root)];
    while (route.length > 0) {
        const visit = route[route.length - 1]!;
        const child = visit.step.children[visit.nextChild];
        visit.nextChild += 1;
        if (child !== undefined) {
            const known = visits.get(child);
            if (known === undefined) route.push(open(child));
            else if (!known.isClosed) lower(visit, known.index);

            continue;
        }

        route.pop();
        const holder = route[route.length - 1];
        if (holder !== undefined) lower(holder, visit.lowest);
        if (visit.lowest === visit.index) close(visit);
    }

    /** Starts the visit of one object. */
    function open(step: StepType<Node>): VisitType {
        const index = visits.size;
        const visit: VisitType = {
            step,
            index,
            lowest: index,
            nextChild: 0,
            isClosed: false,
        };
        visits.set(step, visit);
        unclosed.push(visit);

        return visit;
    }

    /** Records that an object leads back to the one with `index`. */
    function lower(visit: VisitType, index: number): void {
        visit.lowest = Math.min(visit.lowest, index);
    }

    /** Closes the objects that all lead to each other, of which `first` was opened first. */
    function close(first: VisitType): void {
        const members = unclosed.splice(unclosed.lastIndexOf(first));
        const isLoop =
            members.length > 1 || first.step.children.includes(first.step);
        for (const member of members) {
            member.isClosed = true;
            member.step.isLinked = isLoop;
        }
    }
}

/** Marks the objects on a way longer than `maxDepth` levels that a walk could take. */
function markLongWays<Node>(steps: Map<Node, StepType<Node>>): void {
    const waiting = new Map<StepType<Node>, number>();
    for (const step of steps.values()) {
        for (const child of listEntered(step)) {
            waiting.set(child, (waiting.get(child) ?? 0) + 1);
        }
    }

    // Each object comes after everything that holds it. Those of a loop are entered from one place,
    // so no loop is left.
    const sorted = [...steps.values()].slice(0, 1);
    for (const step of sorted) {
        for (const child of listEntered(step)) {
            child.above = Math.max(child.above, step.above + 1);
            const count = waiting.get(child)! - 1;
            waiting.set(child, count);
            if (count === 0) sorted.push(child);
        }
    }

    for (const step of [...sorted].reverse()) {
        for (const child of listEntered(step)) {
            step.below = Math.max(step.below, child.below + 1);
        }
    }

    for (const step of sorted) {
        if (step.above + step.below >= maxDepth) step.isLinked = true;
    }

    /** Lists the children a walk can enter from `step`. */
    function listEntered(step: StepType<Node>): StepType<Node>[] {
        return step.children.filter(
            (child) => !child.isLinked || child.holder === step,
        );
    }
}
