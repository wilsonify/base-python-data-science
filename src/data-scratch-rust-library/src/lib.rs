//! Rust execution-layer port of the Data Science from Scratch reference (`dsl`).
//!
//! Pure algorithms only. No server, no browser code. The crate builds natively
//! and to WebAssembly (`cdylib` + `rlib`, see `wasm` module for the JS exports).
//!
//! Behaviour follows the Python reference in `src/data-scratch-library`. Shared
//! contract tests live in `contracts/v1/`.

use std::cmp::Ordering;

pub mod wasm;

/// Error when two vectors have different lengths.
fn same_length(v: &[f64], w: &[f64], name: &str) -> Result<(), String> {
    if v.len() != w.len() {
        return Err(format!("{name}: vectors must be the same length"));
    }
    Ok(())
}

/// Add two vectors component-wise.
pub fn vector_add(v: &[f64], w: &[f64]) -> Result<Vec<f64>, String> {
    same_length(v, w, "vector_add")?;
    Ok(v.iter().zip(w.iter()).map(|(a, b)| a + b).collect())
}

/// Subtract two vectors component-wise.
pub fn vector_subtract(v: &[f64], w: &[f64]) -> Result<Vec<f64>, String> {
    same_length(v, w, "vector_subtract")?;
    Ok(v.iter().zip(w.iter()).map(|(a, b)| a - b).collect())
}

/// Dot product of two vectors.
pub fn dot(v: &[f64], w: &[f64]) -> Result<f64, String> {
    same_length(v, w, "dot")?;
    Ok(v.iter().zip(w.iter()).map(|(a, b)| a * b).sum())
}

/// Arithmetic mean. Errors on an empty slice.
pub fn mean(xs: &[f64]) -> Result<f64, String> {
    if xs.is_empty() {
        return Err("mean: xs must not be empty".to_string());
    }
    Ok(xs.iter().sum::<f64>() / xs.len() as f64)
}

fn sorted(x: &[f64]) -> Vec<f64> {
    let mut out = x.to_vec();
    out.sort_by(|a, b| a.partial_cmp(b).unwrap_or(Ordering::Equal));
    out
}

/// Median. Errors on an empty slice.
pub fn median(v: &[f64]) -> Result<f64, String> {
    if v.is_empty() {
        return Err("median: cannot compute median of an empty list".to_string());
    }
    let s = sorted(v);
    let n = s.len();
    let mid = n / 2;
    if n % 2 == 1 {
        Ok(s[mid])
    } else {
        Ok((s[mid - 1] + s[mid]) / 2.0)
    }
}

/// p-th percentile, `0 <= p <= 1`. Same index rule as the Python reference.
pub fn quantile(x: &[f64], p: f64) -> Result<f64, String> {
    if x.is_empty() {
        return Err("quantile: x must not be empty".to_string());
    }
    if p.is_nan() || !(0.0..=1.0).contains(&p) {
        return Err("quantile: p must be in [0, 1]".to_string());
    }
    let s = sorted(x);
    let idx = ((p * x.len() as f64).floor() as usize).min(x.len() - 1);
    Ok(s[idx])
}

/// Most common values, in first-seen input order. Errors on an empty slice.
pub fn mode(x: &[f64]) -> Result<Vec<f64>, String> {
    if x.is_empty() {
        return Err("mode: x must not be empty".to_string());
    }
    let mut counts: Vec<(f64, usize)> = Vec::new();
    for value in x {
        match counts.iter_mut().find(|(v, _)| v == value) {
            Some((_, c)) => *c += 1,
            None => counts.push((*value, 1)),
        }
    }
    let max_count = counts.iter().map(|(_, c)| *c).max().unwrap_or(0);
    Ok(counts
        .into_iter()
        .filter(|(_, c)| *c == max_count)
        .map(|(v, _)| v)
        .collect())
}

/// Euclidean distance between two points.
pub fn distance(v: &[f64], w: &[f64]) -> Result<f64, String> {
    same_length(v, w, "distance")?;
    let sum: f64 = v.iter().zip(w.iter()).map(|(a, b)| (a - b) * (a - b)).sum();
    Ok(sum.sqrt())
}

