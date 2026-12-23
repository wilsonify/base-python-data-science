/**
 * Shared contract tests (contracts/v1) for the TypeScript port.
 * See contracts/v1/README.md for the schema.
 */
import * as fs from 'fs';
import * as path from 'path';

import {
    dot,
    vector_add,
    vector_subtract,
} from '../ts-data-scratch/linear_algebra';
import { mean, median, mode, quantile, variance } from '../ts-data-scratch/stats';
import {
    inverse_normal_cdf,
    normal_cdf,
    normal_pdf,
    uniform_cdf,
    uniform_pdf,
} from '../ts-data-scratch/probability';
import { knnClassify } from '../ts-data-scratch/knn';
import * as ext from '../ts-data-scratch/extensions';

const CONTRACTS_DIR = path.join(__dirname, '../../../contracts/v1');

type Tol = { abs: number; rel: number };
type ContractCase = {
    name: string;
    source: string;
    input: Record<string, any>;
    expected?: any;
    error?: string;
};
type VectorFile = {
    algorithm: string;
    module: string;
    function: string;
    cases: ContractCase[];
};

const tolerances: Record<string, Tol> = JSON.parse(
    fs.readFileSync(path.join(CONTRACTS_DIR, 'tolerances.json'), 'utf8')
);

function loadVectors(algorithm: string): VectorFile {
    return JSON.parse(
        fs.readFileSync(path.join(CONTRACTS_DIR, 'vectors', `${algorithm}.json`), 'utf8')
    );
}

function matches(got: any, expected: any, tol: Tol): boolean {
    if (Array.isArray(expected)) {
        if (!Array.isArray(got) || got.length !== expected.length) return false;
        return expected.every((e, i) => matches(got[i], e, tol));
    }
    if (expected !== null && typeof expected === 'object') {
        if (got === null || typeof got !== 'object' || Array.isArray(got)) return false;
        const gotKeys = Object.keys(got);
        const expectedKeys = Object.keys(expected);
        if (gotKeys.length !== expectedKeys.length) return false;
        return expectedKeys.every((k) => Object.prototype.hasOwnProperty.call(got, k) && matches(got[k], expected[k], tol));
    }
    if (typeof expected === 'number') {
        if (typeof got !== 'number' || Number.isNaN(got)) return false;
        const allowed = Math.max(tol.abs, tol.rel * Math.abs(expected));
        return got === expected || Math.abs(got - expected) <= allowed;
    }
    return got === expected;
}

type Adapter = (input: Record<string, any>) => any;

const adapters: Record<string, Adapter> = {
    vector_add: (input) => vector_add(input.v, input.w),
    vector_subtract: (input) => vector_subtract(input.v, input.w),
    dot: (input) => dot(input.v, input.w),
    mean: (input) => mean(input.xs),
    median: (input) => median(input.v),
    quantile: (input) => quantile(input.x, input.p),
    mode: (input) => mode(input.x),
    knn_classify: (input) =>
        knnClassify(
            input.k,
            input.labeled_points.map(([point, label]: [number[], string]) => ({ point, label })),
            input.new_point
        ),
    variance: (input) => variance(input.x),
    correlation: (input) => ext.correlation_ref(input.x, input.y),
    normal_pdf: (input) => normal_pdf(input.x, input.mu, input.sigma),
    normal_cdf: (input) => normal_cdf(input.x, input.mu, input.sigma),
    inverse_normal_cdf: (input) => inverse_normal_cdf(input.p, input.mu, input.sigma),
    binom_pdf: (input) => ext.binom_pdf(input.k, input.n, input.p),
    uniform_pdf: (input) => uniform_pdf(input.x, input.a, input.b),
    uniform_cdf: (input) => uniform_cdf(input.x, input.a, input.b),
    two_sided_p_value: (input) => ext.two_sided_p_value(input.x, input.mu, input.sigma),
    a_b_test_statistic: (input) =>
        ext.a_b_test_statistic(input.a_matrix, input.a_weight, input.b_matrix, input.b_weight),
    beta_pdf: (input) => ext.beta_pdf(input.x, input.alpha, input.beta),
    least_squares_fit: (input) => ext.least_squares_fit(input.x, input.y),
    multiple_regression_gradient: (input) =>
        ext.multiple_regression_gradient(input.x_i, input.y_i, input.beta),
    multiple_r_squared: (input) => ext.multiple_r_squared(input.x, input.y, input.beta),
    logistic: (input) => ext.logistic(input.x),
    logistic_log_gradient: (input) => ext.logistic_log_gradient(input.x, input.y, input.beta),
    get_spam_probability: (input) => ext.get_spam_probability(input.word_probs, input.message),
    data_entropy: (input) => ext.data_entropy(input.labeled_data),
    classify: (input) => ext.classify_tree(input.tree, input.inputs),
    kmeans_lloyd: (input) => ext.kmeans_lloyd(input.inputs, input.initial_means),
    bottom_up_cluster: (input) => ext.bottom_up_cluster(input.inputs),
    find_eigenvector: (input) => ext.find_eigenvector(input.a),
    page_rank_from_edges: (input) =>
        ext.page_rank_from_edges(input.n, input.edges, input.damping, input.num_iters),
    closeness_centrality_from_edges: (input) =>
        ext.closeness_centrality_from_edges(input.n, input.edges),
    betweenness_centrality_from_edges: (input) =>
        ext.betweenness_centrality_from_edges(input.n, input.edges),
    cosine_similarity: (input) => ext.cosine_similarity(input.v, input.w),
    user_based_suggestions: (input) =>
        ext.user_based_suggestions(input.user_id, input.include_current_interests ?? false),
    item_based_suggestions: (input) =>
        ext.item_based_suggestions(input.user_id, input.include_current_interests ?? false),
    principal_component_analysis: (input) =>
        ext.principal_component_analysis(input.matrix, input.num_components),
    word_count: (input) => ext.word_count_map(input.documents),
    gradient_step: (input) => ext.gradient_step(input.v, input.gradient, input.step_size),
    feed_forward: (input) => ext.feed_forward(input.neural_network, input.input_vector),
};

describe('contracts/v1', () => {
    for (const algorithm of Object.keys(adapters)) {
        const spec = loadVectors(algorithm);
        const adapter = adapters[algorithm];
        const tol = tolerances[algorithm];

        test(`${algorithm} vectors`, () => {
            expect(tol).toBeDefined();
            for (const testCase of spec.cases) {
                if (testCase.error) {
                    expect(() => adapter(testCase.input)).toThrow();
                } else if (testCase.expected !== undefined) {
                    const got = adapter(testCase.input);
                    if (!matches(got, testCase.expected, tol)) {
                        throw new Error(
                            `${algorithm}/${testCase.name}: expected ${JSON.stringify(testCase.expected)}, got ${JSON.stringify(got)}`
                        );
                    }
                } else {
                    throw new Error(`${algorithm}/${testCase.name}: case has no expected or error`);
                }
            }
        });
    }
});
