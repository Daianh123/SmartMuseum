"""Download Huyveo37/Vimuseum_QA, split train/test/oos, and build extended_kg.json."""

from __future__ import annotations

import argparse
import hashlib
import json
import random
import re
import sys
import unicodedata
import urllib.request
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Set, Tuple

BACKEND_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BACKEND_DIR / "data" / "raw"
PROCESSED_DIR = BACKEND_DIR / "data" / "processed"

DATASET_URLS = {
    "Vimuseum_QA.json": "https://huggingface.co/datasets/Huyveo37/Vimuseum_QA/resolve/main/Vimuseum_QA.json",
    "Vimuseum_QA_v2.json": "https://huggingface.co/datasets/Huyveo37/Vimuseum_QA/resolve/main/Vimuseum_QA_v2.json",
}

PERSON_CUES = (
    "chu tich", "bac ho", "ho chi minh", "dai tuong", "trung tuong", "thieu tuong",
    "thuong uy", "trung uy", "dai uy", "thieu uy", "bac si", "liet si", "anh hung",
    "dong chi", "ong ", "ba ", "vua ", "hoang de", "nghe nhan", "nha tho", "nhac si",
    "chi huy", "benh xa truong", "bo truong", "thu tuong", "tu lenh",
)
EVENT_CUES = (
    "chien dich", "cach mang", "khang chien", "chien tranh", "su kien", "tran ",
    "khoi nghia", "tong tien cong", "hoa binh", "giai phong", "ngay ", "tet ",
    "cong nhan", "unesco", "toan quoc", "viet nam hoa",
)
MATERIAL_CUES = (
    "chat lieu", "mai doi moi", "dong thau", "hop kim", "vang rong", "go ", "go mit",
    "vai", "du ", "thep", "sat", "nhom", "gom", "men ", "da ", "giay", "tre", "nhua",
    "xac may bay", "vo dan",
)
DYNASTY_CUES = (
    "trieu ", "nha ", "thoi ky", "thoi dai", "van hoa dong son", "the ky",
)
LOCATION_CUES = (
    "bao tang", "chien truong", "dao ", "truong sa", "con dao", "tay nguyen",
    "ha noi", "hue", "tinh ", "thanh pho", "mien ", "khu ", "truong bay", "benh xa",
    "trung doan", "su doan", "bo doi", "quan doi", "truong trung cap", "bo tong tham muu",
)


def normalize_vi(text: str) -> str:
    """Normalize Vietnamese text to lowercase ASCII without diacritics."""
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    stripped = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", stripped.lower()).strip()


def make_stable_id(prefix: str, label: str) -> str:
    """Create a deterministic slug + short hash ID for a normalized entity label."""
    norm = normalize_vi(label)
    slug = re.sub(r"[^a-z0-9]+", "_", norm).strip("_")[:36]
    digest = hashlib.md5(norm.encode("utf-8")).hexdigest()[:6]
    return f"{prefix}_{slug}_{digest}" if slug else f"{prefix}_{digest}"


def download_raw_datasets(force: bool = False) -> Dict[str, Path]:
    """Download Vimuseum_QA.json and Vimuseum_QA_v2.json into data/raw/."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    paths: Dict[str, Path] = {}
    for filename, url in DATASET_URLS.items():
        target = RAW_DIR / filename
        if target.exists() and not force:
            print(f"[skip] Already exists: {target}")
            paths[filename] = target
            continue
        print(f"[download] Fetching {filename} ...")
        req = urllib.request.Request(url, headers={"User-Agent": "SmartMuseum-KGBuilder/1.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            content = resp.read().decode("utf-8")
        parsed = json.loads(content)
        target.write_text(json.dumps(parsed, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[saved] {target} ({len(parsed)} records)")
        paths[filename] = target
    return paths


def load_and_dedupe(raw_paths: Dict[str, Path]) -> List[Dict[str, Any]]:
    """Load v1 + v2 raw JSON files and deduplicate by normalized query."""
    merged: List[Dict[str, Any]] = []
    seen_queries: Set[str] = set()
    for source_name, path in raw_paths.items():
        records = json.loads(path.read_text(encoding="utf-8"))
        for idx, item in enumerate(records):
            query = (item.get("query") or "").strip()
            answer = (item.get("reference_answer") or "").strip()
            if not query or not answer:
                continue
            q_key = normalize_vi(query)
            if q_key in seen_queries:
                continue
            seen_queries.add(q_key)
            merged.append(
                {
                    "uid": f"{source_name.replace('.json', '')}_{item.get('id', idx)}",
                    "source_file": source_name,
                    "original_id": item.get("id"),
                    "category": item.get("category") or "artifact",
                    "query": query,
                    "intent": item.get("intent") or "factoid",
                    "entities": [e.strip() for e in (item.get("entities") or []) if isinstance(e, str) and e.strip()],
                    "reference_answer": answer,
                    "source_doc": item.get("source_doc"),
                    "difficulty": item.get("difficulty") or "medium",
                }
            )
    return merged


def split_train_test_oos(
    records: List[Dict[str, Any]],
    train_ratio: float = 0.8,
    seed: int = 42,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Split records into oos_qa and document-grouped train_qa / test_qa."""
    oos_qa: List[Dict[str, Any]] = []
    doc_groups: Dict[str, List[Dict[str, Any]]] = defaultdict(list)

    for rec in records:
        if rec["category"] == "oos" or rec["intent"] == "out_of_scope":
            oos_qa.append(rec)
            continue
        doc_name = ((rec.get("source_doc") or {}).get("name") or rec["uid"]).strip()
        doc_groups[normalize_vi(doc_name)].append(rec)

    group_keys = sorted(doc_groups.keys())
    rng = random.Random(seed)
    rng.shuffle(group_keys)

    split_idx = int(len(group_keys) * train_ratio)
    train_keys = set(group_keys[:split_idx])

    train_qa: List[Dict[str, Any]] = []
    test_qa: List[Dict[str, Any]] = []
    for k in group_keys:
        if k in train_keys:
            train_qa.extend(doc_groups[k])
        else:
            test_qa.extend(doc_groups[k])

    return train_qa, test_qa, oos_qa


