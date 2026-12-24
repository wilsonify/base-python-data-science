// ts-data-scratch/linear_algebra.ts
function scalar_add(a, b) {
  return a + b;
}
function checkSameLength(v, w, name) {
  if (v.length !== w.length) {
    throw new Error(`${name}: vectors must be the same length`);
  }
}
function vector_add(v, w) {
  checkSameLength(v, w, "vector_add");
  const result = [];
  for (const [i, v_i] of v.entries()) {
    const w_i = w[i];
    result.push(v_i + w_i);
  }
  return result;
}
function vector_subtract(v, w) {
  checkSameLength(v, w, "vector_subtract");
  const result = [];
  for (const [i, v_i] of v.entries()) {
    const w_i = w[i];
    result.push(v_i - w_i);
  }
  return result;
}
function vector_sum(vectors) {
  if (vectors.length === 0) {
    return [];
  }
  if (vectors.length === 1) {
    return [...vectors[0]];
  }
  let result = [...vectors[0]];
  for (let i = 1; i < vectors.length; i++) {
    result = vector_add(result, vectors[i]);
  }
  return result;
}
function scalar_multiply(c, v) {
  const result = [];
  for (const v_i of v) {
    result.push(c * v_i);
  }
  return result;
}
function vector_mean(vectors) {
  const n = vectors.length;
  return scalar_multiply(1 / n, vector_sum(vectors));
}
function dot(v, w) {
  checkSameLength(v, w, "dot");
  let result = 0;
  for (const [i, v_i] of v.entries()) {
    const w_i = w[i];
    result += v_i * w_i;
  }
  return result;
}
function sum_of_squares(v) {
  return dot(v, v);
}
function magnitude(v) {
  return Math.sqrt(sum_of_squares(v));
}
function squared_distance(v, w) {
  return sum_of_squares(vector_subtract(v, w));
}
function distance(v, w) {
  return Math.sqrt(squared_distance(v, w));
}
function shape(a_matrix) {
  let num_cols, num_rows;
  if (!a_matrix || a_matrix.length === 0) {
    return [0, 0];
  }
  num_rows = a_matrix.length;
  num_cols = a_matrix[0] ? a_matrix[0].length : 0;
  return [num_rows, num_cols];
}
function get_row(a_matrix, i) {
  return a_matrix[i];
}
function get_column(a_matrix, j) {
  const result = [];
  for (const A_i of a_matrix) {
    result.push(A_i[j]);
  }
  return result;
}
function make_matrix(num_rows, num_cols, entry_fn) {
  const result = [];
  for (let i = 0, _pj_a = num_rows; i < _pj_a; i += 1) {
    const row = [];
    for (let j = 0, _pj_b = num_cols; j < _pj_b; j += 1) {
      row.push(entry_fn(i, j));
    }
    result.push(row);
  }
  return result;
}
function is_diagonal(i, j) {
  return i === j ? 1 : 0;
}
var identity_matrix = make_matrix(5, 5, is_diagonal);
function matrix_add(a_matrix, b_matrix) {
  let num_cols, num_rows;
  const [a_rows, a_cols] = shape(a_matrix);
  const [b_rows, b_cols] = shape(b_matrix);
  if (a_rows !== b_rows || a_cols !== b_cols) {
    throw new Error("cannot add matrices with different shapes");
  }
  [num_rows, num_cols] = [a_rows, a_cols];
  function entry_fn(i, j) {
    return a_matrix[i][j] + b_matrix[i][j];
  }
  return make_matrix(num_rows, num_cols, entry_fn);
}

// ts-data-scratch/stats.ts
function bucketize(point, bucket_size) {
  return bucket_size * Math.floor(point / bucket_size);
}
function Counter(array) {
  let count = /* @__PURE__ */ new Map();
  for (const v of array) {
    const val = v.toString();
    const prev = count.get(val) || 0;
    count.set(val, prev + 1);
  }
  return count;
}
function make_histogram(points, bucket_size) {
  const counting = [];
  for (const point of points) {
    counting.push(bucketize(point, bucket_size));
  }
  const result = Counter(counting);
  return result;
}
function correlation_matrix(data) {
  const [, num_columns] = shape(data);
  function matrix_entry(i, j) {
    return correlation(get_column(data, i), get_column(data, j));
  }
  return make_matrix(num_columns, num_columns, matrix_entry);
}
function summation(x) {
  return x.reduce((a, b) => a + b, 0);
}
function mean(x) {
  if (x.length === 0) throw new Error("mean: xs must not be empty");
  return summation(x) / x.length;
}
function median(v) {
  let hi, lo, midpoint;
  const n = v.length;
  if (n === 0) throw new Error("median: Cannot compute median of an empty list");
  const sorted_v = v.slice().sort((a, b) => a - b);
  midpoint = Math.floor(n / 2);
  if (n % 2 === 1) {
    return sorted_v[midpoint];
  } else {
    lo = midpoint - 1;
    hi = midpoint;
    return (sorted_v[lo] + sorted_v[hi]) / 2;
  }
}
function quantile(x, p) {
  if (x.length === 0) throw new Error("quantile: x must not be empty");
  if (p < 0 || p > 1) throw new Error("quantile: p must be in [0, 1]");
  const sorted = x.slice().sort((a, b) => a - b);
  const p_index = Math.min(Math.floor(p * sorted.length), sorted.length - 1);
  return sorted[p_index];
}
function mode(x) {
  if (x.length === 0) throw new Error("mode: x must not be empty");
  const counts = Counter(x);
  let max_count = 0;
  for (const value of counts.values()) {
    if (value > max_count) max_count = value;
  }
  const modes = [];
  for (const [key, value] of counts) {
    if (value === max_count) modes.push(Number(key));
  }
  return modes;
}
function data_range(x) {
  if (x.length === 0) return Number.NaN;
  return Math.max(...x) - Math.min(...x);
}
function de_mean(x) {
  const x_bar = mean(x);
  const result = [];
  for (const x_i of x) {
    result.push(x_i - x_bar);
  }
  return result;
}
function variance(x) {
  const n = x.length;
  if (n < 2) {
    return Number.NaN;
  }
  const deviations = de_mean(x);
  return sum_of_squares(deviations) / (n - 1);
}
function standard_deviation(x) {
  return Math.sqrt(variance(x));
}
function interquartile_range(x) {
  if (x.length === 0) return Number.NaN;
  return quantile(x, 0.75) - quantile(x, 0.25);
}
function covariance(x, y) {
  const n = x.length;
  if (n < 2 || n !== y.length) {
    return Number.NaN;
  }
  return dot(de_mean(x), de_mean(y)) / (n - 1);
}
function correlation(x, y) {
  const n = x.length;
  if (n < 2 || n !== y.length) {
    return Number.NaN;
  }
  const eps = 1e-4;
  const stdev_x = standard_deviation(x);
  const stdev_y = standard_deviation(y);
  const divisor = stdev_x * stdev_y + eps;
  return covariance(x, y) / divisor;
}
function range(x) {
  return data_range(x);
}
function skewness(x) {
  const n = x.length;
  if (n < 3) return Number.NaN;
  const meanVal = mean(x);
  const sd = standard_deviation(x);
  if (sd === 0) return Number.NaN;
  const m3 = x.reduce((sum, xi) => sum + Math.pow((xi - meanVal) / sd, 3), 0) / n;
  return n * (n + 1) / ((n - 1) * (n - 2)) * m3;
}
function kurtosis(x) {
  const n = x.length;
  if (n < 4) return Number.NaN;
  const meanVal = mean(x);
  const sd = standard_deviation(x);
  if (sd === 0) return Number.NaN;
  const m4 = x.reduce((sum, xi) => sum + Math.pow((xi - meanVal) / sd, 4), 0) / n;
  return m4 - 3;
}

// ts-data-scratch/probability.ts
function erf(x) {
  if (typeof Math.erf === "function") {
    return Math.erf(x);
  }
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  let sign = 1;
  if (x < 0) {
    sign = -1;
  }
  x = Math.abs(x);
  const t = 1 / (1 + p * x);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}
