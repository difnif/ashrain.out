# 프린트 문항을 읽어 발문 · 흐린 글씨 · 이름표 · 답을 보이기 (모듈 쓰기 전 살펴보기)
#   python3 printav/tools/dump.py <코드> [시작 번호] [개수]
import sys, os, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from lib.pdfx import meta
from lib.item import X
code = sys.argv[1]
a = int(sys.argv[2]) if len(sys.argv) > 2 else 0
n = int(sys.argv[3]) if len(sys.argv) > 3 else 9999
its = meta(code)["manifest"]["items"][a:a + n]
for it in its:
    x = X(code, it)
    q = " / ".join(l.s for l in x.lines())
    fa = " / ".join(l.s for l in x.faint_lines())
    lb = " | ".join(l.s for l in x.label_lines())
    print(f"[{it['no']}] {it.get('topic') or ''} ⇒ {it['answer']}")
    print("   Q:", q)
    if fa: print("   F:", fa)
    if lb: print("   T:", lb[:300])
    if x.pills: print("   P:", x.pills)
