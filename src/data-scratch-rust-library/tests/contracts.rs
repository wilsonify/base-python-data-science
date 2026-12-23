//! Shared contract tests (contracts/v1) for the Rust crate.

use std::path::PathBuf;

use data_scratch_rust_library as lib;
use serde_json::Value;

fn contracts_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../contracts/v1")
}

fn load_json(path: PathBuf) -> Value {
    let text = std::fs::read_to_string(&path)
        .unwrap_or_else(|e| panic!("cannot read {}: {e}", path.display()));
    serde_json::from_str(&text).unwrap_or_else(|e| panic!("bad JSON in {}: {e}", path.display()))
}

fn f64s(v: &Value) -> Vec<f64> {
    v.as_array()
        .expect("expected array")
        .iter()
        .map(|x| x.as_f64().expect("expected number"))
        .collect()
}

/// Result of an algorithm call, in a form the vectors can compare.
enum Outcome {
    Number(f64),
    List(Vec<f64>),
    Text(String),
    Error,
}

fn approx_eq(got: f64, expected: f64) -> bool {
    (got - expected).abs() <= 1e-12_f64.max(1e-12 * expected.abs())
}

fn matches(outcome: &Outcome, expected: &Value) -> bool {
    match outcome {
        Outcome::Number(n) => expected
            .as_f64()
            .map(|e| approx_eq(*n, e))
            .unwrap_or(false),
        Outcome::List(list) => expected.as_array().map_or(false, |arr| {
            arr.len() == list.len()
                && arr
                    .iter()
                    .zip(list.iter())
                    .all(|(e, g)| e.as_f64().map_or(false, |e| approx_eq(*g, e)))
        }),
        Outcome::Text(s) => expected.as_str().map_or(false, |e| s == e),
        Outcome::Error => false,
    }
}

fn call(algorithm: &str, input: &Value) -> Outcome {
    let as_result = |r: Result<f64, String>| match r {
        Ok(n) => Outcome::Number(n),
        Err(_) => Outcome::Error,
    };
    match algorithm {
        "vector_add" => match lib::vector_add(&f64s(&input["v"]), &f64s(&input["w"])) {
            Ok(v) => Outcome::List(v),
            Err(_) => Outcome::Error,
        },
        "vector_subtract" => match lib::vector_subtract(&f64s(&input["v"]), &f64s(&input["w"])) {
            Ok(v) => Outcome::List(v),
            Err(_) => Outcome::Error,
        },
        "dot" => as_result(lib::dot(&f64s(&input["v"]), &f64s(&input["w"]))),
        "mean" => as_result(lib::mean(&f64s(&input["xs"]))),
        "median" => as_result(lib::median(&f64s(&input["v"]))),
        "quantile" => as_result(lib::quantile(
            &f64s(&input["x"]),
            input["p"].as_f64().expect("p"),
        )),
        "mode" => match lib::mode(&f64s(&input["x"])) {
            Ok(v) => Outcome::List(v),
            Err(_) => Outcome::Error,
        },
        "knn_classify" => {
            let points: Vec<(Vec<f64>, String)> = input["labeled_points"]
                .as_array()
                .expect("labeled_points")
                .iter()
                .map(|pair| {
                    let arr = pair.as_array().expect("pair");
                    (
                        f64s(&arr[0]),
                        arr[1].as_str().expect("label").to_string(),
                    )
                })
                .collect();
            let k = input["k"].as_u64().expect("k") as usize;
            match lib::knn_classify(k, &points, &f64s(&input["new_point"])) {
                Ok(label) => Outcome::Text(label),
                Err(_) => Outcome::Error,
            }
        }
        other => panic!("no Rust implementation for algorithm {other}"),
    }
}

#[test]
fn contract_vectors_pass() {
    let algorithms = [
        "vector_add",
        "vector_subtract",
        "dot",
        "mean",
        "median",
        "quantile",
        "mode",
        "knn_classify",
    ];
    let mut failures: Vec<String> = Vec::new();
    for algorithm in algorithms {
        let spec = load_json(contracts_dir().join("vectors").join(format!("{algorithm}.json")));
        for case in spec["cases"].as_array().expect("cases") {
            let name = case["name"].as_str().unwrap_or("?");
            let outcome = call(algorithm, &case["input"]);
            let ok = if case.get("error").is_some() {
                matches!(outcome, Outcome::Error)
            } else {
                matches(&outcome, &case["expected"])
            };
            if !ok {
                failures.push(format!("{algorithm}::{name}"));
            }
        }
    }
    assert!(failures.is_empty(), "contract failures: {failures:?}");
}

#[test]
fn property_vector_add_commutative() {
    let spec = load_json(contracts_dir().join("properties").join("vector_add.json"));
    assert_eq!(spec["invariant"], "commutative");
    for case in spec["cases"].as_array().expect("cases") {
        let a = f64s(&case[0]);
        let b = f64s(&case[1]);
        let ab = lib::vector_add(&a, &b).expect("vector_add(a, b)");
        let ba = lib::vector_add(&b, &a).expect("vector_add(b, a)");
        assert_eq!(ab.len(), ba.len());
        for (x, y) in ab.iter().zip(ba.iter()) {
            assert!(approx_eq(*x, *y), "{x} != {y}");
        }
    }
}
