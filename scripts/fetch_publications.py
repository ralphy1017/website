#!/usr/bin/env python3
"""
Fetch publications from NASA ADS by ORCID and write publications.json.

Usage:
    pip install -r requirements.txt
    export ADS_TOKEN="your_token_here"
    python scripts/fetch_publications.py
"""

import os
import sys

import requests

from common import ABSTRACT_LENGTH, is_first_author, is_me, timestamp, write_json

ORCID   = "0000-0002-6150-833X"
ADS_API = "https://api.adsabs.harvard.edu/v1/search/query"
OUTPUT  = "publications.json"

FIELDS = [
    "title", "author", "year", "bibcode", "doi",
    "identifier", "citation_count", "doctype",
    "pub", "volume", "page", "abstract", "keyword",
]
REFEREED_DOCTYPES = {"article", "inproceedings", "inbook", "book"}


def fetch_papers(token: str) -> list[dict]:
    resp = requests.get(
        ADS_API,
        headers={"Authorization": f"Bearer {token}"},
        params={
            "q":    f"orcid:{ORCID}",
            "fl":   ",".join(FIELDS),
            "rows": 200,
            "sort": "date desc, bibcode desc",
        },
        timeout=30,
    )
    resp.raise_for_status()
    return resp.json().get("response", {}).get("docs", [])


def first(values: list | None, default=None):
    """ADS returns most fields as lists; take the first item."""
    return values[0] if values else default


def arxiv_id(identifiers: list[str] | None) -> str | None:
    return next((i.removeprefix("arXiv:") for i in identifiers or [] if i.startswith("arXiv:")), None)


def h_index(citations: list[int]) -> int:
    ranked = sorted(citations, reverse=True)
    return sum(1 for rank, count in enumerate(ranked, start=1) if count >= rank)


def parse_paper(doc: dict) -> dict:
    authors = doc.get("author") or []
    doctype = doc.get("doctype") or ""
    journal = [doc.get("pub"), doc.get("volume"), first(doc.get("page"))]

    return {
        "title":        first(doc.get("title"), ""),
        "authors":      authors,
        "year":         int(doc.get("year") or 0),
        "journal":      " ".join(str(part) for part in journal if part).strip(),
        "bibcode":      doc.get("bibcode") or "",
        "doi":          first(doc.get("doi")),
        "arxiv":        arxiv_id(doc.get("identifier")),
        "citations":    doc.get("citation_count") or 0,
        "doctype":      doctype,
        "refereed":     doctype in REFEREED_DOCTYPES,
        "first_author": is_first_author(authors),
        "abstract":     (doc.get("abstract") or "")[:ABSTRACT_LENGTH],
        "keywords":     doc.get("keyword") or [],
    }


def build_output(docs: list[dict]) -> dict:
    papers = [parse_paper(d) for d in docs]
    citations = [p["citations"] for p in papers]
    first_author_citations = [p["citations"] for p in papers if p["first_author"]]
    coauthors = {a for p in papers for a in p["authors"] if not is_me(a)}

    return {
        "meta": {
            "orcid":   ORCID,
            "updated": timestamp(),
            "source":  "NASA ADS",
        },
        "stats": {
            "total_papers":           len(papers),
            "refereed_papers":        sum(p["refereed"] for p in papers),
            "first_author_papers":    len(first_author_citations),
            "total_citations":        sum(citations),
            "first_author_citations": sum(first_author_citations),
            "h_index":                h_index(citations),
            "h_index_first_author":   h_index(first_author_citations),
            "i10_index":              sum(c >= 10 for c in citations),
            "total_coauthors":        len(coauthors),
        },
        "papers": papers,
    }


def main() -> None:
    token = os.environ.get("ADS_TOKEN")
    if not token:
        sys.exit("ERROR: ADS_TOKEN environment variable not set.\n"
                 "Get your free token at: https://ui.adsabs.harvard.edu/user/settings/token")

    print(f"Fetching publications for ORCID {ORCID}")
    write_json(OUTPUT, build_output(fetch_papers(token)))


if __name__ == "__main__":
    main()
