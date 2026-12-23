// Browser-safe entry point for the TypeScript execution-layer bundle.
// It excludes Node-only modules (deep_learning/io uses node:fs).
// The bundle is built with `npm run build:web`.

export * from './linear_algebra';
export * from './stats';
export * from './probability';
export * from './machine_learning';
export * from './knn';
export * from './naive_bayes';
export {
    buildDecisionTree,
    classify,
    printTree,
    treeAccuracy,
    RandomForest,
    exampleData,
    candidateAttributes,
    type DataPoint,
    type TreeNode
} from './decision_trees';
export {
    kMeans,
    kMeansMultipleRuns,
    findOptimalK as findOptimalKClustering,
    silhouetteScore,
    analyzeClustering,
    examplePoints,
    exampleUsage as clusteringExampleUsage,
    type Point,
    type Cluster,
    type KMeansResult
} from './clustering';
export {
    sigmoid,
    sigmoidDerivative,
    stepFunction,
    tanh,
    tanhDerivative,
    relu,
    reluDerivative,
    perceptron,
    neuron,
    feedForward,
    backpropagation,
    updateWeights,
    trainSimpleNetwork,
    predict,
    xorExample,
    createNetwork,
    getNetworkInfo,
    exampleUsage as neuralNetworksExampleUsage,
    type Layer,
    type NeuralNetwork,
    type TrainingData
} from './neural_networks';
export * from './type-helpers';
export * from './defaultmap';
export * from './extensions';
