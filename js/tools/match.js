/* KEEPER LAB 도구 — GK 경기 분석 (한 경기 · 선수 이름 칸 없음 · 12/29 보강)
   설계서 ⑤: 회사/리서치/GK도구_설계서_2026-12-29.md — 숫자 버튼은 그대로 + 장면 기록(골문 9칸 · 슈터 시점) + KPI 정의(Opta · FIFA)
   data = { date, opp, comp, us, them, mins, stats: { saves, conceded, crossOk, crossFail, passOk, passFail, oneOk, oneFail, sweep, err }, note,
            label, kind, fmt, goal, xgot, xgotSrc, events: [{ id, t, act, res, zone, gm, pen, len, via, done, tags[], stance, press, origin, detail, note }] }
   window.KLTools.match = { open(host, data, onSave), print(data), thumb(data), blank(), STATS } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, toast, modal, printHtml, prHead, prFoot, bar } = KT._u, U = KT.ui;
  const TG = KT.tags;
  const STATS = [
    ["saves", "선방", "good"], ["conceded", "실점", "bad"],
    ["crossOk", "크로스 처리 성공", "good"], ["crossFail", "크로스 처리 실패", "bad"],
    ["passOk", "배급 성공", "good"], ["passFail", "배급 실패", "bad"],
    ["oneOk", "1대1 막음", "good"], ["oneFail", "1대1 실점", "bad"],
    ["sweep", "뒷공간 커버 (스위핑)", "good"], ["err", "실점으로 이어진 실수", "bad"],
  ];
  const ACT = [["SHOT", "슛 대응"], ["CROSS", "크로스"], ["SWEEP", "박스 밖 · 뒷공간"], ["ONE", "1:1"], ["DIST", "배급"], ["ERR", "실수"]];
  const RES = [["GOAL", "실점"], ["SAVE_H", "선방 (잡음)"], ["SAVE_D", "선방 (쳐냄)"], ["OFF", "빗나감"], ["POST", "골대"], ["BLOCK", "수비가 막음"], ["OG", "자책골"]];
  const ZONE = [["SIX", "6야드 박스"], ["BOX", "박스 안"], ["OUT", "박스 밖"]];
  const VIA = [["FOOT_PLAY", "발 (인플레이)"], ["GOALKICK", "골킥"], ["THROW", "던지기"], ["HANDKICK", "손에서 차기"], ["FREEKICK", "프리킥"]];
  const KINDS = [["", "—"], ["OFF", "공식"], ["FR", "연습"], ["TOUR", "대회 (토너먼트)"]];
  const FMT = ["", "2×45", "2×40", "2×35", "2×30", "2×25", "기타"];
  const GOALS = ["7.32×2.44m", "유소년 6×2m", "5×2m", "기타"];
  const GM = [["TL", "위 왼"], ["TC", "위 가운데"], ["TR", "위 오른"], ["ML", "가운데 왼"], ["MC", "가운데"], ["MR", "가운데 오른"], ["BL", "아래 왼"], ["BC", "아래 가운데"], ["BR", "아래 오른"]];
  const DEF = [
    ["유효 슈팅", "실점 + GK가 막은 골문 안 슛. 수비가 막은 슛 · 자책골은 빼요.", "Opta 정의"],
    ["선방률", "선방 ÷ (선방 + 실점) × 100. 페널티는 따로 봐요.", "Opta 정의로 계산"],
    ["9칸 선방률", "칸별 선방 ÷ 칸별 유효 슈팅 (칸당 5개 미만이면 '적음').", "키퍼랩 정의"],
    ["xGOT", "유효 슈팅이 들어갈 확률 (원래 찬스 + 공이 골문 어디로 갔는지). 직접 계산하지 않고, FotMob 등에서 본 값을 출처와 함께 적어요.", "Opta (2021 · 2025 수정)"],
    ["Goals prevented", "xGOT − 실점(자책골 뺌). +면 평균 GK보다 덜 먹음.", "Opta"],
    ["크로스 처리", "공중볼 개입(잡기 · 펀칭 · 팁)이 의도대로 됐는지.", "FIFA Training Centre 용어 (Aerial control)"],
    ["스위핑", "박스 밖 · 수비 뒤 공간에서 GK가 공을 처리한 행동.", "FIFA Training Centre 용어 (Active engagement · Defensive line support)"],
    ["배급 성공", "우리 선수가 받음 ÷ 시도. 길게 = 32m 이상.", "FIFA 'Team retention' · Opta 긴 패스 32m"],
    ["1:1", "GK와 공격수 1명 사이에 아무도 없고 골문이 열린 상황.", "FIFA Training Centre 용어"],
    ["실수", "슛 · 실점으로 이어진 실수. 놓쳐서 바로 두 번째 슛이 나온 것도 포함.", "Opta 'Error leading to shot/goal'"],
  ];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const blank = () => ({ date: today(), opp: "", comp: "", us: "", them: "", mins: "", stats: {}, note: "", label: "", kind: "", fmt: "", goal: "7.32×2.44m", xgot: "", xgotSrc: "", events: [] });
  const norm = (d) => { const m = Object.assign(blank(), clone(d || {})); m.stats ||= {}; m.events = (m.events || []).map((e) => ({ id: uid(), tags: [], ...e })); return m; };
  const pct = (a, b) => (a + b ? Math.round((a / (a + b)) * 100) : null);
  const n = (m, k) => +((m.stats || {})[k]) || 0;
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
  const gp = (m) => (num(m.xgot) != null ? Math.round((num(m.xgot) - n(m, "conceded")) * 10) / 10 : null);
  const kpis = (m) => [["선방률", pct(n(m, "saves"), n(m, "conceded")), "%"], ["크로스 처리", pct(n(m, "crossOk"), n(m, "crossFail")), "%"], ["배급", pct(n(m, "passOk"), n(m, "passFail")), "%"], ["1대1", pct(n(m, "oneOk"), n(m, "oneFail")), "%"], ["Goals prevented", gp(m), ""]];
  // 장면 → 숫자 (설계서 5: 장면을 적으면 숫자 버튼이 자동으로 셈)
  function fromEvents(m) {
    const s = {}; STATS.forEach(([k]) => (s[k] = 0));
    m.events.forEach((e) => {
      const save = e.res === "SAVE_H" || e.res === "SAVE_D", goal = e.res === "GOAL";
      if (e.act === "SHOT") { if (save) s.saves++; if (goal) s.conceded++; }
      if (e.act === "ONE") { if (save) { s.saves++; s.oneOk++; } if (goal) { s.conceded++; s.oneFail++; } if (e.res === "OFF" || e.res === "BLOCK") s.oneOk++; }
      if (e.act === "CROSS") e.done === "INCOMPLETE" ? s.crossFail++ : s.crossOk++;
      if (e.act === "DIST") e.done === "INCOMPLETE" ? s.passFail++ : s.passOk++;
      if (e.act === "SWEEP" && e.done !== "INCOMPLETE") s.sweep++;
      if (e.act === "ERR") s.err++;
    });
    return s;
  }
  // 골문 9칸 (슈터 시점): 칸마다 실점 · 선방
  function goalMap(m, print) {
    const by = {}; GM.forEach(([k]) => (by[k] = { s: 0, g: 0 }));
    m.events.forEach((e) => { if (!e.gm || !by[e.gm] || !["SHOT", "ONE"].includes(e.act)) return; if (e.res === "GOAL") by[e.gm].g++; if (e.res === "SAVE_H" || e.res === "SAVE_D") by[e.gm].s++; });
    return `<div class="mt-goal ${print ? "pr" : ""}"><div class="mt-net">${GM.map(([k, nm]) => { const x = by[k], t = x.s + x.g, r = t ? Math.round((x.s / t) * 100) : null;
      return `<div class="mt-z" style="--r:${r == null ? 0 : (100 - r) / 100}" title="${nm}"><b>${t ? `${r}%` : "-"}</b><small>${t ? `막음 ${x.s} · 실점 ${x.g}${t < 5 ? " · 적음" : ""}` : ""}</small></div>`; }).join("")}</div><p class="mn-small">슈터 시점 · 칸별 선방률 (칸당 5개 미만이면 '적음')</p></div>`;
  }

  function open(host, data, onSave) {
    const m = norm(data && data.stats ? data : null);
    host.classList.add("kt-tool");
    let B = null, ev = null; // ev: 쓰는 중인 장면
    const newEv = () => ({ id: uid(), t: "", act: "SHOT", res: "", zone: "", gm: "", pen: false, len: "", via: "", done: "", tags: [], stance: "", press: "", origin: "", detail: "", note: "" });
    const sel = (attr, k, opts, v) => `<select data-${attr}="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(v ?? "") === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const chips = (k, opts, v, cls = "") => `<div class="mt-chips ${cls}" data-ck="${k}">${opts.map(([a, b]) => `<button type="button" data-cv="${a}" class="${String(v ?? "") === String(a) ? "on" : ""}">${esc(b)}</button>`).join("")}</div>`;
    const ACOL = { SHOT: "#ff7a45", CROSS: "#4fc3f7", SWEEP: "#b49cff", ONE: "#ffd23f", DIST: "#6fdc8c", ERR: "#ff4d4f" };
    const kpiHtml = () => kpis(m).map(([k, v, u]) => `<div><span>${k}</span><b>${v == null ? "-" : `${v > 0 && k === "Goals prevented" ? "+" : ""}${v}${u}`}</b></div>`).join("");
    const evForm = () => { const e = ev, shot = ["SHOT", "ONE"].includes(e.act), cue = (k) => { const [nm, opts] = TG.CUES[k]; return `<div class="mt-cue"><span>${nm}</span>${chips(k, opts, e[k], "sm")}</div>`; };
      return `<div class="mt-ev">
        <div class="mt-step"><b>1</b><span>무엇</span><div class="mt-chips mt-act" data-ck="act">${ACT.map(([a, n]) => `<button type="button" data-cv="${a}" class="${e.act === a ? "on" : ""}" style="--c:${ACOL[a]}">${esc(n)}</button>`).join("")}</div>
          <label class="mt-min"><span>분</span><input data-e="t" inputmode="numeric" maxlength="3" value="${esc(e.t)}" placeholder="—" /></label></div>
        <div class="mt-step"><b>2</b><span>결과</span>${shot ? chips("res", RES, e.res, "res") : chips("done", [["COMPLETE", "의도대로 됨"], ["INCOMPLETE", "안 됨"]], e.done)}</div>
        ${shot ? `<div class="mt-step"><b>3</b><span>골문 어디로? <small>슈터 시점</small></span><div class="mt-pick"><div class="mt-net sm">${GM.map(([k, nm]) => `<button type="button" data-gm="${k}" class="${e.gm === k ? "on" : ""}" title="${nm}">${nm}</button>`).join("")}</div><button type="button" class="mt-pen ${e.pen ? "on" : ""}" data-penb>PK</button></div></div>` : ""}
        ${e.act === "DIST" ? `<div class="mt-step"><b>3</b><span>배급</span>${chips("len", [["SHORT", "짧게 (32m 미만)"], ["LONG", "길게 (32m 이상)"]], e.len)}${chips("via", VIA, e.via)}</div>` : ""}
        <details class="mt-more"><summary>자세히 · 슛 위치 · 자세 · 압박 · 기술 태그 · 메모</summary>
          ${shot ? `<div class="mt-cue"><span>슛 위치</span>${chips("zone", ZONE, e.zone, "sm")}</div>` : ""}${cue("stance")}${cue("press")}${cue("origin")}${cue("detail")}
          <div class="pl-tags">${TG.chips(e.tags)}<button type="button" class="mn-btn ghost sm" data-etag>${e.tags.length ? "기술 태그 고치기" : "+ 기술 태그"}</button></div>
          <input class="wk-note" data-e="note" maxlength="200" value="${esc(e.note)}" placeholder="장면 메모 (선수 이름 X)" /></details>
        <div class="mn-row end"><button type="button" class="mn-btn ghost sm" data-evx>취소</button><button type="button" class="mn-btn sm" data-evok>장면 넣기</button></div></div>`; };
    const evList = () => m.events.slice().sort((a, b) => (+a.t || 0) - (+b.t || 0)).map((e) => `<div class="ld-r" data-eid="${e.id}"><b>${e.t ? e.t + "'" : "-"}</b><span class="ld-t">${esc((ACT.find((x) => x[0] === e.act) || [, e.act])[1])}</span><span>${esc((RES.find((x) => x[0] === e.res) || [, ""])[1] || (e.done === "COMPLETE" ? "의도대로" : e.done === "INCOMPLETE" ? "안 됨" : ""))}${e.gm ? ` · ${esc((GM.find((x) => x[0] === e.gm) || [, ""])[1])}` : ""}${e.pen ? " · PK" : ""}</span>${TG.chips(e.tags)}<button type="button" class="mn-ic" data-eed aria-label="고치기">✎</button><button type="button" class="mn-ic" data-erm aria-label="지우기">✕</button></div>`).join("");
    const draw = () => {
      host.innerHTML = `<div class="mn-card mn-grid">
        <label class="mn-fld"><span>날짜</span><input type="date" data-k="date" value="${esc(m.date)}" /></label>
        <label class="mn-fld"><span>상대</span><input data-k="opp" maxlength="30" value="${esc(m.opp)}" placeholder="상대 팀" /></label>
        <label class="mn-fld"><span>대회</span><input data-k="comp" maxlength="30" value="${esc(m.comp)}" placeholder="예) 주말리그" /></label>
        <div class="mn-fld span2 mt-top"><span>스코어 · 뛴 시간</span><div class="mt-score">${U.step("us", m.us, { label: "우리", min: 0, max: 30, big: true })}<i>:</i>${U.step("them", m.them, { label: "상대", min: 0, max: 30, big: true })}${U.step("mins", m.mins, { label: "뛴 시간", unit: "분", min: 0, max: 130, inc: 5 })}</div>
          <div class="mt-mq">${[90, 80, 70, 60, 45].map((x) => `<button type="button" data-mq="${x}">${x}분</button>`).join("")}</div></div>
        <div class="mn-fld"><span>경기 종류</span>${chips("kind", KINDS.filter(([a]) => a), m.kind, "top")}</div>
        <div class="mn-fld"><span>경기 시간 형식</span>${chips("fmt", FMT.filter(Boolean).map((x) => [x, x]), m.fmt, "top")}</div>
        <div class="mn-fld"><span>골대 크기</span>${chips("goal", GOALS.map((x) => [x, x]), m.goal, "top")}</div>
        <label class="mn-fld"><span>선수 이름표</span><input data-k="label" maxlength="20" value="${esc(m.label)}" placeholder="예) U15 GK-1 (실명 X)" /></label>
        <label class="mn-fld"><span>xGOT (옮겨 적기)</span><input data-k="xgot" inputmode="decimal" maxlength="5" value="${esc(m.xgot)}" placeholder="예) 1.8" /></label>
        <label class="mn-fld span2"><span>xGOT 출처 · 확인 날짜</span><input data-k="xgotSrc" maxlength="80" value="${esc(m.xgotSrc)}" placeholder="예) FotMob 경기 페이지 · 2026-12-29 확인" /></label>
      </div>
      <div class="mn-kpis" data-kpis>${kpiHtml()}</div><p class="mn-small"><button type="button" class="mn-btn ghost sm" data-def>지표 정의</button> Opta · FIFA Training Centre 정의 · xGOT는 옮겨 적기</p>
      <div class="mn-counters">${STATS.map(([k, nm, t]) => `<div class="mn-ctr ${t}"><span>${nm}</span><div><button type="button" data-d="-1" data-s="${k}" aria-label="${nm} 빼기">−</button><b data-v="${k}">${n(m, k)}</b><button type="button" data-d="1" data-s="${k}" aria-label="${nm} 더하기">+</button></div></div>`).join("")}</div>
      <div class="mn-card"><div class="wk-h"><h4>장면 기록 <small>선택 · 숫자 · 골문 9칸 자동</small></h4><div class="mn-row">${m.events.length ? `<button type="button" class="mn-btn ghost sm" data-sync>장면으로 숫자 다시 세기</button>` : ""}${ev ? "" : `<button type="button" class="mn-btn sm" data-evnew>+ 장면</button>`}</div></div>
        ${ev ? evForm() : ""}<div class="ld-rows">${evList() || `<p class="mn-small">예) 23' 슛 대응 · 선방(쳐냄) · 아래 왼 · 기술: 다이빙</p>`}</div>
        ${m.events.some((e) => e.gm) ? goalMap(m) : ""}</div>
      <label class="mn-fld"><span>코치 메모</span><textarea data-k="note" rows="4" maxlength="800" placeholder="잘한 장면 · 고칠 점 (선수 이름은 적지 말아 주세요)">${esc(m.note)}</textarea></label>`;
      B = bar(host, () => m, onSave, print, (d) => (d.opp.trim() || d.date ? "" : "상대나 날짜를 넣어 주세요"));
      bind();
    };
    function bind() {
      const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      $$("[data-k]", host).forEach((i) => (i.oninput = i.onchange = () => { m[i.dataset.k] = i.dataset.k === "xgot" ? i.value.replace(/[^\d.]/g, "") : i.value; if (i.dataset.k === "xgot") $("[data-kpis]", host).innerHTML = kpiHtml(); B.upd(); }));
      const tp = $(".mt-top", host); if (tp && U) U.bind(tp, (k, v) => { m[k] = v; B.upd(); });
      $$("[data-mq]", host).forEach((b) => (b.onclick = () => { m.mins = b.dataset.mq; $('[data-step="mins"] b', host).textContent = m.mins; B.upd(); }));
      $$(".mt-chips.top", host).forEach((g) => $$("[data-cv]", g).forEach((b) => (b.onclick = () => { const k = g.dataset.ck; m[k] = m[k] === b.dataset.cv ? "" : b.dataset.cv; $$("[data-cv]", g).forEach((x) => x.classList.toggle("on", x.dataset.cv === m[k])); B.upd(); })));
      $$("[data-s]", host).forEach((b) => (b.onclick = () => { const k = b.dataset.s; m.stats[k] = Math.max(0, n(m, k) + +b.dataset.d); $(`[data-v="${k}"]`, host).textContent = m.stats[k]; $("[data-kpis]", host).innerHTML = kpiHtml(); B.upd(); }));
      $("[data-def]", host).onclick = () => modal(`<h3>지표 정의</h3><table class="ld-tbl">${DEF.map(([a, b, c]) => `<tr><th>${a}</th><td>${esc(b)}<br><small class="mn-small">${esc(c)}</small></td></tr>`).join("")}</table><p class="mn-small">Opta 공식 정의 중 high claim · keeper sweeper는 확인하지 못해 FIFA 용어로 대신했어요.</p>`, true);
      const nw = $("[data-evnew]", host); if (nw) nw.onclick = () => { ev = newEv(); re(); };
      const sy = $("[data-sync]", host); if (sy) sy.onclick = () => { if (!confirm("장면 기록으로 위 숫자를 다시 셀까요? (직접 누른 숫자는 바뀌어요)")) return; m.stats = fromEvents(m); re(); toast("장면 기록으로 숫자를 셌어요"); };
      if (ev) {
        $$("[data-e]", host).forEach((el) => (el.oninput = el.onchange = (e) => { const k = el.dataset.e; ev[k] = k === "t" ? el.value.replace(/\D/g, "") : el.value; if (k === "act" && e.type === "change") { ev.res = ""; ev.done = ""; ev.gm = ""; re(); } }));
        $$("[data-gm]", host).forEach((b) => (b.onclick = () => { ev.gm = ev.gm === b.dataset.gm ? "" : b.dataset.gm; $$("[data-gm]", host).forEach((x) => x.classList.toggle("on", x.dataset.gm === ev.gm)); }));
        $$(".mt-ev [data-ck]", host).forEach((g) => $$("[data-cv]", g).forEach((b) => (b.onclick = () => { const k = g.dataset.ck, v = b.dataset.cv;
          if (k === "act") { if (ev.act !== v) { ev.act = v; ev.res = ""; ev.done = ""; ev.gm = ""; re(); } return; }
          ev[k] = ev[k] === v ? "" : v; $$("[data-cv]", g).forEach((x) => x.classList.toggle("on", x.dataset.cv === ev[k])); })));
        const pen = $("[data-penb]", host); if (pen) pen.onclick = () => { ev.pen = !ev.pen; pen.classList.toggle("on", ev.pen); };
        $("[data-etag]", host).onclick = () => TG.picker(ev.tags, (v) => { ev.tags = v.slice(0, 3); re(); }, { title: "장면 기술 태그", max: 3 });
        $("[data-evx]", host).onclick = () => { ev = null; re(); };
        $("[data-evok]", host).onclick = () => { const i = m.events.findIndex((x) => x.id === ev.id), first = !m.events.length && !STATS.some(([k]) => n(m, k)); if (i >= 0) m.events[i] = ev; else m.events.push(ev); ev = null; if (first) m.stats = fromEvents(m); re(); toast(first ? "장면을 넣고 숫자도 셌어요" : "장면을 넣었어요 · 숫자에 반영하려면 [장면으로 숫자 다시 세기]"); };
      }
      $$("[data-eid]", host).forEach((row) => { const id = row.dataset.eid;
        row.querySelector("[data-eed]").onclick = () => { ev = clone(m.events.find((x) => x.id === id)); re(); };
        row.querySelector("[data-erm]").onclick = () => { m.events = m.events.filter((x) => x.id !== id); re(); }; });
    }
    draw();
    return { get: () => clone(m) };
  }

  function print(d) {
    const m = norm(d);
    printHtml(`${prHead("GK MATCH ANALYSIS", `vs ${m.opp || "-"}`, `${fmtD(m.date)}${m.comp ? `<br>${esc(m.comp)}` : ""}${m.label ? ` · ${esc(m.label)}` : ""}`)}
      <table class="pr-info"><tr><th>스코어</th><td>${esc(m.us || "-")} : ${esc(m.them || "-")}</td><th>뛴 시간</th><td>${esc(m.mins || "-")}분</td><th>xGOT</th><td>${m.xgot ? `${esc(m.xgot)} (${esc(m.xgotSrc || "출처 없음")})` : "-"}</td></tr>
      <tr>${kpis(m).map(([k, v, u]) => `<th>${k}</th><td>${v == null ? "-" : v + u}</td>`).slice(0, 3).join("")}</tr><tr>${kpis(m).map(([k, v, u]) => `<th>${k}</th><td>${v == null ? "-" : v + u}</td>`).slice(3).join("")}<th></th><td></td></tr></table>
      <table class="pr-tbl"><tr>${STATS.map(([, nm]) => `<th>${nm}</th>`).join("")}</tr><tr>${STATS.map(([k]) => `<td>${n(m, k)}</td>`).join("")}</tr></table>
      ${m.events.length ? `<table class="pr-tbl"><tr><th>분</th><th>행동</th><th>결과</th><th>골문</th><th>기술</th><th>메모</th></tr>${m.events.slice().sort((a, b) => (+a.t || 0) - (+b.t || 0)).map((e) => `<tr><td>${esc(e.t)}</td><td>${esc((ACT.find((x) => x[0] === e.act) || [, ""])[1])}</td><td>${esc((RES.find((x) => x[0] === e.res) || [, ""])[1] || e.done || "")}</td><td>${esc((GM.find((x) => x[0] === e.gm) || [, ""])[1])}</td><td>${e.tags.map((t) => esc(TG.short(t))).join(", ")}</td><td>${esc(e.note || "")}</td></tr>`).join("")}</table>` : ""}
      ${m.events.some((e) => e.gm) ? goalMap(m, true) : ""}
      <h3 class="pr-h3">코치 메모</h3><p class="pr-note">${esc(m.note || "-").replace(/\n/g, "<br>")}</p>
      <p class="pr-note">선방률 · 실수: Opta 공개 정의 · 크로스 · 스위핑 · 1:1: FIFA Training Centre 골키핑 용어 · Goals prevented = xGOT − 실점</p>${prFoot}`);
  }
  function thumb(d) { const m = norm(d), sv = pct(n(m, "saves"), n(m, "conceded")); return [sv == null ? "-" : `${sv}%`, `vs ${m.opp || "-"}${m.us !== "" && m.them !== "" && m.us != null ? ` ${m.us}:${m.them}` : ""}`, `${fmtD(m.date)} · 선방 ${n(m, "saves")} · 실점 ${n(m, "conceded")}${m.events.length ? ` · 장면 ${m.events.length}` : ""}`]; }
  KT.match = { open, print, thumb, blank, STATS };
})();
