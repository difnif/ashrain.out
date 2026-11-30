# 만든 프린트를 다시 만들어(파일은 쓰지 않고) 지금 JS 와 견주기 — lib 를 고친 뒤 다른 프린트가 바뀌었는지
#   python3 printav/tools/regress.py [코드 …]
import sys, os, json, subprocess
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(HERE)
built = json.load(open(os.path.join(HERE, "built.json")))
codes = sys.argv[1:] or sorted(built)
for code in codes:
    fr = built[code]["frame"]
    r = subprocess.run([sys.executable, "build.py", code, "--no-write"], cwd=HERE, capture_output=True, text=True)
    head = (r.stdout.strip().splitlines() or ["?"])[0]
    new = json.load(open(f"/tmp/printav/{code}.json"))
    js = open(os.path.join(ROOT, "src/features/display/prints", f"{fr}-{code}.js"), encoding="utf-8").read()
    old = [json.loads(l.strip().rstrip(",")) for l in js.splitlines() if l.startswith("  {")]
    new = [{k: v for k, v in it.items() if k != "_tag"} for it in new]
    diff = [i for i, (a, b) in enumerate(zip(old, new)) if a != b]
    print(f"{code}: {len(old)} → {len(new)} · 바뀐 문항 {len(diff)} {diff[:8]} | {head.split(':')[-1].strip()}")
