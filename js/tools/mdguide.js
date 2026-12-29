/* KEEPER LAB — MD(경기일) 추천 기준 (12/29 · 키퍼랩 제안 · 규칙 기반 · 무료)
   근거: 경기 전날(MD-1)이 가장 가벼웠다는 점만 GK 연구 4편이 같음 (스페인 · 크로아티아 · 라리가 · 스코틀랜드). 나머지 날의 강도 · 위주는 키퍼랩 제안.
   쓰는 곳: 코칭 SESSION · WEEK (홈페이지) · 코치룸 MD 계획 · AI 리포트
   window.KLTools.md = { GUIDE, FOCUS, guide(md), focusName(k), SKILL_FOCUS, NOTE } */
(function () {
  const KT = (window.KLTools = window.KLTools || {});
  // 주제 버튼 (날마다 · 세션마다 고르는 '위주')
  const FOCUS = [
    ["dive", "다이빙 선방", "GD.BODY.DIVING"], ["one", "1:1", "SD.TAKEON.VS1"], ["air", "공중볼 · 크로스", "SD.AERIAL.CLAIM"], ["catch", "캐칭 · 핸들링", "GD.SAVE.RETAIN"],
    ["set", "셋 · 위치", "PO.ORG.HIGH"], ["build", "빌드업 · 받기", "AT.BUILD.SUPPORT"], ["dist", "배급 (킥 · 스로)", "AT.FOOT.GOALKICK_L"], ["sweep", "스위핑 · 뒷공간", "SD.ENGAGE.GO"],
    ["sp", "세트피스 · 벽", "SP.SET.WALL"], ["react", "반응 · 짧은 스텝", "GD.BODY.STANDING"], ["comm", "말 · 지시", "PO.ORG.COMM"], ["mind", "루틴 · 자신감", ""],
    ["video", "영상 돌아보기", ""], ["rec", "회복 · 가볍게", ""],
  ];
  const focusName = (k) => (FOCUS.find((x) => x[0] === k) || [, k])[1];
  // MD별 추천 (int: L/M/H · type: REC/LEARN/PREP/OFF · focus · tip)
  const GUIDE = {
    "MD+1": { int: "L", type: "REC", focus: ["video", "rec", "catch"], dive: "최소", tip: "많이 뛴 GK는 쉬거나 가볍게 · 경기 영상 돌아보기" },
    "MD+2": { int: "L", type: "REC", focus: ["catch", "set", "rec"], dive: "적게", tip: "기본 기술 정리 · 덜 뛴 GK는 보충 훈련" },
    "MD+3": { int: "M", type: "LEARN", focus: ["catch", "react", "build"], dive: "보통", tip: "새 기술 들이기 (쉬운 조건부터)" },
    "MD-5": { int: "M", type: "LEARN", focus: ["build", "catch", "set"], dive: "보통", tip: "기술 반복 · 볼륨 천천히 올리기" },
    "MD-4": { int: "H", type: "LEARN", focus: ["dive", "one", "air"], dive: "많이 (한도 안)", tip: "힘 많이 드는 기술 · 스페인 1부 GK 연구에선 이날이 가장 무거웠어요 (연구마다 달라요)" },
    "MD-3": { int: "H", type: "LEARN", focus: ["air", "sweep", "one"], dive: "보통~많이", tip: "상황 · 팀 훈련 연결 · 크로스 · 뒷공간" },
    "MD-2": { int: "M", type: "PREP", focus: ["build", "dist", "set"], dive: "적게", tip: "상대 맞춤 상황 · 볼륨 줄이기" },
    "MD-1": { int: "L", type: "PREP", focus: ["react", "sp", "comm", "mind"], dive: "최소", tip: "짧고 빠르게 · 세트피스 위치 · 자신감 (연구 4편 공통: 가장 가벼운 날)" },
    MD: { int: "H", type: "MATCH", focus: ["mind"], dive: "-", tip: "경기 전 워밍업 루틴" },
  };
  const guide = (md) => GUIDE[md] || null;
  // 평가 항목 → 주제 · 잘 맞는 MD (키퍼랩 제안)
  const SKILL_FOCUS = { dive: ["dive", ["MD-4"]], ovo: ["one", ["MD-4", "MD-3"]], aerial: ["air", ["MD-3"]], feet: ["build", ["MD-2", "MD-5"]], set: ["set", ["MD-2", "MD+3"]], pos: ["set", ["MD-2", "MD-1"]], catch: ["catch", ["MD+3", "MD-5"]], comm: ["comm", ["MD-1"]], mental: ["mind", ["MD-1"]] };
  const INT_NAME = { L: "낮음", M: "중간", H: "높음" }, TYPE_NAME = { REC: "회복", LEARN: "배우는 날", PREP: "경기 준비", OFF: "쉼", MATCH: "경기" };
  const NOTE = "키퍼랩 추천 (규칙 기반 · 참고용). 경기 전날(MD-1)이 가장 가볍다는 점만 GK 연구 4편이 같고, 나머지는 키퍼랩 제안이에요. 선수 상태 · 일정에 맞춰 코치가 정해요.";
  KT.md = { GUIDE, FOCUS, guide, focusName, SKILL_FOCUS, INT_NAME, TYPE_NAME, NOTE };
})();
