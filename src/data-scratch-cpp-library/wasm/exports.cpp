// Browser (WebAssembly) exports for the C++ execution-layer library.
// Thin wrappers around the pure library functions. No demo code here.

#include <emscripten/bind.h>
#include <emscripten/val.h>

#include <stdexcept>
#include <string>
#include <vector>

#include "c04_linear_algebra/linear_algebra.h"
#include "c05_statistics/stats.h"
#include "c12_k_nearest_neighbors/nearest_neighbors.h"

using namespace emscripten;

namespace {

// JS passes points as a flat array (dims numbers per point) and one label per point.
std::string knnClassifyFlat(int k,
                            const std::vector<double>& flatPoints,
                            const std::vector<std::string>& labels,
                            const std::vector<double>& newPoint) {
    if (labels.empty()) {
        throw std::invalid_argument("knn_classify: no labeled points");
    }
    if (flatPoints.size() % labels.size() != 0) {
        throw std::invalid_argument("knn_classify: points and labels do not match");
    }
    const size_t dims = flatPoints.size() / labels.size();
    std::vector<LabeledPoint<std::string>> points;
    points.reserve(labels.size());
    for (size_t i = 0; i < labels.size(); ++i) {
        std::vector<double> point(flatPoints.begin() + static_cast<long>(i * dims),
                                  flatPoints.begin() + static_cast<long>((i + 1) * dims));
        points.push_back(LabeledPoint<std::string>{point, labels[i]});
    }
    return knnClassify<std::string>(k, points, newPoint);
}

}  // namespace

EMSCRIPTEN_BINDINGS(dscpp) {
    register_vector<double>("Vector");
    register_vector<std::string>("StringVector");

    function("vector_add", &vector_add);
    function("vector_subtract", &vector_subtract);
    function("dot", &dot);

    function("mean", &mean);
    function("median", &median);
    function("quantile", &quantile);
    function("mode", &mode);

    function("knn_classify", &knnClassifyFlat);
}
