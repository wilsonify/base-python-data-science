//! Browser (WebAssembly) exports.
//!
//! These wrappers are thin. They call the pure functions in the crate root.
//! They are compiled only for `wasm32` targets, so native `cargo test` stays
//! free of wasm-bindgen glue.

#[cfg(target_arch = "wasm32")]
mod exports {
    use wasm_bindgen::prelude::*;

    use crate as lib;

    #[wasm_bindgen]
    pub fn vector_add(v: Vec<f64>, w: Vec<f64>) -> Result<Vec<f64>, JsValue> {
        lib::vector_add(&v, &w).map_err(|e| JsValue::from_str(&e))
    }

    #[wasm_bindgen]
    pub fn vector_subtract(v: Vec<f64>, w: Vec<f64>) -> Result<Vec<f64>, JsValue> {
        lib::vector_subtract(&v, &w).map_err(|e| JsValue::from_str(&e))
    }

    #[wasm_bindgen]
    pub fn dot(v: Vec<f64>, w: Vec<f64>) -> Result<f64, JsValue> {
        lib::dot(&v, &w).map_err(|e| JsValue::from_str(&e))
    }

    #[wasm_bindgen]
    pub fn mean(xs: Vec<f64>) -> Result<f64, JsValue> {
        lib::mean(&xs).map_err(|e| JsValue::from_str(&e))
    }

    #[wasm_bindgen]
    pub fn median(v: Vec<f64>) -> Result<f64, JsValue> {
        lib::median(&v).map_err(|e| JsValue::from_str(&e))
    }

    #[wasm_bindgen]
    pub fn quantile(x: Vec<f64>, p: f64) -> Result<f64, JsValue> {
        lib::quantile(&x, p).map_err(|e| JsValue::from_str(&e))
    }

    #[wasm_bindgen]
    pub fn mode(x: Vec<f64>) -> Result<Vec<f64>, JsValue> {
        lib::mode(&x).map_err(|e| JsValue::from_str(&e))
    }

    /// Points come from JS as flat arrays: `points` is a flat list of
    /// coordinates (`dims` numbers per point) and `labels` has one label per point.
    #[wasm_bindgen]
    pub fn knn_classify(
        k: usize,
        points: Vec<f64>,
        labels: Vec<String>,
        new_point: Vec<f64>,
    ) -> Result<String, JsValue> {
        if labels.is_empty() || points.len() % labels.len() != 0 {
            return Err(JsValue::from_str("knn_classify: invalid points or labels"));
        }
        let dims = points.len() / labels.len();
        let labeled: Vec<(Vec<f64>, String)> = points
            .chunks(dims.max(1))
            .zip(labels.into_iter())
            .map(|(chunk, label)| (chunk.to_vec(), label))
            .collect();
        lib::knn_classify(k, &labeled, &new_point).map_err(|e| JsValue::from_str(&e))
    }
}
