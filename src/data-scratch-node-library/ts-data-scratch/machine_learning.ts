// data splitting

export function split_data(data:Array<Array<number>>, prob:number) {
    // split data into fractions [prob, 1 - prob]
    const normalizedProb = Math.min(Math.max(prob, 0), 1)
    const results = { "train":[] as Array<Array<number>>, "test":[] as Array<Array<number>> }
    for (const row of data) {
        if (Math.random() < normalizedProb) {
            results["test"].push(row)
        } else {
            results["train"].push(row)
        }
    }
    return results
}

export function train_test_split(x:Array<Array<number>>, y:Array<number>, test_pct:number) {
    if (x.length !== y.length) {
        throw new Error('x and y must have the same length')
    }
    const normalizedPct = Math.min(Math.max(test_pct, 0), 1)
    const results = {
        "x_train":[] as Array<Array<number>>,
        "y_train":[] as Array<number>,
        "x_test":[] as Array<Array<number>>,
        "y_test":[] as Array<number>
    }
    // Shuffle indices and take an exact number of test rows so the split
    // size matches test_pct without random count drift.
    const testCount = Math.round(x.length * normalizedPct)
    const indices = Array.from({ length: x.length }, (_, i) => i)
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[indices[i], indices[j]] = [indices[j], indices[i]]
    }
    const testSet = new Set(indices.slice(0, testCount))
    for (const [i, x_i] of x.entries()) {
        const y_i = y[i]
        if (testSet.has(i)) {
            results["x_test"].push(x_i)
            results["y_test"].push(y_i)
        } else {
            results["x_train"].push(x_i)
            results["y_train"].push(y_i)
        }
    }
    return results
}

// correctness

export function accuracy(tp:number, fp:number, fn:number, tn:number) {
    const correct = tp + tn
    const total = tp + fp + fn + tn
    return correct / total
}

export function precision(tp:number, fp:number, fn:number, tn:number) {
    return tp / (tp + fp)
}

export function recall(tp:number, fp:number, fn:number, tn:number) {
    return tp / (tp + fn)
}

export function f1_score(tp:number, fp:number, fn:number, tn:number) {
    const p = precision(tp, fp, fn, tn)
    const r = recall(tp, fp, fn, tn)

    if (Number.isNaN(p) && Number.isNaN(r)) {
        return Number.NaN
    }
    if (Number.isNaN(p) || Number.isNaN(r)) {
        return 0
    }
    if (p + r === 0) {
        return 0
    }
    return 2 * p * r / (p + r)
}
