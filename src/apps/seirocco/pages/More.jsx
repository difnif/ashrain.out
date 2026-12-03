// 더보기
import { Page, Card, Row, Chip } from "../../../shared/demo";

export default function More({ isAdmin }) {
  return (
    <Page title="더보기">
      <Card>
        <Row main="하소" sub="공통 광장 — 익명 고민" onClick={() => (location.hash = "#/haso")} />
        <Row main="방" sub="공통 광장 — 신문 벽" onClick={() => (location.hash = "#/bang")} />
        <Row main="마이페이지" sub="직급 · 검증 · 이용권" onClick={() => (location.hash = "#/my")} />
        <Row main="문의" sub="운영자 채널" onClick={() => (location.hash = "#/support")} />
        <Row main="게임" sub="무제 — 나 혼자인 땅의 겨울" right={<Chip tone="ac">베타</Chip>} onClick={() => (location.hash = "#/games")} />
        <Row main="해우소" sub="근심을 푸는 곳 — 스며듦(가제): 목소리가 스며드는 작은 섬" right={<Chip tone="ac">새로</Chip>} onClick={() => (location.hash = "#/haeuso")} />
        <Row main="격언 도우미" sub="그달 코드 → 격언 하나 · 보고서 문장 · 격언 1,009개 찾아보기" right={<Chip tone="ac">새로</Chip>} onClick={() => (location.hash = "#/gyeok")} />
        <Row main="강의실 모니터" sub="켜면 바로 재생 · 끝없이 — 1 원 · 2 격언 영상 · 3 원 + 격언 (격언 도우미에서 격언 띄우기)" right={<Chip tone="ac">새로</Chip>} onClick={() => (location.hash = "#/mon")} />
        <Row main="격언 녹음 창고" sub="모니터 녹음 모드로 녹음한 격언 · 목소리 학습용 내려받기 · AI 목소리 올리기" right={<Chip tone="ac">새로</Chip>} onClick={() => (location.hash = "#/gyvoice")} />
        <Row main="정반합" sub="질문으로 배우기 — 정 · 반 · 합 질문을 고르고, 직접 쓰기 (과학)" right={<Chip tone="ac">베타</Chip>} onClick={() => (location.hash = "#/jbh")} />
        <Row main="소크라테스" sub="튜터 · 이데아 · 질문평가 — AI와 문답하고 대화 흐름을 평가받기" right={<Chip tone="ac">베타</Chip>} onClick={() => (location.hash = "#/socra")} />
        {isAdmin && <Row main="폰트 창고" sub="UI 서체 수집처" right={<Chip tone="warn">관리자</Chip>} onClick={() => (location.hash = "#/fonts")} />}
      </Card>
    </Page>
  );
}
