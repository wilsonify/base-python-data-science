// Shared contract tests (contracts/v1) for the C++ port.
//
// Loads contracts/v1/vectors/*.json and contracts/v1/properties/vector_add.json
// and checks the C++ functions against them.
//
// The contract files are located in this order:
//   1. $DSCPP_CONTRACTS_DIR (if set; points to contracts/v1)
//   2. DSCPP_CONTRACTS_DEFAULT (compile-time path, if it exists)
//   3. Walk up from the current working directory looking for contracts/v1
//
// Per-algorithm tolerances mirror contracts/v1/tolerances.json.
// If tolerances.json changes, update kTolerances below.

#include <gtest/gtest.h>

#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <map>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

#include "../dscpp/c04_linear_algebra/linear_algebra.h"
#include "../dscpp/c05_statistics/stats.h"
#include "../dscpp/c12_k_nearest_neighbors/nearest_neighbors.h"

namespace {

// ---------- Minimal JSON parser (enough for the contract files) ----------

struct Json {
    enum class Type { Null, Bool, Number, String, Array, Object } type = Type::Null;
    bool boolean = false;
    double number = 0.0;
    std::string str;
    std::vector<Json> arr;
    std::map<std::string, Json> obj;

    const Json& at(const std::string& key) const {
        auto it = obj.find(key);
        if (it == obj.end()) {
            throw std::runtime_error("JSON key not found: " + key);
        }
        return it->second;
    }
    bool has(const std::string& key) const { return obj.find(key) != obj.end(); }
};

class JsonParser {
public:
    explicit JsonParser(const std::string& text) : s_(text) {}

    Json parse() {
        Json v = parse_value();
        skip_ws();
        if (pos_ != s_.size()) {
            throw std::runtime_error("Trailing data in JSON");
        }
        return v;
    }

private:
    const std::string& s_;
    size_t pos_ = 0;

    void skip_ws() {
        while (pos_ < s_.size() && (s_[pos_] == ' ' || s_[pos_] == '\n' || s_[pos_] == '\r' || s_[pos_] == '\t')) {
            ++pos_;
        }
    }

    char peek() {
        skip_ws();
        if (pos_ >= s_.size()) {
            throw std::runtime_error("Unexpected end of JSON");
        }
        return s_[pos_];
    }

    char get() {
        if (pos_ >= s_.size()) {
            throw std::runtime_error("Unexpected end of JSON");
        }
        return s_[pos_++];
    }

    void expect(char c) {
        if (get() != c) {
            throw std::runtime_error(std::string("Expected '") + c + "' in JSON");
        }
    }

    Json parse_value() {
        char c = peek();
        if (c == '{') return parse_object();
        if (c == '[') return parse_array();
        if (c == '"') {
            Json j;
            j.type = Json::Type::String;
            j.str = parse_string();
            return j;
        }
        if (c == 't' || c == 'f') return parse_bool();
        if (c == 'n') {
            if (s_.compare(pos_, 4, "null") != 0) throw std::runtime_error("Bad JSON literal");
            pos_ += 4;
            return Json{};
        }
        return parse_number();
    }

    Json parse_object() {
        Json j;
        j.type = Json::Type::Object;
        expect('{');
        if (peek() == '}') {
            get();
            return j;
        }
        while (true) {
            skip_ws();
            std::string key = parse_string();
            expect(':');
            j.obj[key] = parse_value();
            skip_ws();
            char c = get();
            if (c == '}') break;
            if (c != ',') throw std::runtime_error("Expected ',' or '}' in object");
        }
        return j;
    }

    Json parse_array() {
        Json j;
        j.type = Json::Type::Array;
        expect('[');
        if (peek() == ']') {
            get();
            return j;
        }
        while (true) {
            j.arr.push_back(parse_value());
            skip_ws();
            char c = get();
            if (c == ']') break;
            if (c != ',') throw std::runtime_error("Expected ',' or ']' in array");
        }
        return j;
    }

