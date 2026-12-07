#!/usr/bin/env python3
"""
Build a unified celestial catalog (OpenNGC + HYG) filtered by magnitude.
Exports to SQLite (.db/.sqlite) or JSON (.json).
"""

import argparse
import csv
import gzip
import io
import json
import sqlite3
import urllib.request
from pathlib import Path

OPENNGC_MAIN_URL = "https://raw.githubusercontent.com/mattiaverga/OpenNGC/master/database_files/NGC.csv"
OPENNGC_ADDENDUM_URL = "https://raw.githubusercontent.com/mattiaverga/OpenNGC/master/database_files/addendum.csv"
HYG_URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv"

SKIP_DSO_TYPES = {"Dup", "NonEx"}


def open_text_source(source: str) -> io.TextIOBase:
    """Open a local path or URL (supports plain .csv and .csv.gz)."""
    if source.startswith(("http://", "https://")):
        req = urllib.request.Request(source, headers={"User-Agent": "astronomy-catalog-builder/1.0"})
        raw = urllib.request.urlopen(req, timeout=60).read()
    else:
        raw = Path(source).read_bytes()

    if source.endswith(".gz") or raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    return io.StringIO(raw.decode("utf-8", errors="replace"))


def hms_to_deg(hms: str) -> float | None:
    """Convert HH:MM:SS.ss to decimal degrees (0-360)."""
    if not hms or ":" not in hms:
        return None
    h, m, s = (float(p) for p in hms.strip().split(":"))
    return round((h + m / 60.0 + s / 3600.0) * 15.0, 6)


def dms_to_deg(dms: str) -> float | None:
    """Convert ±DD:MM:SS.s to decimal degrees (-90 to +90)."""
    if not dms or ":" not in dms:
        return None
    dms = dms.strip()
    sign = -1.0 if dms.startswith("-") else 1.0
    d, m, s = (float(p) for p in dms.lstrip("+-").split(":"))
    return round(sign * (d + m / 60.0 + s / 3600.0), 6)


def parse_float(val: str) -> float | None:
    try:
        return float(val) if val and val.strip() else None
    except ValueError:
        return None


def load_openngc(sources: list[str], max_mag: float, include_unrated_dso: bool) -> list[dict]:
    records = []
    for src in sources:
        with open_text_source(src) as f:
            reader = csv.DictReader(f, delimiter=";")
            for row in reader:
                obj_type = (row.get("Type") or "").strip()
                if obj_type in SKIP_DSO_TYPES:
                    continue

                ra_deg = hms_to_deg(row.get("RA", ""))
                dec_deg = dms_to_deg(row.get("Dec", ""))
                if ra_deg is None or dec_deg is None:
                    continue

                v_mag = parse_float(row.get("V-Mag", ""))
                b_mag = parse_float(row.get("B-Mag", ""))
                mag = v_mag if v_mag is not None else b_mag

                if mag is None and not include_unrated_dso:
                    continue
                if mag is not None and mag > max_mag:
                    continue

                messier = (row.get("M") or "").strip()
                messier_id = f"M{int(messier)}" if messier.isdigit() else None
                common = (row.get("Common names") or "").strip() or None

                records.append({
                    "id": row["Name"].strip(),
                    "catalog": "OpenNGC",
                    "category": "DSO",
                    "obj_type": obj_type,
                    "name": common or messier_id or row["Name"].strip(),
                    "messier": messier_id,
                    "constellation": (row.get("Const") or "").strip() or None,
                    "ra_deg": ra_deg,
                    "dec_deg": dec_deg,
                    "mag": mag,
                    "maj_ax_arcmin": parse_float(row.get("MajAx", "")),
                    "min_ax_arcmin": parse_float(row.get("MinAx", "")),
                    "color_index": None,
                })
    return records