function uniform_pdf(x, a = 0, b = 1) {
  return a <= x && x < b ? 1 / (b - a) : 0;
}
function uniform_cdf(x, a = 0, b = 1) {
  if (x < a) {
    return 0;
  }
  if (a < x && x < b) {
    return (x - a) / (b - a);
  }
  if (b <= x) {
    return 1;
  }
}
function normal_pdf(x, mu = 0, sigma = 1) {
  const sqrt_two_pi = Math.sqrt(2 * Math.PI);
  return Math.exp(-Math.pow(x - mu, 2) / 2 / Math.pow(sigma, 2)) / (sqrt_two_pi * sigma);
}
function normal_cdf(x, mu = 0, sigma = 1) {
  if (sigma <= 0) {
    throw new Error("Standard deviation must be positive");
  }
  return (1 + erf((x - mu) / Math.sqrt(2) / sigma)) / 2;
}
function inverse_normal_cdf(p, mu = 0, sigma = 1, tolerance = 1e-5) {
  if (p < 0 || p > 1) {
    throw new Error("Probability must be between 0 and 1");
  }
  if (sigma <= 0) {
    throw new Error("Standard deviation must be positive");
  }
  if (mu !== 0 || sigma !== 1) {
    return mu + sigma * inverse_normal_cdf(p, 0, 1, tolerance);
  }
  let hi_z, low_z, mid_z, mid_p;
  low_z = -10;
  hi_z = 10;
  mid_z = (low_z + hi_z) / 2;
  while (hi_z - low_z > tolerance) {
    mid_z = (low_z + hi_z) / 2;
    mid_p = normal_cdf(mid_z);
    if (mid_p < p) {
      low_z = mid_z;
    } else if (mid_p > p) {
      hi_z = mid_z;
    } else {
      break;
    }
  }
  return mid_z;
}
function random_choice(choices) {
  if (choices.length === 0) {
    throw new Error("Choices cannot be empty");
  }
  const index = Math.floor(Math.random() * choices.length);
  return choices[index];
}
function random_kid() {
  return random_choice(["boy", "girl"]);
}
function random_normal() {
  return inverse_normal_cdf(Math.random());
}
function bernoulli_trial(p) {
  if (p < 0 || p > 1) {
    throw new Error("Probability must be between 0 and 1");
  }
  return Math.random() < p ? 1 : 0;
}
function binomial(n, p) {
  if (n < 0 || p < 0 || p > 1) {
    throw new Error("Invalid parameters for binomial");
  }
  let result = 0;
  for (let i = 0; i < n; i += 1) {
    result += bernoulli_trial(p);
  }
  return result;
}
function choose(n, k) {
  if (k < 0 || k > n) {
    return 0;
  }
  if (k === 0 || k === n) {
    return 1;
  }
  let numerator = 1;
  let denominator = 1;
  for (let i = 1; i <= k; i += 1) {
    numerator *= n - (k - i);
    denominator *= i;
  }
  return numerator / denominator;
}
function binomial_distribution(n, p) {
  if (n < 0 || p < 0 || p > 1) {
    throw new Error("Invalid parameters for binomial distribution");
  }
  const pmf = [];
  for (let k = 0; k <= n; k += 1) {
    pmf.push(choose(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k));
  }
  return pmf;
}
function normal_probability_below(x, mu = 0, sigma = 1) {
  return normal_cdf(x, mu, sigma);
}
function normal_probability_above(x, mu = 0, sigma = 1) {
  return 1 - normal_probability_below(x, mu, sigma);
}
function normal_probability_between(lower, upper, mu = 0, sigma = 1) {
  return normal_probability_below(upper, mu, sigma) - normal_probability_below(lower, mu, sigma);
}
function normal_upper_bound(prob, mu = 0, sigma = 1) {
  return inverse_normal_cdf(prob, mu, sigma);
}
function normal_lower_bound(prob, mu = 0, sigma = 1) {
  return inverse_normal_cdf(1 - prob, mu, sigma);
}
function normal_two_sided_bounds(prob, mu = 0, sigma = 1) {
  const tailProbability = (1 - prob) / 2;
  return [
    normal_lower_bound(1 - tailProbability, mu, sigma),
    normal_upper_bound(1 - tailProbability, mu, sigma)
  ];
}

