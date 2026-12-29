/* KEEPER LAB 도구 — 세션 계획표 (블록 편집기 · 12/29 전문화)
   설계서 ①: 회사/리서치/GK도구_설계서_2026-12-29.md — 칸 · 자동 계산 · 근거 문구 · 예시 세션
   data = { title, date, label, gks, age, coaches, space, md, goal, tags[], post, rpeT, diveCap,
            blocks: [{ name, kind, min, sets, reps, work, restR, restS, energy, dpr, jpr, dive, jump, rpeT, post, tags[], gkPer, equip[], org, points, img, board }] }
   (예전 저장본 { title, date, gks, coaches, space, goal, blocks:[{ name, min, org, points, img, board }] } 도 그대로 열림)
   window.KLTools.plan = { open(host, data, onSave), print(data), thumb(data), blank(), calc(data) } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, toast, modal, printHtml, prHead, prFoot, bar, padEditor } = KT._u;
  const TG = KT.tags;
  const KINDS = [["WU", "워밍업", "#8b8b8b"], ["TEC", "기술", "#4fc3f7"], ["SIT", "상황", "#ff7a45"], ["GAME", "게임형", "#c6f432"], ["CD", "마무리", "#5d6470"]];
  const KN = (k) => (KINDS.find((x) => x[0] === k) || ["", "-", "#555"]);
  const POST = [["COORD", "협응 훈련", "쉬운 조건에서 기본 동작 익히고 굳히기"], ["MV", "동작 변화 훈련", "한 기술 안에서 조건을 바꿔 흔들기 (1~2명)"], ["CX", "복합 훈련", "여러 기술을 이어서 · 더 복잡하게 (최대 4명)"], ["TEAM", "팀 훈련", "경기 국면 · 작은/큰 게임 (필드 선수와)"], ["PERF", "경기력 훈련", "경기 가까이 · 자신감 · 안정"]];
  const ENERGY = [["", "—"], ["PWR", "파워 (2~6초)"], ["PWE", "파워 지구력 (10~30초)"], ["AER", "유산소 (1분+)"]];
  const REST_TIP = { PWR: "참고: 일:쉼 1:5~10 · 회복 48~72시간", PWE: "참고: 일:쉼 1:3~5 · 회복 72시간", AER: "참고: 일:쉼 5:1 · 회복 24시간" };
  const AGES = ["", "U9 이하", "U10~12", "U13~15", "U16~18", "성인"];
  const MDS = ["", "MD+1", "MD+2", "MD+3", "MD-5", "MD-4", "MD-3", "MD-2", "MD-1", "MD", "경기 없는 주"];
  const EQUIP = ["공", "콘", "마커", "미니 허들", "높은 허들", "폴", "마네킹", "리바운더", "반응 공", "사다리", "매트", "작은 골대", "큰 골대", "조끼", "시야 방해 안경"];
  const NOTE = {
    dive: "연구 예시: 잉글랜드 프리미어리그 GK 훈련 블록 다이빙 51±11회, 작은 게임 5±3회 (White 외 2020 · 표본 수 확인 못 함). 스페인 1부 GK 3명은 세션당 약 30~60회 (Casamichana 외 2024). 유스: 스페인 1부 클럽 유스 GK 6명 평균 15.5±41.2회 (Hernández-Beltrán 외 2024). 팀 · 연령마다 달라요.",
    post: "단계 구분은 Otte · Millar · Klatt(2019)의 GK 기술 주기화 틀(PoST)을 따랐어요.",
    rest: "일:쉼 비율은 캐나다 사스캐처원 주 축구협회 GK 코칭 자료의 참고값이에요 (논문 아님).",
    tec: "연구 예시: 전문 GK 코치 15명 대부분이 훈련 절반 넘게 기술 드릴을 썼어요 (Otte 외 2020). 정답 비율은 없어요.",
    srpe: "계획 sRPE = 목표 RPE(0~10) × 분 (Foster 외 2001). 실제 값은 [부하 기록]에 적어 비교해요.",
  };
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
  const BLK = (name = "", kind = "TEC", min = 15) => ({ name, kind, min, sets: "", reps: "", work: "", restR: "", restS: "", energy: "", dpr: "", jpr: "", dive: "", jump: "", rpeT: "", post: "", tags: [], gkPer: "", equip: [], org: "", points: "", img: "", board: null });
  const blank = () => ({ title: "", date: today(), label: "", gks: "", age: "", coaches: "", space: "", md: "", goal: "", tags: [], post: "", rpeT: "", diveCap: "",
    blocks: [BLK("워밍업", "WU", 15), BLK("기술", "TEC", 20), BLK("상황", "SIT", 15), BLK("게임형", "GAME", 20), BLK("마무리", "CD", 10)] });
  // 예전 저장본 → 새 칸 채우기 (키는 그대로)
  function norm(d) {
    const p = Object.assign(blank(), clone(d || {}));
    p.tags ||= []; p.blocks = (p.blocks && p.blocks.length ? p.blocks : blank().blocks).map((b, i, a) => ({ ...BLK(), kind: b.kind || (i === 0 ? "WU" : i === a.length - 1 ? "CD" : "TEC"), ...b, tags: b.tags || [], equip: b.equip || [] }));
    return p;
  }
  const autoEnergy = (w) => (w == null ? "" : w <= 6 ? "PWR" : w <= 30 ? "PWE" : w >= 60 ? "AER" : "");
  const blockDive = (b) => (num(b.dive) != null ? num(b.dive) : num(b.dpr) != null && num(b.reps) != null ? num(b.dpr) * num(b.reps) * (num(b.sets) || 1) : null);
  const blockJump = (b) => (num(b.jump) != null ? num(b.jump) : num(b.jpr) != null && num(b.reps) != null ? num(b.jpr) * num(b.reps) * (num(b.sets) || 1) : null);
  const wr = (b) => { const w = num(b.work), r = num(b.restR); if (!w || r == null) return ""; return r === 0 ? "쉼 없음" : `1 : ${Math.round((r / w) * 10) / 10}`; };
  function calc(p) {
    const B = p.blocks || [], min = B.reduce((s, b) => s + (num(b.min) || 0), 0);
    const dive = B.reduce((s, b) => s + (blockDive(b) || 0), 0), jump = B.reduce((s, b) => s + (blockJump(b) || 0), 0);
    const hasBlockRpe = B.some((b) => num(b.rpeT) != null);
    const srpe = hasBlockRpe ? B.reduce((s, b) => s + (num(b.rpeT) != null ? num(b.rpeT) : num(p.rpeT) || 0) * (num(b.min) || 0), 0) : num(p.rpeT) != null ? num(p.rpeT) * min : null;
    const tm = (k) => B.filter((b) => b.kind === k).reduce((s, b) => s + (num(b.min) || 0), 0);
    const work = tm("TEC") + tm("SIT") + tm("GAME"), tec = work ? Math.round((tm("TEC") / work) * 100) : null;
    const cap = num(p.diveCap), over = cap != null && dive > cap;
    return { min, dive, jump, srpe: srpe == null ? null : Math.round(srpe), tec, cap, over };
  }

  // 세션 강도 그래프: 가로 = 시간(분), 막대 높이 = 목표 RPE (없으면 낮게 흐리게), 색 = 블록 종류
  function profile(p, print) {
    const B = p.blocks || [], tot = Math.max(1, B.reduce((s, b) => s + (num(b.min) || 0), 0)), W = print ? 640 : 1280, H = print ? 120 : 140, base = H - 18;
    let x = 0;
    const bars = B.map((b, i) => { const w = ((num(b.min) || 0) / tot) * W, r = num(b.rpeT) != null ? num(b.rpeT) : num(p.rpeT), h = r != null ? Math.max(6, (r / 10) * (base - 14)) : 8, c = KN(b.kind)[2];
      const s = `<rect x="${x + 1}" y="${base - h}" width="${Math.max(2, w - 2)}" height="${h}" rx="3" fill="${c}" opacity="${r != null ? 0.9 : 0.35}"><title>${esc(b.name)} · ${b.min || 0}분${r != null ? ` · RPE ${r}` : ""}</title></rect>${w > 34 ? `<text x="${x + w / 2}" y="${base + 13}" text-anchor="middle" font-size="10" fill="${print ? "#555" : "#8b8b8b"}">${i + 1}</text>` : ""}${r != null && w > 26 ? `<text x="${x + w / 2}" y="${base - h - 4}" text-anchor="middle" font-size="10" fill="${print ? "#111" : "#e8ebee"}">${r}</text>` : ""}`;
      x += w; return s; }).join("");
    return `<svg class="pl-prof" viewBox="0 0 ${W} ${H}" role="img" aria-label="세션 강도 그래프">${[2, 5, 8].map((v) => `<line x1="0" x2="${W}" y1="${base - (v / 10) * (base - 14)}" y2="${base - (v / 10) * (base - 14)}" stroke="${print ? "#ddd" : "#262626"}" stroke-dasharray="3 4" />`).join("")}<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="${print ? "#bbb" : "#333"}" />${bars}</svg>`;
  }

  // 예시 세션 (설계서 1-6 · 공개 숫자만 · 공개되지 않은 시간 · 다이빙 수는 빈칸)
  const EX = [
    { id: "base", n: "키퍼랩 기본 틀", src: "키퍼랩 제안 · 근거 아님", make: () => blank() },
    { id: "dittmer", n: "FIFA TC · Dittmer — 골문 지키기 vs 공간 지키기", src: "FIFA Training Centre (2022-01-14)", make: () => ({ ...blank(), title: "골문 지키기 vs 공간 지키기", tags: ["SD.ENGAGE.GO", "GD.SAVE.XBLOCK", "PO.ORG.LINE"], blocks: [
      { ...BLK("6v2 + GK 2 · 점유 후 슛", "SIT"), post: "TEAM", min: "", org: "다이아몬드 칸(한쪽 끝이 골에서 9m, 반대쪽 3m) · 6패스 뒤 슛 (15패스 = 1골) · 수비 2명 90초마다 교대 · 첫 1분은 끊지 않고 거리 익히기\n(시간 · 다이빙 수: 공개 안 됨)", tags: ["SD.ENGAGE.GO"] },
      { ...BLK("스루패스 → 1:1", "SIT"), post: "TEAM", min: "", org: "30×18m · 골 2개 · 스루패스 선(한 골에서 18m, 다른 골에서 12m) · 라인당 공격 3 + 수비 1 · 한쪽 2분씩 뒤 교대", points: "0~3m면 스무더", tags: ["SD.TAKEON.VS1", "GD.SAVE.XBLOCK"] },
      { ...BLK("5v5 + GK 역습 게임", "GAME"), post: "TEAM", min: "", org: "30×18m · 오프사이드 선 18m / 12m" },
      { ...BLK("10v11 · 4-4-1 깨기", "GAME"), post: "TEAM", min: "", org: "한 골 앞 6m 선 · 하프라인이 오프사이드 선", tags: ["PO.ORG.LINE"] }] }) },
    { id: "inout", n: "FIFA TC — 공 있을 때 · 없을 때 GK 위치 (GK 4명)", src: "FIFA Training Centre (2022-01-14)", make: () => ({ ...blank(), title: "공 있을 때 · 없을 때 GK 위치", gks: 4, blocks: [
      { ...BLK("GK 2v2 작은 게임", "SIT"), post: "CX", min: "", org: "18×12m · 골 뒤 5m 끝선 · 10초 안에 골 또는 드리블", points: "0~3m면 낮은 자세" },
      { ...BLK("다이아몬드 공 돌리기", "TEC"), post: "CX", min: "", dpr: 0, org: "골 앞 칸 4개 · 순서 5단계 (조건 6개 → 압박 1명 추가 등)", tags: ["AT.BUILD.SUPPORT", "AT.BUILD.RECEIVE"] },
      { ...BLK("1:1 발놀림", "TEC"), post: "MV", min: "", org: "리바운더 약 8m · GK 2명 교대" },
      { ...BLK("1:1 각도 좁히기", "SIT"), post: "CX", min: "", org: "약 25m 판 · 골 앞 6m 선 · 하프라인 마네킹 3 · 자기 진영 골 1점 / 상대 진영 2점", tags: ["SD.TAKEON.VS1"] },
      { ...BLK("먼 거리 스루 · 로빙 1:1", "SIT"), post: "CX", min: "", org: "하프 코트 · 공 시작은 하프라인 앞 약 10m 안쪽 · 3m 규칙" }] }) },
    { id: "santangelo", n: "FIFA TC · Santangelo — 빌드업 받기 · 배급", src: "FIFA Training Centre", make: () => ({ ...blank(), title: "GK 빌드업 · 받기 · 배급", tags: ["AT.BUILD.SUPPORT", "AT.FOOT.BACKPASS_S"], blocks: [
      { ...BLK("뒤에서 빌드업", "TEC"), post: "CX", min: "", org: "박스 끝 마네킹 4개 다이아몬드 · 센터백 2 · 변형 3단계 (압박 1명 → 2명 → 측면 2명 추가)" },
      { ...BLK("2+1 v 2+1 전환 위치", "GAME"), post: "TEAM", min: "", org: "약 30×20m · 골 2개 · 골 앞 5m 선에서 GK 시작 · 아웃되면 골 뒤에서 빠르게 재시작", tags: ["PO.ORG.TRANS_A", "PO.ORG.TRANS_D"] }] }) },
    { id: "post", n: "PoST 원문 수요일 세션 구조 (GK 4명)", src: "Otte 외 2019 · 분은 원문 그림에만 있어 확인 못 함", make: () => ({ ...blank(), title: "PoST 수요일 세션", gks: 4, blocks: [
      { ...BLK("짧은 워밍업 (GK가 이끔)", "WU"), min: "" }, { ...BLK("파트 1 · 복합 훈련", "TEC"), post: "CX", min: "", org: "기술 사이 변화 · 조건 · 도구 바꾸기" }, { ...BLK("파트 2 · 복합 훈련", "TEC"), post: "CX", min: "" },
      { ...BLK("파트 3 · 나눠서", "SIT"), post: "MV", min: "", org: "1 · 2파트 결과를 보고 나눔 — GK 1명은 동작 변화 훈련(MV), 나머지는 필드 선수와 4v3 전환 같은 팀 훈련(TEAM)" }] }) },
  ];

  // 키퍼랩 예시 틀 (12/29 회의: 한 번 누르고 조금 고쳐 저장 · 키퍼랩 제안 · 근거 아님)
  const TPL = [
    { id: "air", n: "공중볼", ic: "✈", make: () => ({ ...blank(), title: "공중볼 · 크로스 처리", tags: ["SD.AERIAL.CLAIM", "SD.AERIAL.PUNCH2"], blocks: [
      { ...BLK("스텝 · 점프 워밍업", "WU", 15) }, { ...BLK("하이볼 캐치 (정면 → 측면)", "TEC", 15), sets: "3", reps: "6", tags: ["SD.AERIAL.CLAIM"] },
      { ...BLK("크로스 판단 · 나갈까 말까", "SIT", 20), sets: "3", reps: "5", tags: ["SD.AERIAL.CLAIM", "SD.AERIAL.PUNCH2"] }, { ...BLK("크로스 게임", "GAME", 20) }, { ...BLK("마무리", "CD", 10) }] }) },
    { id: "one", n: "1대1", ic: "⚔", make: () => ({ ...blank(), title: "1대1 · 각도 좁히기", tags: ["SD.TAKEON.VS1", "GD.SAVE.XBLOCK"], blocks: [
      { ...BLK("발놀림 · 셋 워밍업", "WU", 15) }, { ...BLK("각도 좁히기 · 낮은 자세", "TEC", 15), sets: "3", reps: "6", dpr: "1", tags: ["SD.ENGAGE.GO"] },
      { ...BLK("1대1 막기 (X블록 · 스무더)", "SIT", 20), sets: "3", reps: "5", dpr: "1", tags: ["SD.TAKEON.VS1", "GD.SAVE.XBLOCK"] }, { ...BLK("1대1 게임", "GAME", 20) }, { ...BLK("마무리", "CD", 10) }] }) },
    { id: "build", n: "빌드업", ic: "⇄", make: () => ({ ...blank(), title: "빌드업 · 받기 · 배급", tags: ["AT.BUILD.SUPPORT", "AT.FOOT.BACKPASS_S"], blocks: [
      { ...BLK("패스 워밍업", "WU", 15) }, { ...BLK("받기 · 첫 터치 · 몸 열기", "TEC", 15), sets: "3", reps: "8", dpr: "0", tags: ["AT.BUILD.RECEIVE"] },
      { ...BLK("압박 속 빌드업 (마네킹 → 압박 1명 → 2명)", "SIT", 20), dpr: "0", tags: ["AT.BUILD.SUPPORT", "AT.FOOT.BACKPASS_S"] }, { ...BLK("빌드업 게임", "GAME", 20), dpr: "0" }, { ...BLK("마무리", "CD", 10) }] }) },
    { id: "md1", n: "경기 전날", ic: "◔", make: () => ({ ...blank(), title: "경기 전날 · 가볍게 활성화", md: "MD-1", rpeT: "3", blocks: [
      { ...BLK("활성화 워밍업", "WU", 15) }, { ...BLK("짧은 반응 · 캐치", "TEC", 15), sets: "2", reps: "5", dpr: "1", rpeT: "4" }, { ...BLK("세트피스 위치 · 지시", "SIT", 10), rpeT: "3", tags: ["SP.SET.CORNER", "SP.SET.WALL"] }, { ...BLK("마무리", "CD", 5) }] }) },
  ];
  function open(host, data, onSave) {
    let p = norm(data && data.blocks ? data : null);
    host.classList.add("kt-tool", "pl2");
    const UI = KT.ui; let B = null, headOpen = false; const more = new Set();
    const sel = (k, opts, v, attr = "k") => `<select data-${attr}="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const sumHtml = () => { const c = calc(p); return `<div class="pl-sum">
        <div><small>총 시간</small><b>${c.min}<i>분</i></b></div>
        <div class="${c.over ? "warn" : ""}"><small>다이빙 / GK</small><b>${c.dive}<i>회</i></b>${c.cap != null ? `<em>한도 ${c.cap}</em>` : ""}</div>
        <div><small>점프 / GK</small><b>${c.jump}<i>회</i></b></div>
        <div><small>계획 sRPE</small><b>${c.srpe == null ? "—" : c.srpe}<i>AU</i></b></div>
        <div><small>기술 : 상황</small><b>${c.tec == null ? "—" : `${c.tec}:${100 - c.tec}`}</b></div></div>${profile(p)}`; };
    const draw = () => {
      host.innerHTML = `<div class="pl-tpl"><span>빠른 시작</span>${TPL.map((t) => `<button type="button" data-tpl="${t.id}"><i>${t.ic}</i>${esc(t.n)}</button>`).join("")}<button type="button" class="pl-tplmore" data-ex>공개 자료 세션 ›</button></div>
        <div class="mn-card pl-head2"><input class="pl-title" data-k="title" maxlength="60" value="${esc(p.title)}" placeholder="세션 제목 (예: 하이볼 캐치)" />
          <div class="pl-hrow"><input type="date" data-k="date" value="${esc(p.date)}" />${sel("md", MDS.map((x) => [x, x || "MD —"]), p.md)}${UI.step("gks", p.gks, { label: "GK", min: 1, max: 12 })}<button type="button" class="tp-btn" data-head>${headOpen ? "접기 ▴" : "자세히 ▾"}</button></div>
          ${headOpen ? `<div class="mn-grid pl-hmore"><label class="mn-fld"><span>그룹 이름표</span><input data-k="label" maxlength="20" value="${esc(p.label)}" placeholder="U15 GK" /></label><label class="mn-fld"><span>연령대</span>${sel("age", AGES.map((x) => [x, x || "—"]), p.age)}</label><label class="mn-fld"><span>코치 · 도우미</span><input data-k="coaches" maxlength="30" value="${esc(p.coaches)}" /></label><label class="mn-fld"><span>공간</span><input data-k="space" maxlength="40" value="${esc(p.space)}" /></label>
            <label class="mn-fld span2"><span>오늘 목표</span><textarea data-k="goal" rows="2" maxlength="300">${esc(p.goal)}</textarea></label><label class="mn-fld"><span>PoST 단계</span>${sel("post", [["", "—"], ...POST.map(([a, b]) => [a, b])], p.post)}</label><div class="mn-fld"><span>다이빙 한도 / GK</span>${UI.step("diveCap", p.diveCap, { min: 0, max: 200, inc: 5 })}</div>
            <div class="mn-fld"><span>세션 RPE</span>${UI.rpe("rpeT", p.rpeT, { sm: true })}</div><div class="mn-fld span2"><span>주제 태그</span><div class="pl-tags">${TG.chips(p.tags)}<button type="button" class="mn-btn ghost sm" data-tags="head">${p.tags.length ? "고치기" : "+ 태그"}</button></div></div></div>` : ""}</div>
        ${(() => { const g = p.md && KT.md && KT.md.guide(p.md); if (!g) return ""; const tp = { "MD-1": "md1", "MD-4": "one", "MD-3": "air", "MD-2": "build" }[p.md];
          return `<div class="md-rec md-rec-bar" style="--ic:${{ L: "#4fc3f7", M: "#ffcf1f", H: "#ff7a45" }[g.int]}"><b>${p.md} 추천</b><span>강도 ${KT.md.INT_NAME[g.int]} · 다이빙 ${g.dive}</span><span>위주: ${g.focus.map(KT.md.focusName).join(" · ")}</span><small>${esc(g.tip)}</small>${tp ? `<button type="button" class="tp-btn" data-tpl="${tp}">${p.md} 틀 쓰기</button>` : ""}<button type="button" class="tp-btn" data-mdrpe>세션 RPE ${{ L: 3, M: 5, H: 7 }[g.int]}로</button></div>`; })()}
        <div class="mn-card pl-sumcard" data-r="sum">${sumHtml()}</div>
        ${p.blocks.map((b, i) => { const k = KN(b.kind), d = blockDive(b), open = more.has(i), en = b.energy || autoEnergy(num(b.work));
          return `<section class="mn-card pl-block pl-b2" data-i="${i}" style="--kc:${k[2]}">
          <div class="pl-bh"><span class="mn-num">${String(i + 1).padStart(2, "0")}</span><input class="mn-bname" data-b="name" maxlength="40" value="${esc(b.name)}" placeholder="훈련 이름" /><span class="pl-bact"><button type="button" class="mn-ic" data-act="up" ${i ? "" : "disabled"} aria-label="위로">↑</button><button type="button" class="mn-ic" data-act="down" ${i < p.blocks.length - 1 ? "" : "disabled"} aria-label="아래로">↓</button><button type="button" class="mn-ic" data-act="dup" aria-label="복사">⧉</button><button type="button" class="mn-ic" data-act="rm" aria-label="빼기">✕</button></span></div>
          ${UI.kinds("kind", b.kind, KINDS)}
          <div class="pl-steps">${UI.step("min", b.min, { label: "분", min: 0, max: 90, inc: 5 })}${UI.step("sets", b.sets, { label: "세트", min: 1, max: 10 })}${UI.step("reps", b.reps, { label: "반복", min: 1, max: 30 })}${UI.step("dpr", b.dpr, { label: "다이빙/반복", min: 0, max: 4 })}<span class="pl-dive"><small>다이빙</small><b>${d == null ? "—" : d}</b></span></div>
          ${UI.rpe("rpeT", b.rpeT, { sm: true })}
          <div class="pl-bb2"><button type="button" class="pl-board" data-act="pad">${b.img ? `<img src="${b.img}" alt="" />` : `<span>＋ 작전판 그리기</span>`}</button><textarea data-b="points" rows="3" maxlength="600" placeholder="코칭 포인트 (한 줄에 하나)">${esc(b.points)}</textarea></div>
          <button type="button" class="pl-more" data-more="${i}">${open ? "접기 ▴" : "자세히 ▾ 동작 · 쉼 · 태그 · 도구 · 진행 방법"}</button>
          ${open ? `<div class="pl-moreb"><div class="pl-steps">${UI.step("work", b.work, { label: "동작(초)", min: 1, max: 300, inc: 1 })}${UI.step("restR", b.restR, { label: "쉼(초)", min: 0, max: 600, inc: 5 })}${UI.step("restS", b.restS, { label: "세트 쉼(초)", min: 0, max: 900, inc: 15 })}${UI.step("jpr", b.jpr, { label: "점프/반복", min: 0, max: 4 })}<span class="pl-dive"><small>일 : 쉼</small><b>${wr(b) || "—"}</b></span></div>
            <div class="pl-hrow"><span class="mn-small">에너지</span>${sel("energy", ENERGY, en, "b")}<span class="mn-small">PoST</span>${sel("post", [["", "세션과 같음"], ...POST.map(([a, n]) => [a, n])], b.post, "b")}</div>
            <div class="pl-tags">${TG.chips(b.tags)}<button type="button" class="mn-btn ghost sm" data-tags="${i}">${b.tags.length ? "기술 태그" : "+ 기술 태그"}</button></div>
            <div class="pl-equip">${EQUIP.map((e) => `<button type="button" data-eq="${esc(e)}" class="${b.equip.includes(e) ? "on" : ""}">${esc(e)}</button>`).join("")}</div>
            <textarea class="pl-org" data-b="org" rows="2" maxlength="600" placeholder="진행 방법 · 배치 · 거리">${esc(b.org)}</textarea></div>` : ""}
        </section>`; }).join("")}
        <div class="pl-add">${KINDS.filter(([k]) => ["TEC", "SIT", "GAME"].includes(k)).map(([k, n, c]) => `<button type="button" data-add="${k}" style="--c:${c}">＋ ${n}</button>`).join("")}</div>
        <p class="pl-src"><button type="button" class="tp-btn" data-src>출처 · 근거</button></p>`;
      B = bar(host, () => p, onSave, print, (d) => (!d.title.trim() ? "세션 제목을 넣어 주세요" : !d.date ? "날짜를 넣어 주세요" : d.blocks.some((x) => !String(x.name).trim()) ? "훈련 이름이 빈 블록이 있어요" : ""));
      bind();
    };
    function bind() {
      const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      const refresh = () => { $("[data-r=sum]", host).innerHTML = sumHtml(); B.upd(); };
      $$("[data-k]", host).forEach((el) => (el.oninput = el.onchange = () => { p[el.dataset.k] = el.value; refresh(); }));
      // 머리 줄 (GK 수 · 한도 · 세션 RPE)
      const head = $(".pl-head2", host);
      UI.bind(head, (k, v) => { p[k] = v; refresh(); });
      $("[data-head]", host).onclick = () => { headOpen = !headOpen; re(); };
      const mr = $("[data-mdrpe]", host); if (mr) mr.onclick = () => { const g = KT.md.guide(p.md); p.rpeT = String({ L: 3, M: 5, H: 7 }[g.int]); re(); toast("세션 RPE를 추천값으로 · 키퍼랩 제안"); };
      const mds = $(".pl-head2 [data-k=md]", host); if (mds) mds.onchange = () => { p.md = mds.value; re(); };
      $$(".pl-b2", host).forEach((card) => { const i = +card.dataset.i, b = p.blocks[i];
        UI.bind(card, (k, v) => { b[k] = v; if (k === "work" && !b._enSet) b.energy = autoEnergy(num(v)); if (["kind", "sets", "reps", "dpr", "work", "restR"].includes(k)) re(); else refresh(); });
        card.querySelectorAll("[data-b]").forEach((el) => (el.oninput = el.onchange = () => { b[el.dataset.b] = el.value; if (el.dataset.b === "energy") b._enSet = true; refresh(); })); });
      $$("[data-more]", host).forEach((el) => (el.onclick = () => { const i = +el.dataset.more; more.has(i) ? more.delete(i) : more.add(i); re(); }));
      $$("[data-eq]", host).forEach((el) => (el.onclick = () => { const b = p.blocks[+el.closest("[data-i]").dataset.i], e = el.dataset.eq; b.equip = b.equip.includes(e) ? b.equip.filter((x) => x !== e) : [...b.equip, e]; el.classList.toggle("on"); B.upd(); }));
      $$("[data-tags]", host).forEach((el) => (el.onclick = () => { const t = el.dataset.tags, cur = t === "head" ? p.tags : p.blocks[+t].tags; TG.picker(cur, (v) => { if (t === "head") p.tags = v; else p.blocks[+t].tags = v; re(); }, { title: t === "head" ? "세션 주제" : `블록 ${+t + 1} 기술` }); }));
      $$("[data-act]", host).forEach((el) => (el.onclick = () => {
        const i = +el.closest("[data-i]").dataset.i, a = el.dataset.act;
        if (a === "up") [p.blocks[i - 1], p.blocks[i]] = [p.blocks[i], p.blocks[i - 1]];
        else if (a === "down") [p.blocks[i + 1], p.blocks[i]] = [p.blocks[i], p.blocks[i + 1]];
        else if (a === "dup") p.blocks.splice(i + 1, 0, { ...clone(p.blocks[i]), name: p.blocks[i].name + " (2)" });
        else if (a === "rm") { if (!confirm(`'${p.blocks[i].name || "훈련"}'을 뺄까요?`)) return; p.blocks.splice(i, 1); }
        else if (a === "pad") return padEditor(p.blocks[i], draw);
        more.clear(); re();
      }));
      $$("[data-add]", host).forEach((el) => (el.onclick = () => { const k = el.dataset.add, last = p.blocks[p.blocks.length - 1]; p.blocks.splice(last && last.kind === "CD" ? p.blocks.length - 1 : p.blocks.length, 0, BLK(KN(k)[1], k, 15)); re(); }));
      $$("[data-tpl]", host).forEach((el) => (el.onclick = () => { if (p.blocks.some((b) => b.org || b.points || b.img) && !confirm("지금 적은 내용 대신 이 틀로 바꿀까요?")) return; const t = TPL.find((x) => x.id === el.dataset.tpl); p = norm({ ...t.make(), date: p.date, md: t.make().md || p.md }); more.clear(); re(); toast(`${t.n} 틀 · 키퍼랩 예시 (근거 아님) — 고쳐서 쓰세요`); }));
      $("[data-ex]", host).onclick = () => {
        const m = modal(`<h3>공개 자료 세션</h3><p class="mn-small">공개된 구조 · 숫자만 · 없는 값은 빈칸</p><div class="pl-exlist">${EX.filter((x) => x.id !== "base").map((x) => `<button type="button" data-x="${x.id}"><b>${esc(x.n)}</b><small>${esc(x.src)}</small></button>`).join("")}</div>`);
        m.el.querySelectorAll("[data-x]").forEach((b) => (b.onclick = () => { const x = EX.find((y) => y.id === b.dataset.x); p = norm(x.make()); m.close(); more.clear(); re(); }));
      };
      $("[data-src]", host).onclick = () => modal(`<h3>출처 · 근거</h3><ul class="pl-srcl">${[TG.SOURCE, NOTE.post, NOTE.srpe, NOTE.dive, NOTE.tec, NOTE.rest].map((t) => `<li>${esc(t)}</li>`).join("")}<li>빠른 시작 틀(공중볼 · 1대1 · 빌드업 · 경기 전날)은 키퍼랩 예시예요. 근거 아님.</li></ul>`, true);
    }
    draw();
    return { get: () => clone(p) };
  }

  function print(d) {
    const p = norm(d), c = calc(p);
    const meta = [fmtD(p.date), p.md, p.label, p.age].filter(Boolean).join(" · ");
    printHtml(`${prHead("GK SESSION PLAN", p.title || "세션 계획", meta)}
      <table class="pr-info"><tr><th>총 시간</th><td>${c.min}분</td><th>골키퍼</th><td>${esc(p.gks || "-")}명</td><th>PoST</th><td>${esc((POST.find((x) => x[0] === p.post) || [, "-"])[1])}</td></tr>
        <tr><th>예상 다이빙 / GK</th><td>${c.dive}회${c.cap != null ? ` (한도 ${c.cap})` : ""}</td><th>예상 점프 / GK</th><td>${c.jump}회</td><th>계획 sRPE</th><td>${c.srpe == null ? "-" : c.srpe + " AU"}</td></tr>
        <tr><th>코치 · 도우미</th><td>${esc(p.coaches || "-")}</td><th>공간</th><td colspan="3">${esc(p.space || "-")}</td></tr>
        <tr><th>목표</th><td colspan="5">${esc(p.goal || "-").replace(/\n/g, "<br>")}</td></tr>
        ${p.tags.length ? `<tr><th>주제</th><td colspan="5">${p.tags.map((t) => esc(TG.name(t))).join(" · ")}</td></tr>` : ""}</table>
      <div class="pr-chart">${profile(p, true)}</div>
      ${p.blocks.map((b, i) => { const d1 = blockDive(b), j1 = blockJump(b), en = b.energy || autoEnergy(num(b.work));
        const load = [b.sets && `${b.sets}세트`, b.reps && `× ${b.reps}회`, b.work && `동작 ${b.work}초`, b.restR && `반복 사이 ${b.restR}초`, b.restS && `세트 사이 ${b.restS}초`, wr(b) && `일:쉼 ${wr(b)}`, en && (ENERGY.find((x) => x[0] === en) || [, ""])[1], (b.rpeT || p.rpeT) && `RPE ${b.rpeT || p.rpeT}`, d1 != null && `다이빙 ${d1}`, j1 != null && `점프 ${j1}`].filter(Boolean).join(" · ");
        return `<section class="pr-block"><h2><span>${String(i + 1).padStart(2, "0")}</span>${esc(b.name || "훈련")}<em>${esc(KN(b.kind)[1])} · ${esc(b.min || 0)}분</em></h2>
        ${load ? `<p class="pr-note">${esc(load)}</p>` : ""}${b.tags.length ? `<p class="pr-note">기술: ${b.tags.map((t) => esc(TG.name(t))).join(" · ")}</p>` : ""}${b.equip.length ? `<p class="pr-note">도구: ${b.equip.map(esc).join(" · ")}</p>` : ""}
        <div class="pr-bb">${b.img ? `<img src="${b.img}" alt="" />` : ""}<div><h3>진행 방법</h3><p>${esc(b.org || "-").replace(/\n/g, "<br>")}</p><h3>코칭 포인트</h3><ul>${(b.points || "").split("\n").filter((x) => x.trim()).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>-</li>"}</ul></div></div></section>`; }).join("")}
      <p class="pr-note">${esc(TG.SOURCE)} PoST: Otte · Millar · Klatt(2019). sRPE: Foster 외(2001). 예상 다이빙 · 점프는 계획값이에요.</p>
      ${prFoot}`);
  }
  function thumb(d) {
    const p = norm(d), c = calc(p), img = (p.blocks.find((b) => b.img) || {}).img || "";
    const t = [`${c.min}분`, p.title || "세션 계획", `${fmtD(p.date)}${p.md ? " · " + p.md : ""} · 블록 ${p.blocks.length}개${c.dive ? ` · 다이빙 ${c.dive}` : ""}`];
    t.img = img; return t;
  }
  KT.plan = { open, print, thumb, blank, calc, norm, KINDS, POST };
})();
