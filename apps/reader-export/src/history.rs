//! Portable Reader API §3 history edges, independent of layout and retrieval.

use std::collections::{HashMap, VecDeque};

/// A parent-child edge recorded in a revision's parent list.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Edge<'a> {
    pub parent: &'a str,
    pub child: &'a str,
}

/// Recorded edges separated by whether the parent has a listed revision.
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HistoryEdges<'a> {
    pub resolved: Vec<Edge<'a>>,
    pub unresolved: Vec<Edge<'a>>,
}

/// Invalid properties of the graph of listed revisions.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum HistoryError {
    DuplicateRevisionId,
    Cycle,
}

impl std::fmt::Display for HistoryError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::DuplicateRevisionId => f.write_str("Duplicate revision ID"),
            Self::Cycle => f.write_str("Cycle in revision history"),
        }
    }
}

impl std::error::Error for HistoryError {}

/// Classifies recorded parent edges of ordered (revision ID, parent IDs) pairs.
///
/// Both output lists retain input child order and each recorded parent order.
/// Missing parents remain unresolved; they are not treated as listed roots.
/// Rejects duplicate revision IDs and cycles among listed revisions, using an
/// iterative topological traversal that does not reorder the output edges.
/// Only exact ID equality is checked; schema and evidence validation are separate.
pub fn resolve_history_edges<'a>(
    nodes: &[(&'a str, &[&'a str])],
) -> Result<HistoryEdges<'a>, HistoryError> {
    let mut index = HashMap::with_capacity(nodes.len());
    for (i, (id, _)) in nodes.iter().enumerate() {
        if index.insert(*id, i).is_some() {
            return Err(HistoryError::DuplicateRevisionId);
        }
    }

    let mut resolved = Vec::new();
    let mut unresolved = Vec::new();
    let mut remaining = vec![0usize; nodes.len()];
    let mut children = vec![Vec::new(); nodes.len()];
    for (child_idx, &(child, parents)) in nodes.iter().enumerate() {
        for &parent in parents {
            let edge = Edge { parent, child };
            if let Some(&parent_idx) = index.get(parent) {
                resolved.push(edge);
                children[parent_idx].push(child_idx);
                remaining[child_idx] += 1;
            } else {
                unresolved.push(edge);
            }
        }
    }

    // Only known parents participate in cycle detection.
    let mut ready: VecDeque<_> = remaining
        .iter()
        .enumerate()
        .filter_map(|(i, &count)| (count == 0).then_some(i))
        .collect();
    let mut visited = 0;
    while let Some(parent) = ready.pop_front() {
        visited += 1;
        for &child in &children[parent] {
            remaining[child] -= 1;
            if remaining[child] == 0 {
                ready.push_back(child);
            }
        }
    }
    if visited != nodes.len() {
        return Err(HistoryError::Cycle);
    }

    Ok(HistoryEdges {
        resolved,
        unresolved,
    })
}