// ts-data-scratch/machine_learning.ts
function split_data(data, prob) {
  const normalizedProb = Math.min(Math.max(prob, 0), 1);
  const results = { "train": [], "test": [] };
  for (const row of data) {
    if (Math.random() < normalizedProb) {
      results["test"].push(row);
    } else {
      results["train"].push(row);
    }
  }
  return results;
}
function train_test_split(x, y, test_pct) {
  if (x.length !== y.length) {
    throw new Error("x and y must have the same length");
  }
  const normalizedPct = Math.min(Math.max(test_pct, 0), 1);
  const results = {
    "x_train": [],
    "y_train": [],
    "x_test": [],
    "y_test": []
  };
  const testCount = Math.round(x.length * normalizedPct);
  const indices = Array.from({ length: x.length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const testSet = new Set(indices.slice(0, testCount));
  for (const [i, x_i] of x.entries()) {
    const y_i = y[i];
    if (testSet.has(i)) {
      results["x_test"].push(x_i);
      results["y_test"].push(y_i);
    } else {
      results["x_train"].push(x_i);
      results["y_train"].push(y_i);
    }
  }
  return results;
}
function accuracy(tp, fp, fn, tn) {
  const correct = tp + tn;
  const total = tp + fp + fn + tn;
  return correct / total;
}
function precision(tp, fp, fn, tn) {
  return tp / (tp + fp);
}
function recall(tp, fp, fn, tn) {
  return tp / (tp + fn);
}
function f1_score(tp, fp, fn, tn) {
  const p = precision(tp, fp, fn, tn);
  const r = recall(tp, fp, fn, tn);
  if (Number.isNaN(p) && Number.isNaN(r)) {
    return Number.NaN;
  }
  if (Number.isNaN(p) || Number.isNaN(r)) {
    return 0;
  }
  if (p + r === 0) {
    return 0;
  }
  return 2 * p * r / (p + r);
}

// ts-data-scratch/knn.ts
function countVotes(labels) {
  const votes = /* @__PURE__ */ new Map();
  for (const label of labels) {
    const count = votes.get(label) || 0;
    votes.set(label, count + 1);
  }
  return votes;
}
function rawMajorityVote(labels) {
  const votes = countVotes(labels);
  let winner;
  let maxCount = 0;
  for (const [label, count] of votes.entries()) {
    if (count > maxCount) {
      maxCount = count;
      winner = label;
    }
  }
  return winner;
}
function majorityVote(labels) {
  const voteCounts = countVotes(labels);
  let maxCount = 0;
  for (const count of voteCounts.values()) {
    if (count > maxCount) {
      maxCount = count;
    }
  }
  const winners = [];
  for (const [label, count] of voteCounts.entries()) {
    if (count === maxCount) {
      winners.push(label);
    }
  }
  if (winners.length === 1) {
    return winners[0];
  } else {
    return majorityVote(labels.slice(0, -1));
  }
}
function knnClassify(k, labeledPoints, newPoint) {
  if (k < 1) throw new Error("k must be >= 1");
  if (!labeledPoints || labeledPoints.length === 0) throw new Error("labeledPoints must not be empty");
  if (k > labeledPoints.length) throw new Error("k is larger than the dataset size");
  const byDistance = [...labeledPoints].sort(
    (a, b) => distance(a.point, newPoint) - distance(b.point, newPoint)
  );
  const kNearestLabels = byDistance.slice(0, k).map((labeledPoint) => labeledPoint.label);
  return majorityVote(kNearestLabels);
}
function knnClassifyWithDistance(k, labeledPoints, newPoint) {
  if (k < 1) throw new Error("k must be >= 1");
  if (!labeledPoints || labeledPoints.length === 0) throw new Error("labeledPoints must not be empty");
  if (k > labeledPoints.length) throw new Error("k is larger than the dataset size");
  const byDistance = [...labeledPoints].sort(
    (a, b) => distance(a.point, newPoint) - distance(b.point, newPoint)
  );
  const kNearestNeighbors = byDistance.slice(0, k);
  const distances = kNearestNeighbors.map(
    (neighbor) => distance(neighbor.point, newPoint)
  );
  const kNearestLabels = kNearestNeighbors.map((neighbor) => neighbor.label);
  return {
    prediction: majorityVote(kNearestLabels),
    distances,
    neighbors: kNearestNeighbors
  };
}
function weightedKnnClassify(k, labeledPoints, newPoint) {
  if (k < 1) throw new Error("k must be >= 1");
  if (!labeledPoints || labeledPoints.length === 0) throw new Error("labeledPoints must not be empty");
  if (k > labeledPoints.length) throw new Error("k is larger than the dataset size");
  const byDistance = [...labeledPoints].sort(
    (a, b) => distance(a.point, newPoint) - distance(b.point, newPoint)
  );
  const kNearestNeighbors = byDistance.slice(0, k);
  const weightedVotes = /* @__PURE__ */ new Map();
  for (const neighbor of kNearestNeighbors) {
    const dist = distance(neighbor.point, newPoint);
    const weight = dist === 0 ? 1 : 1 / (dist + 1e-10);
    const currentWeight = weightedVotes.get(neighbor.label) || 0;
    weightedVotes.set(neighbor.label, currentWeight + weight);
  }
  let winner;
  let maxWeight = 0;
  for (const [label, weight] of weightedVotes.entries()) {
    if (weight > maxWeight) {
      maxWeight = weight;
      winner = label;
    }
  }
  return winner;
}
function knnCrossValidate(k, labeledPoints, folds = 5) {
  const shuffled = [...labeledPoints].sort(() => Math.random() - 0.5);
  const foldSize = Math.floor(shuffled.length / folds);
  let correctPredictions = 0;
  for (let i = 0; i < folds; i++) {
    const testStart = i * foldSize;
    const testEnd = (i + 1) * foldSize;
    const testSet = shuffled.slice(testStart, testEnd);
    const trainSet = [
      ...shuffled.slice(0, testStart),
      ...shuffled.slice(testEnd)
    ];
    for (const testPoint of testSet) {
      const prediction = knnClassify(k, trainSet, testPoint.point);
      if (prediction === testPoint.label) {
        correctPredictions++;
      }
    }
  }
  return correctPredictions / shuffled.length;
}
function findOptimalK(labeledPoints, maxK = 20, folds = 5) {
  const accuracies = [];
  for (let k = 1; k <= maxK; k++) {
    const accuracy2 = knnCrossValidate(k, labeledPoints, folds);
    accuracies.push(accuracy2);
  }
  let optimalK = 1;
  let maxAccuracy = accuracies[0];
  for (let i = 1; i < accuracies.length; i++) {
    if (accuracies[i] > maxAccuracy) {
      maxAccuracy = accuracies[i];
      optimalK = i + 1;
    }
  }
  return { optimalK, accuracies };
}
var cities = [
  { point: [-86.75, 33.5666666666667], label: "Python" },
  { point: [-88.25, 30.6833333333333], label: "Python" },
  { point: [-112.016666666667, 33.4333333333333], label: "Java" },
  { point: [-110.933333333333, 32.1166666666667], label: "Java" },
  { point: [-92.2333333333333, 34.7333333333333], label: "R" },
  { point: [-121.95, 37.7], label: "R" },
  { point: [-118.15, 33.8166666666667], label: "Python" },
  { point: [-118.233333333333, 34.05], label: "Python" },
  { point: [-122.416666666667, 37.7833333333333], label: "R" },
  { point: [-87.6833333333333, 41.8333333333333], label: "Java" },
  { point: [-84.4333333333333, 33.65], label: "Python" },
  { point: [-116.216666666667, 43.6166666666667], label: "Java" },
  { point: [-95.9333333333333, 36.1166666666667], label: "R" },
  { point: [-96.7833333333333, 32.7833333333333], label: "Python" },
  { point: [-89.6333333333333, 41.85], label: "Java" },
  { point: [-104.716666666667, 38.8166666666667], label: "Python" },
  { point: [-94.6, 39.1166666666667], label: "Java" },
  { point: [-96.7, 32.7833333333333], label: "Python" },
  { point: [-122.35, 47.6166666666667], label: "Python" },
  { point: [-95.35, 29.9666666666667], label: "Java" }
];
function predictLanguageForCity(longitude, latitude) {
  return knnClassify(3, cities, [longitude, latitude]);
}

// ts-data-scratch/naive_bayes.ts
function tokenize(message) {
  return message.toLowerCase().split("").map((ch) => /\w|\s/.test(ch) ? ch : " ").join("").split(/\s+/).filter((word) => word.length > 0);
}
function countWords(messages) {
  const spamWords = /* @__PURE__ */ new Map();
  const hamWords = /* @__PURE__ */ new Map();
  let spamCount = 0;
  let hamCount = 0;
  for (const { message, isSpam } of messages) {
    const words = tokenize(message);
    if (isSpam) {
      spamCount++;
      for (const word of words) {
        spamWords.set(word, (spamWords.get(word) || 0) + 1);
      }
    } else {
      hamCount++;
      for (const word of words) {
        hamWords.set(word, (hamWords.get(word) || 0) + 1);
      }
    }
  }
  return { spamWords, hamWords, spamCount, hamCount };
}
function calculateWordProbabilities(spamWords, hamWords, spamCount, hamCount, smoothing = 0.5) {
  const vocab = /* @__PURE__ */ new Set([...spamWords.keys(), ...hamWords.keys()]);
  const wordProbs = /* @__PURE__ */ new Map();
  const totalSpamWords = Array.from(spamWords.values()).reduce((a, b) => a + b, 0);
  const totalHamWords = Array.from(hamWords.values()).reduce((a, b) => a + b, 0);
  for (const word of vocab) {
    const spamWordCount = spamWords.get(word) || 0;
    const hamWordCount = hamWords.get(word) || 0;
    const spamProb = (spamWordCount + smoothing) / (totalSpamWords + smoothing * vocab.size);
    const hamProb = (hamWordCount + smoothing) / (totalHamWords + smoothing * vocab.size);
    wordProbs.set(word, { spam: spamProb, ham: hamProb });
  }
  return wordProbs;
}
var NaiveBayesClassifier = class {
  wordProbs = /* @__PURE__ */ new Map();
  spamPrior = 0;
  hamPrior = 0;
  smoothing;
  isTrained = false;
  constructor(smoothing = 0.5) {
    this.smoothing = smoothing;
  }
  // Train the classifier
  train(messages) {
    const { spamWords, hamWords, spamCount, hamCount } = countWords(messages);
    this.wordProbs = calculateWordProbabilities(
      spamWords,
      hamWords,
      spamCount,
      hamCount,
      this.smoothing
    );
    const totalMessages = messages.length;
    this.spamPrior = spamCount / totalMessages;
    this.hamPrior = hamCount / totalMessages;
    this.isTrained = true;
  }
  // Classify a single message
  classify(message) {
    if (!this.isTrained) {
      throw new Error("Classifier must be trained before classification");
    }
    const words = tokenize(message);
    let logSpamProb = Math.log(this.spamPrior);
    let logHamProb = Math.log(this.hamPrior);
    for (const word of words) {
      const probs = this.wordProbs.get(word);
      if (probs) {
        logSpamProb += Math.log(probs.spam);
        logHamProb += Math.log(probs.ham);
      } else {
        const vocabSize = this.wordProbs.size;
        const unknownProb = this.smoothing / (this.smoothing * vocabSize);
        logSpamProb += Math.log(unknownProb);
        logHamProb += Math.log(unknownProb);
      }
    }
    const spamProb = Math.exp(logSpamProb);
    const hamProb = Math.exp(logHamProb);
    const totalProb = spamProb + hamProb;
    const normalizedSpamProb = spamProb / totalProb;
    const normalizedHamProb = hamProb / totalProb;
    return {
      isSpam: normalizedSpamProb > normalizedHamProb,
      spamProbability: normalizedSpamProb,
      hamProbability: normalizedHamProb
    };
  }
  // Get training information
  getTrainingInfo() {
    return {
      vocabSize: this.wordProbs.size,
      spamPrior: this.spamPrior,
      hamPrior: this.hamPrior,
      smoothing: this.smoothing,
      isTrained: this.isTrained
    };
  }
  // Get word probabilities
  getWordProbabilities() {
    return new Map(this.wordProbs);
  }
};
function trainNaiveBayesClassifier(messages, smoothing = 0.5) {
  const classifier = new NaiveBayesClassifier(smoothing);
  classifier.train(messages);
  return classifier;
}
function classifyMessage(message, trainingMessages, smoothing = 0.5) {
  const classifier = trainNaiveBayesClassifier(trainingMessages, smoothing);
  return classifier.classify(message);
}
function naiveBayesCrossValidate(messages, folds = 5, smoothing = 0.5) {
  const shuffled = [...messages].sort(() => Math.random() - 0.5);
  const foldSize = Math.floor(shuffled.length / folds);
  let correctPredictions = 0;
  for (let i = 0; i < folds; i++) {
    const testStart = i * foldSize;
    const testEnd = (i + 1) * foldSize;
    const testSet = shuffled.slice(testStart, testEnd);
    const trainSet = [
      ...shuffled.slice(0, testStart),
      ...shuffled.slice(testEnd)
    ];
    const classifier = new NaiveBayesClassifier(smoothing);
    classifier.train(trainSet);
    for (const testMessage of testSet) {
      const result = classifier.classify(testMessage.message);
      const predictedIsSpam = result.isSpam;
      const actualIsSpam = testMessage.isSpam;
      if (predictedIsSpam === actualIsSpam) {
        correctPredictions++;
      }
    }
  }
  return correctPredictions / shuffled.length;
}
var exampleMessages = [
  { message: "buy viagra now", isSpam: true },
  { message: "cheap pills online", isSpam: true },
  { message: "limited time offer", isSpam: true },
  { message: "click here for free money", isSpam: true },
  { message: "hello friend", isSpam: false },
  { message: "how are you today", isSpam: false },
  { message: "meeting at 3pm", isSpam: false },
  { message: "project deadline tomorrow", isSpam: false },
  { message: "congratulations you won", isSpam: true },
  { message: "lunch plans", isSpam: false }
];
function exampleUsage() {
  const classifier = new NaiveBayesClassifier();
  classifier.train(exampleMessages);
  const testMessages = [
    "buy cheap viagra now",
    "hello my friend",
    "limited offer free money",
    "meeting tomorrow at 3pm"
  ];
  console.log("Naive Bayes Classification Examples:");
  for (const message of testMessages) {
    const result = classifier.classify(message);
    console.log(`"${message}" -> ${result.isSpam ? "SPAM" : "HAM"}`);
    console.log(`  Spam prob: ${result.spamProbability.toFixed(4)}`);
    console.log(`  Ham prob: ${result.hamProbability.toFixed(4)}`);
  }
}

// ts-data-scratch/decision_trees.ts
function partition(data, attribute, value) {
  const truePartition = [];
  const falsePartition = [];
  for (const item of data) {
    if (item[attribute] === value) {
      truePartition.push(item);
    } else {
      falsePartition.push(item);
    }
  }
  return { true: truePartition, false: falsePartition };
}
function entropy(labels) {
  const n = labels.length;
  if (n === 0) return 0;
  let trueCount = 0;
  for (const label of labels) {
    if (label) trueCount++;
  }
  const falseCount = n - trueCount;
  const pTrue = trueCount / n;
  const pFalse = falseCount / n;
  let entropy2 = 0;
  if (pTrue > 0) entropy2 -= pTrue * Math.log2(pTrue);
  if (pFalse > 0) entropy2 -= pFalse * Math.log2(pFalse);
  return entropy2;
}
function informationGain(data, attribute, value) {
  const { true: truePartition, false: falsePartition } = partition(data, attribute, value);
  const n = data.length;
  const nTrue = truePartition.length;
  const nFalse = falsePartition.length;
  if (nTrue === 0 || nFalse === 0) return 0;
  const initialEntropy = entropy(data.map((d) => d.label));
  const trueEntropy = entropy(truePartition.map((d) => d.label));
  const falseEntropy = entropy(falsePartition.map((d) => d.label));
  const weightedEntropy = nTrue / n * trueEntropy + nFalse / n * falseEntropy;
  return initialEntropy - weightedEntropy;
}
function findBestSplit(data, attributes) {
  let bestSplit = null;
  let maxGain = 0;
  for (const attribute of attributes) {
    const values = /* @__PURE__ */ new Set();
    for (const point of data) {
      values.add(point.features[attribute]);
    }
    for (const value of values) {
      const gain = informationGain(data, attribute, value);
      if (gain > maxGain) {
        maxGain = gain;
        bestSplit = { attribute, value, gain };
      }
    }
  }
  return bestSplit;
}
function buildTree(data, attributes, depth = 0, maxDepth = 10) {
  if (data.length === 0) {
    return { prediction: false };
  }
  const labels = data.map((d) => d.label);
  const uniqueLabels = new Set(labels);
  if (uniqueLabels.size === 1) {
    return { prediction: labels[0] };
  }
  if (attributes.length === 0 || depth >= maxDepth) {
    let trueCount = 0;
    for (const label of labels) {
      if (label) trueCount++;
    }
    return { prediction: trueCount > labels.length / 2 };
  }
  const bestSplit = findBestSplit(data, attributes);
  if (!bestSplit || bestSplit.gain === 0) {
    let trueCount = 0;
    for (const label of labels) {
      if (label) trueCount++;
    }
    return { prediction: trueCount > labels.length / 2 };
  }
  const { attribute, value } = bestSplit;
  const { true: truePartition, false: falsePartition } = partition(data, attribute, value);
  const remainingAttributes = attributes.filter((attr) => attr !== attribute);
  const trueBranch = buildTree(truePartition, remainingAttributes, depth + 1, maxDepth);
  const falseBranch = buildTree(falsePartition, remainingAttributes, depth + 1, maxDepth);
  return {
    attribute,
    value,
    trueBranch,
    falseBranch
  };
}
function classify(tree, dataPoint) {
  if (tree.prediction !== void 0) {
    return tree.prediction;
  }
  if (tree.attribute !== void 0 && tree.value !== void 0) {
    const attributeValue = dataPoint[tree.attribute];
    if (attributeValue === tree.value && tree.trueBranch) {
      return classify(tree.trueBranch, dataPoint);
    } else if (tree.falseBranch) {
      return classify(tree.falseBranch, dataPoint);
    }
  }
  return false;
}
function buildDecisionTree(data, attributes, maxDepth = 10) {
  if (attributes === null || attributes === void 0) {
    throw new Error("Attributes cannot be null or undefined");
  }
  return buildTree(data, attributes, 0, maxDepth);
}
function printTree(tree, indent = "") {
  if (tree.prediction !== void 0) {
    return `${indent}Predict: ${tree.prediction}`;
  }
  if (tree.attribute !== void 0 && tree.value !== void 0) {
    let result = `${indent}If ${tree.attribute} = ${tree.value}`;
    if (tree.trueBranch) {
      result += `
${indent}  \u2192 True:
${printTree(tree.trueBranch, indent + "    ")}`;
    }
    if (tree.falseBranch) {
      result += `
${indent}  \u2192 False:
${printTree(tree.falseBranch, indent + "    ")}`;
    }
    return result;
  }
  return "";
}
function treeAccuracy(tree, testData) {
  if (testData.length === 0) return 0;
  let correct = 0;
  for (const point of testData) {
    const prediction = classify(tree, point.features);
    if (prediction === point.label) {
      correct++;
    }
  }
  return correct / testData.length;
}
var RandomForest = class {
  trees = [];
  attributes = [];
  numTrees;
  sampleSize;
  maxDepth;
  constructor(data = [], attributes = [], numTrees = 10, sampleSize = 0.7, maxDepth = 10) {
    if (data.length === 0) {
      throw new Error("Training data cannot be empty");
    }
    this.numTrees = numTrees;
    this.sampleSize = sampleSize;
    this.maxDepth = maxDepth;
    this.train(data, attributes);
  }
  // Train the random forest
  train(data, attributes) {
    if (data.length === 0) {
      throw new Error("Training data cannot be empty");
    }
    this.attributes = attributes;
    this.trees = [];
    const actualSampleSize = Math.max(1, Math.floor(data.length * this.sampleSize));
    for (let i = 0; i < this.numTrees; i++) {
      const bootstrapSample = [];
      for (let j = 0; j < actualSampleSize; j++) {
        const randomIndex = Math.floor(Math.random() * data.length);
        bootstrapSample.push(data[randomIndex]);
      }
      const numAttributes = Math.max(1, Math.floor(Math.sqrt(attributes.length)));
      const shuffledAttributes = [...attributes].sort(() => Math.random() - 0.5);
      const selectedAttributes = shuffledAttributes.slice(0, numAttributes);
      const tree = buildTree(bootstrapSample, selectedAttributes, 0, this.maxDepth);
      this.trees.push(tree);
    }
  }
  // Classify using majority vote from all trees
  classify(dataPoint) {
    if (this.trees.length === 0) {
      throw new Error("Forest must be trained before classification");
    }
    const votes = this.trees.map((tree) => classify(tree, dataPoint));
    const trueVotes = votes.filter(Boolean).length;
    return trueVotes > votes.length / 2;
  }
  predict(dataPoint) {
    return this.classify(dataPoint);
  }
  calculateAccuracy(data) {
    if (data.length === 0) {
      return 0;
    }
    const correct = data.filter((point) => this.predict(point.features) === point.label).length;
    return correct / data.length;
  }
  // Get forest information
  getInfo() {
    return {
      numTrees: this.trees.length,
      attributes: this.attributes,
      isTrained: this.trees.length > 0
    };
  }
};
var exampleData = [
  { features: { level: "Senior", lang: "Java", tweets: "no", phd: "no" }, label: true },
  { features: { level: "Senior", lang: "Java", tweets: "no", phd: "yes" }, label: false },
  { features: { level: "Mid", lang: "Java", tweets: "no", phd: "no" }, label: true },
  { features: { level: "Junior", lang: "Python", tweets: "no", phd: "no" }, label: false },
  { features: { level: "Junior", lang: "R", tweets: "yes", phd: "no" }, label: true },
  { features: { level: "Junior", lang: "R", tweets: "yes", phd: "yes" }, label: false },
  { features: { level: "Mid", lang: "R", tweets: "yes", phd: "yes" }, label: true },
  { features: { level: "Senior", lang: "Python", tweets: "no", phd: "no" }, label: false },
  { features: { level: "Senior", lang: "R", tweets: "yes", phd: "no" }, label: true },
  { features: { level: "Junior", lang: "Python", tweets: "yes", phd: "no" }, label: true },
  { features: { level: "Senior", lang: "Python", tweets: "yes", phd: "yes" }, label: true },
  { features: { level: "Mid", lang: "Python", tweets: "no", phd: "yes" }, label: true },
  { features: { level: "Mid", lang: "Java", tweets: "yes", phd: "no" }, label: true },
  { features: { level: "Junior", lang: "Python", tweets: "no", phd: "yes" }, label: false }
];
var candidateAttributes = ["level", "lang", "tweets", "phd"];

// ts-data-scratch/clustering.ts
function initializeRandomMeans(points, k) {
  const out = [];
  const used = /* @__PURE__ */ new Set();
  while (out.length < k) {
    const idx = Math.floor(Math.random() * points.length);
    if (!used.has(idx)) {
      out.push([...points[idx]]);
      used.add(idx);
    }
  }
  return out;
}
function hasConverged(oldMeans, newMeans, tol = 1e-4) {
  for (let i = 0; i < oldMeans.length; i++) {
    if (distance(oldMeans[i], newMeans[i]) > tol) return false;
  }
  return true;
}
function averageDistanceToCluster(point, clusterId, points, assignments) {
  let total = 0;
  let count = 0;
  for (let j = 0; j < points.length; j++) {
    if (assignments[j] === clusterId) {
      total += distance(point, points[j]);
      count++;
    }
  }
  return count > 0 ? total / count : 0;
}
function minAverageDistanceToOtherClusters(point, clusterId, points, assignments, means) {
  let minAvg = Infinity;
  for (let k = 0; k < means.length; k++) {
    if (k === clusterId) continue;
    const avg = averageDistanceToCluster(point, k, points, assignments);
    if (avg < minAvg) minAvg = avg;
  }
  return minAvg;
}
function assignPointsToClusters(points, means) {
  const assignments = [];
  for (const point of points) {
    assignments.push(_closestClusterIndex(point, means));
  }
  return assignments;
}
function _closestClusterIndex(point, means) {
  let minDistance = Infinity;
  let closestCluster = 0;
  for (let i = 0; i < means.length; i++) {
    const dist = distance(point, means[i]);
    if (dist < minDistance) {
      minDistance = dist;
      closestCluster = i;
    }
  }
  return closestCluster;
}
function buildClusters(points, assignments, k) {
  const clusters = new Array(k).fill(null).map(() => []);
  for (let i = 0; i < points.length; i++) {
    const clusterId = assignments[i];
    clusters[clusterId].push(points[i]);
  }
  return clusters;
}
function calculateNewMeans(points, assignments, k, oldMeans) {
  const clusters = buildClusters(points, assignments, k);
  const newMeans = [];
  for (let i = 0; i < k; i++) {
    if (clusters[i].length > 0) {
      newMeans.push(vector_mean(clusters[i]));
    } else if (oldMeans?.[i]) {
      newMeans.push(oldMeans[i]);
    } else {
      newMeans.push(new Array(points[0].length).fill(0));
    }
  }
  return newMeans;
}
function calculateTotalSquaredError(points, assignments, means) {
  let totalError = 0;
  for (let i = 0; i < points.length; i++) {
    const clusterId = assignments[i];
    totalError += squared_distance(points[i], means[clusterId]);
  }
  return totalError;
}
function kMeans(points, k, maxIterations = 100, initialAssignments) {
  if (points.length === 0) {
    throw new Error("Cannot cluster empty dataset");
  }
  if (k <= 0) {
    throw new Error("Number of clusters must be positive");
  }
  if (k > points.length) {
    throw new Error("Number of clusters cannot exceed number of points");
  }
  let means = initializeRandomMeans(points, k);
  let assignments = initialAssignments || assignPointsToClusters(points, means);
  const loopResult = runKMeansLoop(points, k, maxIterations, means, assignments);
  assignments = loopResult.assignments;
  means = loopResult.means;
  const iterations = loopResult.iterations;
  const totalSquaredError = calculateTotalSquaredError(points, assignments, means);
  const clusters = _buildResultClusters(points, assignments, means);
  return {
    clusters,
    assignments,
    means,
    totalSquaredError,
    iterations
  };
}
function _buildResultClusters(points, assignments, means) {
  const k = means.length;
  const clusters = new Array(k).fill(null).map((_, i) => ({
    centroid: means[i],
    points: [],
    id: i
  }));
  for (let i = 0; i < points.length; i++) {
    const clusterId = assignments[i];
    clusters[clusterId].points.push(points[i]);
  }
  return clusters;
}
function runKMeansLoop(points, k, maxIterations, means, assignments) {
  let iterations = 0;
  for (let iter = 0; iter < maxIterations; iter++) {
    const step = _kMeansIterationStep(points, k, means, assignments);
    means = step.means;
    assignments = step.assignments;
    iterations = step.iterations;
    if (step.converged) break;
  }
  return { assignments, means, iterations };
}
function _kMeansIterationStep(points, k, means, assignments) {
  const newMeans = calculateNewMeans(points, assignments, k, means);
  const newAssignments = assignPointsToClusters(points, newMeans);
  const converged = hasConverged(means, newMeans);
  const iterations = converged ? 0 : 1;
  return { means: newMeans, assignments: newAssignments, converged, iterations };
}
function kMeansMultipleRuns(points, k, numRuns = 10, maxIterations = 100) {
  let bestResult = null;
  let minError = Infinity;
  for (let run = 0; run < numRuns; run++) {
    const result = kMeans(points, k, maxIterations);
    if (result.totalSquaredError < minError) {
      minError = result.totalSquaredError;
      bestResult = result;
    }
  }
  return bestResult;
}
function findOptimalK2(points, maxK = 10, runsPerK = 5) {
  const errors = [];
  for (let k = 1; k <= maxK; k++) {
    const minError = _runKAndReturnBestError(points, k, runsPerK);
    errors.push(minError);
  }
  const elbowPoint = _detectElbowPoint(errors);
  return {
    optimalK: elbowPoint,
    errors,
    elbowPoint
  };
}
function _runKAndReturnBestError(points, k, runsPerK) {
  let minError = Infinity;
  for (let run = 0; run < runsPerK; run++) {
    const result = kMeans(points, k);
    if (result.totalSquaredError < minError) {
      minError = result.totalSquaredError;
    }
  }
  return minError === Infinity ? 0 : minError;
}
function _detectElbowPoint(errors) {
  if (errors.length === 0) return 1;
  let elbowPoint = 1;
  let maxImprovement = 0;
  for (let i = 1; i < errors.length - 1; i++) {
    const improvement1 = errors[i - 1] - errors[i];
    const improvement2 = errors[i] - errors[i + 1];
    const relativeImprovement = improvement2 === 0 ? improvement1 : improvement1 / improvement2;
    if (relativeImprovement > maxImprovement) {
      maxImprovement = relativeImprovement;
      elbowPoint = i + 1;
    }
  }
  return elbowPoint;
}
function silhouetteScore(points, assignments, means) {
  let totalScore = 0;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    const clusterId = assignments[i];
    const a = averageDistanceToCluster(point, clusterId, points, assignments);
    const b = minAverageDistanceToOtherClusters(point, clusterId, points, assignments, means);
    const silhouette = b > a ? (b - a) / Math.max(a, b) : 0;
    totalScore += silhouette;
  }
  return totalScore / points.length;
}
function analyzeClustering(result) {
  const clusterSizes = result.clusters.map((cluster) => cluster.points.length);
  const averageClusterSize = clusterSizes.reduce((a, b) => a + b, 0) / clusterSizes.length;
  const clusterErrors = _computeAllClusterErrors(result);
  const allPoints = _flattenClusterPoints(result);
  const silhouetteValue = silhouetteScore(allPoints, result.assignments, result.means);
  return {
    clusterSizes,
    averageClusterSize,
    clusterErrors,
    silhouetteScore: silhouetteValue
  };
}
function _computeClusterError(cluster) {
  let clusterError = 0;
  for (const point of cluster.points) {
    clusterError += squared_distance(point, cluster.centroid);
  }
  return clusterError;
}
function _computeAllClusterErrors(result) {
  const errors = [];
  for (const cluster of result.clusters) {
    errors.push(_computeClusterError(cluster));
  }
  return errors;
}
function _flattenClusterPoints(result) {
  const allPoints = [];
  for (const cluster of result.clusters) {
    allPoints.push(...cluster.points);
  }
  return allPoints;
}
var examplePoints = [
  [1, 2],
  [1, 4],
  [1, 0],
  [10, 2],
  [10, 4],
  [10, 0],
  [5, 8],
  [5, 10],
  [5, 6]
];
function exampleUsage2() {
  console.log("K-Means Clustering Example:");
  const result = kMeans(examplePoints, 3);
  console.log("\nClustering Results:");
  printBasicClusteringResults(result);
  console.log("\nFinding Optimal K:");
  const optimalKResult = findOptimalK2(examplePoints, 6, 3);
  printOptimalKResults(optimalKResult);
  console.log("\nCluster Analysis:");
  const analysis = analyzeClustering(result);
  printAnalysisResults(analysis);
}
function printBasicClusteringResults(result) {
  console.log(`Total Squared Error: ${result.totalSquaredError.toFixed(4)}`);
  console.log(`Iterations: ${result.iterations}`);
  result.clusters.forEach((cluster, i) => {
    console.log(`
Cluster ${i}:`);
    console.log(`  Centroid: [${cluster.centroid.map((v) => v.toFixed(2)).join(", ")}]`);
    console.log(`  Size: ${cluster.points.length}`);
    const pointStrings = cluster.points.map((p) => `[${p.join(", ")}]`);
    console.log(`  Points: [${pointStrings.join(", ")}]`);
  });
}
function printOptimalKResults(opt) {
  console.log(`Optimal K: ${opt.optimalK}`);
  console.log(`Errors by K: ${opt.errors.map((e) => e.toFixed(2)).join(", ")}`);
}
function printAnalysisResults(analysis) {
  console.log(`Cluster Sizes: ${analysis.clusterSizes.join(", ")}`);
  console.log(`Average Cluster Size: ${analysis.averageClusterSize.toFixed(2)}`);
  console.log(`Silhouette Score: ${analysis.silhouetteScore.toFixed(4)}`);
}

// ts-data-scratch/neural_networks.ts
function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}
function sigmoidDerivative(x) {
  const s = sigmoid(x);
  return s * (1 - s);
}
function stepFunction(x) {
  return x > 0 ? 1 : 0;
}
function tanh(x) {
  return Math.tanh(x);
}
function tanhDerivative(x) {
  const t = tanh(x);
  return 1 - t * t;
}
function relu(x) {
  return Math.max(0, x);
}
function reluDerivative(x) {
  return x > 0 ? 1 : 0;
}
function perceptron(weights, bias, inputs) {
  const weightedSum = dot(weights, inputs) + bias;
  return stepFunction(weightedSum);
}
function neuron(weights, inputs) {
  const weightedSum = dot(weights, inputs);
  return sigmoid(weightedSum);
}
function feedForward(network, inputs) {
  const outputs = [inputs];
  let currentInput = inputs;
  for (const layer of network) {
    const [flattenedWeights, bias] = layer;
    const inputSize = currentInput.length;
    const outputSize = flattenedWeights.length / inputSize;
    const layerOutput = [];
    for (let neuronIdx = 0; neuronIdx < outputSize; neuronIdx++) {
      let weightedSum = 0;
      for (let inputIdx = 0; inputIdx < inputSize; inputIdx++) {
        const weightIndex = neuronIdx * inputSize + inputIdx;
        weightedSum += flattenedWeights[weightIndex] * currentInput[inputIdx];
      }
      weightedSum += bias;
      const output = sigmoid(weightedSum);
      layerOutput.push(output);
    }
    outputs.push(layerOutput);
    currentInput = layerOutput;
  }
  return {
    outputs,
    finalOutput: currentInput
  };
}
function backpropagation(network, inputs, target) {
  const { outputs, finalOutput } = feedForward(network, inputs);
  const outputLayer = network.at(-1);
  const outputDelta = [];
  for (let i = 0; i < finalOutput.length; i++) {
    const error2 = target[i] - finalOutput[i];
    const delta = error2 * finalOutput[i] * (1 - finalOutput[i]);
    outputDelta.push(delta);
  }
  const gradients = [];
  const outputWeightsGradient = [];
  const prevOutput = outputs.at(-2);
  const prevSize = prevOutput.length;
  for (let o = 0; o < finalOutput.length; o++) {
    for (let i = 0; i < prevSize; i++) {
      outputWeightsGradient.push(outputDelta[o] * prevOutput[i]);
    }
  }
  const outputBiasGradient = outputDelta.reduce((sum, delta) => sum + delta, 0);
  gradients.push([outputWeightsGradient, outputBiasGradient]);
  let currentDelta = outputDelta;
  for (let layerIdx = network.length - 2; layerIdx >= 0; layerIdx--) {
    const layer = network[layerIdx];
    const layerOutput = outputs[layerIdx + 1];
    const prevOutput2 = outputs[layerIdx];
    const currentSize = layerOutput.length;
    const nextLayerWeights = network[layerIdx + 1][0];
    const layerDelta = [];
    for (let h = 0; h < currentSize; h++) {
      let error2 = 0;
      for (let o = 0; o < currentDelta.length; o++) {
        const flatWeightIndex = o * currentSize + h;
        error2 += currentDelta[o] * nextLayerWeights[flatWeightIndex];
      }
      const delta = error2 * layerOutput[h] * (1 - layerOutput[h]);
      layerDelta.push(delta);
    }
    const weightsGradient = [];
    for (let h = 0; h < currentSize; h++) {
      for (let i = 0; i < prevOutput2.length; i++) {
        weightsGradient.push(layerDelta[h] * prevOutput2[i]);
      }
    }
    const biasGradient = layerDelta.reduce((sum, delta) => sum + delta, 0);
    gradients.unshift([weightsGradient, biasGradient]);
    currentDelta = layerDelta;
  }
  const error = target.reduce((sum, targetVal, i) => {
    return sum + Math.pow(targetVal - finalOutput[i], 2);
  }, 0) / 2;
  return {
    gradients,
    output: finalOutput,
    error
  };
}
function updateWeights(network, gradients, learningRate) {
  const updatedNetwork = [];
  for (let i = 0; i < network.length; i++) {
    const [weights, bias] = network[i];
    const [weightGradients, biasGradient] = gradients[i];
    const updatedWeights = weights.map(
      (weight, j) => weight + learningRate * weightGradients[j]
    );
    const updatedBias = bias + learningRate * biasGradient;
    updatedNetwork.push([updatedWeights, updatedBias]);
  }
  return updatedNetwork;
}
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = state + 1831565813 >>> 0;
    let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function trainSimpleNetwork(trainingData, hiddenNeurons = 2, learningRate = 0.1, epochs = 1e3, seed) {
  if (trainingData.length === 0) {
    throw new Error("Training data cannot be empty");
  }
  const outputSize = trainingData[0].target.length;
  const inputSize = trainingData[0].inputs.length;
  const rand = seed === void 0 ? Math.random : seededRandom(seed);
  const network = [
    [
      Array.from({ length: hiddenNeurons * inputSize }, () => rand() * 2 - 1),
      rand() * 2 - 1
    ],
    [
      Array.from({ length: outputSize * hiddenNeurons }, () => rand() * 2 - 1),
      rand() * 2 - 1
    ]
  ];
  const errors = [];
  let currentNetwork = network;
  for (let epoch = 0; epoch < epochs; epoch++) {
    let totalError = 0;
    for (const example of trainingData) {
      const { gradients, error } = backpropagation(
        currentNetwork,
        example.inputs,
        example.target
      );
      currentNetwork = updateWeights(currentNetwork, gradients, learningRate);
      totalError += error;
    }
    const averageError = totalError / trainingData.length;
    errors.push(averageError);
    if (averageError < 1e-3) {
      break;
    }
  }
  return {
    network: currentNetwork,
    finalError: errors.at(-1),
    errors,
    epochs: errors.length
  };
}
function predict(network, inputs) {
  const { finalOutput } = feedForward(network, inputs);
  return finalOutput;
}
function xorExample() {
  const trainingData = [
    { inputs: [0, 0], target: [0] },
    { inputs: [0, 1], target: [1] },
    { inputs: [1, 0], target: [1] },
    { inputs: [1, 1], target: [0] }
  ];
  const { network } = trainSimpleNetwork(trainingData, 2, 0.1, 5e3);
  const predictions = trainingData.map((example) => ({
    inputs: example.inputs,
    output: predict(network, example.inputs),
    target: example.target
  }));
  return { network, predictions };
}
function createNetwork(layerSizes) {
  const network = [];
  for (let i = 1; i < layerSizes.length; i++) {
    const inputSize = layerSizes[i - 1];
    const outputSize = layerSizes[i];
    const weights = new Array(outputSize).fill(0).map(
      () => new Array(inputSize).fill(0).map(() => Math.random() * 2 - 1)
    );
    const flattenedWeights = [];
    for (let j = 0; j < outputSize; j++) {
      for (let k = 0; k < inputSize; k++) {
        flattenedWeights.push(weights[j][k]);
      }
    }
    const bias = Math.random() * 2 - 1;
    network.push([flattenedWeights, bias]);
  }
  return network;
}
function getNetworkInfo(network) {
  const neuronsPerLayer = network.map((layer) => layer[0].length);
  const totalWeights = network.reduce((sum, layer) => sum + layer[0].length, 0);
  const totalParameters = totalWeights + network.length;
  return {
    layers: network.length,
    neuronsPerLayer,
    totalWeights,
    totalParameters
  };
}
function exampleUsage3() {
  console.log("Neural Networks Example:");
  console.log("\nActivation Functions:");
  console.log(`sigmoid(0) = ${sigmoid(0).toFixed(4)}`);
  console.log(`sigmoid(1) = ${sigmoid(1).toFixed(4)}`);
  console.log(`step(-1) = ${stepFunction(-1)}`);
  console.log(`step(1) = ${stepFunction(1)}`);
  console.log("\nPerceptron:");
  const perceptronWeights = [0.5, -0.5];
  const perceptronBias = -0.1;
  const perceptronInputs = [1, 0.5];
  const perceptronOutput = perceptron(perceptronWeights, perceptronBias, perceptronInputs);
  console.log(`Perceptron output: ${perceptronOutput}`);
  console.log("\nSingle Neuron:");
  const neuronWeights = [0.5, -0.5];
  const neuronInputs = [1, 0.5];
  const neuronOutput = neuron(neuronWeights, neuronInputs);
  console.log(`Neuron output: ${neuronOutput.toFixed(4)}`);
  console.log("\nFeed-Forward Network:");
  const network = [
    [[0.5, -0.5], 0],
    // Hidden layer
    [[1, 1], 0]
    // Output layer
  ];
  const ffResult = feedForward(network, [1, 1]);
  console.log(`Network output: [${ffResult.finalOutput.map((v) => v.toFixed(4)).join(", ")}]`);
  console.log("\nBackpropagation:");
  const bpResult = backpropagation(network, [1, 1], [1]);
  console.log(`Error: ${bpResult.error.toFixed(4)}`);
  console.log(`Output: [${bpResult.output.map((v) => v.toFixed(4)).join(", ")}]`);
  console.log("\nXOR Problem:");
  const xorResult = xorExample();
  console.log("XOR Predictions:");
  xorResult.predictions.forEach((pred) => {
    console.log(`  [${pred.inputs.join(", ")}] -> ${pred.output[0].toFixed(4)} (target: ${pred.target[0]})`);
  });
  console.log("\nNetwork Information:");
  const networkInfo = getNetworkInfo(xorResult.network);
  console.log(`Layers: ${networkInfo.layers}`);
  console.log(`Neurons per layer: [${networkInfo.neuronsPerLayer.join(", ")}]`);
  console.log(`Total weights: ${networkInfo.totalWeights}`);
  console.log(`Total parameters: ${networkInfo.totalParameters}`);
}

