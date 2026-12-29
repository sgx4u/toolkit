/** One candidate: where it is in the input and its score. */
export type CandidateType = { position: number; score: number };

/**
 * Collects the best candidates seen, at most `count`, in a heap whose first
 * entry is the worst one kept. A higher score is better, and of equal scores
 * the lower position.
 */
export function createBestList(count: number): {
    offer: (position: number, score: number) => void;
    take: () => CandidateType[];
} {
    const heap: CandidateType[] = [];

    return {
        offer(position, score) {
            if (heap.length < count) {
                heap.push({ position, score });
                siftUp(heap);
                return;
            }

            const worst = heap[0]!;
            // Positions only grow, so an equal score never replaces one.
            if (score <= worst.score) return;
            heap[0] = { position, score };
            siftDown(heap);
        },
        take: () => heap.sort(compareBestFirst),
    };
}

/** Moves the last entry up until its parent is worse. */
function siftUp(heap: CandidateType[]): void {
    let index = heap.length - 1;
    while (index > 0) {
        const parent = (index - 1) >> 1;
        if (compareBestFirst(heap[index]!, heap[parent]!) <= 0) return;
        [heap[index], heap[parent]] = [heap[parent]!, heap[index]!];
        index = parent;
    }
}

/** Moves the first entry down until its children are better. */
function siftDown(heap: CandidateType[]): void {
    let index = 0;
    for (;;) {
        let worst = index;
        for (const child of [index * 2 + 1, index * 2 + 2]) {
            if (
                child < heap.length &&
                compareBestFirst(heap[child]!, heap[worst]!) > 0
            ) {
                worst = child;
            }
        }

        if (worst === index) return;
        [heap[index], heap[worst]] = [heap[worst]!, heap[index]!];
        index = worst;
    }
}

/** Sorts the better candidate first. */
function compareBestFirst(first: CandidateType, second: CandidateType): number {
    if (first.score !== second.score)
        return first.score > second.score ? -1 : 1;

    return first.position - second.position;
}
