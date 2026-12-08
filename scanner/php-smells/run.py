"""Analisis kandidat code smell PHP untuk Code Quality Lab.

Pemakaian: python3 -I run.py <folder-repo>   → JSON ke stdout.

Detektor diadaptasi dari "Code Smell Explorer" (dibagikan Bu Tien) : metrik CK + heuristik per smell
Fowler. Di sini hanya smell yang TIDAK dideteksi SonarQube yang diambil, dan semuanya diperlakukan
sebagai kandidat untuk dicek manual, bukan vonis.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import clones  # noqa: E402
import corpus  # noqa: E402
import smells  # noqa: E402

# Smell yang diambil. Long Method, Long Parameter List, Large Class, dan Duplicated Code ikut diambil karena
# ambang SonarQube jauh lebih longgar (mis. parameter baru ditandai mulai 8). Comments sudah dari SonarQube.
# Parallel Hierarchies, Global Data, dan Mysterious Name tidak dipakai: yang pertama aturannya khusus proyek
# asal, dua lainnya di luar katalog refactoring.guru.
KEEP = {
    "long-method", "long-parameter-list", "large-class", "duplicated-code",
    "primitive-obsession", "data-clumps", "switch-statements", "temporary-field", "refused-bequest",
    "alternative-classes", "divergent-change", "shotgun-surgery", "lazy-class", "speculative-generality",
    "data-class", "feature-envy", "message-chains", "middle-man", "inappropriate-intimacy",
}
MAX_FINDINGS = 500


def final_priority(f, cls):
    """Penyesuaian prioritas dari analyzer asli (tanpa tag dokumen: 'pusat' = dipakai >= 8 class)."""
    p = f["base"]
    if cls["ca"] >= 8 and p >= 3:
        p -= 1
    if f["confidence"] == "low" and p < 3:
        p = 3
    elif f["confidence"] == "medium" and p < 2:
        p = 2
    return p


def first_line(f, cls):
    for item in f.get("lines") or []:
        if item and isinstance(item[0], int):
            return item[0]
    return cls["line"]


def analyze(root):
    parsed = corpus.load(root)
    classes, _known = corpus.build_classes(parsed)
    dup, pair_lines = clones.detect(parsed)
    file_to_class = {d["file"]: fq for fq, d in classes.items()}
    findings = smells.detect_all(classes, dup, pair_lines, file_to_class)

    out = []
    for f in findings:
        if f["smell"] not in KEEP:
            continue
        cls = classes[f["class"]]
        out.append({
            "smell": f["smell"],
            "class": cls["name"],
            "file": cls["file"],
            "line": first_line(f, cls),
            "priority": final_priority(f, cls),
            "measure": f["measure"],
            "evidence": [str(e) for e in f["evidence"][:3]],
        })
    out.sort(key=lambda x: (x["priority"], x["smell"], x["file"]))
    return {"files": len(parsed), "classes": len(classes), "findings": out[:MAX_FINDINGS]}


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Pemakaian: python3 -I run.py <folder-repo>")
    json.dump(analyze(sys.argv[1]), sys.stdout, separators=(",", ":"))
