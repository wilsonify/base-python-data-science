// Browser (WebAssembly) exports for the C++ execution-layer library.
// Thin wrappers around the pure library functions. No demo code here.
// Inputs and outputs use emscripten::val (plain JS arrays) so pages stay simple.

#include <emscripten/bind.h>
#include <emscripten/val.h>

#include <stdexcept>
#include <string>
#include <vector>

#include "c04_linear_algebra/linear_algebra.h"
#include "c05_statistics/stats.h"
#include "c12_k_nearest_neighbors/nearest_neighbors.h"

using emscripten::val;

namespace {

std::vector<double> toVec(const val& arr) {
    const unsigned n = arr["length"].as<unsigned>();
    std::vector<double> out;
    out.reserve(n);
    for (unsigned i = 0; i < n; ++i) {
        out.push_back(arr[i].as<double>());
    }
    return out;
}

std::vector<std::string> toStringVec(const val& arr) {
    const unsigned n = arr["length"].as<unsigned>();
    std::vector<std::string> out;
    out.reserve(n);
    for (unsigned i = 0; i < n; ++i) {
        out.push_back(arr[i].as<std::string>());
    }
    return out;
}

val fromVec(const std::vector<double>& v) {
    val out = val::array();
    for (size_t i = 0; i < v.size(); ++i) {
        out.set(i, v[i]);
    }
    return out;
}

val vectorAddJs(const val& v, const val& w) { return fromVec(vector_add(toVec(v), toVec(w))); }
val vectorSubtractJs(const val& v, const val& w) { return fromVec(vector_subtract(toVec(v), toVec(w))); }
double dotJs(const val& v, const val& w) { return dot(toVec(v), toVec(w)); }

double meanJs(const val& x) { return mean(toVec(x)); }
double medianJs(const val& x) { return median(toVec(x)); }
double quantileJs(const val& x, double p) { return quantile(toVec(x), p); }
val modeJs(const val& x) { return fromVec(mode(toVec(x))); }

// JS passes points as a flat array (dims numbers per point) and one label per point.
std::string knnClassifyFlat(int k, const val& flatPointsVal, const val& labelsVal, const val& newPointVal) {
    const std::vector<double> flatPoints = toVec(flatPointsVal);
    const std::vector<std::string> labels = toStringVec(labelsVal);
    const std::vector<double> newPoint = toVec(newPointVal);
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
    function("vector_add", &vectorAddJs);
    function("vector_subtract", &vectorSubtractJs);
    function("dot", &dotJs);

    function("mean", &meanJs);
    function("median", &medianJs);
    function("quantile", &quantileJs);
    function("mode", &modeJs);

    function("knn_classify", &knnClassifyFlat);
}
