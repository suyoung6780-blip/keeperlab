/* KEEPER LAB — 코치룸 GK 계산 모음 (12/29 · 키퍼랩 도구와 같은 기준)
   설계서: 회사/리서치/GK도구_설계서_2026-12-29.md
   - 훈련 블록 부하: 예상 다이빙 = 다이빙/반복 × 반복 × 세트 · 계획 sRPE = 목표 RPE × 분 (Foster 외 2001)
   - MD 이름: 경기 날짜로 자동 (MD+1~+3 · MD-5~-1)
   - 선수 부하: 일지(참여 선수별 RPE · 다이빙 · 점프) + 경기 출전 → 주간 sRPE · 다이빙 · 점프 · 지난주 대비 · 계획 vs 실제
   - 측정 연구 예시 (공개 기준값 · 표본 · 출처)
   window.GK = { ... } */
(function () {
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
  const D = (s) => new Date(s + "T00:00");
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
  const monday = (s) => { const d = D(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
  const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);

  const KINDS = [["", "—", "#555"], ["WU", "워밍업", "#8b8b8b"], ["TEC", "기술", "#4fc3f7"], ["SIT", "상황", "#ff7a45"], ["GAME", "게임형", "#c6f432"], ["CD", "마무리", "#5d6470"]];
  const RPE = ["쉼", "아주 아주 쉬움", "쉬움", "보통", "조금 힘듦", "힘듦", "", "아주 힘듦", "", "", "최대"];
  const drillDive = (d) => (num(d.dpr) != null && num(d.reps) != null ? num(d.dpr) * num(d.reps) * (num(d.sets) || 1) : null);
  function sessionCalc(log) {
    const ds = log.drills || [], min = num(log.total) || ds.reduce((s, d) => s + (num(d.m) || 0), 0) || 0; // 선수 부하는 세션 전체 시간 (일지 총 시간)
    const dive = ds.reduce((s, d) => s + (drillDive(d) || 0), 0);
    const hasR = ds.some((d) => num(d.rpeT) != null), srpe = hasR ? ds.reduce((s, d) => s + (num(d.rpeT) || 0) * (num(d.m) || 0), 0) : null;
    const tm = (k) => ds.filter((d) => d.kind === k).reduce((s, d) => s + (num(d.m) || 0), 0), work = tm("TEC") + tm("SIT") + tm("GAME");
    return { min, dive, srpe, tec: work ? Math.round((tm("TEC") / work) * 100) : null, rpePlan: hasR && min ? Math.round((srpe / min) * 10) / 10 : null };
  }

  // MD 이름 (경기 날짜들 기준)
  function mdOf(date, games) {
    const ds = [...new Set(games)].filter(Boolean).sort();
    if (ds.includes(date)) return "MD";
    const prev = ds.filter((x) => x < date).pop(), next = ds.find((x) => x > date);
    const a = prev ? diff(prev, date) : null, b = next ? diff(date, next) : null;
    if (a != null && a <= 3 && (b == null || b > a)) return `MD+${a}`;
    if (b != null && b <= 7) return `MD-${b}`;
    if (a != null && a <= 7) return `MD+${a}`;
    return "";
  }
  const MD_DEF = { MD: ["경기", ""], "MD+1": ["회복", "낮음"], "MD+2": ["회복", "낮음"], "MD+3": ["배우는 날", "중간"], "MD-5": ["배우는 날", "중간"], "MD-4": ["배우는 날", "높음"], "MD-3": ["배우는 날", "높음"], "MD-2": ["경기 준비", "중간"], "MD-1": ["경기 준비", "낮음"] };
  const MD_NOTE = "기본값: 키퍼랩 제안 · 경기 전날(MD-1)이 가장 가벼웠다는 점만 스페인 · 크로아티아 · 라리가 · 스코틀랜드 GK 연구(각 3~10명)가 같아요. 가장 무거운 날은 연구마다 달랐어요.";

  // 선수 부하 줄: 일지(참여 · 선수별 RPE) + 경기 출전
  function loadRows(pid, D_) {
    const rows = [];
    (D_.logs || []).forEach((l) => {
      if (!(l.attend || []).includes(pid)) return;
      const c = sessionCalc(l), x = (l.pl || {})[pid] || {};
      const min = num(x.min) != null ? num(x.min) : c.min, rpe = num(x.rpe);
      rows.push({ date: l.date, kind: "훈련", ref: l.no || "", title: l.ko || l.en || "", min, rpe, srpe: rpe != null ? rpe * min : null, dive: num(x.dive) != null ? num(x.dive) : null, diveP: c.dive || null, jump: num(x.jump), pSrpe: c.srpe, src: l.id });
    });
    (D_.matches || []).forEach((m) => (m.gks || []).forEach((g) => {
      if (g.pid !== pid) return; const rpe = num(g.rpe), min = num(g.mins) || 0;
      rows.push({ date: m.date, kind: "경기", ref: "", title: `vs ${m.opp || ""}`, min, rpe, srpe: rpe != null ? rpe * min : null, dive: num(g.dive), diveP: null, jump: null, pSrpe: null, src: m.id });
    }));
    return rows.sort((a, b) => a.date.localeCompare(b.date));
  }
  function weeks(rows) {
    const W = {}; rows.forEach((r) => { (W[monday(r.date)] ||= []).push(r); });
    return Object.keys(W).sort().map((k) => {
      const rs = W[k], daily = [...Array(7)].map((_, i) => rs.filter((r) => r.date === add(k, i)).reduce((s, r) => s + (r.srpe || 0), 0));
      const sum = daily.reduce((a, b) => a + b, 0), mean = sum / 7, sd = Math.sqrt(daily.reduce((a, b) => a + (b - mean) ** 2, 0) / 7);
      const pl = rs.filter((r) => r.pSrpe != null);
      return { k, n: rs.length, min: rs.reduce((s, r) => s + (r.min || 0), 0), srpe: sum, dive: rs.reduce((s, r) => s + (r.dive != null ? r.dive : 0), 0), diveP: rs.reduce((s, r) => s + (r.diveP || 0), 0), jump: rs.reduce((s, r) => s + (r.jump || 0), 0),
        pSrpe: pl.length ? pl.reduce((s, r) => s + r.pSrpe, 0) : null, noRpe: rs.filter((r) => r.rpe == null).length, mono: sd > 0 ? mean / sd : null };
    });
  }
  const LOAD_NOTE = "sRPE = 느낀 힘듦(0~10) × 분 (Foster 외 2001 · 리뷰 Haddad 외 2017). GK는 RPE만으로 다이빙 부담이 다 안 잡혀서(Wright 2024, 스코틀랜드 GK 10명) 다이빙 · 점프를 같이 봐요. ACWR은 근거 비판(Impellizzeri 2020 · Lolli 2019 · Zouhal 2021)이 있어 넣지 않았어요.";

  // 측정 연구 예시 (코치룸 측정 항목 키 기준)
  const REFS = {
    sp5: { how: "광 게이트 · 앞발을 첫 게이트 0.5m 뒤 · 2회 중 최고", cv: null, refs: [["유스 14.5세 1.22±0.10초", "포르투갈 유스 GK 66명 · Rebelo-Gonçalves 2016"], ["U19 1부 1.03±0.06초", "9명 · Rebelo 2013"], ["체코 U16 1.13±0.07초", "9명 · Bujnovsky 2019"]] },
    sp10: { how: "광 게이트 · 5m와 같은 출발 · 2회 중 최고", cv: null, refs: [["유스 14.5세 2.07±0.17초", "Rebelo-Gonçalves 2016"], ["체코 U16 1.90±0.10초", "Bujnovsky 2019"]] },
    cmj: { how: "손 허리 / 팔 흔들기를 정해서 · 2회 중 최고 (점프 매트 · 앱)", cv: null, refs: [["유스 14.5세 손 허리 30.6±6.8 · 팔 흔들기 36.6±7.5cm", "포르투갈 60명 · Rebelo-Gonçalves 2016"], ["U19 1부 손 허리 41.9±6.0cm", "9명 · Rebelo 2013"], ["성인 팔 흔들기 45~48cm대 (체코 · 벨기에 · 크로아티아)", "리뷰 표에서 옮김 · 원문 대조 못 함"]] },
    lsk: { how: "LS-Keeper: 3m 앞 콘 → 2m 사이드 스텝 왕복(방향 전환 3번) → 놓인 공으로 다이빙 · 좌/우 각 2회 중 최고", cv: 4, refs: [["오른쪽 4.72±0.48 · 왼쪽 4.72±0.45초 · ICC 0.91~0.95", "포르투갈 유스 GK 66명 · Rebelo-Gonçalves 2016"]] },
    skp: { how: "S-Keeper: 3m 가속 → 콘에서 방향 전환 → 놓인 공으로 다이빙(약 10m) · 좌/우 2회 중 최고", cv: 4, refs: [["오른쪽 2.11±0.21 · 왼쪽 2.10±0.19초 · ICC 0.92~0.94", "포르투갈 유스 GK 66명 · Rebelo-Gonçalves 2016"]] },
    ttest: { how: "10m 앞 → 왼 5m → 오른 10m → 가운데 → 출발점 · 2회 중 최고", cv: null, refs: [["U19 1부 9.02±0.33 · 지역 9.39±0.46초", "Rebelo 2013"], ["벨기에 유스 U15 9.87 · U17 9.65 · U19 9.48초", "Deprez 2015 · 리뷰 표에서 옮김"]] },
    s505: { how: "180도 방향 전환 · 주발 / 반대 발", cv: null, refs: [["주발 2.59±0.11 · 반대 2.61±0.23초", "체코 U16 GK 9명 · Bujnovsky 2019"]] },
    grat: { how: "G-RAT: 별 모양 코스(가운데 3.5m · 공까지 3.5m) · 부른 공으로 다이빙해 잡고 복귀 × 3 = 1회 · 2회", cv: null, refs: [["15.3±1.1초 (주전 14.3 · 비주전 15.3) · ICC 0.94", "일본 대학 1부 GK 33명 · Abe 2022"]] },
  };
  const NEW_METRICS = [
    { k: "sp5", n: "5m 스프린트", u: "s", b: -1, cat: "체력" }, { k: "lsk", n: "LS-Keeper (측면 이동)", u: "s", b: -1, cat: "체력" }, { k: "skp", n: "S-Keeper (다이빙)", u: "s", b: -1, cat: "체력" },
    { k: "grat", n: "G-RAT (반응 · 다이빙)", u: "s", b: -1, cat: "체력" }, { k: "ttest", n: "T-test (민첩)", u: "s", b: -1, cat: "체력" }, { k: "s505", n: "505 (방향 전환)", u: "s", b: -1, cat: "체력" },
  ];
  const REF_NOTE = "연구 예시는 다른 나라 · 연령 · 대회의 평균이에요. 측정 방법이 다르면 바로 비교할 수 없어요. 킥 · 스로 · 다이빙 거리는 공개 기준이 없어요.";

  // 골문 9칸 (슈터 시점)
  const GM = [["TL", "위 왼"], ["TC", "위 가운데"], ["TR", "위 오른"], ["ML", "가운데 왼"], ["MC", "가운데"], ["MR", "가운데 오른"], ["BL", "아래 왼"], ["BC", "아래 가운데"], ["BR", "아래 오른"]];
  const RES = [["GOAL", "실점"], ["SAVE_H", "선방 (잡음)"], ["SAVE_D", "선방 (쳐냄)"], ["OFF", "빗나감"], ["BLOCK", "수비가 막음"]];
  const ACT = [["SHOT", "슛 대응"], ["ONE", "1:1"], ["CROSS", "크로스"], ["SWEEP", "박스 밖 · 뒷공간"], ["DIST", "배급"], ["ERR", "실수"]];
  function goalBy(events) { const by = {}; GM.forEach(([k]) => (by[k] = { s: 0, g: 0 })); (events || []).forEach((e) => { if (!e.gm || !by[e.gm] || !["SHOT", "ONE"].includes(e.act)) return; if (e.res === "GOAL") by[e.gm].g++; if (e.res === "SAVE_H" || e.res === "SAVE_D") by[e.gm].s++; }); return by; }
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function goalHtml(events) { const by = goalBy(events); return `<div class="gk-goal"><div class="gk-net">${GM.map(([k, nm]) => { const x = by[k], t = x.s + x.g, r = t ? Math.round((x.s / t) * 100) : null; return `<div style="--r:${r == null ? 0 : (100 - r) / 100}" title="${nm}"><b>${t ? r + "%" : "-"}</b><small>${t ? `막음 ${x.s} · 실점 ${x.g}${t < 5 ? " · 적음" : ""}` : ""}</small></div>`; }).join("")}</div><p class="sub">슈터 시점 · 칸별 선방률 (5개 미만이면 '적음')</p></div>`; }

  window.GK = { num, add, monday, diff, KINDS, RPE, drillDive, sessionCalc, mdOf, MD_DEF, MD_NOTE, loadRows, weeks, LOAD_NOTE, REFS, NEW_METRICS, REF_NOTE, GM, RES, ACT, goalBy, goalHtml };
})();
