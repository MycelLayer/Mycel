use reader_export::history::{resolve_history_edges, Edge, HistoryEdges, HistoryError};

fn edge<'a>(parent: &'a str, child: &'a str) -> Edge<'a> {
    Edge { parent, child }
}

#[test]
fn empty_input_and_disconnected_roots_have_no_edges() {
    let empty = HistoryEdges {
        resolved: vec![],
        unresolved: vec![],
    };
    assert_eq!(resolve_history_edges(&[]), Ok(empty.clone()));
    assert_eq!(
        resolve_history_edges(&[("root-a", &[]), ("root-b", &[])]),
        Ok(empty)
    );
}

#[test]
fn forward_references_keep_child_and_parent_order() {
    let history: &[(&str, &[&str])] = &[
        ("merge", &["right", "left"]),
        ("right", &["base"]),
        ("base", &[]),
        ("left", &["base"]),
    ];
    assert_eq!(
        resolve_history_edges(history),
        Ok(HistoryEdges {
            resolved: vec![
                edge("right", "merge"),
                edge("left", "merge"),
                edge("base", "right"),
                edge("base", "left"),
            ],
            unresolved: vec![],
        })
    );
}

#[test]
fn missing_parents_remain_unresolved_without_inferred_edges() {
    let history: &[(&str, &[&str])] = &[
        (
            "merge",
            &["missing-first", "right", "missing-second", "left"],
        ),
        ("left", &["unknown"]),
        ("right", &[]),
    ];
    assert_eq!(
        resolve_history_edges(history),
        Ok(HistoryEdges {
            resolved: vec![edge("right", "merge"), edge("left", "merge")],
            unresolved: vec![
                edge("missing-first", "merge"),
                edge("missing-second", "merge"),
                edge("unknown", "left"),
            ],
        })
    );
}

#[test]
fn exact_ids_and_repeated_recorded_edges_are_preserved() {
    let history: &[(&str, &[&str])] = &[("child", &["Root", "root", "Root"]), ("Root", &[])];
    assert_eq!(
        resolve_history_edges(history),
        Ok(HistoryEdges {
            resolved: vec![edge("Root", "child"), edge("Root", "child")],
            unresolved: vec![edge("root", "child")],
        })
    );
}

#[test]
fn duplicate_revision_ids_are_rejected() {
    let history: &[(&str, &[&str])] = &[("a", &[]), ("b", &[]), ("a", &["b"])];
    assert_eq!(
        resolve_history_edges(history),
        Err(HistoryError::DuplicateRevisionId)
    );
}

#[test]
fn self_cycles_and_longer_cycles_among_known_nodes_are_rejected() {
    let histories: &[&[(&str, &[&str])]] = &[
        &[("a", &["a"])],
        &[("a", &["b"]), ("b", &["c"]), ("c", &["a"])],
        &[
            ("root", &[]),
            ("a", &["missing", "b", "root"]),
            ("b", &["a"]),
        ],
    ];
    for history in histories {
        assert_eq!(resolve_history_edges(history), Err(HistoryError::Cycle));
    }
}

#[test]
fn twelve_thousand_nodes_can_be_resolved_iteratively_in_reverse_order() {
    let ids: Vec<_> = (0..12_000).map(|i| format!("rev:{i}")).collect();
    let parents: Vec<Vec<&str>> = (0..ids.len())
        .map(|i| {
            if i == 0 {
                vec![]
            } else {
                vec![ids[i - 1].as_str()]
            }
        })
        .collect();
    let history: Vec<_> = (0..ids.len())
        .rev()
        .map(|i| (ids[i].as_str(), parents[i].as_slice()))
        .collect();
    let result = resolve_history_edges(&history).unwrap();
    let expected: Vec<_> = (1..ids.len())
        .rev()
        .map(|i| edge(&ids[i - 1], &ids[i]))
        .collect();
    assert_eq!(result.resolved, expected);
    assert!(result.unresolved.is_empty());
}

#[test]
fn every_three_node_graph_matches_independent_reachability() {
    let ids = ["a", "b", "c"];
    for mask in 0u16..(1 << 9) {
        let mut reachable = [[false; 3]; 3];
        let mut parent_lists = vec![Vec::new(); 3];
        let mut expected = Vec::new();
        for (child, child_id) in ids.iter().enumerate() {
            for (parent, parent_id) in ids.iter().enumerate().rev() {
                if mask & (1 << (child * 3 + parent)) != 0 {
                    reachable[parent][child] = true;
                    parent_lists[child].push(*parent_id);
                    expected.push(edge(parent_id, child_id));
                }
            }
        }
        // Independent closure oracle: a known node is cyclic iff it reaches itself.
        for k in 0..3 {
            for i in 0..3 {
                for j in 0..3 {
                    reachable[i][j] |= reachable[i][k] && reachable[k][j];
                }
            }
        }
        let cycle = (0..3).any(|i| reachable[i][i]);
        let nodes: Vec<_> = ids
            .iter()
            .copied()
            .zip(parent_lists.iter().map(Vec::as_slice))
            .collect();
        let actual = resolve_history_edges(&nodes);
        if cycle {
            assert_eq!(actual, Err(HistoryError::Cycle), "mask {mask}");
        } else {
            assert_eq!(
                actual,
                Ok(HistoryEdges {
                    resolved: expected,
                    unresolved: vec![],
                }),
                "mask {mask}"
            );
        }
    }
}
