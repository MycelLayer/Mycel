#!/usr/bin/env python3

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any


ROOT_DIR = Path(__file__).resolve().parent.parent
AGENT_CHECKLIST_DIR = ROOT_DIR / ".agent-local" / "agents"
LEGACY_CHECKLIST_DIR = ROOT_DIR / ".agent-local" / "checklists"
STATE_CHOICES = ("checked", "unchecked", "not-needed", "problem", "toggle")
ITEM_LINE_RE = re.compile(
    r"^(?P<indent>\s*)-\s\[(?P<mark>[X!\- ])\]\s.*?(?P<suffix>\s*<!-- item-id: (?P<item_id>.*?) -->\s*)$"
)


class ItemIdChecklistMarkError(Exception):
    pass


def relative_to_root(path: Path) -> str:
    try:
        return str(path.relative_to(ROOT_DIR))
    except ValueError:
        return str(path)


def resolve_checklist_path(path_value: str) -> Path:
    candidate = Path(path_value)
    if not candidate.is_absolute():
        candidate = ROOT_DIR / candidate
    resolved = candidate.resolve()
    allowed_roots = [AGENT_CHECKLIST_DIR.resolve()]
    if LEGACY_CHECKLIST_DIR.exists():
        allowed_roots.append(LEGACY_CHECKLIST_DIR.resolve())
    if not any(_is_relative_to(resolved, root) for root in allowed_roots):
        raise ItemIdChecklistMarkError(
            "checklist path must live under .agent-local/agents/ or legacy .agent-local/checklists/"
        )
    if not resolved.exists():
        raise ItemIdChecklistMarkError(f"checklist file not found: {relative_to_root(resolved)}")
    if not resolved.is_file():
        raise ItemIdChecklistMarkError(f"checklist path is not a file: {relative_to_root(resolved)}")
    return resolved


def _is_relative_to(path: Path, root: Path) -> bool:
    try:
        path.relative_to(root)
        return True
    except ValueError:
        return False


def find_item(lines: list[str], item_id: str) -> tuple[int, str, str]:
    for index, line in enumerate(lines):
        match = ITEM_LINE_RE.match(line)
        if match is None:
            continue
        if match.group("item_id").strip() == item_id:
            return index, match.group("mark"), match.group("indent")
    raise ItemIdChecklistMarkError(f"checklist item not found: {item_id}")


def mark_to_state(mark: str) -> str:
    if mark == "X":
        return "checked"
    if mark == "-":
        return "not-needed"
    if mark == "!":
        return "problem"
    return "unchecked"


def problem_subitem_line(item_indent: str, problem: str) -> str:
    return f"{item_indent}  - Problem: {problem}"


def is_problem_subitem(line: str, item_indent: str) -> bool:
    return line.startswith(f"{item_indent}  - Problem: ")


def remove_problem_subitem(lines: list[str], item_index: int, item_indent: str) -> None:
    next_index = item_index + 1
    if next_index < len(lines) and is_problem_subitem(lines[next_index], item_indent):
        del lines[next_index]


def set_problem_subitem(lines: list[str], item_index: int, item_indent: str, problem: str) -> None:
    subitem = problem_subitem_line(item_indent, problem)
    next_index = item_index + 1
    if next_index < len(lines) and is_problem_subitem(lines[next_index], item_indent):
        lines[next_index] = subitem
        return
    lines.insert(next_index, subitem)


def apply_state(
    lines: list[str], item_index: int, current_mark: str, item_indent: str, state: str, problem: str
) -> str:
    if state == "toggle":
        next_mark = " " if current_mark in {"X", "!", "-"} else "X"
    elif state == "checked":
        next_mark = "X"
    elif state == "not-needed":
        next_mark = "-"
    elif state == "problem":
        next_mark = "!"
    else:
        next_mark = " "

    if next_mark != current_mark:
        lines[item_index] = lines[item_index].replace(f"[{current_mark}]", f"[{next_mark}]", 1)

    if next_mark == "!":
        if not problem.strip():
            raise ItemIdChecklistMarkError("problem state requires --problem with a short explanation")
        set_problem_subitem(lines, item_index, item_indent, problem.strip())
    else:
        remove_problem_subitem(lines, item_index, item_indent)

    return mark_to_state(next_mark)


def print_human(data: dict[str, Any]) -> None:
    print(f"path: {data['path']}")
    updates = data.get("updates")
    if isinstance(updates, list):
        print(f"updated: {len(updates)}")
        for update in updates:
            print(f"item_id: {update['item_id']}")
            print(f"state: {update['state']}")
        return

    print(f"item_id: {data['item_id']}")
    print(f"state: {data['state']}")


