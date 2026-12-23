/* tslint:disable */
/* eslint-disable */

export function dot(v: Float64Array | number[], w: Float64Array | number[]): number;

/**
 * Points come from JS as flat arrays: `points` is a flat list of
 * coordinates (`dims` numbers per point) and `labels` has one label per point.
 */
export function knn_classify(k: number, points: Float64Array | number[], labels: string[], new_point: Float64Array | number[]): string;

export function mean(xs: Float64Array | number[]): number;

export function median(v: Float64Array | number[]): number;

export function mode(x: Float64Array | number[]): Float64Array;

export function quantile(x: Float64Array | number[], p: number): number;

export function vector_add(v: Float64Array | number[], w: Float64Array | number[]): Float64Array;

export function vector_subtract(v: Float64Array | number[], w: Float64Array | number[]): Float64Array;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly dot: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly knn_classify: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number, number];
    readonly mean: (a: number, b: number) => [number, number, number];
    readonly median: (a: number, b: number) => [number, number, number];
    readonly mode: (a: number, b: number) => [number, number, number, number];
    readonly quantile: (a: number, b: number, c: number) => [number, number, number];
    readonly vector_add: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly vector_subtract: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
