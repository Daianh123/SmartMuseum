import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "backend" / "data"
OUT_PATH = ROOT / "frontend" / "worker" / "vimuseumQa.json"


def export_bundle() -> None:
    raw1 = json.loads((DATA_DIR / "raw" / "Vimuseum_QA.json").read_text(encoding="utf-8"))
    raw2 = json.loads((DATA_DIR / "raw" / "Vimuseum_QA_v2.json").read_text(encoding="utf-8"))
    kg = json.loads((DATA_DIR / "processed" / "extended_kg.json").read_text(encoding="utf-8"))

    seen_queries = set()
    compact_qa = []
    for prefix, items in [("v1", raw1), ("v2", raw2)]:
        for row in items:
            q = str(row.get("query") or "").strip()
            if not q or q.lower() in seen_queries:
                continue
            seen_queries.add(q.lower())
            sd = row.get("source_doc")
            source_name = sd.get("name", "") if isinstance(sd, dict) else (sd or "")
            compact_qa.append(
                {
                    "id": f"{prefix}_{row.get('id')}",
                    "c": str(row.get("category") or "artifact"),
                    "i": str(row.get("intent") or "factoid"),
                    "q": q,
                    "a": str(row.get("reference_answer") or "").strip(),
                    "e": [str(x) for x in (row.get("entities") or []) if x],
                    "s": str(source_name).strip(),
                }
            )

    core_nodes = [
        {
            "id": str(n["id"]),
            "label": str(n["label"]),
            "summary": str(n.get("summary") or ""),
        }
        for n in kg.get("nodes", [])
        if n.get("scope") == "core"
    ]
    core_ids = {n["id"] for n in core_nodes}
    core_edges = [
        {
            "s": str(e["source"]),
            "t": str(e["target"]),
            "f": str(e.get("fact") or ""),
        }
        for e in kg.get("edges", [])
        if e.get("source") in core_ids and e.get("target") in core_ids
    ]

    payload = {
        "qa": compact_qa,
        "core_nodes": core_nodes,
        "core_edges": core_edges,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    OUT_PATH.write_text(serialized, encoding="utf-8")
    print(
        f"EXPORTED vimuseumQa.json: qa={len(compact_qa)}, core_nodes={len(core_nodes)}, "
        f"core_edges={len(core_edges)}, bytes={len(serialized.encode('utf-8'))}"
    )


if __name__ == "__main__":
    export_bundle()
