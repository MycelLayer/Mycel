//! Hydrate pre-signed import records from the exact Git blobs. No signing key is needed.
use mycel_core::protocol::{parse_json_value_strict, recompute_object_id, CORE_PROTOCOL_VERSION};
use mycel_core::replay::{compute_state_hash, DocumentState, GENESIS_BASE_REVISION};
use reader_export::checked_replay;
use serde_json::{json, Value};
use std::{collections::HashMap, fs, path::Path, process::Command};

pub const PINS: &str = include_str!("../fixture/protocol.json");
const DOC: &str = "doc:mycel-protocol";
type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

// A signed import names the path at that commit, even after a repository move.
fn protocol_blob(source: &Value) -> Result<String> {
    let commit = source["git_commit"].as_str().ok_or("Missing Git commit")?;
    let path = source["git_path"].as_str().ok_or("Missing Git path")?;
    if commit.len() != 40
        || !commit.bytes().all(|b| b.is_ascii_hexdigit())
        || !matches!(
            path,
            "PROTOCOL.md"
                | "protocol.md"
                | "PROTOCOL.en.md"
                | "README.md"
                | "docs/protocol/PROTOCOL.en.md"
        )
    {
        return Err("Invalid protocol source".into());
    }
    Ok(format!("{commit}:{path}"))
}

fn git_text(source: &Value) -> Result<String> {
    let blob = protocol_blob(source)?;
    let output = Command::new("git")
        .current_dir(env!("CARGO_MANIFEST_DIR"))
        .args(["--no-replace-objects", "cat-file", "blob", &blob])
        .output()?;
    if !output.status.success() {
        return Err(format!("Cannot load {blob}. Use a full Mycel checkout (git fetch --unshallow for a shallow clone).").into());
    }
    Ok(String::from_utf8(output.stdout)?)
}

fn hydrate(
    row: &Value,
    importer: &Value,
    previous: Option<&str>,
    objects: &mut HashMap<String, Value>,
) -> Result<(Value, DocumentState)> {
    let text = git_text(&row["source"])?;
    let block = json!({
        "block_id":"blk:source","block_type":"paragraph","content":text,"attrs":{},"children":[]
    });
    let operation = match previous {
        None => json!({"op":"insert_block","new_block":block}),
        Some(_) => json!({"op":"replace_block","block_id":"blk:source","new_content":text}),
    };
    let expected = DocumentState {
        doc_id: DOC.into(),
        blocks: vec![serde_json::from_value(block)?],
        metadata: row["source"]
            .as_object()
            .ok_or("Missing source metadata")?
            .clone(),
    };
    let mut patch = json!({
        "type":"patch","version":CORE_PROTOCOL_VERSION,"author":importer,
        "doc_id":DOC,"timestamp":row["timestamp"],
        "base_revision":previous.unwrap_or(GENESIS_BASE_REVISION),
        "ops":[operation,{"op":"set_metadata","metadata":row["source"]}]
    });
    let patch_id = recompute_object_id(&patch, "patch_id", "patch")?;
    patch["patch_id"] = json!(patch_id);
    patch["signature"] = row["patch_signature"].clone();
    objects.insert(patch_id.clone(), patch);

    let revision = json!({
        "type":"revision","version":CORE_PROTOCOL_VERSION,"author":importer,
        "doc_id":DOC,"timestamp":row["timestamp"],"revision_id":row["revision_id"],
        "parents":previous.as_slice(),"patches":[patch_id],
        "signature":row["revision_signature"],"state_hash":compute_state_hash(&expected)?
    });
    let verified = checked_replay(&revision, objects)?;
    if verified.state != expected {
        return Err("Protocol replay differs from the source".into());
    }
    Ok((revision, verified.state))
}