def parse_batch_update(spec: str) -> tuple[str, str]:
    item_id, separator, state = spec.partition("=")
    if separator == "" or not item_id.strip() or not state.strip():
        raise ItemIdChecklistMarkError(
            "batch update must use ITEM_ID=STATE format, for example workflow.do-thing=checked"
        )
    normalized_state = state.strip()
    if normalized_state not in STATE_CHOICES:
        allowed = ", ".join(STATE_CHOICES)
        raise ItemIdChecklistMarkError(f"unsupported batch state {normalized_state!r}; expected one of: {allowed}")
    return item_id.strip(), normalized_state


def parse_problem_override(spec: str) -> tuple[str, str]:
    item_id, separator, problem = spec.partition("=")
    if separator == "" or not item_id.strip() or not problem.strip():
        raise ItemIdChecklistMarkError(
            "problem override must use ITEM_ID=TEXT format, for example workflow.do-thing=Latest verification failed"
        )
    return item_id.strip(), problem.strip()


def apply_updates(
    *,
    lines: list[str],
    updates: list[tuple[str, str]],
    problem_overrides: dict[str, str],
) -> list[dict[str, str]]:
    results: list[dict[str, str]] = []
    seen_item_ids: set[str] = set()

    for item_id, state in updates:
        if item_id in seen_item_ids:
            raise ItemIdChecklistMarkError(f"duplicate batch update for item_id: {item_id}")
        seen_item_ids.add(item_id)

        item_index, current_mark, item_indent = find_item(lines, item_id)
        problem = problem_overrides.get(item_id, "")
        next_state = apply_state(lines, item_index, current_mark, item_indent, state, problem)
        results.append({"item_id": item_id, "state": next_state})

    unknown_problem_items = sorted(set(problem_overrides) - seen_item_ids)
    if unknown_problem_items:
        raise ItemIdChecklistMarkError(
            "problem override without matching batch update: " + ", ".join(unknown_problem_items)
        )

    return results


def update_checklist_items(
    checklist_path: Path,
    updates: list[tuple[str, str]],
    *,
    problem_overrides: dict[str, str] | None = None,
) -> list[dict[str, str]]:
    resolved_path = resolve_checklist_path(checklist_path)
    lines = resolved_path.read_text(encoding="utf-8").splitlines()
    results = apply_updates(
        lines=lines,
        updates=updates,
        problem_overrides=problem_overrides or {},
    )
    resolved_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return results


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="scripts/item_id_checklist_mark.py",
        description="Update one item-id checklist line in an agent-local checklist copy.",
    )
    parser.add_argument("checklist_md")
    parser.add_argument("item_id", nargs="?")
    parser.add_argument("--state", choices=STATE_CHOICES)
    parser.add_argument("--problem", default="")
    parser.add_argument(
        "--update",
        action="append",
        default=[],
        metavar="ITEM_ID=STATE",
        help="apply one batch update; may be passed multiple times",
    )
    parser.add_argument(
        "--problem-update",
        action="append",
        default=[],
        metavar="ITEM_ID=TEXT",
        help="problem text for a batch update; may be passed multiple times",
    )
    parser.add_argument("--json", action="store_true")
    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    try:
        checklist_path = resolve_checklist_path(args.checklist_md)
        if args.update:
            if args.item_id is not None:
                raise ItemIdChecklistMarkError("batch mode cannot be combined with the single item_id argument")
            if args.state is not None:
                raise ItemIdChecklistMarkError("batch mode cannot be combined with --state")
            if args.problem:
                raise ItemIdChecklistMarkError("batch mode cannot be combined with --problem")

            updates = [parse_batch_update(spec) for spec in args.update]
            problem_overrides = dict(parse_problem_override(spec) for spec in args.problem_update)
            results = update_checklist_items(
                checklist_path,
                updates,
                problem_overrides=problem_overrides,
            )
            result = {
                "status": "ok",
                "path": relative_to_root(checklist_path),
                "updates": results,
            }
        else:
            if args.problem_update:
                raise ItemIdChecklistMarkError("--problem-update requires --update")
            if args.item_id is None:
                raise ItemIdChecklistMarkError("missing item_id; pass one item_id or use --update for batch mode")
            state = update_checklist_items(
                checklist_path,
                [(args.item_id, args.state or "checked")],
                problem_overrides={args.item_id: args.problem} if args.problem else None,
            )[0]["state"]
            result = {
                "status": "ok",
                "path": relative_to_root(checklist_path),
                "item_id": args.item_id,
                "state": state,
            }
    except ItemIdChecklistMarkError as exc:
        print(str(exc), file=sys.stderr)
        return 1

    if args.json:
        print(json.dumps(result))
    else:
        print_human(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
