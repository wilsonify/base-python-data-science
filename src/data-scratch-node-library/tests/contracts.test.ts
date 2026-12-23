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
import { mean, median, mode, quantile } from '../ts-data-scratch/stats';
import { knnClassify } from '../ts-data-scratch/knn';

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