def infer_entity_type(entity_name: str, record_category: str, intent: str) -> str:
    """Map an extracted entity string into the 6 ontology node types from the thesis."""
    norm = normalize_vi(entity_name)
    if any(cue in norm for cue in PERSON_CUES):
        return "person"
    if any(cue in norm for cue in MATERIAL_CUES):
        return "material"
    if any(cue in norm for cue in EVENT_CUES):
        return "event"
    if any(cue in norm for cue in DYNASTY_CUES):
        return "dynasty"
    if any(cue in norm for cue in LOCATION_CUES):
        return "gallery"
    if record_category == "figure" and len(norm.split()) <= 6:
        return "person"
    if record_category == "event":
        return "event"
    if intent == "location":
        return "gallery"
    return "artifact"


def infer_relation(src_type: str, tgt_type: str, intent: str) -> str:
    """Map source/target node types and QA intent to the 7 ontology edge relations."""
    if tgt_type == "gallery":
        return "TRƯNG_BÀY_TẠI"
    if tgt_type == "person":
        return "LIÊN_QUAN_NHÂN_VẬT"
    if tgt_type == "material":
        return "CHẾ_TÁC_TỪ"
    if tgt_type == "dynasty":
        return "THUỘC_TRIỀU_ĐẠI"
    if tgt_type == "event" or intent == "causal":
        return "GẮN_VỚI_SỰ_KIỆN"
    if src_type == "person" and tgt_type == "event":
        return "SÁNG_LẬP"
    return "GẮN_VỚI_SỰ_KIỆN"


