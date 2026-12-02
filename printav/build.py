# printav — 프린트 해설 문항 만들기
#   python3 printav/build.py <코드> … [--preview N] [--no-write]
#   → public/av-prints/<액자>-<코드>.json (컨셉 문제 초등부 FRAME "concept" 는 public/concept-sets/elem/ — cbuild.py)
#   검산이 하나라도 틀리면 파일을 쓰지 않고 끝 코드 1.
import os, sys, json, subprocess, warnings
warnings.filterwarnings("ignore")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from lib.core import Print, write_json, ROOT
from lib.origin import refuse

SCRATCH = os.environ.get("PRINTAV_SCRATCH") or os.path.join("/tmp", "printav")

def main(argv):
    skip = {i + 1 for i, a in enumerate(argv) if a in ("--preview", "--pick")}
    codes = [a for i, a in enumerate(argv) if not a.startswith("--") and i not in skip]
    prev = int(argv[argv.index("--preview") + 1]) if "--preview" in argv else 0
    write = "--no-write" not in argv
    bad = 0
    for code in codes:
        why = refuse(code)                 # 매쓰플랫에서 온 프린트 · 우리가 만들지 않은 프린트는 학생앱 해설을 만들지 않는다
        if why:
            print("   ✗", why)
            bad += 1
            continue
        P = Print(code)
        out = P.build()
        frame = getattr(P.mod, "FRAME", "eprint")
        print(f"{code} {P.mod.TITLE}: {len(out)}문항 · 검산 {P.checks}식 · 오류 {len(P.errors)}" + (f" · 경고 {len(P.warns)}" if P.warns else ""))
        for e in P.errors[:25]:
            print("   ✗", e)
        for w in P.warns[:10]:
            print("   △", w)
        os.makedirs(SCRATCH, exist_ok=True)
        jf = os.path.join(SCRATCH, f"{code}.json")
        with open(jf, "w", encoding="utf-8") as f:
            json.dump([dict(it, _tag=code) for it in out], f, ensure_ascii=False)
        if P.errors:
            bad += 1
        elif write and frame != "concept":
            print("   →", os.path.relpath(write_json(P, frame), ROOT))
            bj = os.path.join(HERE, "built.json")
            built = json.load(open(bj, encoding="utf-8")) if os.path.exists(bj) else {}
            tl = getattr(P.mod, "THUMB", None)
            th = next((it for it in out if str(it.get("lab")) == str(tl)), None) if tl else None
            built[code] = {"frame": frame, "n": len(out), **({"thumb": th} if th else {})}
            with open(bj, "w", encoding="utf-8") as f:
                json.dump(built, f, ensure_ascii=False, indent=0, sort_keys=True)
        if prev:
            png = os.path.join(SCRATCH, f"{code}.png")
            sel = sys.argv[sys.argv.index("--pick") + 1] if "--pick" in sys.argv else None
            args = ["node", os.path.join(HERE, "tools", "render.mjs"), jf, png, "--n", str(prev), "--cols", "2"]
            if sel:
                args += ["--from", sel]
            env = dict(os.environ, NODE_PATH="/home/claude/.npm-global/lib/node_modules")
            subprocess.run(args, cwd=ROOT, env=env, check=False)
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