def load_hyg(source: str, max_mag: float) -> list[dict]:
    records = []
    with open_text_source(source) as f:
        reader = csv.DictReader(f, delimiter=",")
        for row in reader:
            # Skip the Sun (moving Solar System object)
            if row.get("proper") == "Sol" or row.get("id") == "0":
                continue

            mag = parse_float(row.get("mag", ""))
            if mag is None or mag > max_mag:
                continue

            ra_hr = parse_float(row.get("ra", ""))
            dec_deg = parse_float(row.get("dec", ""))
            if ra_hr is None or dec_deg is None:
                continue

            proper = (row.get("proper") or "").strip()
            bf = (row.get("bf") or "").strip()
            hip = (row.get("hip") or "").strip()
            star_id = f"HIP{hip}" if hip else f"HYG{row['id']}"

            records.append({
                "id": star_id,
                "catalog": "HYG",
                "category": "Star",
                "obj_type": "Star",
                "name": proper or bf or star_id,
                "messier": None,
                "constellation": (row.get("con") or "").strip() or None,
                "ra_deg": round(ra_hr * 15.0, 6),
                "dec_deg": round(dec_deg, 6),
                "mag": mag,
                "maj_ax_arcmin": None,
                "min_ax_arcmin": None,
                "color_index": parse_float(row.get("ci", "")),
            })
    return records


def export_sqlite(records: list[dict], out_path: Path) -> None:
    if out_path.exists():
        out_path.unlink()

    conn = sqlite3.connect(out_path)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE celestial_objects (
            id TEXT PRIMARY KEY,
            catalog TEXT NOT NULL,
            category TEXT NOT NULL,
            obj_type TEXT NOT NULL,
            name TEXT NOT NULL,
            messier TEXT,
            constellation TEXT,
            ra_deg REAL NOT NULL,
            dec_deg REAL NOT NULL,
            mag REAL,
            maj_ax_arcmin REAL,
            min_ax_arcmin REAL,
            color_index REAL
        )
    """)

    cur.executemany("""
        INSERT OR REPLACE INTO celestial_objects VALUES (
            :id, :catalog, :category, :obj_type, :name, :messier,
            :constellation, :ra_deg, :dec_deg, :mag,
            :maj_ax_arcmin, :min_ax_arcmin, :color_index
        )
    """, records)

    # Indexes for fast sky-region, brightness, and search queries
    cur.execute("CREATE INDEX idx_mag ON celestial_objects (mag)")
    cur.execute("CREATE INDEX idx_category ON celestial_objects (category, obj_type)")
    cur.execute("CREATE INDEX idx_coords ON celestial_objects (ra_deg, dec_deg)")
    cur.execute("CREATE INDEX idx_constellation ON celestial_objects (constellation)")
    conn.commit()
    conn.close()


def export_json(records: list[dict], out_path: Path) -> None:
    out_path.write_text(json.dumps(records, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Filter OpenNGC + HYG catalogs by magnitude.")
    parser.add_argument("--max-mag", type=float, default=10.0, help="Faintest magnitude to keep (default: 10.0)")
    parser.add_argument("--out", type=Path, default=Path("catalog.sqlite"), help="Output file (.sqlite/.db or .json)")
    parser.add_argument("--ngc", default=OPENNGC_MAIN_URL, help="Local path or URL to NGC.csv")
    parser.add_argument("--addendum", default=OPENNGC_ADDENDUM_URL, help="Local path or URL to addendum.csv")
    parser.add_argument("--hyg", default=HYG_URL, help="Local path or URL to a HYG CSV (optionally gzipped)")
    parser.add_argument("--include-unrated-dso", action="store_true", help="Keep DSOs with missing magnitude")
    args = parser.parse_args()

    print(f"Loading OpenNGC (mag <= {args.max_mag})...")
    dsos = load_openngc([args.ngc, args.addendum], args.max_mag, args.include_unrated_dso)

    print(f"Loading HYG (mag <= {args.max_mag})...")
    stars = load_hyg(args.hyg, args.max_mag)

    all_objects = dsos + stars
    all_objects.sort(key=lambda r: (r["mag"] is None, r["mag"] or 99.0))

    if args.out.suffix.lower() == ".json":
        export_json(all_objects, args.out)
    else:
        export_sqlite(all_objects, args.out)

    print(f"Done! Exported {len(dsos)} DSOs and {len(stars)} stars ({len(all_objects)} total) to {args.out}")


if __name__ == "__main__":
    main()
