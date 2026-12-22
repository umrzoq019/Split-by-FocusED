import json, math, re
from collections import Counter
from pathlib import Path

P = Path("public/data/focused_sat_math_bank.json")
bank = json.loads(P.read_text())
qs = bank["questions"] if isinstance(bank, dict) else bank

vocab = Counter()
for q in qs:
    for w in re.findall(r"[a-zA-Z]{1,14}", q.get("stem", "")):
        lw = w.lower()
        if lw in {"a", "i"} or len(lw) >= 2:
            vocab[lw] += 1

SEED = {
    "the","and","are","two","solution","solutions","to","system","of","equations","above",
    "what","is","value","given","equation","in","for","some","constant","constants","line",
    "plane","parabola","intersects","at","exactly","one","point","points","with","no","real",
    "integer","positive","negative","greatest","largest","smallest","possible","which","has",
    "following","each","function","graph","table","shown","below","must","be","true","if","as",
}
for w in SEED:
    vocab[w] = max(vocab[w], 500)
TOTAL = sum(vocab.values()) or 1

def seg(word):
    lw = word.lower()
    if len(word) < 10 or vocab[lw] >= 8:
        return word
    n = len(lw)
    dp = [(-1e9, None)] * (n + 1)
    dp[0] = (0.0, 0)
    for i in range(1, n + 1):
        for j in range(max(0, i - 16), i):
            sub = lw[j:i]
            if len(sub) == 1 and sub not in {"a", "i"}:
                continue
            f = vocab.get(sub, 0)
            if f >= 2:
                sc = dp[j][0] + math.log((f + 1) / (TOTAL + 1000)) - 0.6
                if sc > dp[i][0]:
                    dp[i] = (sc, j)
    if dp[n][1] is None:
        return word
    out, i = [], n
    while i > 0:
        j = dp[i][1]
        out.append(word[j:i])
        i = j
    out.reverse()
    return " ".join(out) if len(out) > 1 else word

unit_cuts = glued = frac_fix = badges = 0
quarantined, kept = [], []

for q in qs:
    s = q.get("stem", "")

    # Strip chapter bleed: "3UNIT THREE\nParabolasandQuadraticFunctions"
    s2 = re.sub(r"\s*\d*\s*UNIT\s+(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN)[\s\S]*$", "", s, flags=re.I).strip()
    if s2 != s:
        unit_cuts += 1
        s = s2

    # Fix flattened fractions like "1 7 (" -> "1/7 ("
    s2 = re.sub(r"(^|[\s=+\-−(])([1-9])\s+([2-9]|1[0-9])\s+(?=\()", r"\1\2/\3 ", s)
    if s2 != s:
        frac_fix += 1
        s = s2

    # Split remaining glued English words (10+ letters)
    def fix_g(m):
        global glued
        t = m.group(0)
        r = seg(t)
        if r != t:
            glued += 1
        return r
    s = re.sub(r"[A-Za-z]{10,}", fix_g, s)
    q["stem"] = re.sub(r"[ \t]{2,}", " ", s).strip()

    # Clean choices: trailing badges + flattened "1 2" -> "1/2"
    choices = q.get("choices") or {}
    for k, v in list(choices.items()):
        vs = str(v)
        v2 = re.sub(r"\s+[EHM]\s*$", "", vs).strip()
        v2 = re.sub(r"^([−\-]?\s*)([1-9])\s+([2-9]|1[0-9])$", r"\1\2/\3", v2)
        if v2 != vs:
            badges += 1
            choices[k] = v2
    if choices:
        q["choices"] = choices

    # Quarantine flattened rational equations with destroyed fraction bars (e.g. "2x x + 3 = 1 x - 3")
    if re.search(r"\b\d*x\s+x\s*[+\-−]", q["stem"]) or re.search(r"=\s*1\s+x\s*[+\-−]", q["stem"]):
        quarantined.append(q["id"])
    else:
        kept.append(q)

if isinstance(bank, dict):
    bank["questions"] = kept
else:
    bank = kept
P.write_text(json.dumps(bank, ensure_ascii=False, indent=2))
print(f"UNIT bleeds cut: {unit_cuts} | Glued split: {glued} | Fracs fixed: {frac_fix} | Choice fixes: {badges}")
print(f"Quarantined ({len(quarantined)}): {quarantined}")
print(f"Clean bank count: {len(kept)}")