/// Majority vote over labels ordered nearest to farthest. On a tie, drop the
/// farthest label and repeat (same as the Python `majority_vote`).
pub fn majority_vote(labels: &[String]) -> Result<String, String> {
    if labels.is_empty() {
        return Err("majority_vote: labels must not be empty".to_string());
    }
    let mut counts: Vec<(&str, usize)> = Vec::new();
    for label in labels {
        match counts.iter_mut().find(|(l, _)| *l == label.as_str()) {
            Some((_, c)) => *c += 1,
            None => counts.push((label.as_str(), 1)),
        }
    }
    let max_count = counts.iter().map(|(_, c)| *c).max().unwrap_or(0);
    let winners: Vec<&str> = counts
        .iter()
        .filter(|(_, c)| *c == max_count)
        .map(|(l, _)| *l)
        .collect();
    if winners.len() == 1 {
        Ok(winners[0].to_string())
    } else {
        majority_vote(&labels[..labels.len() - 1])
    }
}

/// k-Nearest Neighbors classification.
pub fn knn_classify(
    k: usize,
    labeled_points: &[(Vec<f64>, String)],
    new_point: &[f64],
) -> Result<String, String> {
    if labeled_points.is_empty() {
        return Err("knn_classify: labeled_points must not be empty".to_string());
    }
    if k == 0 || k > labeled_points.len() {
        return Err(format!(
            "knn_classify: k must be in 1..={}",
            labeled_points.len()
        ));
    }
    // Pair each point with its distance, then stable-sort by distance.
    let mut by_distance: Vec<(f64, &String)> = Vec::with_capacity(labeled_points.len());
    for (point, label) in labeled_points {
        by_distance.push((distance(point, new_point)?, label));
    }
    by_distance.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(Ordering::Equal));
    let labels: Vec<String> = by_distance
        .iter()
        .take(k)
        .map(|(_, label)| (*label).clone())
        .collect();
    majority_vote(&labels)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn vector_add_ok() {
        assert_eq!(vector_add(&[1.0, 2.0], &[3.0, 4.0]).unwrap(), vec![4.0, 6.0]);
    }

    #[test]
    fn vector_length_mismatch_errors() {
        assert!(vector_add(&[1.0], &[1.0, 2.0]).is_err());
        assert!(vector_subtract(&[1.0, 2.0], &[1.0]).is_err());
        assert!(dot(&[1.0, 2.0], &[1.0, 2.0, 3.0]).is_err());
    }

    #[test]
    fn empty_inputs_error() {
        assert!(mean(&[]).is_err());
        assert!(median(&[]).is_err());
        assert!(quantile(&[], 0.5).is_err());
        assert!(mode(&[]).is_err());
    }

    #[test]
    fn quantile_bounds() {
        let x = [1.0, 2.0, 3.0, 4.0, 5.0];
        assert_eq!(quantile(&x, 0.0).unwrap(), 1.0);
        assert_eq!(quantile(&x, 1.0).unwrap(), 5.0);
        assert!(quantile(&x, -0.1).is_err());
        assert!(quantile(&x, 1.1).is_err());
        assert!(quantile(&x, f64::NAN).is_err());
    }

    #[test]
    fn mode_first_seen_order() {
        assert_eq!(mode(&[2.0, 2.0, 1.0, 1.0, 3.0]).unwrap(), vec![2.0, 1.0]);
    }

    #[test]
    fn knn_errors() {
        let points = vec![(vec![0.0, 0.0], "A".to_string())];
        assert!(knn_classify(0, &points, &[1.0, 1.0]).is_err());
        assert!(knn_classify(2, &points, &[1.0, 1.0]).is_err());
        assert!(knn_classify(1, &[], &[1.0, 1.0]).is_err());
    }

    #[test]
    fn knn_tie_drops_farthest() {
        // Two neighbours at equal distance with different labels: drop the farthest
        // (one of the tied labels), then only one label remains.
        let points = vec![
            (vec![1.0, 0.0], "A".to_string()),
            (vec![-1.0, 0.0], "B".to_string()),
        ];
        let result = knn_classify(2, &points, &[0.0, 0.0]);
        assert!(result.is_ok());
    }
}
