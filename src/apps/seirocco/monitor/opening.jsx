// 시록고 · 강의실 모니터 — 서막: 『중용』 23장 (모니터를 켤 때마다 맨 처음 한 번)
//   여는 말: 원문 한 줄이 한 글자씩 → 구절 아홉: 그림이 붓으로 칠해지고, 원문 구절 · 음 · 우리말이 차례로 →
//   전문: 구절 그림 아홉이 한 줄로 놓이고, 원문과 우리말 전문이 한 문장씩.
//   아래에는 내내 고리 사슬(曲 → 誠 → 形 → 著 → 明 → 動 → 變 → 化 → 至誠) — 지금 구절이 붉게, 지난 구절은 먹으로.
// 데이터 · 우리말 문장: jungyong23.js. 그림: 격언 그림 엔진(낙관 「애쉬래인」).
import { useMemo } from "react";
import { sceneLayers, drawScene } from "../gyeokeon/gyScene";
import { SEAL } from "../gyeokeon/data";
import { useSteps, Painted } from "./parts";
import { JY23, JY23_HAN, JY23_TITLE, jyEntry, jyTimeline } from "./jungyong23";

/** 우리말 문장: gloss가 있으면 그 낱말 아래에 작게 (풀이) */
function Ko({ c }) {
  if (!c.gloss) return c.ko;
  const [w, g] = c.gloss, at = c.ko.indexOf(w);
  if (at < 0) return c.ko;
  return <>{c.ko.slice(0, at)}<ruby className="mv-jy-gloss">{w}<rt>({g})</rt></ruby>{c.ko.slice(at + w.length)}</>;
}

function Chain({ at }) {
  return (
    <div className="mv-jy-chain">
      {JY23.map((c, j) => (
        <span key={j} className={"mv-jy-k" + (j === at ? " now" : j < at ? " past" : "")}>
          {j > 0 && <i>→</i>}<b>{c.key}</b>
        </span>
      ))}
    </div>
  );
}

function Line({ c, i, span }) {
  const layers = useMemo(() => sceneLayers(jyEntry(c, i), { N: c.N, seal: SEAL }), [c, i]);
  return (
    <div className={"mv-fade mv-jy-line" + (i % 2 ? " flip" : "")}>
      <div className="mv-jy-pic"><Painted layers={layers} offset={0} span={span} /></div>
      <div className="mv-jy-text">
        <p className="mv-jy-no">{i + 1} / {JY23.length}</p>
        <p className="mv-jy-han">{[...c.han].map((ch, j) => <span key={j} style={{ animationDelay: `${0.25 + j * 0.16}s` }}>{ch}</span>)}</p>
        <p className="mv-jy-eum">{c.eum}</p>
        <p className="mv-jy-ko"><Ko c={c} /></p>
      </div>
    </div>
  );
}

function Full() {
  const thumbs = useMemo(() => JY23.map((c, i) => drawScene(jyEntry(c, i), { N: c.N, seal: SEAL })), []);
  return (
    <div className="mv-fade mv-jy-full">
      <div className="mv-jy-thumbs">
        {thumbs.map((t, i) => <div key={i} className="mv-jy-th" style={{ animationDelay: `${i * 0.18}s` }} dangerouslySetInnerHTML={{ __html: t }} />)}
      </div>
      <p className="mv-jy-fhan">{JY23_HAN}</p>
      <div className="mv-jy-fko">
        {JY23.map((c, i) => <span key={i} style={{ animationDelay: `${1.6 + i * 0.9}s` }}><Ko c={c} /> </span>)}
      </div>
      <p className="mv-jy-src">— {JY23_TITLE.ko}</p>
    </div>
  );
}

export default function JYOpening({ speed = 1, paused, onDone }) {
  const segs = useMemo(() => jyTimeline(speed), [speed]);
  const durs = useMemo(() => segs.map((s) => s.dur), [segs]);
  const i = useSteps(durs, paused, onDone);
  const seg = segs[Math.min(i, segs.length - 1)];
  return (
    <div className="mv-jy">
      {seg.k === "open" && (
        <div className="mv-fade mv-jy-open">
          <p className="mv-jy-otitle">{JY23_TITLE.han}</p>
          <p className="mv-jy-ohan">
            {(() => { let n = 0; return JY23_HAN.split(" ").map((w, wi) => (
              <span key={wi} className="mv-jy-w">{[...w].map((ch) => <span key={n} className="mv-jy-c" style={{ animationDelay: `${0.6 + (n++) * 0.12}s` }}>{ch}</span>)}</span>
            )); })()}
          </p>
          <p className="mv-jy-osub">{JY23_TITLE.ko}</p>
        </div>
      )}
      {seg.k === "line" && <Line key={seg.i} c={JY23[seg.i]} i={seg.i} span={Math.round(4600 * (durs[1] / 8200))} />}
      {seg.k === "full" && <Full />}
      <Chain at={seg.k === "open" ? -1 : seg.k === "line" ? seg.i : JY23.length} />
    </div>
  );
}
