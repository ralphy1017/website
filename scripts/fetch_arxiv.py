#!/usr/bin/env python3
"""
Fetch astro-ph papers by "Ortiz, Rafael" from the arXiv API and write arxiv_preprints.json.
Cross-listed papers are included. No API token is needed.

Usage:
    pip install -r requirements.txt
    python scripts/fetch_arxiv.py
"""

import xml.etree.ElementTree as ET

import requests

from common import ABSTRACT_LENGTH, is_first_author, timestamp, write_json

AUTHOR     = "Ortiz, Rafael"
CATEGORY   = "astro-ph"
QUERY      = f'au:"{AUTHOR}" AND cat:{CATEGORY}.*'
ARXIV_API  = "https://export.arxiv.org/api/query"
BATCH_SIZE = 50   # arXiv recommends at most 100 per request
OUTPUT     = "arxiv_preprints.json"

NS = {
    "atom":       "http://www.w3.org/2005/Atom",
    "arxiv":      "http://arxiv.org/schemas/atom",
    "opensearch": "http://a9.com/-/spec/opensearch/1.1/",
}


def fetch_entries() -> list[ET.Element]:
    entries = []
    while True:
        resp = requests.get(
            ARXIV_API,
            params={
                "search_query": QUERY,
                "start":        len(entries),
                "max_results":  BATCH_SIZE,
                "sortBy":       "submittedDate",
                "sortOrder":    "descending",
            },
            timeout=30,
        )
        resp.raise_for_status()

        root  = ET.fromstring(resp.text)
        batch = root.findall("atom:entry", NS)
        total = int(root.findtext("opensearch:totalResults", default="0", namespaces=NS))

        entries.extend(batch)
        print(f"  Fetched {len(entries)} of {total}")
        if not batch or len(entries) >= total:
            return entries


def parse_entry(entry: ET.Element) -> dict:
    def text(tag: str, default: str | None = "") -> str | None:
        return entry.findtext(tag, default=default, namespaces=NS)

    def one_line(tag: str) -> str:
        return text(tag).replace("\n", " ").strip()

    arxiv_id   = text("atom:id").split("arxiv.org/abs/")[-1].strip()
    authors    = [a.findtext("atom:name", default="", namespaces=NS) for a in entry.findall("atom:author", NS)]
    published  = text("atom:published")
    primary_el = entry.find("arxiv:primary_category", NS)
    primary    = primary_el.get("term", "") if primary_el is not None else ""

    return {
        "arxiv_id":         arxiv_id,
        "title":            one_line("atom:title"),
        "authors":          authors,
        "year":             int(published[:4]) if published else 0,
        "published":        published,
        "updated":          text("atom:updated"),
        "abstract":         one_line("atom:summary")[:ABSTRACT_LENGTH],
        "categories":       [c.get("term", "") for c in entry.findall("atom:category", NS)],
        "primary_category": primary,
        "is_crosslist":     bool(primary) and not primary.startswith(CATEGORY),
        "doi":              text("arxiv:doi", None),
        "journal_ref":      text("arxiv:journal_ref", None),
        "comment":          text("arxiv:comment", None),
        "first_author":     is_first_author(authors),
        "arxiv_url":        f"https://arxiv.org/abs/{arxiv_id}",
        "pdf_url":          f"https://arxiv.org/pdf/{arxiv_id}",
    }


def build_output(entries: list[ET.Element]) -> dict:
    papers = [parse_entry(e) for e in entries]
    return {
        "meta": {
            "author_query": AUTHOR,
            "category":     CATEGORY,
            "cross_list":   True,
            "updated":      timestamp(),
            "source":       "arXiv API",
        },
        "stats": {
            "total_preprints":        len(papers),
            "first_author_preprints": sum(p["first_author"] for p in papers),
            "published_preprints":    sum(bool(p["journal_ref"] or p["doi"]) for p in papers),
            "crosslist_preprints":    sum(p["is_crosslist"] for p in papers),
        },
        "papers": papers,
    }


def main() -> None:
    print(f"Querying arXiv for: {QUERY}")
    entries = fetch_entries()
    if not entries:
        print("No entries found. Check your query or network connection.")
        return
    write_json(OUTPUT, build_output(entries))


if __name__ == "__main__":
    main()
