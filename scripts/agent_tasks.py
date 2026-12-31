"""Task selection and compatibility with existing Mycel agent records."""

from __future__ import annotations

import re
from typing import Any


AGENT_ROLE = "agent"
TASKS = ("coding", "doc", "delivery")
# Old registry entries may still be in an open work cycle.
READABLE_ROLES = {AGENT_ROLE, *TASKS}
CONTINUATION_HEADINGS = {
    AGENT_ROLE: "Work Continuation Handoff",
    "coding": "Work Continuation Handoff",
    "delivery": "Delivery Continuation Note",
    "doc": "Doc Continuation Note",
}


def task_for(entry: dict[str, Any]) -> str:
    task = entry.get("task") or entry.get("role")
    return task if task in TASKS else "coding"


def accepts_continuation(role: str, heading: str | None) -> bool:
    if role == AGENT_ROLE:
        return heading in CONTINUATION_HEADINGS.values()
    return heading is not None and heading == CONTINUATION_HEADINGS.get(role)


def internal_handoff(handoff: dict | None, candidates: list[int] | None) -> dict | None:
    """Filter recommendations without modifying the original mailbox."""
    if not handoff:
        return None

    eligible_ids = {str(n) for n in candidates or []}

    def eligible(text: str) -> bool:
        refs = re.findall(r"(?:#|/issues/)0*([0-9]+)", text)
        return eligible_ids.issuperset(refs)

    if not eligible(handoff.get("scope") or ""):
        return None
    result = handoff.copy()
    had_steps = False
    kept_steps = False

    def filter_steps(steps: list[str]) -> list[str]:
        nonlocal had_steps, kept_steps
        allowed = [step for step in steps if eligible(step)]
        had_steps |= bool(steps)
        kept_steps |= bool(allowed)
        return allowed

    for key in ("next_steps", "next_suggested_step"):
        if isinstance(result.get(key), list):
            result[key] = filter_steps(result[key])
        localized = key + "_localized"
        if isinstance(result.get(localized), dict):
            result[localized] = {lang: filter_steps(steps) for lang, steps in result[localized].items()}
    return None if had_steps and not kept_steps else result