def build_extended_kg(train_qa: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Combine core 28-node/38-edge KG from data.py with train_qa Knowledge Graph."""
    sys.path.insert(0, str(BACKEND_DIR))
    import data as core_data  # noqa: E402

    nodes_by_id: Dict[str, Dict[str, Any]] = {}
    norm_label_to_id: Dict[str, str] = {}
    edges: List[Dict[str, Any]] = []
    seen_edge_keys: Set[Tuple[str, str, str]] = set()

    for node in core_data.KG_NODES:
        nid = node["id"]
        nodes_by_id[nid] = {
            **node,
            "scope": "core",
            "aliases": [normalize_vi(node["label"])],
        }
        norm_label_to_id[normalize_vi(node["label"])] = nid

    for edge in core_data.KG_EDGES:
        edges.append({**edge, "scope": "core"})
        seen_edge_keys.add((edge["source"], edge["relation"], edge["target"]))

    def upsert_node(label: str, node_type: str, summary: str, prefix: str = "vm") -> str:
        norm = normalize_vi(label)
        if norm in norm_label_to_id:
            nid = norm_label_to_id[norm]
            if summary and len(nodes_by_id[nid].get("summary", "")) < 20:
                nodes_by_id[nid]["summary"] = summary
            return nid
        nid = make_stable_id(prefix, label)
        nodes_by_id[nid] = {
            "id": nid,
            "label": label.strip(),
            "type": node_type,
            "x": None,
            "y": None,
            "summary": summary.strip(),
            "scope": "vimuseum",
            "aliases": [norm],
        }
        norm_label_to_id[norm] = nid
        return nid

    def add_edge(source: str, relation: str, target: str, fact: str) -> None:
        if source == target:
            return
        key = (source, relation, target)
        if key in seen_edge_keys:
            return
        seen_edge_keys.add(key)
        edges.append(
            {
                "id": f"evm_{len(edges) + 1}",
                "source": source,
                "target": target,
                "relation": relation,
                "fact": fact.strip(),
                "scope": "vimuseum",
            }
        )

    doc_records: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for rec in train_qa:
        doc = rec.get("source_doc") or {}
        doc_name = (doc.get("name") or "").strip()
        if doc_name:
            doc_records[doc_name].append(rec)

    for doc_name, recs in doc_records.items():
        doc_cat = ((recs[0].get("source_doc") or {}).get("category") or "Hiện vật bảo tàng").strip()
        summary_fact = recs[0]["reference_answer"]

        gallery_id = upsert_node(
            label=f"Chuyên đề: {doc_cat}",
            node_type="gallery",
            summary=f"Nhóm trưng bày '{doc_cat}' trong bộ tri thức bảo tàng Việt Nam.",
            prefix="gal_vm",
        )
        doc_node_id = upsert_node(
            label=doc_name,
            node_type="artifact",
            summary=summary_fact,
            prefix="art_vm",
        )
        add_edge(
            source=doc_node_id,
            relation="TRƯNG_BÀY_TẠI",
            target=gallery_id,
            fact=f"{doc_name} thuộc nhóm trưng bày {doc_cat}.",
        )

        for rec in recs:
            fact = rec["reference_answer"]
            for ent in rec["entities"]:
                if len(ent) < 2:
                    continue
                if normalize_vi(ent) == normalize_vi(doc_name):
                    continue
                ent_type = infer_entity_type(ent, rec["category"], rec["intent"])
                ent_prefix = {
                    "artifact": "art_vm",
                    "person": "per_vm",
                    "event": "evt_vm",
                    "material": "mat_vm",
                    "dynasty": "dyn_vm",
                    "gallery": "gal_vm",
                }.get(ent_type, "ent_vm")
                ent_id = upsert_node(
                    label=ent,
                    node_type=ent_type,
                    summary=fact,
                    prefix=ent_prefix,
                )
                relation = infer_relation("artifact", ent_type, rec["intent"])
                add_edge(source=doc_node_id, relation=relation, target=ent_id, fact=fact)

    qa_index = [
        {
            "uid": rec["uid"],
            "query": rec["query"],
            "reference_answer": rec["reference_answer"],
            "category": rec["category"],
            "intent": rec["intent"],
            "entities": rec["entities"],
            "doc_name": (rec.get("source_doc") or {}).get("name"),
        }
        for rec in train_qa
    ]

    core_nodes_count = sum(1 for n in nodes_by_id.values() if n["scope"] == "core")
    core_edges_count = sum(1 for e in edges if e["scope"] == "core")

    return {
        "metadata": {
            "core_nodes": core_nodes_count,
            "core_edges": core_edges_count,
            "total_nodes": len(nodes_by_id),
            "total_edges": len(edges),
            "train_qa_indexed": len(qa_index),
        },
        "nodes": list(nodes_by_id.values()),
        "edges": edges,
        "qa_index": qa_index,
    }


def save_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Vimuseum_QA splits and extended Knowledge Graph.")
    parser.add_argument("--force-download", action="store_true", help="Re-download raw JSON files even if cached.")
    parser.add_argument("--train-ratio", type=float, default=0.8, help="Train split ratio by source_doc.")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for document-grouped split.")
    args = parser.parse_args()

    raw_paths = download_raw_datasets(force=args.force_download)
    records = load_and_dedupe(raw_paths)
    train_qa, test_qa, oos_qa = split_train_test_oos(records, train_ratio=args.train_ratio, seed=args.seed)

    save_json(PROCESSED_DIR / "train_qa.json", train_qa)
    save_json(PROCESSED_DIR / "test_qa.json", test_qa)
    save_json(PROCESSED_DIR / "oos_qa.json", oos_qa)

    extended_kg = build_extended_kg(train_qa)
    save_json(PROCESSED_DIR / "extended_kg.json", extended_kg)

    meta = extended_kg["metadata"]
    print("\n=== Summary ===")
    print(f"Unique records loaded : {len(records)}")
    print(f"train_qa.json         : {len(train_qa)}")
    print(f"test_qa.json          : {len(test_qa)}")
    print(f"oos_qa.json           : {len(oos_qa)}")
    print(f"Core KG (data.py)     : {meta['core_nodes']} nodes, {meta['core_edges']} edges")
    print(f"Extended KG total     : {meta['total_nodes']} nodes, {meta['total_edges']} edges")


if __name__ == "__main__":
    main()
