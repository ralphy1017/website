"""Helpers shared by fetch_publications.py and fetch_arxiv.py."""

import json
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

SURNAME = "ortiz"
ABSTRACT_LENGTH = 400


def is_me(author: str) -> bool:
    return SURNAME in author.lower()


def is_first_author(authors: list[str]) -> bool:
    return bool(authors) and is_me(authors[0])


def timestamp() -> str:
    return datetime.now(timezone.utc).isoformat()


def write_json(filename: str, output: dict) -> None:
    """Write output to the repo root, where the website reads it, and print its stats."""
    path = REPO_ROOT / filename
    with open(path, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2, ensure_ascii=False)

    print("\nStats:")
    for name, value in output["stats"].items():
        print(f"  {name.replace('_', ' '):<24}: {value}")
    print(f"\nWritten to: {path}")
