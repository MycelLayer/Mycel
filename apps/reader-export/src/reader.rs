//! Portable Reader v1 operations on decoded JSON. No I/O or signature verification.
use serde_json::{json, Value};
use std::collections::HashSet;

#[derive(Debug, PartialEq, Eq)]
pub struct InvalidSelection;

fn id<'a>(object: &'a Value, field: &str) -> Result<&'a str, InvalidSelection> {
    object[field]
        .as_str()
        .filter(|s| !s.is_empty())
        .ok_or(InvalidSelection)
}

fn offset(value: &Value) -> Result<usize, InvalidSelection> {
    // JSON 1 and 1.0 both satisfy the Web client's Number.isInteger check.
    let n = value.as_f64().ok_or(InvalidSelection)?;
    if n < 0.0 || n.fract() != 0.0 || n >= usize::MAX as f64 {
        return Err(InvalidSelection);
    }
    Ok(n as usize)
}

/// Reconstruct one half-open Unicode scalar range per selected block in preorder.
pub fn reconstruct_quote(view: &Value, ranges: &[Value]) -> Result<Value, InvalidSelection> {
    let doc = id(view, "doc_id")?;
    let revision = id(view, "revision_id")?;
    if ranges.is_empty() {
        return Err(InvalidSelection);
    }
    let mut pending: Vec<_> = view["blocks"]
        .as_array()
        .ok_or(InvalidSelection)?
        .iter()
        .rev()
        .collect();
    let mut seen = HashSet::new();
    let mut selected = Vec::new();
    let mut quote = String::new();
    // Keep scanning after the final range to reject ambiguous block IDs.
    while let Some(block) = pending.pop() {
        let key = id(block, "block_id")?;
        if !seen.insert(key) {
            return Err(InvalidSelection);
        }
        pending.extend(
            block["children"]
                .as_array()
                .ok_or(InvalidSelection)?
                .iter()
                .rev(),
        );
        let Some(range) = ranges.get(selected.len()) else {
            continue;
        };
        if range["block_id"].as_str() != Some(key) {
            continue;
        }
        let start = offset(&range["start"])?;
        let end = offset(&range["end"])?;
        let text = block["content"].as_str().ok_or(InvalidSelection)?;
        if start >= end || end > text.chars().count() {
            return Err(InvalidSelection);
        }
        if !selected.is_empty() {
            quote.push('\n');
        }
        quote.extend(text.chars().skip(start).take(end - start));
        selected.push(json!({"block_id":key,"start":start,"end":end}));
    }
    if selected.len() != ranges.len() {
        return Err(InvalidSelection);
    }
    Ok(json!({"doc_id":doc,"revision_id":revision,"ranges":selected,"quote":quote}))
}

/// Interpret reported checks independently for a selected document and revision.
/// Only a matching report can supply signing key metadata.
pub fn verification_status(doc: &str, revision: &str, report: &Value) -> Value {
    let current = if report["doc_id"] == doc && report["revision_id"] == revision {
        report
    } else {
        &Value::Null
    };
    let integrity = match current["integrity"].as_str() {
        Some("match") => "passed",
        Some("mismatch") => "failed",
        _ => "incomplete",
    };
    let signature = match current["signature"].as_str() {
        Some("valid") => "passed",
        Some("invalid") => "failed",
        _ => "incomplete",
    };
    let keys = current["signing_key_ids"]
        .as_array()
        .map(Vec::as_slice)
        .unwrap_or_default();
    json!({"doc_id":doc,"revision_id":revision,"integrity":integrity,"signature":signature,"signing_key_ids":keys})
}
