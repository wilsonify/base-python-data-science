// Reference-parity extensions for algorithms that had no TypeScript port.
//
// Each function mirrors the Python reference in `src/data-scratch-library/dsl`
// and is covered by contracts/v1. Browser adapters call these functions.
import {
    dot,
    vector_add,
    scalar_multiply,
    vector_mean,
    squared_distance,
    distance,
    magnitude,
    sum_of_squares,
} from './linear_algebra';
import { mean, standard_deviation } from './stats';
import { normal_probability_above, normal_probability_below } from './probability';

function choose(n: number, k: number): number {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    let numerator = 1;
    let denominator = 1;
    for (let i = 1; i <= k; i += 1) {
        numerator *= n - (k - i);
        denominator *= i;
    }
    return numerator / denominator;
}

// --- Probability ------------------------------------------------------------

export function binom_pdf(k: number, n: number, p: number): number {
    if (k < 0 || k > n) return 0;
    return choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

// --- Hypothesis testing -----------------------------------------------------

export function normal_approximation_to_binomial(n: number, p: number): [number, number] {
    return [p * n, Math.sqrt(p * (1 - p) * n)];
}

export function two_sided_p_value(x: number, mu = 0, sigma = 1): number {
    if (x >= mu) return 2 * normal_probability_above(x, mu, sigma);
    return 2 * normal_probability_below(x, mu, sigma);
}

export function upper_p_value(x: number, mu = 0, sigma = 1): number {
    return normal_probability_above(x, mu, sigma);
}

export function estimated_parameters(n_matrix: number, n: number): [number, number] {
    const p = n / n_matrix;
    const sigma = Math.sqrt((p * (1 - p)) / n_matrix);
    return [p, sigma];
}

export function a_b_test_statistic(
    a_matrix: number,
    a_weight: number,
    b_matrix: number,
    b_weight: number
): number {
    const [densityA, sigmaA] = estimated_parameters(a_matrix, a_weight);
    const [densityB, sigmaB] = estimated_parameters(b_matrix, b_weight);
    return (densityB - densityA) / Math.sqrt(sigmaA * sigmaA + sigmaB * sigmaB);
}

// --- Bayesian inference -----------------------------------------------------

function gammaFn(z: number): number {
    const g = 7;
    const coef = [
        0.99999999999980993, 676.5203681218851, -1259.1392167224028,
        771.32342877765313, -176.61502916214059, 12.507343278686905,
        -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
    ];
    if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaFn(1 - z));
    const zz = z - 1;
    let x = coef[0];
    for (let i = 1; i < g + 2; i += 1) x += coef[i] / (zz + i);
    const t = zz + g + 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, zz + 0.5) * Math.exp(-t) * x;
}

export function beta_pdf(x: number, alpha: number, beta: number): number {
    if (x < 0 || x > 1) return 0;
    const normalizer = (gammaFn(alpha) * gammaFn(beta)) / gammaFn(alpha + beta);
    return (Math.pow(x, alpha - 1) * Math.pow(1 - x, beta - 1)) / normalizer;
}

// --- Simple linear regression ----------------------------------------------

export function correlation_ref(x: number[], y: number[]): number {
    const stdevX = standard_deviation(x);
    const stdevY = standard_deviation(y);
    if (stdevX > 0 && stdevY > 0) {
        const n = x.length;
        const cov = dot(deMean(x), deMean(y)) / (n - 1);
        return cov / stdevX / stdevY;
    }
    return 0;
}

export function least_squares_fit(x: number[], y: number[]): [number, number] {
    const beta = (correlation_ref(x, y) * standard_deviation(y)) / standard_deviation(x);
    const alpha = mean(y) - beta * mean(x);
    return [alpha, beta];
}

export function linear_predict(alpha: number, beta: number, x_i: number): number {
    return beta * x_i + alpha;
}

export function r_squared(alpha: number, beta: number, x: number[], y: number[]): number {
    const sse = x.reduce((total, x_i, i) => {
        const err = y[i] - (alpha + beta * x_i);
        return total + err * err;
    }, 0);
    const tss = sum_of_squares(deMean(y));
    return 1 - sse / tss;
}

function deMean(x: number[]): number[] {
    const m = mean(x);
    return x.map((v) => v - m);
}

// --- Multiple regression ----------------------------------------------------

export function multiple_predict(x_i: number[], beta: number[]): number {
    return dot(x_i, beta);
}

