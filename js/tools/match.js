/* KEEPER LAB 도구 — GK 경기 분석 (한 경기 · 선수 이름 칸 없음)
   data = { date, opp, comp, us, them, mins, stats: { saves, conceded, crossOk, crossFail, passOk, passFail, oneOk, oneFail, sweep, err }, note }
   window.KLTools.match = { open(host, data, onSave), print(data), thumb(data), blank(), STATS } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, printHtml, prHead, prFoot, bar } = KT._u;
  const STATS = [
    ["saves", "선방", "good"], ["conceded", "실점", "bad"],
    ["crossOk", "크로스 처리 성공", "good"], ["crossFail", "크로스 처리 실패", "bad"],
    ["passOk", "빌드업 패스 성공", "good"], ["passFail", "빌드업 패스 실패", "bad"],
    ["oneOk", "1대1 막음", "good"], ["oneFail", "1대1 실점", "bad"],
    ["sweep", "뒷공간 커버 (스위핑)", "good"], ["err", "실점으로 이어진 실수", "bad"],
  ];
  const blank = () => ({ date: today(), opp: "", comp: "", us: "", them: "", mins: "", stats: {}, note: "" });
  const pct = (a, b) => (a + b ? Math.round((a / (a + b)) * 100) : null);
  const n = (m, k) => +((m.stats || {})[k]) || 0;
  const kpis = (m) => [
    ["선방률", pct(n(m, "saves"), n(m, "conceded"))], ["크로스 처리", pct(n(m, "crossOk"), n(m, "crossFail"))],
    ["빌드업 패스", pct(n(m, "passOk"), n(m, "passFail"))], ["1대1", pct(n(m, "oneOk"), n(m, "oneFail"))],
  ];

  function open(host, data, onSave) {
    const m = data && data.stats ? clone(data) : blank();
    host.classList.add("kt-tool");
    let B = null;
    const kpiHtml = () => kpis(m).map(([k, v]) => `<div><span>${k}</span><b>${v == null ? "-" : `${v}%`}</b></div>`).join("") + `<div><span>선방 · 실점</span><b>${n(m, "saves")} · ${n(m, "conceded")}</b></div>`;
    host.innerHTML = `<div class="mn-card mn-grid">
        <label class="mn-fld"><span>날짜</span><input type="date" data-k="date" value="${esc(m.date)}" /></label>
        <label class="mn-fld"><span>상대</span><input data-k="opp" maxlength="30" value="${esc(m.opp)}" placeholder="상대 팀" /></label>
        <label class="mn-fld"><span>대회 · 경기 종류</span><input data-k="comp" maxlength="30" value="${esc(m.comp)}" placeholder="예) 리그 · 연습경기" /></label>
        <label class="mn-fld"><span>스코어 (우리 : 상대)</span><span class="mn-score"><input data-k="us" inputmode="numeric" maxlength="2" value="${esc(m.us)}" /> : <input data-k="them" inputmode="numeric" maxlength="2" value="${esc(m.them)}" /></span></label>
        <label class="mn-fld"><span>뛴 시간 (분)</span><input data-k="mins" inputmode="numeric" maxlength="3" value="${esc(m.mins)}" /></label>
      </div>
      <div class="mn-kpis" data-kpis>${kpiHtml()}</div>
      <div class="mn-counters">${STATS.map(([k, nm, t]) => `<div class="mn-ctr ${t}"><span>${nm}</span><div><button type="button" data-d="-1" data-s="${k}" aria-label="${nm} 빼기">−</button><b data-v="${k}">${n(m, k)}</b><button type="button" data-d="1" data-s="${k}" aria-label="${nm} 더하기">+</button></div></div>`).join("")}</div>
      <label class="mn-fld"><span>코치 메모</span><textarea data-k="note" rows="4" maxlength="800" placeholder="잘한 장면 · 고칠 점 (선수 이름은 적지 말아 주세요)">${esc(m.note)}</textarea></label>`;
    B = bar(host, () => m, onSave, print, (d) => (d.opp.trim() || d.date ? "" : "상대나 날짜를 넣어 주세요"));
    $$("[data-k]", host).forEach((i) => (i.oninput = i.onchange = () => { m[i.dataset.k] = i.value; B.upd(); }));
    $$("[data-s]", host).forEach((b) => (b.onclick = () => {
      const k = b.dataset.s; m.stats = m.stats || {}; m.stats[k] = Math.max(0, n(m, k) + +b.dataset.d);
      $(`[data-v="${k}"]`, host).textContent = m.stats[k]; $("[data-kpis]", host).innerHTML = kpiHtml(); B.upd();
    }));
    return { get: () => clone(m) };
  }

  function print(m) {
    printHtml(`${prHead("GK MATCH ANALYSIS", `vs ${m.opp || "-"}`, `${fmtD(m.date)}${m.comp ? `<br>${esc(m.comp)}` : ""}`)}
      <table class="pr-info"><tr><th>스코어</th><td>${esc(m.us || "-")} : ${esc(m.them || "-")}</td><th>뛴 시간</th><td>${esc(m.mins || "-")}분</td></tr>
      <tr>${kpis(m).map(([k, v]) => `<th>${k}</th><td>${v == null ? "-" : `${v}%`}</td>`).slice(0, 2).join("")}</tr><tr>${kpis(m).map(([k, v]) => `<th>${k}</th><td>${v == null ? "-" : `${v}%`}</td>`).slice(2).join("")}</tr></table>
      <table class="pr-tbl"><tr>${STATS.map(([, nm]) => `<th>${nm}</th>`).join("")}</tr><tr>${STATS.map(([k]) => `<td>${n(m, k)}</td>`).join("")}</tr></table>
      <h3 class="pr-h3">코치 메모</h3><p class="pr-note">${esc(m.note || "-").replace(/\n/g, "<br>")}</p>
      ${prFoot}`);
  }
  function thumb(m) {
    const sv = pct(n(m, "saves"), n(m, "conceded"));
    return [sv == null ? "-" : `${sv}%`, `vs ${m.opp || "-"}${m.us !== "" && m.them !== "" && m.us != null ? ` ${m.us}:${m.them}` : ""}`, `${fmtD(m.date)} · 선방 ${n(m, "saves")} · 실점 ${n(m, "conceded")}`];
  }
  KT.match = { open, print, thumb, blank, STATS };
})();
