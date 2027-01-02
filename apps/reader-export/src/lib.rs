//! Shared verification for Reader exports and the browser.
pub mod history;
pub mod reader;
use mycel_core::protocol::{parse_json_value_strict, parse_patch_object, parse_revision_object};
use mycel_core::replay::{replay_revision_from_index, RevisionReplaySummary};
use mycel_core::verify::verify_object_value_with_object_index;
use serde_json::Value;
use std::collections::HashMap;

fn read_object(bytes: &[u8]) -> Result<Value, String> {
    if bytes.len() > 64 * 1024 {
        return Err("Reader object exceeds 64 KiB".into());
    }
    parse_json_value_strict(std::str::from_utf8(bytes).map_err(|e| e.to_string())?)
}

pub fn verify_sample(revision: &[u8], patch: &[u8]) -> Result<RevisionReplaySummary, String> {
    let value = read_object(revision)?;
    let patch = read_object(patch)?;
    let target = parse_revision_object(&value).map_err(|err| err.to_string())?;
    let id = parse_patch_object(&patch)
        .map_err(|err| err.to_string())?
        .patch_id;
    if !target.parents.is_empty() || target.patches.as_slice() != std::slice::from_ref(&id) {
        return Err("Expected the single patch of a genesis revision".into());
    }
    let objects = HashMap::from([(id, patch)]);
    checked_replay(&value, &objects)
}

pub fn checked_replay(
    value: &Value,
    objects: &HashMap<String, Value>,
) -> Result<RevisionReplaySummary, String> {
    let check = verify_object_value_with_object_index(value, Some(objects));
    if !check.is_ok()
        || check.signature_verification.as_deref() != Some("verified")
        || check.state_hash_verification.as_deref() != Some("verified")
    {
        return Err(format!(
            "Revision verification failed: {}",
            check.errors.join(", ")
        ));
    }
    replay_revision_from_index(value, objects).map_err(|err| err.to_string())
}

// The v1 Reader imports a linear history with exactly one patch per revision.
// Validate the complete list before calling recursive Core operations.
#[cfg_attr(target_arch = "wasm32", wasm_bindgen::prelude::wasm_bindgen)]
pub fn verify(input: &str) -> Result<String, String> {
    if input.len() > 4 * 1024 * 1024 {
        return Err("Oversized Reader evidence".into());
    }
    let entries: Vec<(String, String)> = mycel_core::protocol::parse_json_strict(input)?;
    if entries.is_empty() || entries.len() > 128 || entries.len() % 2 != 0 {
        return Err("Expected 1–64 revision and patch pairs".into());
    }
    let entries = entries
        .into_iter()
        .map(|(id, text)| Ok((id, read_object(text.as_bytes())?)))
        .collect::<Result<Vec<_>, String>>()?;
    let mut objects = HashMap::new();
    let mut previous: Option<String> = None;
    for pair in entries.chunks_exact(2).rev() {
        let (id, revision) = &pair[0];
        let (patch_id, patch) = &pair[1];
        let parsed = parse_revision_object(revision).map_err(|e| e.to_string())?;
        if &parsed.revision_id != id
            || parsed.parents.as_slice() != previous.as_slice()
            || parsed.patches.as_slice() != std::slice::from_ref(patch_id)
            || patch["patch_id"].as_str() != Some(patch_id)
            || objects.contains_key(id)
            || objects.contains_key(patch_id)
        {
            return Err("Inconsistent Reader history".into());
        }
        objects.insert(id.clone(), revision.clone());
        objects.insert(patch_id.clone(), patch.clone());
        previous = Some(id.clone());
    }
    let replay = checked_replay(&entries[0].1, &objects)?;
    serde_json::to_string(&replay).map_err(|err| err.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    const REVISION: &[u8] = include_bytes!("../fixture/rev.json");
    const PATCH: &[u8] = include_bytes!("../fixture/patch.json");

    #[test]
    fn replays_signed_nested_text() {
        let summary = verify_sample(REVISION, PATCH).unwrap();
        assert_eq!(summary.state.blocks[0].children[0].content, "古𠮷野。");
    }

    #[test]
    fn browser_input_rejects_incomplete_duplicate_and_reordered_pairs() {
        let pair = [
            (
                read_object(REVISION).unwrap()["revision_id"].clone(),
                std::str::from_utf8(REVISION).unwrap(),
            ),
            (
                read_object(PATCH).unwrap()["patch_id"].clone(),
                std::str::from_utf8(PATCH).unwrap(),
            ),
        ];
        let check = |input: &[(Value, &str)]| verify(&serde_json::to_string(input).unwrap());
        assert!(check(&pair).is_ok());
        assert!(check(&pair[..1]).is_err());
        assert!(check(&[pair[1].clone(), pair[0].clone()]).is_err());
        assert!(check(&[pair.clone(), pair].concat()).is_err());
    }

    #[test]
    fn rejects_missing_or_altered_evidence() {
        assert!(verify_sample(REVISION, b"").is_err());
        let changed = String::from_utf8_lossy(PATCH).replace('𠮷', "吉");
        assert!(verify_sample(REVISION, changed.as_bytes()).is_err());
        let mut revision = read_object(REVISION).unwrap();
        revision["signature"] = Value::String("invalid".into());
        assert!(verify_sample(revision.to_string().as_bytes(), PATCH).is_err());
    }
}
