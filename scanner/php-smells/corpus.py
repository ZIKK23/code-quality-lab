"""Load the PHP sources, compute class level (CK + size) metrics."""
import os
from collections import Counter, defaultdict
from structure import parse_file, resolve, SCALARS
from mbody import analyze_method, comment_stats

# Folder repo yang di-scan. Diisi oleh run.py (argumen pertama).
ROOT = os.environ.get("SRC_ROOT") or os.getcwd()

# Yang dianalisis: kode aplikasi PHP saja. Template Blade, vendor, test, migrasi, dan cache tidak ikut
# (aturan yang sama dengan scan SonarQube di Code Quality Lab).
SKIP_DIRS = {"vendor", "node_modules", "tests", "test", "__tests__", "storage", "public", "dist", "build",
             ".git", ".next", ".scannerwork", ".sonar-home"}
# Laravel: konfigurasi, bootstrap, dan isi folder database (migrasi, seeder, data demo) bukan kode aplikasi.
SKIP_PATHS = ("bootstrap/", "config/", "database/")
MAX_FILES = 2000
MAX_BYTES = 512 * 1024


def discover(root):
    """Semua file .php kode aplikasi di repo, path relatif dengan '/'."""
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d.lower() not in SKIP_DIRS)
        for name in sorted(filenames):
            low = name.lower()
            if not low.endswith(".php") or low.endswith(".blade.php") or low.endswith("test.php"):
                continue
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            if rel.startswith(SKIP_PATHS) or os.path.getsize(full) > MAX_BYTES:
                continue
            out.append(rel)
    return out[:MAX_FILES]


# Kedalaman (jumlah leluhur) class framework yang umum. Yii 2 dari analyzer asli, Laravel ditambahkan:
# Eloquent Model dan Controller dasar.
EXT_DEPTH = {
    "yii\\db\\ActiveRecord": 4, "yii\\db\\BaseActiveRecord": 3, "yii\\base\\Model": 2,
    "yii\\web\\Controller": 3, "yii\\console\\Controller": 3, "yii\\base\\Controller": 2,
    "yii\\base\\Component": 1, "yii\\base\\BaseObject": 0, "yii\\base\\Object": 0,
    "yii\\base\\Widget": 2,
    "Illuminate\\Database\\Eloquent\\Model": 1,
    "Illuminate\\Foundation\\Auth\\User": 2,
    "Illuminate\\Routing\\Controller": 1,
    "Illuminate\\Console\\Command": 2,
    "Illuminate\\Foundation\\Http\\FormRequest": 2,
    "Illuminate\\Support\\ServiceProvider": 1,
}


def is_app_ref(name):
    """Class milik aplikasi sendiri: namespace app (Yii) atau App (Laravel)."""
    return name.lower().startswith("app\\")


def load(root=None):
    root = root or ROOT
    parsed = []
    for rel in discover(root):
        text = open(os.path.join(root, rel), encoding="utf-8", errors="replace").read()
        try:
            classes, comments, toks = parse_file(rel, text)
        except Exception:  # sintaks yang tidak dikenali lexer: lewati file ini saja
            continue
        parsed.append((rel, text, classes, comments, toks))
    return parsed


def build_classes(parsed):
    known = set()
    for rel, text, classes, comments, toks in parsed:
        for c in classes:
            known.add(c.fqcn)
    out = {}
    for rel, text, classes, comments, toks in parsed:
        lines = text.split("\n")
        tok_lines = sorted({t.line for t in toks})
        for ci in classes:
            d = class_metrics(ci, rel, lines, comments, tok_lines, known)
            out[ci.fqcn] = d
    # hierarchy
    for fq, d in out.items():
        d["parents"] = list(d["extends"])
    for fq, d in out.items():
        d["dit"] = _dit(fq, out, False)
        d["dit_app"] = _dit(fq, out, True)
        d["noc"] = 0
    for fq, d in out.items():
        for p in d["extends"]:
            if p in out:
                out[p]["noc"] += 1
    # afferent coupling (who references me, within analyzed set)
    ca = defaultdict(set)
    for fq, d in out.items():
        for r in d["out_refs"]:
            if r in out and r != fq:
                ca[r].add(fq)
    for fq, d in out.items():
        d["used_by"] = sorted(ca.get(fq, set()))
        d["ca"] = len(d["used_by"])
        d["ce"] = len(d["out_refs"])
        d["ce_app"] = len([r for r in d["out_refs"] if is_app_ref(r)])
        both = set(d["out_refs"]) | set(d["used_by"])
        d["cbo"] = len(both)
    return out, known


def _dit(fq, out, app_only):
    d = out[fq]
    if not d["extends"]:
        return 0
    best = 0
    for p in d["extends"]:
        if p in out:
            v = 1 + _dit(p, out, app_only)
        elif app_only:
            v = 1 if is_app_ref(p) else 0
        else:
            v = 1 + EXT_DEPTH.get(p, 0)
        best = max(best, v)
    return best