    Json parse_bool() {
        Json j;
        j.type = Json::Type::Bool;
        if (s_.compare(pos_, 4, "true") == 0) {
            pos_ += 4;
            j.boolean = true;
        } else if (s_.compare(pos_, 5, "false") == 0) {
            pos_ += 5;
            j.boolean = false;
        } else {
            throw std::runtime_error("Bad JSON boolean");
        }
        return j;
    }

    Json parse_number() {
        size_t start = pos_;
        if (s_[pos_] == '-') ++pos_;
        while (pos_ < s_.size() && (std::isdigit(static_cast<unsigned char>(s_[pos_])) || s_[pos_] == '.' ||
                                    s_[pos_] == 'e' || s_[pos_] == 'E' || s_[pos_] == '+' || s_[pos_] == '-')) {
            if ((s_[pos_] == '+' || s_[pos_] == '-') && pos_ != start && s_[pos_ - 1] != 'e' && s_[pos_ - 1] != 'E') {
                break;
            }
            ++pos_;
        }
        Json j;
        j.type = Json::Type::Number;
        j.number = std::stod(s_.substr(start, pos_ - start));
        return j;
    }

    std::string parse_string() {
        expect('"');
        std::string out;
        while (true) {
            char c = get();
            if (c == '"') break;
            if (c == '\\') {
                char e = get();
                switch (e) {
                    case 'n': out += '\n'; break;
                    case 't': out += '\t'; break;
                    case 'r': out += '\r'; break;
                    case 'b': out += '\b'; break;
                    case 'f': out += '\f'; break;
                    case '"': out += '"'; break;
                    case '\\': out += '\\'; break;
                    case '/': out += '/'; break;
                    case 'u': {
                        // Only basic ASCII escapes are needed by the contract files.
                        unsigned code = 0;
                        for (int i = 0; i < 4; ++i) {
                            char h = get();
                            code <<= 4;
                            if (h >= '0' && h <= '9') code |= static_cast<unsigned>(h - '0');
                            else if (h >= 'a' && h <= 'f') code |= static_cast<unsigned>(h - 'a' + 10);
                            else if (h >= 'A' && h <= 'F') code |= static_cast<unsigned>(h - 'A' + 10);
                            else throw std::runtime_error("Bad \\u escape in JSON");
                        }
                        if (code < 0x80) {
                            out += static_cast<char>(code);
                        } else {
                            throw std::runtime_error("Non-ASCII \\u escape not supported");
                        }
                        break;
                    }
                    default: throw std::runtime_error("Bad escape in JSON string");
                }
            } else {
                out += c;
            }
        }
        return out;
    }
};

// ---------- Helpers ----------

struct Tolerance {
    double abs_tol;
    double rel_tol;
};

const std::map<std::string, Tolerance>& tolerances() {
    static const std::map<std::string, Tolerance> kTolerances = {
        // Mirrors contracts/v1/tolerances.json
        {"vector_add", {1e-12, 1e-12}},
        {"vector_subtract", {1e-12, 1e-12}},
        {"dot", {1e-12, 1e-12}},
        {"mean", {1e-12, 1e-12}},
        {"median", {1e-12, 1e-12}},
        {"quantile", {1e-12, 1e-12}},
        {"mode", {0.0, 0.0}},
        {"knn_classify", {0.0, 0.0}},
    };
    return kTolerances;
}

Tolerance tolerance_for(const std::string& algorithm) {
    auto it = tolerances().find(algorithm);
    if (it == tolerances().end()) {
        throw std::runtime_error("No tolerance in the C++ contract test for algorithm: " + algorithm);
    }
    return it->second;
}

bool approx_equal(double got, double expected, Tolerance tol) {
    if (got == expected) return true;
    if (std::isnan(got) || std::isnan(expected)) return false;
    double allowed = std::max(tol.abs_tol, tol.rel_tol * std::abs(expected));
    return std::abs(got - expected) <= allowed;
}

std::string read_file(const std::string& path) {
    std::ifstream in(path, std::ios::binary);
    if (!in) {
        throw std::runtime_error("Cannot open contract file: " + path);
    }
    std::ostringstream ss;
    ss << in.rdbuf();
    return ss.str();
}

bool is_dir_with_contracts(const std::string& dir) {
    std::ifstream in(dir + "/contracts/v1/tolerances.json");
    return static_cast<bool>(in);
}

std::string contracts_v1_dir() {
    if (const char* env = std::getenv("DSCPP_CONTRACTS_DIR")) {
        if (env[0] != '\0') return std::string(env);
    }
#ifdef DSCPP_CONTRACTS_DEFAULT
    if (is_dir_with_contracts(DSCPP_CONTRACTS_DEFAULT)) {
        return std::string(DSCPP_CONTRACTS_DEFAULT) + "/contracts/v1";
    }
#endif
    // Walk up from the current working directory.
    std::string cur = ".";
    for (int i = 0; i < 6; ++i) {
        if (is_dir_with_contracts(cur)) {
            return cur + "/contracts/v1";
        }
        cur += "/..";
    }
    throw std::runtime_error(
        "Cannot find contracts/v1. Set DSCPP_CONTRACTS_DIR to the contracts/v1 folder "
        "or run from inside the repository.");
}

std::vector<double> numbers(const Json& j) {
    std::vector<double> out;
    for (const auto& v : j.arr) {
        if (v.type != Json::Type::Number) throw std::runtime_error("Expected number in JSON array");
        out.push_back(v.number);
    }
    return out;
}

std::string to_lower(std::string s) {
    for (char& c : s) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
    return s;
}

// ---------- Algorithm bindings ----------

struct CallResult {
    enum class Kind { Number, NumberList, String } kind = Kind::Number;
    double number = 0.0;
    std::vector<double> list;
    std::string str;
};

// Calls the C++ function for a contract case. Throws on error cases.
CallResult call_function(const std::string& function, const Json& input) {
    CallResult r;
    if (function == "vector_add") {
        r.kind = CallResult::Kind::NumberList;
        r.list = vector_add(numbers(input.at("v")), numbers(input.at("w")));
    } else if (function == "vector_subtract") {
        r.kind = CallResult::Kind::NumberList;
        r.list = vector_subtract(numbers(input.at("v")), numbers(input.at("w")));
    } else if (function == "dot") {
        r.kind = CallResult::Kind::Number;
        r.number = dot(numbers(input.at("v")), numbers(input.at("w")));
    } else if (function == "mean") {
        r.kind = CallResult::Kind::Number;
        r.number = mean(numbers(input.at("xs")));
    } else if (function == "median") {
        r.kind = CallResult::Kind::Number;
        r.number = median(numbers(input.at("v")));
    } else if (function == "quantile") {
        r.kind = CallResult::Kind::Number;
        r.number = quantile(numbers(input.at("x")), input.at("p").number);
    } else if (function == "mode") {
        r.kind = CallResult::Kind::NumberList;
        r.list = mode(numbers(input.at("x")));
    } else if (function == "knn_classify") {
        r.kind = CallResult::Kind::String;
        int k = static_cast<int>(input.at("k").number);
        std::vector<LabeledPoint<std::string>> points;
        for (const auto& entry : input.at("labeled_points").arr) {
            if (entry.arr.size() != 2) throw std::runtime_error("Bad labeled_points entry");
            LabeledPoint<std::string> lp;
            lp.point = numbers(entry.arr[0]);
            lp.label = entry.arr[1].str;
            points.push_back(lp);
        }
        r.str = knnClassify(k, points, numbers(input.at("new_point")));
    } else {
        throw std::runtime_error("Unsupported function in contract test: " + function);
    }
    return r;
}

bool matches(const std::string& function, const CallResult& got, const Json& expected, Tolerance tol) {
    if (expected.type == Json::Type::Number) {
        return got.kind == CallResult::Kind::Number && approx_equal(got.number, expected.number, tol);
    }
    if (expected.type == Json::Type::String) {
        return got.kind == CallResult::Kind::String && got.str == expected.str;
    }
    if (expected.type == Json::Type::Array) {
        if (got.kind != CallResult::Kind::NumberList || got.list.size() != expected.arr.size()) return false;
        for (size_t i = 0; i < expected.arr.size(); ++i) {
            if (!approx_equal(got.list[i], expected.arr[i].number, tol)) return false;
        }
        return true;
    }
    (void)function;
    return false;
}

std::string describe(const CallResult& r) {
    std::ostringstream ss;
    if (r.kind == CallResult::Kind::Number) {
        ss << r.number;
    } else if (r.kind == CallResult::Kind::String) {
        ss << '"' << r.str << '"';
    } else {
        ss << '[';
        for (size_t i = 0; i < r.list.size(); ++i) {
            if (i) ss << ", ";
            ss << r.list[i];
        }
        ss << ']';
    }
    return ss.str();
}

const std::vector<std::string> kAlgorithms = {
    "vector_add", "vector_subtract", "dot", "mean", "median", "quantile", "mode", "knn_classify",
};

}  // namespace

