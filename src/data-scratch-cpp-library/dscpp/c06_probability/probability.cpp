// Probability Implementation - C++ Data Science Library
// Port from TypeScript implementation

#include "probability.h"
#include <cmath>
#include <algorithm>
#include <random>
#include <chrono>

// Random number generator
static std::random_device rd;
static std::mt19937 gen(rd());

#include <stdexcept>

// Error function and normal distribution.
// Note: the library no longer defines its own global erf(). That definition
// recursed through std::erf (libstdc++ imports ::erf into namespace std).
// math.erf from the C++ standard library is used instead (double erf(double)).

double uniform_pdf(double x, double a, double b) {
    return (a <= x && x < b) ? 1.0 / (b - a) : 0.0;
}

double uniform_cdf(double x, double a, double b) {
    /* returns the probability that a uniform random variable is less than x */
    if (x < a) {
        return 0.0;
    }
    if (a < x && x < b) {
        return (x - a) / (b - a);
    }
    if (b <= x) {
        return 1.0;
    }
    return 0.0; // Should not reach here
}

double normal_pdf(double x, double mu, double sigma) {
    if (sigma == 0.0) {
        throw std::invalid_argument("normal_pdf: sigma must not be zero");
    }
    double sqrt_two_pi = std::sqrt(2.0 * M_PI);
    return std::exp(-std::pow(x - mu, 2.0) / 2.0 / std::pow(sigma, 2.0)) / (sqrt_two_pi * sigma);
}

double normal_cdf(double x, double mu, double sigma) {
    if (sigma == 0.0) {
        throw std::invalid_argument("normal_cdf: sigma must not be zero");
    }
    return (1.0 + std::erf((x - mu) / std::sqrt(2.0) / sigma)) / 2.0;
}

double inverse_normal_cdf(double p, double mu, double sigma, double tolerance) {
    /* find approximate inverse using binary search */
    // if not standard, compute standard and rescale (same as the Python reference)
    if (mu != 0.0 || sigma != 1.0) {
        return mu + sigma * inverse_normal_cdf(p, 0.0, 1.0, tolerance);
    }
    double low_z = -10.0;
    double hi_z = 10.0;
    double mid_z = (low_z + hi_z) / 2.0;

    while (hi_z - low_z > tolerance) {
        mid_z = (low_z + hi_z) / 2.0;
        double mid_p = normal_cdf(mid_z);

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

// Random functions
std::string random_choice(const std::vector<std::string>& choices) {
    if (choices.empty()) {
        return "";
    }
    std::uniform_int_distribution dis(0, static_cast<int>(choices.size()) - 1);
    return choices[dis(gen)];
}

std::string random_kid() {
    static const std::vector<std::string> choices = {"boy", "girl"};
    return random_choice(choices);
}

double random_normal() {
    // returns a random draw from a standard normal distribution
    std::uniform_real_distribution dis(0.0, 1.0);
    return inverse_normal_cdf(dis(gen));
}

// Probability distributions
int bernoulli_trial(double p) {
    std::uniform_real_distribution dis(0.0, 1.0);
    return (dis(gen) < p) ? 1 : 0;
}

int binomial(double p, int n) {
    int result = 0;
    for (int i = 0; i < n; ++i) {
        result += bernoulli_trial(p);
    }
    return result;
}
