// ashrain.out — 프린트 찾기 화면(#/print[/<코드>], 2026-12-09) — 코드를 주소에 실어 열면 바로 찾는다(나중에 프린트 QR 이 여기로).
// 한 곳뿐이면 바로 그 화면으로 가며, 이 화면은 기록에서 지운다(뒤로 가기가 다시 여기로 오지 않게).
import FeatureBar from "../components/FeatureBar";
import PrintFind from "../components/PrintFind";
import { normCode } from "../lib/printfind";

export default function PrintFindPage({ hash = "", theme = "light" }) {
  const code = normCode(decodeURIComponent(hash.split("?")[0].split("/")[2] || ""));
  return (
    <>
      <FeatureBar theme={theme} title="프린트 찾기" back="#/study/av" />
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "14px 14px 40px" }}>
        <p style={{ margin: "0 2px 10px", fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
          종이 프린트 오른쪽 위의 코드를 넣으세요. 그 프린트가 앱 여러 곳에 있으면 갈 곳을 고를 수 있어요.
        </p>
        <PrintFind key={code} theme={theme} initial={code} hint={false} onGo={(href) => { if (!code) return false; location.replace(href); return true; }} />
      </div>
    </>
  );
}