pub fn export(dir: &Path, dataset: &str) -> Result<Value> {
    let pins = parse_json_value_strict(PINS)?;
    let rows = pins["revisions"]
        .as_array()
        .ok_or("Missing protocol revisions")?;
    if rows.is_empty() || rows.len() > 64 {
        return Err("Expected 1–64 protocol revisions".into());
    }
    let folder = dir.join("protocol");
    fs::create_dir_all(&folder)?;
    let prefix = format!("v1/{dataset}/protocol");
    let mut objects = HashMap::new();
    let mut revisions = Vec::new();
    let mut nodes = Vec::new();
    let mut evidence = Vec::new();
    let mut previous = None;
    for row in rows {
        let (revision, state) = hydrate(row, &pins["importer"], previous.as_deref(), &mut objects)?;
        let id = revision["revision_id"]
            .as_str()
            .ok_or("Missing revision ID")?;
        let commit = row["source"]["git_commit"]
            .as_str()
            .ok_or("Missing Git commit")?;
        let patch_id = revision["patches"][0].as_str().ok_or("Missing patch ID")?;
        let patch = &objects[patch_id];
        for (kind, key, value) in [("patch", patch_id, patch), ("revision", id, &revision)] {
            let name = format!("{commit}-{kind}.bin");
            fs::write(folder.join(&name), serde_json::to_vec(value)?)?;
            evidence.insert(0, json!({"id":key,"path":format!("{prefix}/{name}")}));
        }
        let evidence_name = format!("{commit}-evidence.json");
        let index = json!({"schema":1,"dataset":dataset,"doc_id":DOC,
            "revision_id":id,"objects":evidence});
        fs::write(folder.join(&evidence_name), serde_json::to_vec(&index)?)?;
        let view = json!({"schema":1,"dataset":dataset,"doc_id":DOC,"revision_id":id,
            "blocks":state.blocks,"state_hash":revision["state_hash"],
            "evidence":format!("{prefix}/{evidence_name}")});
        fs::write(
            folder.join(format!("{commit}.json")),
            serde_json::to_vec(&view)?,
        )?;
        let mut entry = row["source"].clone();
        entry["id"] = json!(id);
        entry["source_id"] = json!("git");
        entry["view"] = json!(format!("{prefix}/{commit}.json"));
        revisions.push(entry);
        nodes.push(json!({"revision_id":id,"parents":revision["parents"],"git_commit":commit,
            "author":null,"editor":null,"claimed_at":row["timestamp"].to_string(),"observed_at":null}));
        previous = Some(id.to_string());
        objects.insert(id.to_string(), revision);
    }
    let history = json!({"schema":1,"dataset":dataset,"doc_id":DOC,"nodes":nodes});
    fs::write(folder.join("history.json"), serde_json::to_vec(&history)?)?;
    Ok(json!({"id":"protocol","title":"Mycel Protocol",
        "sources":[{"id":"git","label":"MycelLayer/Mycel","origin":"MycelLayer/Mycel · Git",
        "rights":"MIT","transcription":"Original UTF-8 Markdown from the pinned Git blob."}],
        "documents":[{"doc_id":DOC,"title":"Mycel Protocol","revisions":revisions,
            "history":format!("{prefix}/history.json"),"profiles":[]}]
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_signed_paths_and_accepts_only_the_new_english_spec_location() {
        let pins: Value = serde_json::from_str(PINS).unwrap();
        for row in pins["revisions"].as_array().unwrap() {
            let source = &row["source"];
            let commit = source["git_commit"].as_str().unwrap();
            let path = source["git_path"].as_str().unwrap();
            assert_eq!(protocol_blob(source).unwrap(), format!("{commit}:{path}"));
        }

        let commit = "a".repeat(40);
        let blob = |path: &str| protocol_blob(&json!({"git_commit":commit, "git_path":path}));
        assert_eq!(
            blob("docs/protocol/PROTOCOL.en.md").unwrap(),
            format!("{commit}:docs/protocol/PROTOCOL.en.md")
        );
        assert!(blob("docs/protocol/WIRE-PROTOCOL.en.md").is_err());
        assert!(blob("docs/protocol/../PROTOCOL.en.md").is_err());
    }
}
