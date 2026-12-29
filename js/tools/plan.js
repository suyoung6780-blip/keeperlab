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

  function open(host, data, onSave) {
    let p = norm(data && data.blocks ? data : null);
    host.classList.add("kt-tool");
    let B = null;
    const sumHtml = () => { const c = calc(p); return `<div class="pl-sum">
        <div><small>총 시간</small><b>${c.min}<i>분</i></b></div>
        <div class="${c.over ? "warn" : ""}"><small>예상 다이빙 / GK</small><b>${c.dive}<i>회</i></b>${c.cap != null ? `<em>한도 ${c.cap}</em>` : ""}</div>
        <div><small>예상 점프 / GK</small><b>${c.jump}<i>회</i></b></div>
        <div><small>계획 sRPE <button type="button" class="pl-i" data-info="srpe">i</button></small><b>${c.srpe == null ? "—" : c.srpe}<i>AU</i></b></div>
        <div><small>기술 : 상황 <button type="button" class="pl-i" data-info="tec">i</button></small><b>${c.tec == null ? "—" : `${c.tec}<i>%</i> : ${100 - c.tec}<i>%</i>`}</b></div>
      </div>${c.over ? `<p class="pl-warn">예상 다이빙 ${c.dive}회가 정해 둔 한도 ${c.cap}회보다 많아요.</p>` : ""}${profile(p)}<p class="pl-legend">${KINDS.map(([k, n, col]) => `<span><i style="background:${col}"></i>${n}</span>`).join("")}<span class="mn-small">막대 높이 = 목표 RPE</span></p>`; };
    const sel = (k, opts, v, attr = "k") => `<select data-${attr}="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const info = (key) => `<button type="button" class="pl-i" data-info="${key}" aria-label="근거 보기">i</button>`;
    const draw = () => {
      host.innerHTML = `<div class="mn-card">
          <div class="pl-top"><h4>세션 정보</h4><button type="button" class="mn-btn ghost sm" data-ex>예시 세션 불러오기</button></div>
          <div class="mn-grid pl-head">
          <label class="mn-fld span2"><span>세션 제목 *</span><input data-k="title" maxlength="60" value="${esc(p.title)}" placeholder="예) 하이볼 캐치 · 크로스 처리" /></label>
          <label class="mn-fld"><span>날짜 *</span><input type="date" data-k="date" value="${esc(p.date)}" /></label>
          <label class="mn-fld"><span>경기일 기준 (MD)</span>${sel("md", MDS.map((x) => [x, x || "—"]), p.md)}</label>
          <label class="mn-fld"><span>그룹 이름표</span><input data-k="label" maxlength="20" value="${esc(p.label)}" placeholder="예) U15 GK (실명 X)" /></label>
          <label class="mn-fld"><span>연령대</span>${sel("age", AGES.map((x) => [x, x || "—"]), p.age)}</label>
          <label class="mn-fld"><span>골키퍼 인원</span><input data-k="gks" inputmode="numeric" maxlength="2" value="${esc(p.gks)}" placeholder="예) 4" /></label>
          <label class="mn-fld"><span>코치 · 도우미</span><input data-k="coaches" maxlength="30" value="${esc(p.coaches)}" placeholder="예) GK 코치 1 · 키커 1" /></label>
          <label class="mn-fld span2"><span>공간</span><input data-k="space" maxlength="40" value="${esc(p.space)}" placeholder="예) 페널티 박스 · 골대 1개" /></label>
          <label class="mn-fld span2"><span>오늘 목표</span><textarea data-k="goal" rows="2" maxlength="300" placeholder="예) 크로스 때 첫 위치 · 나갈지 말지 판단">${esc(p.goal)}</textarea></label>
          <label class="mn-fld"><span>PoST 단계 ${info("post")}</span>${sel("post", [["", "—"], ...POST.map(([a, b]) => [a, b])], p.post)}</label>
          <label class="mn-fld"><span>목표 세션 RPE (0~10)</span><input data-k="rpeT" inputmode="numeric" maxlength="2" value="${esc(p.rpeT)}" placeholder="예) 6" /></label>
          <label class="mn-fld"><span>오늘 다이빙 한도 / GK ${info("dive")}</span><input data-k="diveCap" inputmode="numeric" maxlength="3" value="${esc(p.diveCap)}" placeholder="코치가 정함 (빈칸 = 안 봄)" /></label>
          <div class="mn-fld"><span>주제 태그</span><div class="pl-tags">${TG.chips(p.tags)}<button type="button" class="mn-btn ghost sm" data-tags="head">${p.tags.length ? "고치기" : "+ 태그"}</button></div></div>
          </div></div>
        <div class="mn-card pl-sumcard" data-r="sum">${sumHtml()}</div>
        ${p.blocks.map((b, i) => { const k = KN(b.kind), d = blockDive(b), j = blockJump(b), en = b.energy || autoEnergy(num(b.work));
          return `<section class="mn-card mn-block pl-block" data-i="${i}" style="--kc:${k[2]}">
          <div class="mn-bhead"><span class="mn-num">${String(i + 1).padStart(2, "0")}</span>${sel("kind", KINDS.map(([a, n]) => [a, n]), b.kind, "b")}<input class="mn-bname" data-b="name" maxlength="40" value="${esc(b.name)}" placeholder="훈련 이름 *" /><label class="mn-min"><input data-b="min" inputmode="numeric" maxlength="3" value="${esc(b.min)}" />분</label>
            <button type="button" class="mn-ic" data-act="up" ${i ? "" : "disabled"} aria-label="위로">↑</button><button type="button" class="mn-ic" data-act="down" ${i < p.blocks.length - 1 ? "" : "disabled"} aria-label="아래로">↓</button><button type="button" class="mn-ic" data-act="dup" aria-label="복사">⧉</button><button type="button" class="mn-ic" data-act="rm" aria-label="빼기">✕</button></div>
          <div class="pl-load">
            <label><span>세트</span><input data-b="sets" inputmode="numeric" maxlength="2" value="${esc(b.sets)}" /></label>
            <label><span>반복 / 세트</span><input data-b="reps" inputmode="numeric" maxlength="2" value="${esc(b.reps)}" title="GK 1명이 하는 반복 수" /></label>
            <label><span>동작 (초)</span><input data-b="work" inputmode="numeric" maxlength="3" value="${esc(b.work)}" /></label>
            <label><span>반복 사이 쉼 (초)</span><input data-b="restR" inputmode="numeric" maxlength="3" value="${esc(b.restR)}" /></label>
            <label><span>세트 사이 쉼 (초)</span><input data-b="restS" inputmode="numeric" maxlength="3" value="${esc(b.restS)}" /></label>
            <div class="pl-auto"><span>일 : 쉼 ${info("rest")}</span><b>${wr(b) || "—"}</b></div>
            <label><span>에너지</span>${sel("energy", ENERGY, en, "b")}</label>
            <label><span>목표 RPE</span><input data-b="rpeT" inputmode="numeric" maxlength="2" value="${esc(b.rpeT)}" placeholder="${esc(p.rpeT)}" /></label>
            <label><span>다이빙 / 반복</span><input data-b="dpr" inputmode="numeric" maxlength="1" value="${esc(b.dpr)}" /></label>
            <label><span>점프 / 반복</span><input data-b="jpr" inputmode="numeric" maxlength="1" value="${esc(b.jpr)}" /></label>
            <div class="pl-auto"><span>예상 다이빙 / GK</span><b>${d == null ? "—" : d}</b></div>
            <div class="pl-auto"><span>예상 점프 / GK</span><b>${j == null ? "—" : j}</b></div>
            <label><span>PoST</span>${sel("post", [["", "세션과 같음"], ...POST.map(([a, n]) => [a, n])], b.post, "b")}</label>
            <label><span>스테이션당 GK</span><input data-b="gkPer" inputmode="numeric" maxlength="1" value="${esc(b.gkPer)}" /></label>
          </div>
          ${en && REST_TIP[en] ? `<p class="pl-tip">${REST_TIP[en]} ${info("rest")}</p>` : ""}
          <div class="pl-row2"><div class="pl-tags">${TG.chips(b.tags)}<button type="button" class="mn-btn ghost sm" data-tags="${i}">${b.tags.length ? "기술 태그 고치기" : "+ 기술 태그"}</button></div>
            <div class="pl-equip">${EQUIP.map((e) => `<button type="button" data-eq="${esc(e)}" class="${b.equip.includes(e) ? "on" : ""}">${esc(e)}</button>`).join("")}</div></div>
          <div class="mn-bbody"><div class="mn-bimg">${b.img ? `<img src="${b.img}" alt="" />` : "<span>택티컬 장면 없음</span>"}<button type="button" class="mn-btn ghost sm" data-act="pad">${b.img ? "장면 고치기" : "+ 택티컬 장면"}</button></div>
            <div class="mn-btxt"><label class="mn-fld"><span>진행 방법 · 조직</span><textarea data-b="org" rows="3" maxlength="600" placeholder="인원 배치 · 순서 · 거리 · 공간 크기">${esc(b.org)}</textarea></label>
            <label class="mn-fld"><span>코칭 포인트</span><textarea data-b="points" rows="3" maxlength="600" placeholder="한 줄에 하나씩">${esc(b.points)}</textarea></label></div></div>
        </section>`; }).join("")}
        <div class="mn-row"><button type="button" class="mn-btn ghost" data-add="TEC">+ 기술 블록</button><button type="button" class="mn-btn ghost" data-add="SIT">+ 상황 블록</button><button type="button" class="mn-btn ghost" data-add="GAME">+ 게임형 블록</button></div>
        <p class="mn-small pl-src">출처: FIFA Training Centre 골키핑 용어 · UEFA GK 코칭(2023) · PoST(Otte 외 2019) · sRPE(Foster 외 2001) · ⓘ 근거 보기</p>`;
      B = bar(host, () => p, onSave, print, (d) => (!d.title.trim() ? "세션 제목을 넣어 주세요" : !d.date ? "날짜를 넣어 주세요" : d.blocks.some((x) => !String(x.name).trim()) ? "훈련 이름이 빈 블록이 있어요" : ""));
      const refresh = () => { $("[data-r=sum]", host).innerHTML = sumHtml(); bindInfo(); B.upd(); };
      const bindInfo = () => $$("[data-info]", host).forEach((el) => (el.onclick = (e) => { e.preventDefault(); modal(`<h3>근거</h3><p class="mn-small" style="font-size:14px">${esc(NOTE[el.dataset.info] || "")}</p>`); }));
      $$("[data-k]", host).forEach((el) => (el.oninput = el.onchange = () => { const k = el.dataset.k; p[k] = ["gks", "rpeT", "diveCap"].includes(k) ? el.value.replace(/\D/g, "") : el.value; if (k === "rpeT" && +p.rpeT > 10) p.rpeT = "10"; refresh(); }));
      const NUMK = ["min", "sets", "reps", "work", "restR", "restS", "rpeT", "dpr", "jpr", "gkPer"], REDRAW = ["sets", "reps", "work", "restR", "dpr", "jpr", "kind", "energy"];
      $$("[data-b]", host).forEach((el) => {
        const h = () => { const i = +el.closest("[data-i]").dataset.i, k = el.dataset.b, b = p.blocks[i];
          b[k] = NUMK.includes(k) ? el.value.replace(/\D/g, "") : el.value; if (k === "rpeT" && +b.rpeT > 10) b.rpeT = "10";
          if (k === "work" && !b._enSet) b.energy = autoEnergy(num(b.work)); if (k === "energy") b._enSet = true;
          if (REDRAW.includes(k)) { const y = window.scrollY; draw(); window.scrollTo(0, y); const n = host.querySelector(`[data-i="${i}"] [data-b="${k}"]`); if (n && n.tagName === "INPUT") { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }
          else refresh(); };
        if (el.tagName === "SELECT") el.onchange = h; else el.oninput = h;
      });
      $$("[data-eq]", host).forEach((el) => (el.onclick = () => { const b = p.blocks[+el.closest("[data-i]").dataset.i], e = el.dataset.eq; b.equip = b.equip.includes(e) ? b.equip.filter((x) => x !== e) : [...b.equip, e]; el.classList.toggle("on"); B.upd(); }));
      $$("[data-tags]", host).forEach((el) => (el.onclick = () => { const t = el.dataset.tags, cur = t === "head" ? p.tags : p.blocks[+t].tags; TG.picker(cur, (v) => { if (t === "head") p.tags = v; else p.blocks[+t].tags = v; const y = window.scrollY; draw(); window.scrollTo(0, y); }, { title: t === "head" ? "세션 주제 태그" : `블록 ${+t + 1} 기술 태그` }); }));
      bindInfo();
      $$("[data-act]", host).forEach((el) => (el.onclick = () => {
        const i = +el.closest("[data-i]").dataset.i, a = el.dataset.act;
        if (a === "up") [p.blocks[i - 1], p.blocks[i]] = [p.blocks[i], p.blocks[i - 1]];
        else if (a === "down") [p.blocks[i + 1], p.blocks[i]] = [p.blocks[i], p.blocks[i + 1]];
        else if (a === "dup") p.blocks.splice(i + 1, 0, { ...clone(p.blocks[i]), name: p.blocks[i].name + " (2)" });
        else if (a === "rm") { if (!confirm(`'${p.blocks[i].name || "훈련"}'을 뺄까요?`)) return; p.blocks.splice(i, 1); }
        else if (a === "pad") return padEditor(p.blocks[i], draw);
        const y = window.scrollY; draw(); window.scrollTo(0, y);
      }));
      $$("[data-add]", host).forEach((el) => (el.onclick = () => { const k = el.dataset.add, last = p.blocks[p.blocks.length - 1]; p.blocks.splice(last && last.kind === "CD" ? p.blocks.length - 1 : p.blocks.length, 0, BLK(KN(k)[1], k, 15)); draw(); }));
      $("[data-ex]", host).onclick = () => {
        const m = modal(`<h3>예시 세션 불러오기</h3><p class="mn-small">공개 자료의 구조와 숫자만 옮겼어요. 공개되지 않은 값(시간 · 다이빙 수)은 빈칸이에요. 지금 적은 내용은 바뀌어요.</p>
          <div class="pl-exlist">${EX.map((x) => `<button type="button" data-x="${x.id}"><b>${esc(x.n)}</b><small>${esc(x.src)}</small></button>`).join("")}</div>`);
        m.el.querySelectorAll("[data-x]").forEach((b) => (b.onclick = () => { const x = EX.find((y) => y.id === b.dataset.x); p = norm(x.make()); m.close(); draw(); toast("예시를 불러왔어요 · 우리 팀에 맞게 고쳐 주세요"); }));
      };
    };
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