TEST(Contracts, VectorCases) {
    std::string base;
    ASSERT_NO_THROW(base = contracts_v1_dir());

    for (const std::string& algorithm : kAlgorithms) {
        const std::string path = base + "/vectors/" + algorithm + ".json";
        Json spec;
        ASSERT_NO_THROW(spec = JsonParser(read_file(path)).parse()) << "file: " << path;
        const std::string function = spec.at("function").str;
        const Tolerance tol = tolerance_for(algorithm);
        ASSERT_FALSE(spec.at("cases").arr.empty()) << algorithm;

        for (const Json& c : spec.at("cases").arr) {
            const std::string name = c.at("name").str;
            const Json& input = c.at("input");
            if (c.has("error")) {
                bool threw = false;
                try {
                    (void)call_function(function, input);
                } catch (const std::exception&) {
                    threw = true;
                }
                EXPECT_TRUE(threw) << algorithm << "." << name << ": expected an error (" << c.at("error").str << ")";
            } else if (c.has("expected")) {
                CallResult got;
                bool threw = false;
                std::string message;
                try {
                    got = call_function(function, input);
                } catch (const std::exception& e) {
                    threw = true;
                    message = e.what();
                }
                ASSERT_FALSE(threw) << algorithm << "." << name << ": unexpected error: " << message;
                EXPECT_TRUE(matches(function, got, c.at("expected"), tol))
                    << algorithm << "." << name << ": got " << describe(got);
            } else {
                ADD_FAILURE() << algorithm << "." << name << ": case has neither expected nor error";
            }
        }
    }
}

TEST(Contracts, VectorAddCommutative) {
    std::string base;
    ASSERT_NO_THROW(base = contracts_v1_dir());
    const std::string path = base + "/properties/vector_add.json";
    Json spec;
    ASSERT_NO_THROW(spec = JsonParser(read_file(path)).parse()) << "file: " << path;
    EXPECT_EQ(spec.at("invariant").str, "commutative");
    const Tolerance tol = tolerance_for("vector_add");

    for (const Json& c : spec.at("cases").arr) {
        ASSERT_EQ(c.arr.size(), 2u);
        std::vector<double> a = numbers(c.arr[0]);
        std::vector<double> b = numbers(c.arr[1]);
        std::vector<double> ab = vector_add(a, b);
        std::vector<double> ba = vector_add(b, a);
        ASSERT_EQ(ab.size(), ba.size());
        for (size_t i = 0; i < ab.size(); ++i) {
            EXPECT_TRUE(approx_equal(ab[i], ba[i], tol));
        }
    }
}