def class_metrics(ci, rel, lines, comments, tok_lines, known):
    d = {"fqcn": ci.fqcn, "name": ci.name, "namespace": ci.namespace, "kind": ci.kind,
         "abstract": ci.abstract, "file": rel, "line": ci.line, "end_line": ci.end_line,
         "extends": ci.extends, "implements": ci.implements, "traits": ci.traits}
    d["loc"] = ci.end_line - ci.line + 1
    cl = [x for x in tok_lines if ci.line <= x <= ci.end_line]
    d["sloc"] = len(cl)
    clines, code_c, code_ranges = comment_stats(comments, ci.line, ci.end_line)
    d["comment_lines"] = clines
    d["commented_code_lines"] = code_c
    d["commented_code_ranges"] = code_ranges
    d["comment_ratio"] = round(clines / float(clines + d["sloc"]), 3) if (clines + d["sloc"]) else 0

    methods = []
    refs = Counter()
    for m in ci.methods:
        md = analyze_method(ci, m, known)
        methods.append(md)
        for k, v in md["refs"].items():
            refs[k] += v
    for r in ci.extends + ci.implements + ci.traits:
        refs[r] += 1
    for name in ci.type_refs:
        if name.lower() not in SCALARS:
            refs[resolve(name, ci.namespace, ci.uses, known)] += 1
    refs.pop(ci.fqcn, None)
    out_refs = sorted(refs)
    d["out_refs"] = out_refs
    d["methods"] = methods
    d["nom"] = len(methods)
    d["npm"] = len([m for m in methods if m["vis"] == "public"])
    d["nof"] = len(ci.props)
    d["nof_static"] = len([p for p in ci.props if p[2]])
    d["public_fields"] = [p[0] for p in ci.props if p[1] == "public"]
    d["nconst"] = len(ci.consts)
    d["wmc"] = sum(m["cc"] for m in methods)
    d["max_cc"] = max([m["cc"] for m in methods] or [0])
    d["max_method_sloc"] = max([m["sloc"] for m in methods] or [0])
    d["avg_cc"] = round(d["wmc"] / float(len(methods)), 2) if methods else 0
    names = {m["name"].lower() for m in methods}
    called = set()
    for m in methods:
        for c in m["called"]:
            called.add(c.lower())
    d["rfc"] = len(methods) + len(called - names)
    _lcom(d, methods)
    # temporary fields: declared (non static) fields touched by exactly one non-ctor method
    temp = []
    for p in ci.props:
        if p[2]:
            continue
        users = [m["name"] for m in methods if p[0] in m["props"]]
        if len(users) == 1 and users[0].lower() not in ("__construct", "init") and not p[4]:
            temp.append(p[0])
    d["temp_fields"] = temp
    d["fields"] = [p[0] for p in ci.props]
    # aggregates for smell detection
    d["arr_keys"] = sum(m["arr_keys"] for m in methods)
    d["yii_app"] = sum(m["yii_app"] for m in methods)
    d["switches"] = sum(m["switches"] for m in methods)
    d["globals"] = sum(m["globals"] for m in methods)
    cond = Counter()
    for m in methods:
        for c in m["conds"]:
            if "'" in c and ("==" in c or "!=" in c or "===" in c):
                cond[c] += 1
    d["cond_repeats"] = {c: n for c, n in cond.items() if n >= 2}
    d["static_props"] = [p[0] for p in ci.props if p[2] and p[1] != "private"]
    return d


def _lcom(d, methods):
    # accessors and constructors are excluded (they make every field look like its own concern)
    inst = [m for m in methods if not m["static"] and not m["abstract"] and not m["accessor"]
            and m["name"].lower() != "__construct"]
    n = len(inst)
    p = q = 0
    for a in range(n):
        for b in range(a + 1, n):
            if set(inst[a]["props"]) & set(inst[b]["props"]):
                q += 1
            else:
                p += 1
    d["lcom1"] = max(0, p - q)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb

    by_name = {m["name"].lower(): i for i, m in enumerate(inst)}
    for a in range(n):
        for b in range(a + 1, n):
            if set(inst[a]["props"]) & set(inst[b]["props"]):
                union(a, b)
        for c in inst[a]["own_calls"]:
            j = by_name.get(c.lower())
            if j is not None:
                union(a, j)
    comps = defaultdict(list)
    for i in range(n):
        comps[find(i)].append(i)
    d["lcom4"] = len(comps) if n else 0
    stateful = [c for c in comps.values() if any(inst[i]["props"] for i in c)]
    d["lcom4_stateful"] = len(stateful) if n else 0
    d["lcom_groups"] = [[inst[i]["name"] for i in c][:8] for c in sorted(comps.values(), key=len, reverse=True)][:6]
