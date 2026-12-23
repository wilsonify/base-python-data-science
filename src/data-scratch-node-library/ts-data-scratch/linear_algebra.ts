import { BivaritateFunction } from "./type-helpers"

export function scalar_add(a: number, b: number): number {
  return a + b
}

// functions for working with vectors

function checkSameLength(v: Array<number>, w: Array<number>, name: string): void {
  if (v.length !== w.length) {
    throw new Error(`${name}: vectors must be the same length`);
  }
}

export function vector_add(v: Array<number>, w: Array<number>) {
  //"""adds two vectors componentwise"""
  checkSameLength(v, w, "vector_add");

  const result: number[] = [];

  for (const [i, v_i] of v.entries()) {
    const w_i = w[i];
    result.push(v_i + w_i);
  }

  return result;
}

export function vector_subtract(v: Array<number>, w: Array<number>) {
  //"""subtracts two vectors componentwise"""
  checkSameLength(v, w, "vector_subtract");
  const result: number[] = [];
  for (const [i, v_i] of v.entries()) {
    const w_i = w[i];
    result.push(v_i - w_i);
  }
  return result;
}

export function vector_sum(vectors: Array<Array<number>>) {
  if (vectors.length === 0) {
    return [];
  }
  
  if (vectors.length === 1) {
    return [...vectors[0]];
  }
  
  // Start with the first vector
  let result = [...vectors[0]];
  
  // Add all remaining vectors
  for (let i = 1; i < vectors.length; i++) {
    result = vector_add(result, vectors[i]);
  }
  
  return result;
}

export function scalar_multiply(c: number, v: Array<number>) {
  const result: number[] = [];
  for (const v_i of v) {
    result.push(c * v_i);
  }

  return result;
}

export function vector_mean(vectors: Array<Array<number>>) {
  //"""compute the vector whose i-th element is the mean of the i-th elements of the input vectors"""
  const n = vectors.length
  return scalar_multiply(1 / n, vector_sum(vectors))
}

export function dot(v: Array<number>, w: Array<number>): number {
  //"""v_1 * w_1 + ... + v_n * w_n"""
  checkSameLength(v, w, "dot");
  let result = 0;
  for (const [i, v_i] of v.entries()) {
    const w_i = w[i];
    result += v_i * w_i;
  }
  return result;
}

export function sum_of_squares(v: Array<number>) {
  //"""v_1 * v_1 + ... + v_n * v_n"""
  return dot(v, v)
}

export function magnitude(v: Array<number>) {
  return Math.sqrt(sum_of_squares(v))
}

export function squared_distance(v: Array<number>, w: Array<number>) {
  return sum_of_squares(vector_subtract(v, w))
}


export function distance(v: Array<number>, w: Array<number>) {
  return Math.sqrt(squared_distance(v, w))
}


//functions for working with matrices

export function shape(a_matrix: Array<Array<number>>) {
  let num_cols: number, num_rows: number;
  if (!a_matrix || a_matrix.length === 0) {
    return [0, 0];
  }
  num_rows = a_matrix.length;
  num_cols = a_matrix[0] ? a_matrix[0].length : 0;
  return [num_rows, num_cols];
}

export function get_row(a_matrix: Array<Array<number>>, i: number) {
  return a_matrix[i]
}

export function get_column(a_matrix: Array<Array<number>>, j: number) {
  const result: number[] = [];
  for (const A_i of a_matrix) {
    result.push(A_i[j]);
  }
  return result;
}


export function make_matrix(num_rows: number, num_cols: number, entry_fn: BivaritateFunction) {
  //"""returns a num_rows x num_cols matrix whose (i,j)-th entry is entry_fn(i, j)"""
  const result: number[][] = [];
  for (let i = 0, _pj_a = num_rows; i < _pj_a; i += 1) {
    const row: number[] = [];
    for (let j = 0, _pj_b = num_cols; j < _pj_b; j += 1) {
      row.push(entry_fn(i, j));
    }
    result.push(row);
  }
  return result;
}



export function is_diagonal(i: number, j: number) {
  //"""1's on the 'diagonal', 0's everywhere else"""
  return i === j ? 1 : 0;
}

const identity_matrix = make_matrix(5, 5, is_diagonal)

export function matrix_add(a_matrix: Array<Array<number>>, b_matrix: Array<Array<number>>): Array<Array<number>> {
  let num_cols: number, num_rows: number;
  const [a_rows, a_cols] = shape(a_matrix);
  const [b_rows, b_cols] = shape(b_matrix);
  if (a_rows !== b_rows || a_cols !== b_cols) {
    throw new Error("cannot add matrices with different shapes");
  }
  [num_rows, num_cols] = [a_rows, a_cols];
  function entry_fn(i: number, j: number) {
    return a_matrix[i][j] + b_matrix[i][j];
  }
  return make_matrix(num_rows, num_cols, entry_fn);
}