export function multiple_regression_gradient(x_i: number[], y_i: number, beta: number[]): number[] {
    const err = y_i - multiple_predict(x_i, beta);
    return x_i.map((x_ij) => -2 * x_ij * err);
}

export function multiple_r_squared(x: number[][], y: number[], beta: number[]): number {
    const sse = x.reduce((total, x_i, i) => {
        const err = y[i] - multiple_predict(x_i, beta);
        return total + err * err;
    }, 0);
    return 1 - sse / sum_of_squares(deMean(y));
}

// --- Logistic regression ----------------------------------------------------

export function logistic(x: number): number {
    if (x > 709) return 1.0;
    if (x < -709) return 0.0;
    return 1.0 / (1 + Math.exp(-x));
}

export function logistic_prime(x: number): number {
    return logistic(x) * (1 - logistic(x));
}

export function logistic_log_likelihood_i(x_i: number[], y_i: number, beta: number[]): number {
    const p = logistic(dot(x_i, beta));
    return y_i === 1 ? Math.log(p) : Math.log(1 - p);
}

export function logistic_log_likelihood(x: number[][], y: number[], beta: number[]): number {
    return x.reduce((total, x_i, i) => total + logistic_log_likelihood_i(x_i, y[i], beta), 0);
}

export function logistic_log_gradient_i(x_i: number[], y_i: number, beta: number[], j: number): number {
    return (y_i - logistic(dot(x_i, beta))) * x_i[j];
}

export function logistic_log_gradient(x: number[][], y: number[], beta: number[]): number[] {
    return x.reduce(
        (total, x_i, i) => vector_add(total, x_i.map((_, j) => logistic_log_gradient_i(x_i, y[i], beta, j))),
        beta.map(() => 0)
    );
}

export function score_logistic(beta_hat: number[], x_test: number[][], y_test: number[]): [number, number] {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    x_test.forEach((x_i, i) => {
        const pred = logistic(dot(beta_hat, x_i));
        const y_i = y_test[i];
        if (y_i === 1 && pred >= 0.5) tp += 1;
        else if (y_i === 1) fn += 1;
        else if (pred >= 0.5) fp += 1;
    });
    const precision = tp + fp ? tp / (tp + fp) : 0;
    const recall = tp + fn ? tp / (tp + fn) : 0;
    return [precision, recall];
}

// --- Naive Bayes (reference parity) -----------------------------------------

