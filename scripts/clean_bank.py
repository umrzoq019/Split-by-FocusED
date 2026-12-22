import json, re
from collections import Counter
from pathlib import Path

BANK_PATH = Path("public/data/focused_sat_math_bank.json")
bank = json.loads(BANK_PATH.read_text())
qs = bank["questions"] if isinstance(bank, dict) else bank

# Build word frequency vocab from clean spaced words inside the bank itself
vocab = Counter()
for q in qs:
    text = q.get("stem", "") + " " + " ".join(str(v) for v in (q.get("choices") or {}).values())
    for w in re.findall(r"\b[a-zA-Z]{1,14}\b", text):
        lw = w.lower()
        if lw in {"a", "i"} or len(lw) >= 2:
            vocab[lw] += 1

COMMON_OK = {
    "the", "and", "for", "with", "that", "this", "from", "have", "has", "was", "were",
    "what", "when", "where", "which", "who", "how", "why", "is", "are", "be", "can",
    "in", "on", "at", "to", "of", "by", "as", "an", "or", "if", "no", "not", "all",
    "one", "two", "sum", "value", "values", "given", "equation", "equations", "system",
    "integer", "constant", "constants", "real", "solution", "solutions", "line", "plane",
    "parabola", "intersects", "exactly", "point", "points", "some", "following", "each",
    "function", "functions", "graph", "table", "shown", "above", "below", "must", "true",
    "possible", "largest", "smallest", "greatest", "least", "number", "numbers", "percent",
    "terms", "equal", "equals", "greater", "than", "less", "zero", "positive", "negative",
    "between", "about", "there", "their", "then", "also", "only", "both", "such", "does",
}
for w in COMMON_OK:
    vocab[w] = max(vocab[w], 500)

TOTAL_W = sum(vocab.values()) or 1

def segment_word(word: str) -> str:
    lw = word.lower()
    if len(word) < 13 or (vocab[lw] >= 5 and len(word) <= 18):
        return word
    # Keep pure words already known; otherwise run DP split
    n = len(lw)
    dp = [(-1e9, None)] * (n + 1)
    dp[0] = (0.0, 0)
    for i in range(1, n + 1):
        for j in range(max(0, i - 16), i):
            sub = lw[j:i]
            if len(sub) == 1 and sub not in {"a", "i"}:
                continue
            freq = vocab.get(sub, 0)
            if freq >= 3:
                import math
                score = dp[j][0] + math.log((freq + 1) / (TOTAL_W + 1000)) - 0.5
                if score > dp[i][0]:
                    dp[i] = (score, j)
    if dp[n][1] is None:
        return word
    parts, i = [], n
    while i > 0:
        j = dp[i][1]
        parts.append(word[j:i])
        i = j
    parts.reverse()
    if len(parts) <= 1:
        return word
    return " ".join(parts)

glued_fixes = 0
page_fixes = 0
line_fixes = 0
choice_badge_fixes = 0
quarantined = []
kept = []

for q in qs:
    s = q.get("stem", "")

    # 1. Strip trailing PDF page number + optional E/H/M difficulty tag (e.g. "124 M", "28")
    s2 = re.sub(r"([?.!])\s*\n+\s*\d{1,3}(?:\s+[EHM])?\s*$", r"\1", s)
    if s2 != s:
        page_fixes += 1
        s = s2

    # 2. Collapse broken PDF radical/operator lines & mid-sentence prose wraps
    s3 = re.sub(r"([+\-−=*/(√])\s*\n+\s*", r"\1 ", s)
    s3 = re.sub(r"\n+\s*([√+\-−=,.)])", r" \1", s3)
    s3 = re.sub(r"√\s+", "√", s3)
    s3 = re.sub(r"\n([0-9a-zA-Z]{1,3})(?=\s*\n|\s*,)", r" \1", s3)
    # Join lowercase continuation lines (e.g. "What is\nthe value of k?")
    s3 = re.sub(r"([a-zA-Z,])\n+([a-z])", r"\1 \2", s3)
    s3 = re.sub(r"\s+,", ",", s3)
    s3 = re.sub(r"[ \t]{2,}", " ", s3).strip()
    if s3 != s:
        line_fixes += 1
        s = s3

    # 3. Fix long glued English word runs (e.g. Inthegivenequation -> In the given equation)
    def fix_tok(m):
        global glued_fixes
        tok = m.group(0)
        res = segment_word(tok)
        if res != tok:
            glued_fixes += 1
        return res

    s = re.sub(r"[A-Za-z]{13,}", fix_tok, s)
    q["stem"] = s

    # 4. Strip stray trailing difficulty badge " M" / " H" / " E" from choices
    choices = q.get("choices") or {}
    for k, v in list(choices.items()):
        vs = str(v)
        v2 = re.sub(r"\s+[EHM]\s*$", "", vs)
        if v2 != vs:
            choice_badge_fixes += 1
            choices[k] = v2
    if choices:
        q["choices"] = choices

    # 5. Quarantine obvious flattened-fraction corruption
    bad = False
    if re.search(r"^\s*1\s*\n\s*[a-z]\s*\+", s):
        bad = True
    if any(re.search(r"\b\d+[a-z]\s+[a-z]\s*[−\-+]", str(v)) for v in choices.values()):
        bad = True
    if any(len(str(v)) > 140 for v in choices.values()):
        bad = True

    if bad:
        quarantined.append(q["id"])
    else:
        kept.append(q)

if isinstance(bank, dict):
    bank["questions"] = kept
else:
    bank = kept

BANK_PATH.write_text(json.dumps(bank, ensure_ascii=False, indent=2))
print(f"Page tags stripped: {page_fixes}")
print(f"Broken lines fixed: {line_fixes}")
print(f"Glued words split:  {glued_fixes}")
print(f"Choice badges cut:  {choice_badge_fixes}")
print(f"Quarantined ({len(quarantined)}): {quarantined}")
print(f"Clean bank count:   {len(kept)}")
