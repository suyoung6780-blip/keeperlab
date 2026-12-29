/* KEEPER LAB 도구 — 측정 · 성장 기록 (골키퍼 한 명 · 선수 이름 칸 없음 · 12/29 보강)
   설계서 ⑥: 회사/리서치/GK도구_설계서_2026-12-29.md — 측정마다 '방법' (방법이 다르면 비교 안 함) · 공개 기준값은 연구 예시로만 · 측정 오차(CV)보다 큰 변화만 색
   data = { title, group, on[], rows: [{ date, vals: { react, sprint5, side, jump, dive, kick, throw, sprint10, ttest, s505, yoyo, sj }, meth: { key: code }, side: { key: "L|R|B" }, tries, rule, dev, surf, note }] }
   (예전 저장본 { title, group, rows:[{ date, vals, note }] } 도 그대로 열림 — 방법은 '예전 방식'으로)
   window.KLTools.measure = { open(host, data, onSave), print(data), thumb(data), blank(), MEAS } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, toast, modal, printHtml, prHead, prFoot, chart, bar } = KT._u;
  // [키, 이름, 방향(low = 낮을수록 좋음), 방법들: [코드, 이름, 단위, 한 줄 방법, CV%(측정 오차 · 없으면 null), 연구 예시[]]]
  const R = (v, who) => ({ v, who });
  const ITEMS = [
    ["react", "반응", "low", [
      ["GRAT", "G-RAT (별 모양 코스)", "초", "가운데까지 3.5m, 공까지 3.5m · 코치가 부른 공으로 다이빙해 잡고 복귀 × 3번 = 1회 · 2회 (3분 휴식)", null, [R("15.3±1.1초 (주전 14.3±0.7 / 비주전 15.3±1.0) · 신뢰도 ICC 0.94", "일본 대학 1부 남자 GK 33명, 19.6세 · Abe 외 2022")]],
      ["RAS", "RAS (신호 보고 다이빙)", "초", "신호 보고 아래 구석 단일 / 위→아래 복합 다이빙 시간", null, [R("단일: U14 1.40±0.10 · U19 1.28±0.06", "독일 유스 U19 21명 · U14 13명 · Knoop 외 2013 (리뷰 표에서 옮김)")]],
      ["LIGHT", "빛 반응 앱", "ms", "센서 · 화면 불빛 끄기", null, [R("657±96ms — 일반 학생과 차이 없음 (GK 수준을 못 가름)", "세미프로 GK 21명 · Gramage Medina 2025 학회 초록")]],
      ["OLD", "예전 방식 (키퍼랩)", "초", "지금까지 쓰던 키퍼랩 방식", null, []]]],
    ["sprint5", "5m 스프린트", "low", [
      ["GATE", "광 게이트", "초", "앞발을 첫 게이트 0.5m 뒤 · 2회 중 최고 (출발 자세 같게)", null, [R("유스 14.5세 1.22±0.10", "포르투갈 유스 GK 66명 · Rebelo-Gonçalves 외 2016"), R("U19 1부 1.03±0.06 · 지역 1.15±0.16", "U19 9+9명 · Rebelo 외 2013"), R("체코 U16 1.13±0.07", "9명 · Bujnovsky 외 2019")]],
      ["WATCH", "초시계 (예전 방식)", "초", "초시계로 잼 — 광 게이트 기록과 바로 비교할 수 없어요", null, []]]],
    ["sprint10", "10m 스프린트", "low", [
      ["GATE", "광 게이트", "초", "5m와 같은 출발 · 2회 중 최고", null, [R("유스 14.5세 2.07±0.17", "Rebelo-Gonçalves 외 2016"), R("체코 U16 1.90±0.10", "Bujnovsky 외 2019")]],
      ["WATCH", "초시계", "초", "초시계로 잼", null, []]]],
    ["side", "측면 이동", "low", [
      ["LSK", "LS-Keeper", "초", "3m 앞 콘까지 → 2m 사이드 스텝 왕복(방향 전환 3번) → 놓인 공으로 다이빙 · 좌/우 각 2회 중 최고", 4, [R("오른쪽 4.72±0.48 · 왼쪽 4.72±0.45 · ICC 0.91~0.95 · CV 약 4%", "포르투갈 유스 GK 66명, 14.5세 · Rebelo-Gonçalves 외 2016")]],
      ["OLD", "5m 왕복 (예전 방식)", "초", "키퍼랩 사이드 스텝 5m 왕복", null, []]]],
    ["jump", "점프 (CMJ)", "high", [
      ["CMJ_H", "CMJ · 손 허리", "cm", "손을 허리에 · 반동 점프 · 2회 중 최고 (점프 매트 · 앱)", null, [R("유스 14.5세 30.6±6.8", "포르투갈 60명 · Rebelo-Gonçalves 2016"), R("U19 1부 41.9±6.0", "9명 · Rebelo 2013"), R("체코 성인 40.1±3.5", "25명 · 리뷰 표에서 옮김")]],
      ["CMJ_A", "CMJ · 팔 흔들기", "cm", "팔을 흔들며 반동 점프 · 2회 중 최고", null, [R("유스 14.5세 36.6±7.5", "Rebelo-Gonçalves 2016"), R("체코 성인 45.1±3.2 · 벨기에 1부 45.6±2.6 · 크로아티아 48.5±1.5", "리뷰 표에서 옮김 (원문 대조 못 함)")]],
      ["SJ", "SJ (멈췄다 점프)", "cm", "무릎 굽힌 채 멈췄다 점프", null, [R("U19 1부 40.9±5.0", "Rebelo 2013"), R("크로아티아 성인 46.8±1.4", "리뷰 표에서 옮김")]],
      ["OLD", "제자리 점프 (예전 방식)", "cm", "방법을 정하지 않은 예전 기록", null, []]]],
    ["dive", "다이빙", "low", [
      ["SK", "S-Keeper (시간)", "초", "3m 가속 → 콘에서 방향 전환 → 놓인 공으로 다이빙(약 10m) · 좌/우 2회 중 최고", 4, [R("오른쪽 2.11±0.21 · 왼쪽 2.10±0.19 · ICC 0.92~0.94 · CV 약 4%", "포르투갈 유스 GK 66명 · Rebelo-Gonçalves 외 2016")]],
      ["DIST", "다이빙 거리 (예전 방식)", "m", "옆 셋 자세에서 다이빙해 손끝 닿은 곳까지 (출발 발 안쪽 기준) · 좌/우 — 높을수록 좋음", null, []]]],
    ["kick", "골킥 거리", "high", [["KL", "키퍼랩 방식", "m", "공 크기 고정(4/5호) · 첫 바운드 지점까지 줄자 · 3회 중 최고 · 바람 메모", null, []]]],
    ["throw", "스로 거리", "high", [["KL", "키퍼랩 방식", "m", "공 크기 고정 · 첫 바운드 지점까지 줄자 · 3회 중 최고", null, []]]],
    ["ttest", "T-test (민첩)", "low", [["STD", "T-test", "초", "10m 앞 → 왼 5m → 오른 10m → 가운데 → 출발점 · 2회 중 최고", null, [R("U19 1부 9.02±0.33 · 지역 9.39±0.46", "Rebelo 외 2013"), R("벨기에 유스 U15 9.87 · U17 9.65 · U19 9.48", "Deprez 2015 · 리뷰 표에서 옮김")]]]],
    ["s505", "505 (방향 전환)", "low", [["STD", "505", "초", "180도 방향 전환 · 주발 / 반대 발", null, [R("주발 2.59±0.11 · 반대 2.61±0.23", "체코 U16 GK 9명 · Bujnovsky 외 2019")]]]],
    ["yoyo", "Yo-Yo IR1 (참고)", "high", [["STD", "Yo-Yo IR1", "m", "2×20m 왕복 · 단계별 빨라짐", null, [R("1815±378m", "체코 U16 GK 9명 · Bujnovsky 외 2019 · 성인 프로 GK 기준은 확인 못 함")]]]],
  ];
  const IT = (k) => ITEMS.find((x) => x[0] === k);
  const DEFAULT_ON = ["react", "sprint5", "side", "jump", "dive", "kick", "throw"];
  const OLD_METH = { react: "OLD", sprint5: "WATCH", sprint10: "GATE", side: "OLD", jump: "OLD", dive: "DIST", kick: "KL", throw: "KL", ttest: "STD", s505: "STD", yoyo: "STD" };
  const MEAS = ITEMS.map(([k, n, , ms]) => [k, n, ms[0][2], "x"]); // 예전 코드 호환용
  const DEV = ["초시계", "광 게이트", "앱 (영상)", "점프 매트", "줄자"], SURF = ["인조 잔디", "천연 잔디", "실내"];
  const NOTE = "연구 예시는 다른 나라 · 연령 · 대회의 평균이에요. 측정 방법이 다르면 숫자를 바로 비교할 수 없어요. 킥 · 스로 거리, 다이빙 거리는 공개된 GK 기준이 없어 내 기록이 어떻게 변하는지로 봐 주세요.";
  const blank = () => ({ title: "", group: "", on: DEFAULT_ON.slice(), rows: [{ date: today(), vals: {}, meth: {}, side: {}, tries: "2", rule: "최고", dev: "초시계", surf: "인조 잔디", note: "" }] });
  function norm(d) { const p = Object.assign(blank(), clone(d || {})); p.on = p.on && p.on.length ? p.on : DEFAULT_ON.slice(); p.rows = (p.rows || []).map((r) => ({ meth: {}, side: {}, tries: "", rule: "", dev: "", surf: "", ...r, vals: r.vals || {} })); return p; }
  const has = (r, k) => r.vals && r.vals[k] !== "" && r.vals[k] != null;
  const methOf = (p, r, k) => (r.meth && r.meth[k]) || (p.defMeth && p.defMeth[k]) || OLD_METH[k];
  const M = (k, code) => (IT(k)[3].find((x) => x[0] === code) || IT(k)[3][0]);
  const sorted = (p) => [...p.rows].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const better = (k, code, a, b) => { const dir = k === "dive" && code === "DIST" ? "high" : IT(k)[2]; return dir === "low" ? b < a : b > a; };

  function open(host, data, onSave) {
    const p = norm(data && data.rows ? data : null);
    host.classList.add("kt-tool");
    let key = (p.on.find((k) => p.rows.some((r) => has(r, k))) || p.on[0]), B = null;
    // 12/29 누르기: 장비 · 바닥 · 시도 · 규칙 · 방법 · 좌우는 버튼 · 값은 지난 기록 옆에 [− +]
    const pick = (t, k, label, opts, v, cls = "") => `<div class="ms-pick ${cls}" data-pt="${t}" data-pk="${k}">${label ? `<span>${label}</span>` : ""}${opts.map(([a, b]) => `<button type="button" data-pv="${esc(a)}" class="${String(v ?? "") === String(a) ? "on" : ""}">${esc(b)}</button>`).join("")}</div>`;
    const prevOf = (r, k) => { const xs = sorted(p).filter((x) => x !== r && x.date <= r.date && has(x, k)); return xs.length ? xs[xs.length - 1].vals[k] : null; };
    const nnum = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
    const sel = (attr, opts, v, extra = "") => `<select ${attr} ${extra}>${opts.map(([a, b]) => `<option value="${a}" ${String(v ?? "") === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const draw = () => {
      const S = sorted(p), item = IT(key), meths = [...new Set(S.filter((r) => has(r, key)).map((r) => methOf(p, r, key)))];
      const cur = meths[meths.length - 1] || methOf(p, {}, key), mm = M(key, cur), got = S.filter((r) => has(r, key) && methOf(p, r, key) === cur);
      const first = got[0], last = got[got.length - 1], other = S.filter((r) => has(r, key) && methOf(p, r, key) !== cur).length;
      const vals = got.map((r) => +r.vals[key]), best = vals.length ? (better(key, cur, 0, 1) ? Math.max(...vals) : Math.min(...vals)) : null;
      const diff = got.length > 1 ? +(+last.vals[key] - +first.vals[key]).toFixed(2) : null, dpct = got.length > 1 && +first.vals[key] ? Math.round((diff / +first.vals[key]) * 1000) / 10 : null;
      const good = diff == null || diff === 0 ? "" : better(key, cur, +first.vals[key], +last.vals[key]) ? "up" : "down", sig = mm[4] != null && dpct != null ? Math.abs(dpct) > mm[4] : null;
      const ofBest = last && best ? Math.round(((better(key, cur, 0, 1) ? +last.vals[key] / best : best / +last.vals[key])) * 1000) / 10 : null;
      host.innerHTML = `<div class="mn-card mn-grid">
          <label class="mn-fld"><span>제목</span><input data-k="title" maxlength="40" value="${esc(p.title)}" placeholder="예) 겨울 체력 측정" /></label>
          <label class="mn-fld"><span>구분 <small>(이름 대신 · 예: U15 GK-1)</small></span><input data-k="group" maxlength="20" value="${esc(p.group)}" placeholder="예) U15 GK-1" /></label>
          <div class="mn-fld span2"><span>측정할 항목</span><div class="pl-equip">${ITEMS.map(([k, n]) => `<button type="button" data-on="${k}" class="${p.on.includes(k) ? "on" : ""}">${esc(n)}</button>`).join("")}</div></div>
        </div>
        <div class="mn-chips">${p.on.map((k) => `<button type="button" data-key="${k}" class="${k === key ? "on" : ""}">${esc(IT(k)[1])}</button>`).join("")}</div>
        <div class="mn-card"><h3 class="mn-h3">${esc(item[1])} <small>${esc(mm[1])} · ${mm[2]} · ${better(key, cur, 0, 1) ? "높을수록" : "낮을수록"} 좋아요</small></h3>
          <div class="pl-sum ms-sum"><div><small>최근</small><b>${last ? esc(last.vals[key]) : "—"}<i>${mm[2]}</i></b>${last ? `<em>${fmtD(last.date)}</em>` : ""}</div>
            <div><small>내 최고</small><b>${best == null ? "—" : best}<i>${mm[2]}</i></b>${ofBest != null ? `<em>최근 = 최고의 ${ofBest}%</em>` : ""}</div>
            <div class="${good === "up" ? "ms-up" : good === "down" ? "ms-down" : ""} ${sig === false ? "ms-flat" : ""}"><small>처음 대비</small><b>${diff == null ? "—" : `${diff > 0 ? "+" : ""}${diff}`}<i>${mm[2]}</i></b>${dpct != null ? `<em>${dpct > 0 ? "+" : ""}${dpct}% ${sig === true ? "· 측정 오차보다 큼" : sig === false ? "· 측정 오차 안 (약 " + mm[4] + "%)" : "· 오차 기준 없음"}</em>` : ""}</div></div>
          ${chart(got.map((r) => ({ x: fmtD(r.date).slice(2), y: +r.vals[key] })), mm[2])}
          ${other ? `<p class="mn-small">방법이 다른 기록 ${other}개는 이어 보지 않아요 (방법: ${meths.filter((x) => x !== cur).map((x) => esc(M(key, x)[1])).join(", ")}).</p>` : ""}
          <details class="ld-why" ${mm[5].length ? "" : ""}><summary>${esc(mm[1])} — 방법과 연구 예시</summary><p><b>방법:</b> ${esc(mm[3])}</p>${mm[5].length ? `<table class="ld-tbl">${mm[5].map((x) => `<tr><td>${esc(x.v)}</td><td class="mn-small">${esc(x.who)}</td></tr>`).join("")}</table>` : `<p>공개 기준 없음 — 내 기록이 어떻게 변하는지로 봐요.</p>`}<p class="mn-small">${esc(NOTE)}</p></details></div>
        ${p.rows.map((r, i) => `<section class="mn-card" data-i="${i}"><div class="mn-bhead"><span class="mn-num">${String(i + 1).padStart(2, "0")}</span><label class="mn-fld" style="flex:1"><input type="date" data-r="date" value="${esc(r.date)}" /></label><button type="button" class="mn-ic" data-rm aria-label="이 측정 빼기">✕</button></div>
          <div class="ms-meta2">${pick("r", "dev", "장비", DEV.map((x) => [x, x]), r.dev)}${pick("r", "surf", "바닥", SURF.map((x) => [x, x]), r.surf)}${pick("r", "tries", "시도 수", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]], r.tries)}${pick("r", "rule", "기록 규칙", [["최고", "최고"], ["평균", "평균"]], r.rule)}</div>
          <div class="ms-items">${p.on.map((k) => { const ms = IT(k)[3], c = methOf(p, r, k), mx = M(k, c);
            const pv = prevOf(r, k), stp = { "초": 0.01, ms: 10, cm: 1, m: 0.1 }[mx[2]] ?? 1;
            return `<div class="ms-it2"><div class="ms-ih"><b>${esc(IT(k)[1])}</b>${ms.length > 1 ? pick("m", k, "", ms.map(([a, b]) => [a, b]), c, "sm") : `<small>${esc(ms[0][1])}</small>`}</div>
              <div class="ms-iv"><button type="button" data-nudge="${k}" data-st="${-stp}" aria-label="빼기">−</button><input data-v="${k}" inputmode="decimal" maxlength="7" value="${esc((r.vals || {})[k] ?? "")}" placeholder="${pv != null ? "지난 " + pv : "—"}" /><em>${mx[2]}</em><button type="button" data-nudge="${k}" data-st="${stp}" aria-label="더하기">+</button>${pv != null ? `<small>지난 ${esc(pv)}</small>` : ""}</div>
              ${["side", "dive", "s505"].includes(k) ? pick("sd", k, "", [["L", "왼쪽"], ["R", "오른쪽"], ["B", "둘 다"]], (r.side || {})[k], "sm") : ""}</div>`; }).join("")}</div>
          <label class="mn-fld"><span>코치 노트</span><textarea data-r="note" rows="2" maxlength="600" placeholder="좋아진 점 · 다음에 볼 점">${esc(r.note || "")}</textarea></label></section>`).join("")}
        <button type="button" class="mn-btn ghost full" data-add>+ 측정 추가</button>
        <p class="mn-small pl-src">출처: Rebelo-Gonçalves 2016 · Rebelo 2013 · Bujnovsky 2019 · Abe 2022 · Knoop 2013 · González-Jarrín 2025 · 변화 색 = 측정 오차(CV)보다 클 때만</p>`;
      B = bar(host, () => p, onSave, print, (x) => ((x.rows || []).length ? "" : "측정을 하나 이상 넣어 주세요"));
      bind();
    };
    function bind() {
      const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      $$("[data-k]", host).forEach((i) => (i.oninput = () => { p[i.dataset.k] = i.value; B.upd(); }));
      $$("[data-on]", host).forEach((b) => (b.onclick = () => { const k = b.dataset.on; p.on = p.on.includes(k) ? p.on.filter((x) => x !== k) : ITEMS.map((x) => x[0]).filter((x) => p.on.includes(x) || x === k); if (!p.on.length) p.on = [k]; if (!p.on.includes(key)) key = p.on[0]; re(); }));
      $$("[data-key]", host).forEach((b) => (b.onclick = () => { key = b.dataset.key; re(); }));
      $$("[data-i]", host).forEach((sec) => {
        const r = p.rows[+sec.dataset.i];
        $$("[data-r]", sec).forEach((i) => (i.oninput = i.onchange = (e) => { r[i.dataset.r] = i.value; B.upd(); if (i.dataset.r === "date" && e.type === "change") re(); }));
        $$("[data-v]", sec).forEach((i) => (i.onchange = () => { i.value = i.value.replace(/[^\d.]/g, ""); r.vals[i.dataset.v] = i.value; re(); }));
        $$("[data-m]", sec).forEach((s) => (s.onchange = () => { r.meth = { ...(r.meth || {}), [s.dataset.m]: s.value }; p.defMeth = { ...(p.defMeth || {}), [s.dataset.m]: s.value }; re(); }));
        $$("[data-sd]", sec).forEach((s) => (s.onchange = () => { r.side = { ...(r.side || {}), [s.dataset.sd]: s.value }; B.upd(); }));
        $$("[data-pt]", sec).forEach((g) => $$("[data-pv]", g).forEach((b) => (b.onclick = () => { const t = g.dataset.pt, k = g.dataset.pk, v = b.dataset.pv;
          if (t === "r") r[k] = r[k] === v ? "" : v; else if (t === "m") { r.meth = { ...(r.meth || {}), [k]: v }; p.defMeth = { ...(p.defMeth || {}), [k]: v }; } else if (t === "sd") r.side = { ...(r.side || {}), [k]: (r.side || {})[k] === v ? "" : v };
          re(); })));
        $$("[data-nudge]", sec).forEach((b) => (b.onclick = () => { const k = b.dataset.nudge, st = +b.dataset.st, base = nnum((r.vals || {})[k]) ?? nnum(prevOf(r, k)) ?? 0, dec = (String(Math.abs(st)).split(".")[1] || "").length; r.vals = r.vals || {}; r.vals[k] = String(Math.max(0, +(base + st).toFixed(dec))); re(); }));
        $("[data-rm]", sec).onclick = () => { if (!confirm("이 측정을 뺄까요?")) return; p.rows.splice(+sec.dataset.i, 1); re(); };
      });
      $("[data-add]", host).onclick = () => { const l = p.rows[p.rows.length - 1] || {}; p.rows.push({ date: today(), vals: {}, meth: { ...(l.meth || {}) }, side: {}, tries: l.tries || "2", rule: l.rule || "최고", dev: l.dev || "", surf: l.surf || "", note: "" }); re(); };
    }
    draw();
    return { get: () => clone(p) };
  }

  function print(d) {
    const p = norm(d), S = sorted(p);
    printHtml(`${prHead("GK TEST · GROWTH REPORT", `${p.title || "측정 · 성장 기록"}${p.group ? ` · ${esc(p.group)}` : ""}`, S.length ? `${fmtD(S[0].date)} ~ ${fmtD(S[S.length - 1].date)}` : "")}
      <table class="pr-tbl"><tr><th>날짜</th>${p.on.map((k) => `<th>${esc(IT(k)[1])}</th>`).join("")}<th>장비 · 바닥</th></tr>${S.map((r) => `<tr><td>${fmtD(r.date)}</td>${p.on.map((k) => { const mx = M(k, methOf(p, r, k)); return `<td>${has(r, k) ? `${esc(r.vals[k])}${mx[2]}<br><small>${esc(mx[1])}${(r.side || {})[k] ? " · " + ({ L: "왼", R: "오른", B: "둘 다" }[r.side[k]] || "") : ""}</small>` : ""}</td>`; }).join("")}<td>${esc([r.dev, r.surf].filter(Boolean).join(" · "))}</td></tr>`).join("")}</table>
      ${p.on.map((k) => { const ms = [...new Set(S.filter((r) => has(r, k)).map((r) => methOf(p, r, k)))]; return ms.map((c) => { const g = S.filter((r) => has(r, k) && methOf(p, r, k) === c); return g.length > 1 ? `<div class="pr-chart"><h3>${esc(IT(k)[1])} · ${esc(M(k, c)[1])} (${M(k, c)[2]})</h3>${chart(g.map((r) => ({ x: fmtD(r.date).slice(2), y: +r.vals[k] })), M(k, c)[2], 0, true)}</div>` : ""; }).join(""); }).join("")}
      <h3 class="pr-h3">코치 노트</h3>${S.filter((r) => r.note).map((r) => `<p class="pr-note"><b>${fmtD(r.date)}</b> ${esc(r.note).replace(/\n/g, "<br>")}</p>`).join("") || "<p>-</p>"}
      <p class="pr-note">${esc(NOTE)}</p>${prFoot}`);
  }
  function thumb(d) {
    const p = norm(d), S = sorted(p), last = S[S.length - 1] || { vals: {} };
    const k = p.on.find((x) => has(last, x)), mx = k ? M(k, methOf(p, last, k)) : null;
    return [k ? `${last.vals[k]}${mx[2]}` : `${S.length}회`, `${p.title || "측정 · 성장 기록"}${p.group ? ` · ${p.group}` : ""}`, `측정 ${S.length}번${S.length ? ` · 최근 ${fmtD(last.date)}` : ""}${k ? ` · ${IT(k)[1]}` : ""}`];
  }
  KT.measure = { open, print, thumb, blank, MEAS };
})();