function tokenizeRef(message: string): Set<string> {
    const matches = message.toLowerCase().match(/[a-z0-9']+/g);
    return new Set(matches || []);
}

export function naive_bayes_count_words(
    training: Array<[string, boolean]>
): Array<[string, [number, number]]> {
    const counts = new Map<string, [number, number]>();
    for (const [message, isSpam] of training) {
        for (const word of tokenizeRef(message)) {
            let entry = counts.get(word);
            if (!entry) {
                entry = [0, 0];
                counts.set(word, entry);
            }
            entry[isSpam ? 0 : 1] += 1;
        }
    }
    return Array.from(counts.entries());
}

export function naive_bayes_word_probabilities(
    counts: Array<[string, [number, number]]>,
    total_spams: number,
    total_non_spams: number,
    k = 0.5
): Array<[string, number, number]> {
    return counts.map(([word, [spam, nonSpam]]) => [
        word,
        (spam + k) / (total_spams + 2 * k),
        (nonSpam + k) / (total_non_spams + 2 * k),
    ]);
}

export function get_spam_probability(
    word_probs: Array<[string, number, number]>,
    message: string
): number {
    const words = tokenizeRef(message);
    let log_if_spam = 0;
    let log_if_not_spam = 0;
    for (const [word, prob_if_spam, prob_if_not_spam] of word_probs) {
        if (words.has(word)) {
            log_if_spam += Math.log(prob_if_spam);
            log_if_not_spam += Math.log(prob_if_not_spam);
        } else {
            log_if_spam += Math.log(1 - prob_if_spam);
            log_if_not_spam += Math.log(1 - prob_if_not_spam);
        }
    }
    const a = Math.exp(log_if_spam);
    const b = Math.exp(log_if_not_spam);
    return a / (a + b);
}

// --- Decision trees (ID3 reference parity) ----------------------------------

export function data_entropy(labeled_data: Array<[Record<string, any>, boolean]>): number {
    return entropyOfLabels(labeled_data.map((pair) => pair[1]));
}

function entropyOfLabels(labels: any[]): number {
    const total = labels.length;
    if (total === 0) return 0;
    const counts = new Map<any, number>();
    for (const label of labels) counts.set(label, (counts.get(label) || 0) + 1);
    let result = 0;
    counts.forEach((count) => {
        const p = count / total;
        if (p) result += -p * Math.log2(p);
    });
    return result;
}

function partitionBy(inputs: Array<[Record<string, any>, any]>, attribute: string) {
    const groups = new Map<any, Array<[Record<string, any>, any]>>();
    for (const item of inputs) {
        const key = item[0][attribute];
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(item);
    }
    return groups;
}

export function partition_entropy_by(inputs: Array<[Record<string, any>, any]>, attribute: string): number {
    const groups = Array.from(partitionBy(inputs, attribute).values());
    const total = inputs.length;
    return groups.reduce((sum, group) => sum + entropyOfLabels(group.map((item) => item[1])) * (group.length / total), 0);
}

export type DslTree = boolean | [string, Record<string, DslTree>];

export function build_tree_id3(
    inputs: Array<[Record<string, any>, boolean]>,
    split_candidates?: string[]
): DslTree {
    const candidates = split_candidates || Object.keys(inputs[0][0]);
    const numTrues = inputs.filter((pair) => pair[1]).length;
    const numFalses = inputs.length - numTrues;
    if (numTrues === 0) return false;
    if (numFalses === 0) return true;
    if (candidates.length === 0) return numTrues >= numFalses;
    let best = candidates[0];
    let bestEntropy = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
        const value = partition_entropy_by(inputs, candidate);
        if (value < bestEntropy) {
            bestEntropy = value;
            best = candidate;
        }
    }
    const newCandidates = candidates.filter((c) => c !== best);
    const subtrees: Record<string, DslTree> = {};
    partitionBy(inputs, best).forEach((subset, key) => {
        subtrees[String(key)] = build_tree_id3(subset, newCandidates);
    });
    subtrees['null'] = numTrues > numFalses;
    return [best, subtrees];
}

function treeKey(value: any): string {
    return value === undefined || value === null ? 'null' : String(value);
}

export function classify_tree(tree: DslTree, inputs: Record<string, any>): boolean {
    if (typeof tree === 'boolean') return tree;
    const [attribute, subtreeDict] = tree;
    let key = treeKey(inputs[attribute]);
    if (!(key in subtreeDict)) key = 'null';
    return classify_tree(subtreeDict[key], inputs);
}

// --- Clustering -------------------------------------------------------------

export function kmeans_lloyd(
    inputs: number[][],
    initial_means: number[][],
    maxIterations = 1000
): { means: number[][]; assignments: number[] } {
    if (inputs.length === 0) throw new Error('kmeans_lloyd: inputs must not be empty');
    if (initial_means.length === 0) throw new Error('kmeans_lloyd: initial_means must not be empty');
    const means = initial_means.map((m) => [...m]);
    const k = means.length;
    let assignments: number[] | null = null;
    for (let iter = 0; iter < maxIterations; iter += 1) {
        const nextAssignments = inputs.map((x) => {
            let best = 0;
            let bestDist = squared_distance(x, means[0]);
            for (let i = 1; i < k; i += 1) {
                const d = squared_distance(x, means[i]);
                if (d < bestDist) {
                    bestDist = d;
                    best = i;
                }
            }
            return best;
        });
        if (assignments && nextAssignments.every((a, i) => a === assignments![i])) break;
        assignments = nextAssignments;
        for (let i = 0; i < k; i += 1) {
            const points = inputs.filter((_, idx) => assignments![idx] === i);
            if (points.length > 0) means[i] = vector_mean(points);
        }
    }
    return { means, assignments: assignments || inputs.map(() => 0) };
}

export function bottom_up_cluster(inputs: number[][]): any {
    let clusters: any[] = inputs.map((p) => [p]);
    const getValues = (cluster: any): number[][] => {
        if (cluster.length === 1) return [cluster[0]];
        return [...getValues(cluster[1][0]), ...getValues(cluster[1][1])];
    };
    const clusterDistance = (c1: any, c2: any): number => {
        let best = Number.POSITIVE_INFINITY;
        for (const v1 of getValues(c1)) {
            for (const v2 of getValues(c2)) {
                const d = distance(v1, v2);
                if (d < best) best = d;
            }
        }
        return best;
    };
    while (clusters.length > 1) {
        let bestI = 0;
        let bestJ = 0;
        let bestDist = Number.POSITIVE_INFINITY;
        for (let i = 0; i < clusters.length; i += 1) {
            for (let j = 0; j < i; j += 1) {
                const d = clusterDistance(clusters[i], clusters[j]);
                if (d < bestDist) {
                    bestDist = d;
                    bestI = i;
                    bestJ = j;
                }
            }
        }
        const c1 = clusters[bestI];
        const c2 = clusters[bestJ];
        clusters = clusters.filter((c, idx) => idx !== bestI && idx !== bestJ);
        const merged = [clusters.length, [c1, c2]];
        clusters.push(merged);
    }
    return clusters[0];
}

// --- Network analysis -------------------------------------------------------

export function matrix_operate(a: number[][], v: number[]): number[] {
    return a.map((row) => dot(row, v));
}

export function find_eigenvector(a: number[][], tolerance = 1e-5): [number[], number] {
    let guess = a.map(() => 1.0);
    for (let iter = 0; iter < 100000; iter += 1) {
        const result = matrix_operate(a, guess);
        const length = magnitude(result);
        const nextGuess = scalar_multiply(1 / length, result);
        if (distance(guess, nextGuess) < tolerance) return [nextGuess, length];
        guess = nextGuess;
    }
    return [guess, magnitude(matrix_operate(a, guess))];
}

function undirectedAdjacency(n: number, edges: Array<[number, number]>): number[][] {
    const adjacency: number[][] = Array.from({ length: n }, () => []);
    for (const [i, j] of edges) {
        adjacency[i].push(j);
        adjacency[j].push(i);
    }
    return adjacency;
}

function shortestPathsFromEdges(adjacency: number[][], source: number): Map<number, number[][]> {
    const shortest = new Map<number, number[][]>();
    shortest.set(source, [[]]);
    const frontier: Array<[number, number]> = adjacency[source].map((friend) => [source, friend]);
    while (frontier.length > 0) {
        const [prev, cur] = frontier.shift()!;
        const pathsToPrev = shortest.get(prev)!;
        const oldPaths = shortest.get(cur) || [];
        const newPaths = pathsToPrev.map((p) => [...p, cur]);
        const minLen = oldPaths.length ? oldPaths[0].length : Number.POSITIVE_INFINITY;
        const filtered = newPaths.filter(
            (p) => p.length <= minLen && !oldPaths.some((old) => old.length === p.length && old.every((v, i) => v === p[i]))
        );
        shortest.set(cur, [...oldPaths, ...filtered]);
        for (const friend of adjacency[cur]) {
            if (!shortest.has(friend)) frontier.push([cur, friend]);
        }
    }
    return shortest;
}

export function closeness_centrality_from_edges(
    n: number,
    edges: Array<[number, number]>,
    eps = 0.001
): number[] {
    const adjacency = undirectedAdjacency(n, edges);
    const result: number[] = [];
    for (let source = 0; source < n; source += 1) {
        const shortest = shortestPathsFromEdges(adjacency, source);
        let farness = 0;
        shortest.forEach((paths) => {
            farness += paths[0].length;
        });
        result.push(1 / (farness + eps));
    }
    return result;
}

export function betweenness_centrality_from_edges(
    n: number,
    edges: Array<[number, number]>
): number[] {
    const adjacency = undirectedAdjacency(n, edges);
    const centrality = new Array(n).fill(0);
    for (let source = 0; source < n; source += 1) {
        const shortest = shortestPathsFromEdges(adjacency, source);
        shortest.forEach((paths, target) => {
            if (source < target) {
                const contribution = 1 / paths.length;
                for (const path of paths) {
                    for (const uid of path) {
                        if (uid !== source && uid !== target) centrality[uid] += contribution;
                    }
                }
            }
        });
    }
    return centrality;
}

export function page_rank_from_edges(
    n: number,
    edges: Array<[number, number]>,
    damping = 0.85,
    num_iters = 100
): number[] {
    if (n <= 0) throw new Error('page_rank_from_edges: n must be positive');
    const outgoing: number[][] = Array.from({ length: n }, () => []);
    for (const [source, target] of edges) outgoing[source].push(target);
    let pr = new Array(n).fill(1 / n);
    const base = (1 - damping) / n;
    for (let iter = 0; iter < num_iters; iter += 1) {
        const nextPr = new Array(n).fill(base);
        for (let source = 0; source < n; source += 1) {
            if (outgoing[source].length > 0) {
                const share = pr[source] * damping;
                for (const target of outgoing[source]) {
                    nextPr[target] += share / outgoing[source].length;
                }
            }
        }
        pr = nextPr;
    }
    return pr;
}

// --- Recommender systems ----------------------------------------------------

export const USERS_INTERESTS: string[][] = [
    ['Hadoop', 'Big Data', 'HBase', 'Java', 'Spark', 'Storm', 'Cassandra'],
    ['NoSQL', 'MongoDB', 'Cassandra', 'HBase', 'Postgres'],
    ['Python', 'scikit-learn', 'scipy', 'numpy', 'statsmodels', 'pandas'],
    ['R', 'Python', 'statistics', 'regression', 'probability'],
    ['machine learning', 'regression', 'decision trees', 'libsvm'],
    ['Python', 'R', 'Java', 'C++', 'Haskell', 'programming languages'],
    ['statistics', 'probability', 'mathematics', 'theory'],
    ['machine learning', 'scikit-learn', 'Mahout', 'neural networks'],
    ['neural networks', 'deep learning', 'Big Data', 'artificial intelligence'],
    ['Hadoop', 'Java', 'MapReduce', 'Big Data'],
    ['statistics', 'R', 'statsmodels'],
    ['C++', 'deep learning', 'artificial intelligence', 'probability'],
    ['pandas', 'R', 'Python'],
    ['databases', 'HBase', 'Postgres', 'MySQL', 'MongoDB'],
    ['libsvm', 'regression', 'support vector machines'],
];

export function cosine_similarity(v: number[], w: number[]): number {
    return dot(v, w) / Math.sqrt(dot(v, v) * dot(w, w));
}

const UNIQUE_INTERESTS = Array.from(new Set(USERS_INTERESTS.flat())).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

export function make_user_interest_vector(user_interests: string[]): number[] {
    return UNIQUE_INTERESTS.map((interest) => (user_interests.includes(interest) ? 1 : 0));
}

function userSimilarities(): number[][] {
    const matrix = USERS_INTERESTS.map(make_user_interest_vector);
    return matrix.map((a) => matrix.map((b) => cosine_similarity(a, b)));
}

export function most_similar_users_to(user_id: number): Array<[number, number]> {
    const sims = userSimilarities()[user_id];
    const pairs: Array<[number, number]> = [];
    sims.forEach((sim, otherId) => {
        if (otherId !== user_id && sim > 0) pairs.push([otherId, sim]);
    });
    return pairs.sort((a, b) => b[1] - a[1]);
}

export function user_based_suggestions(
    user_id: number,
    include_current_interests = false
): Array<[string, number]> {
    const suggestions = new Map<string, number>();
    for (const [otherId, similarity] of most_similar_users_to(user_id)) {
        for (const interest of USERS_INTERESTS[otherId]) {
            suggestions.set(interest, (suggestions.get(interest) || 0) + similarity);
        }
    }
    const ranked = Array.from(suggestions.entries()).sort((a, b) => b[1] - a[1]);
    if (include_current_interests) return ranked;
    return ranked.filter(([interest]) => !USERS_INTERESTS[user_id].includes(interest));
}

function interestSimilarities(): number[][] {
    const uim = USERS_INTERESTS.map(make_user_interest_vector);
    const ium = UNIQUE_INTERESTS.map((_, j) => uim.map((row) => row[j]));
    return ium.map((a) => ium.map((b) => cosine_similarity(a, b)));
}

export function most_similar_interests_to(interest_id: number): Array<[string, number]> {
    const sims = interestSimilarities()[interest_id];
    const pairs: Array<[string, number]> = [];
    sims.forEach((sim, otherId) => {
        if (interest_id !== otherId && sim > 0) pairs.push([UNIQUE_INTERESTS[otherId], sim]);
    });
    return pairs.sort((a, b) => b[1] - a[1]);
}

export function item_based_suggestions(
    user_id: number,
    include_current_interests = false
): Array<[string, number]> {
    const suggestions = new Map<string, number>();
    const uiv = make_user_interest_vector(USERS_INTERESTS[user_id]);
    uiv.forEach((isInterested, interestId) => {
        if (isInterested) {
            for (const [interest, sim] of most_similar_interests_to(interestId)) {
                suggestions.set(interest, (suggestions.get(interest) || 0) + sim);
            }
        }
    });
    const ranked = Array.from(suggestions.entries()).sort((a, b) => b[1] - a[1]);
    if (include_current_interests) return ranked;
    return ranked.filter(([interest]) => !USERS_INTERESTS[user_id].includes(interest));
}

// --- Principal component analysis -------------------------------------------

function covarianceMatrix(matrix: number[][]): number[][] {
    const numRows = matrix.length;
    const numCols = matrix[0].length;
    const means = Array.from({ length: numCols }, (_, j) =>
        matrix.reduce((total, row) => total + row[j], 0) / numRows
    );
    const cov: number[][] = Array.from({ length: numCols }, () => new Array(numCols).fill(0));
    for (let i = 0; i < numCols; i += 1) {
        for (let j = 0; j < numCols; j += 1) {
            cov[i][j] =
                matrix.reduce((total, row) => total + (row[i] - means[i]) * (row[j] - means[j]), 0) /
                (numRows - 1);
        }
    }
    return cov;
}

function argmax(values: number[]): number {
    if (values.length === 0) throw new Error('Cannot compute argmax of an empty list.');
    let maxIndex = 0;
    let maxValue = values[0];
    for (let i = 0; i < values.length; i += 1) {
        if (values[i] > maxValue) {
            maxValue = values[i];
            maxIndex = i;
        }
    }
    return maxIndex;
}

function eig(matrix: number[][], maxIterations = 1000, tolerance = 1e-10): [number[], number[][]] {
    const numCols = matrix.length;
    const eigenvectors: number[][] = Array.from({ length: numCols }, () => new Array(numCols).fill(0));
    const eigenvalues: number[] = new Array(numCols).fill(0);
    for (let col = 0; col < numCols; col += 1) {
        let v = new Array(numCols).fill(1);
        let lambda = Math.max(...matrix.flat());
        for (let iter = 0; iter < maxIterations; iter += 1) {
            const w = matrix.map((row) => dot(row, v));
            lambda = Math.max(...w.map((x) => Math.abs(x)));
            if (lambda === 0) break;
            v = w.map((x) => x / lambda);
            if (Math.max(...w.map((x, i) => Math.abs(x - lambda * v[i]))) < tolerance) break;
        }
        eigenvalues[col] = lambda;
        eigenvectors[col] = v;
    }
    return [eigenvalues, eigenvectors];
}

function project(v: number[], w: number[]): number[] {
    return scalar_multiply(dot(v, w) / dot(w, w), w);
}

export function principal_component_analysis(matrix: number[][], num_components: number): number[][] {
    const components: number[][] = [];
    let current = matrix.map((row) => [...row]);
    for (let c = 0; c < num_components; c += 1) {
        const numRows = current.length;
        const numCols = current[0].length;
        const meanVector = Array.from({ length: numCols }, (_, i) =>
            current.reduce((total, row) => total + row[i], 0) / numRows
        );
        const demeaned = current.map((row) => row.map((value, i) => value - meanVector[i]));
        const covariance = covarianceMatrix(demeaned);
        const [eigenvalues, eigenvectors] = eig(covariance);
        const best = argmax(eigenvalues);
        const principalComponent = eigenvectors.map((row) => row[best]);
        components.push(principalComponent);
        current = current.map((row) => row.map((value, i) => value - project(row, principalComponent)[i]));
    }
    return components;
}

// --- MapReduce --------------------------------------------------------------

export function word_count(documents: string[]): Array<[string, number]> {
    const collector = new Map<string, number[]>();
    for (const document of documents) {
        for (const word of tokenizeRef(document)) {
            if (!collector.has(word)) collector.set(word, []);
            collector.get(word)!.push(1);
        }
    }
    const result: Array<[string, number]> = [];
    collector.forEach((counts, word) => {
        result.push([word, counts.reduce((a, b) => a + b, 0)]);
    });
    return result;
}

export function word_count_map(documents: string[]): Record<string, number> {
    const out: Record<string, number> = {};
    for (const document of documents) {
        for (const word of tokenizeRef(document)) {
            out[word] = (out[word] || 0) + 1;
        }
    }
    return out;
}

// --- Gradient descent and neural network (reference parity) -----------------

export function gradient_step(v: number[], gradient: number[], step_size: number): number[] {
    return vector_add(v, scalar_multiply(step_size, gradient));
}

export function feed_forward(neural_network: number[][][], input_vector: number[]): number[][] {
    const outputs: number[][] = [];
    let currentInput = input_vector;
    for (const layer of neural_network) {
        const inputWithBias = [...currentInput, 1];
        const output = layer.map((neuron) => logistic(dot(neuron, inputWithBias)));
        outputs.push(output);
        currentInput = output;
    }
    return outputs;
}
