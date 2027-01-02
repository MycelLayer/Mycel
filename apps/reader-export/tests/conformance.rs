use reader_export::reader::{reconstruct_quote, verification_status, InvalidSelection};
use serde_json::{json, Value};
use std::collections::HashSet;

#[test]
fn portable_reader_v1() {
    let suite: Value =
        serde_json::from_str(include_str!("../../../fixtures/reader-conformance/v1.json")).unwrap();
    assert_eq!(suite["version"], 1);
    let mut ids = HashSet::new();
    for case in suite["cases"].as_array().unwrap() {
        let id = case["id"].as_str().unwrap();
        assert!(ids.insert(id), "duplicate case {id}");
        let input = &case["input"];
        let actual = match case["operation"].as_str().unwrap() {
            "reconstructQuote" => {
                reconstruct_quote(&input["view"], input["ranges"].as_array().unwrap())
                    .unwrap_or_else(|InvalidSelection| json!({"error":"INVALID_SELECTION"}))
            }
            "verificationStatus" => verification_status(
                input["selected"]["doc_id"].as_str().unwrap(),
                input["selected"]["revision_id"].as_str().unwrap(),
                &input["report"],
            ),
            op => panic!("{id}: unknown operation {op}"),
        };
        assert_eq!(actual, case["expected"], "{id}");
    }
    assert!(!ids.is_empty());
}

#[test]
fn reject_late_duplicate_and_repeated_selection() {
    let block = json!({"block_id":"b","content":"x","children":[]});
    let mut view = json!({"doc_id":"d","revision_id":"r","blocks":[block]});
    let range = json!({"block_id":"b","start":0,"end":1});
    assert_eq!(
        reconstruct_quote(&view, &[range.clone(), range.clone()]),
        Err(InvalidSelection)
    );
    view["blocks"].as_array_mut().unwrap().push(block);
    assert_eq!(reconstruct_quote(&view, &[range]), Err(InvalidSelection));
}

#[test]
fn deep_preorder() {
    let mut block = json!({"block_id":"leaf","content":"終","children":[]});
    for i in 0..12000 {
        let mut parent = json!({"block_id":i.to_string(),"content":"","children":[]});
        parent["children"] = Value::Array(vec![block]);
        block = parent;
    }
    let mut view = json!({"doc_id":"d","revision_id":"r"});
    view["blocks"] = Value::Array(vec![block]);
    let result = reconstruct_quote(&view, &[json!({"block_id":"leaf","start":0,"end":1})]);
    // Drop the synthetic deep JSON iteratively too.
    while let Some(child) = view["blocks"].as_array_mut().unwrap().pop() {
        let mut child = child;
        view["blocks"] = child["children"].take();
    }
    assert_eq!(result.unwrap()["quote"], "終");
}

#[test]
fn json_integer_offsets_match_web_semantics() {
    let view = json!({"doc_id":"d","revision_id":"r","blocks":[{"block_id":"b","content":"𠮷","children":[]}]});
    let read =
        |end: Value| reconstruct_quote(&view, &[json!({"block_id":"b","start":-0.0,"end":end})]);
    assert_eq!(read(json!(1.0)).unwrap()["quote"], "𠮷");
    for end in [json!(0.5), json!(-1), json!("1"), json!(null)] {
        assert_eq!(read(end), Err(InvalidSelection));
    }
}