// ts-data-scratch/defaultmap.ts
var DefaultMap = class extends Map {
  getDefaultValue;
  constructor(getDefaultValue) {
    super();
    this.getDefaultValue = getDefaultValue;
  }
  get = (key) => {
    if (!this.has(key)) {
      this.set(key, this.getDefaultValue(key));
    }
    return super.get(key);
  };
};

// ts-data-scratch/extensions.ts
function choose2(n, k) {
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
function binom_pdf(k, n, p) {
  if (k < 0 || k > n) return 0;
  return choose2(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}
function normal_approximation_to_binomial(n, p) {
  return [p * n, Math.sqrt(p * (1 - p) * n)];
}
function two_sided_p_value(x, mu = 0, sigma = 1) {
  if (x >= mu) return 2 * normal_probability_above(x, mu, sigma);
  return 2 * normal_probability_below(x, mu, sigma);
}
function upper_p_value(x, mu = 0, sigma = 1) {
  return normal_probability_above(x, mu, sigma);
}
function estimated_parameters(n_matrix, n) {
  const p = n / n_matrix;
  const sigma = Math.sqrt(p * (1 - p) / n_matrix);
  return [p, sigma];
}
function a_b_test_statistic(a_matrix, a_weight, b_matrix, b_weight) {
  const [densityA, sigmaA] = estimated_parameters(a_matrix, a_weight);
  const [densityB, sigmaB] = estimated_parameters(b_matrix, b_weight);
  return (densityB - densityA) / Math.sqrt(sigmaA * sigmaA + sigmaB * sigmaB);
}
function gammaFn(z) {
  const g = 7;
  const coef = [
    0.9999999999998099,
    676.5203681218851,
    -1259.1392167224028,
    771.3234287776531,
    -176.6150291621406,
    12.507343278686905,
    -0.13857109526572012,
    9984369578019572e-21,
    15056327351493116e-23
  ];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaFn(1 - z));
  const zz = z - 1;
  let x = coef[0];
  for (let i = 1; i < g + 2; i += 1) x += coef[i] / (zz + i);
  const t = zz + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, zz + 0.5) * Math.exp(-t) * x;
}
function beta_pdf(x, alpha, beta) {
  if (x < 0 || x > 1) return 0;
  const normalizer = gammaFn(alpha) * gammaFn(beta) / gammaFn(alpha + beta);
  return Math.pow(x, alpha - 1) * Math.pow(1 - x, beta - 1) / normalizer;
}
function correlation_ref(x, y) {
  const stdevX = standard_deviation(x);
  const stdevY = standard_deviation(y);
  if (stdevX > 0 && stdevY > 0) {
    const n = x.length;
    const cov = dot(deMean(x), deMean(y)) / (n - 1);
    return cov / stdevX / stdevY;
  }
  return 0;
}
function least_squares_fit(x, y) {
  const beta = correlation_ref(x, y) * standard_deviation(y) / standard_deviation(x);
  const alpha = mean(y) - beta * mean(x);
  return [alpha, beta];
}
function linear_predict(alpha, beta, x_i) {
  return beta * x_i + alpha;
}
function r_squared(alpha, beta, x, y) {
  const sse = x.reduce((total, x_i, i) => {
    const err = y[i] - (alpha + beta * x_i);
    return total + err * err;
  }, 0);
  const tss = sum_of_squares(deMean(y));
  return 1 - sse / tss;
}
function deMean(x) {
  const m = mean(x);
  return x.map((v) => v - m);
}
function multiple_predict(x_i, beta) {
  return dot(x_i, beta);
}
function multiple_regression_gradient(x_i, y_i, beta) {
  const err = y_i - multiple_predict(x_i, beta);
  return x_i.map((x_ij) => -2 * x_ij * err);
}
function multiple_r_squared(x, y, beta) {
  const sse = x.reduce((total, x_i, i) => {
    const err = y[i] - multiple_predict(x_i, beta);
    return total + err * err;
  }, 0);
  return 1 - sse / sum_of_squares(deMean(y));
}
function logistic(x) {
  if (x > 709) return 1;
  if (x < -709) return 0;
  return 1 / (1 + Math.exp(-x));
}
function logistic_prime(x) {
  return logistic(x) * (1 - logistic(x));
}
function logistic_log_likelihood_i(x_i, y_i, beta) {
  const p = logistic(dot(x_i, beta));
  return y_i === 1 ? Math.log(p) : Math.log(1 - p);
}
function logistic_log_likelihood(x, y, beta) {
  return x.reduce((total, x_i, i) => total + logistic_log_likelihood_i(x_i, y[i], beta), 0);
}
function logistic_log_gradient_i(x_i, y_i, beta, j) {
  return (y_i - logistic(dot(x_i, beta))) * x_i[j];
}
function logistic_log_gradient(x, y, beta) {
  return x.reduce(
    (total, x_i, i) => vector_add(total, x_i.map((_, j) => logistic_log_gradient_i(x_i, y[i], beta, j))),
    beta.map(() => 0)
  );
}
function score_logistic(beta_hat, x_test, y_test) {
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
  const precision2 = tp + fp ? tp / (tp + fp) : 0;
  const recall2 = tp + fn ? tp / (tp + fn) : 0;
  return [precision2, recall2];
}
function tokenizeRef(message) {
  const matches = message.toLowerCase().match(/[a-z0-9']+/g);
  return new Set(matches || []);
}
function naive_bayes_count_words(training) {
  const counts = /* @__PURE__ */ new Map();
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
function naive_bayes_word_probabilities(counts, total_spams, total_non_spams, k = 0.5) {
  return counts.map(([word, [spam, nonSpam]]) => [
    word,
    (spam + k) / (total_spams + 2 * k),
    (nonSpam + k) / (total_non_spams + 2 * k)
  ]);
}
function get_spam_probability(word_probs, message) {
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
function data_entropy(labeled_data) {
  return entropyOfLabels(labeled_data.map((pair) => pair[1]));
}
function entropyOfLabels(labels) {
  const total = labels.length;
  if (total === 0) return 0;
  const counts = /* @__PURE__ */ new Map();
  for (const label of labels) counts.set(label, (counts.get(label) || 0) + 1);
  let result = 0;
  counts.forEach((count) => {
    const p = count / total;
    if (p) result += -p * Math.log2(p);
  });
  return result;
}
function partitionBy(inputs, attribute) {
  const groups = /* @__PURE__ */ new Map();
  for (const item of inputs) {
    const key = item[0][attribute];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}
function partition_entropy_by(inputs, attribute) {
  const groups = Array.from(partitionBy(inputs, attribute).values());
  const total = inputs.length;
  return groups.reduce((sum, group) => sum + entropyOfLabels(group.map((item) => item[1])) * (group.length / total), 0);
}
function build_tree_id3(inputs, split_candidates) {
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
  const subtrees = {};
  partitionBy(inputs, best).forEach((subset, key) => {
    subtrees[String(key)] = build_tree_id3(subset, newCandidates);
  });
  subtrees["null"] = numTrues > numFalses;
  return [best, subtrees];
}
function treeKey(value) {
  return value === void 0 || value === null ? "null" : String(value);
}
function classify_tree(tree, inputs) {
  if (typeof tree === "boolean") return tree;
  const [attribute, subtreeDict] = tree;
  let key = treeKey(inputs[attribute]);
  if (!(key in subtreeDict)) key = "null";
  return classify_tree(subtreeDict[key], inputs);
}
function kmeans_lloyd(inputs, initial_means, maxIterations = 1e3) {
  if (inputs.length === 0) throw new Error("kmeans_lloyd: inputs must not be empty");
  if (initial_means.length === 0) throw new Error("kmeans_lloyd: initial_means must not be empty");
  const means = initial_means.map((m) => [...m]);
  const k = means.length;
  let assignments = null;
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
    if (assignments && nextAssignments.every((a, i) => a === assignments[i])) break;
    assignments = nextAssignments;
    for (let i = 0; i < k; i += 1) {
      const points = inputs.filter((_, idx) => assignments[idx] === i);
      if (points.length > 0) means[i] = vector_mean(points);
    }
  }
  return { means, assignments: assignments || inputs.map(() => 0) };
}
function bottom_up_cluster(inputs) {
  let clusters = inputs.map((p) => [p]);
  const getValues = (cluster) => {
    if (cluster.length === 1) return [cluster[0]];
    return [...getValues(cluster[1][0]), ...getValues(cluster[1][1])];
  };
  const clusterDistance = (c1, c2) => {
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
function matrix_operate(a, v) {
  return a.map((row) => dot(row, v));
}
function find_eigenvector(a, tolerance = 1e-5) {
  let guess = a.map(() => 1);
  for (let iter = 0; iter < 1e5; iter += 1) {
    const result = matrix_operate(a, guess);
    const length = magnitude(result);
    const nextGuess = scalar_multiply(1 / length, result);
    if (distance(guess, nextGuess) < tolerance) return [nextGuess, length];
    guess = nextGuess;
  }
  return [guess, magnitude(matrix_operate(a, guess))];
}
function undirectedAdjacency(n, edges) {
  const adjacency = Array.from({ length: n }, () => []);
  for (const [i, j] of edges) {
    adjacency[i].push(j);
    adjacency[j].push(i);
  }
  return adjacency;
}
function shortestPathsFromEdges(adjacency, source) {
  const shortest = /* @__PURE__ */ new Map();
  shortest.set(source, [[]]);
  const frontier = adjacency[source].map((friend) => [source, friend]);
  while (frontier.length > 0) {
    const [prev, cur] = frontier.shift();
    const pathsToPrev = shortest.get(prev);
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
function closeness_centrality_from_edges(n, edges, eps = 1e-3) {
  const adjacency = undirectedAdjacency(n, edges);
  const result = [];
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
function betweenness_centrality_from_edges(n, edges) {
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
function page_rank_from_edges(n, edges, damping = 0.85, num_iters = 100) {
  if (n <= 0) throw new Error("page_rank_from_edges: n must be positive");
  const outgoing = Array.from({ length: n }, () => []);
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
var USERS_INTERESTS = [
  ["Hadoop", "Big Data", "HBase", "Java", "Spark", "Storm", "Cassandra"],
  ["NoSQL", "MongoDB", "Cassandra", "HBase", "Postgres"],
  ["Python", "scikit-learn", "scipy", "numpy", "statsmodels", "pandas"],
  ["R", "Python", "statistics", "regression", "probability"],
  ["machine learning", "regression", "decision trees", "libsvm"],
  ["Python", "R", "Java", "C++", "Haskell", "programming languages"],
  ["statistics", "probability", "mathematics", "theory"],
  ["machine learning", "scikit-learn", "Mahout", "neural networks"],
  ["neural networks", "deep learning", "Big Data", "artificial intelligence"],
  ["Hadoop", "Java", "MapReduce", "Big Data"],
  ["statistics", "R", "statsmodels"],
  ["C++", "deep learning", "artificial intelligence", "probability"],
  ["pandas", "R", "Python"],
  ["databases", "HBase", "Postgres", "MySQL", "MongoDB"],
  ["libsvm", "regression", "support vector machines"]
];
function cosine_similarity(v, w) {
  return dot(v, w) / Math.sqrt(dot(v, v) * dot(w, w));
}
var UNIQUE_INTERESTS = Array.from(new Set(USERS_INTERESTS.flat())).sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
function make_user_interest_vector(user_interests) {
  return UNIQUE_INTERESTS.map((interest) => user_interests.includes(interest) ? 1 : 0);
}
function userSimilarities() {
  const matrix = USERS_INTERESTS.map(make_user_interest_vector);
  return matrix.map((a) => matrix.map((b) => cosine_similarity(a, b)));
}
function most_similar_users_to(user_id) {
  const sims = userSimilarities()[user_id];
  const pairs = [];
  sims.forEach((sim, otherId) => {
    if (otherId !== user_id && sim > 0) pairs.push([otherId, sim]);
  });
  return pairs.sort((a, b) => b[1] - a[1]);
}
function user_based_suggestions(user_id, include_current_interests = false) {
  const suggestions = /* @__PURE__ */ new Map();
  for (const [otherId, similarity] of most_similar_users_to(user_id)) {
    for (const interest of USERS_INTERESTS[otherId]) {
      suggestions.set(interest, (suggestions.get(interest) || 0) + similarity);
    }
  }
  const ranked = Array.from(suggestions.entries()).sort((a, b) => b[1] - a[1]);
  if (include_current_interests) return ranked;
  return ranked.filter(([interest]) => !USERS_INTERESTS[user_id].includes(interest));
}
function interestSimilarities() {
  const uim = USERS_INTERESTS.map(make_user_interest_vector);
  const ium = UNIQUE_INTERESTS.map((_, j) => uim.map((row) => row[j]));
  return ium.map((a) => ium.map((b) => cosine_similarity(a, b)));
}
function most_similar_interests_to(interest_id) {
  const sims = interestSimilarities()[interest_id];
  const pairs = [];
  sims.forEach((sim, otherId) => {
    if (interest_id !== otherId && sim > 0) pairs.push([UNIQUE_INTERESTS[otherId], sim]);
  });
  return pairs.sort((a, b) => b[1] - a[1]);
}
function item_based_suggestions(user_id, include_current_interests = false) {
  const suggestions = /* @__PURE__ */ new Map();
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
function covarianceMatrix(matrix) {
  const numRows = matrix.length;
  const numCols = matrix[0].length;
  const means = Array.from(
    { length: numCols },
    (_, j) => matrix.reduce((total, row) => total + row[j], 0) / numRows
  );
  const cov = Array.from({ length: numCols }, () => new Array(numCols).fill(0));
  for (let i = 0; i < numCols; i += 1) {
    for (let j = 0; j < numCols; j += 1) {
      cov[i][j] = matrix.reduce((total, row) => total + (row[i] - means[i]) * (row[j] - means[j]), 0) / (numRows - 1);
    }
  }
  return cov;
}
function argmax(values) {
  if (values.length === 0) throw new Error("Cannot compute argmax of an empty list.");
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
function eig(matrix, maxIterations = 1e3, tolerance = 1e-10) {
  const numCols = matrix.length;
  const eigenvectors = Array.from({ length: numCols }, () => new Array(numCols).fill(0));
  const eigenvalues = new Array(numCols).fill(0);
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
function project(v, w) {
  return scalar_multiply(dot(v, w) / dot(w, w), w);
}
function principal_component_analysis(matrix, num_components) {
  const components = [];
  let current = matrix.map((row) => [...row]);
  for (let c = 0; c < num_components; c += 1) {
    const numRows = current.length;
    const numCols = current[0].length;
    const meanVector = Array.from(
      { length: numCols },
      (_, i) => current.reduce((total, row) => total + row[i], 0) / numRows
    );
    const demeaned = current.map((row) => row.map((value, i) => value - meanVector[i]));
    const covariance2 = covarianceMatrix(demeaned);
    const [eigenvalues, eigenvectors] = eig(covariance2);
    const best = argmax(eigenvalues);
    const principalComponent = eigenvectors.map((row) => row[best]);
    components.push(principalComponent);
    current = current.map((row) => row.map((value, i) => value - project(row, principalComponent)[i]));
  }
  return components;
}
function word_count(documents) {
  const collector = /* @__PURE__ */ new Map();
  for (const document of documents) {
    for (const word of tokenizeRef(document)) {
      if (!collector.has(word)) collector.set(word, []);
      collector.get(word).push(1);
    }
  }
  const result = [];
  collector.forEach((counts, word) => {
    result.push([word, counts.reduce((a, b) => a + b, 0)]);
  });
  return result;
}
function word_count_map(documents) {
  const out = {};
  for (const document of documents) {
    for (const word of tokenizeRef(document)) {
      out[word] = (out[word] || 0) + 1;
    }
  }
  return out;
}
function gradient_step(v, gradient, step_size) {
  return vector_add(v, scalar_multiply(step_size, gradient));
}
function feed_forward(neural_network, input_vector) {
  const outputs = [];
  let currentInput = input_vector;
  for (const layer of neural_network) {
    const inputWithBias = [...currentInput, 1];
    const output = layer.map((neuron2) => logistic(dot(neuron2, inputWithBias)));
    outputs.push(output);
    currentInput = output;
  }
  return outputs;
}
export {
  Counter,
  DefaultMap,
  NaiveBayesClassifier,
  RandomForest,
  USERS_INTERESTS,
  a_b_test_statistic,
  accuracy,
  analyzeClustering,
  backpropagation,
  bernoulli_trial,
  beta_pdf,
  betweenness_centrality_from_edges,
  binom_pdf,
  binomial,
  binomial_distribution,
  bottom_up_cluster,
  bucketize,
  buildDecisionTree,
  build_tree_id3,
  candidateAttributes,
  cities,
  classify,
  classifyMessage,
  classify_tree,
  closeness_centrality_from_edges,
  exampleUsage2 as clusteringExampleUsage,
  correlation,
  correlation_matrix,
  correlation_ref,
  cosine_similarity,
  covariance,
  createNetwork,
  data_entropy,
  data_range,
  de_mean,
  distance,
  dot,
  erf,
  estimated_parameters,
  exampleData,
  exampleMessages,
  examplePoints,
  exampleUsage,
  f1_score,
  feedForward,
  feed_forward,
  findOptimalK,
  findOptimalK2 as findOptimalKClustering,
  find_eigenvector,
  getNetworkInfo,
  get_column,
  get_row,
  get_spam_probability,
  gradient_step,
  interquartile_range,
  inverse_normal_cdf,
  is_diagonal,
  item_based_suggestions,
  kMeans,
  kMeansMultipleRuns,
  kmeans_lloyd,
  knnClassify,
  knnClassifyWithDistance,
  knnCrossValidate,
  kurtosis,
  least_squares_fit,
  linear_predict,
  logistic,
  logistic_log_gradient,
  logistic_log_gradient_i,
  logistic_log_likelihood,
  logistic_log_likelihood_i,
  logistic_prime,
  magnitude,
  majorityVote,
  make_histogram,
  make_matrix,
  make_user_interest_vector,
  matrix_add,
  matrix_operate,
  mean,
  median,
  mode,
  most_similar_interests_to,
  most_similar_users_to,
  multiple_predict,
  multiple_r_squared,
  multiple_regression_gradient,
  naiveBayesCrossValidate,
  naive_bayes_count_words,
  naive_bayes_word_probabilities,
  exampleUsage3 as neuralNetworksExampleUsage,
  neuron,
  normal_approximation_to_binomial,
  normal_cdf,
  normal_lower_bound,
  normal_pdf,
  normal_probability_above,
  normal_probability_below,
  normal_probability_between,
  normal_two_sided_bounds,
  normal_upper_bound,
  page_rank_from_edges,
  partition_entropy_by,
  perceptron,
  precision,
  predict,
  predictLanguageForCity,
  principal_component_analysis,
  printTree,
  quantile,
  r_squared,
  random_choice,
  random_kid,
  random_normal,
  range,
  rawMajorityVote,
  recall,
  relu,
  reluDerivative,
  scalar_add,
  scalar_multiply,
  score_logistic,
  shape,
  sigmoid,
  sigmoidDerivative,
  silhouetteScore,
  skewness,
  split_data,
  squared_distance,
  standard_deviation,
  stepFunction,
  sum_of_squares,
  summation,
  tanh,
  tanhDerivative,
  trainNaiveBayesClassifier,
  trainSimpleNetwork,
  train_test_split,
  treeAccuracy,
  two_sided_p_value,
  uniform_cdf,
  uniform_pdf,
  updateWeights,
  upper_p_value,
  user_based_suggestions,
  variance,
  vector_add,
  vector_mean,
  vector_subtract,
  vector_sum,
  weightedKnnClassify,
  word_count,
  word_count_map,
  xorExample
};
//# sourceMappingURL=ts-data-scratch.js.map
