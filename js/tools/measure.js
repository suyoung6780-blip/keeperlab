/* KEEPER LAB 도구 — 측정 · 성장 기록 (골키퍼 한 명 · 선수 이름 칸 없음)
   data = { title, group, rows: [{ date, vals: { react, sprint5, side, jump, dive, kick, throw }, note }] }
   window.KLTools.measure = { open(host, data, onSave), print(data), thumb(data), blank(), MEAS } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, printHtml, prHead, prFoot, chart, bar } = KT._u;
  const MEAS = [
    ["react", "반응 속도", "초", "low"], ["sprint5", "5m 스프린트", "초", "low"], ["side", "사이드 스텝 (5m 왕복)", "초", "low"],
    ["jump", "제자리 점프", "cm", "high"], ["dive", "다이빙 거리", "m", "high"], ["kick", "골킥 거리", "m", "high"], ["throw", "스로 거리", "m", "high"],
  ];
  const blank = () => ({ title: "", group: "", rows: [{ date: today(), vals: {}, note: "" }] });
  const has = (r, k) => r.vals && r.vals[k] !== "" && r.vals[k] != null;
  const sorted = (d) => [...(d.rows || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));

  function open(host, data, onSave) {
    const d = data && data.rows ? clone(data) : blank();
    host.classList.add("kt-tool");
    let key = (MEAS.find(([k]) => (d.rows || []).some((r) => has(r, k))) || MEAS[0])[0];
    let B = null;
    const draw = () => {
      const S = sorted(d);
      const [, kn, ku, dir] = MEAS.find(([k]) => k === key);
      const got = S.filter((r) => has(r, key)), first = got[0], last = got[got.length - 1];
      const diff = got.length > 1 ? +(+last.vals[key] - +first.vals[key]).toFixed(2) : null;
      const better = diff == null || diff === 0 ? "" : (dir === "low" ? diff < 0 : diff > 0) ? "up" : "down";
      host.innerHTML = `<div class="mn-card mn-grid">
          <label class="mn-fld"><span>제목</span><input data-k="title" maxlength="40" value="${esc(d.title)}" placeholder="예) 겨울 체력 측정" /></label>
          <label class="mn-fld"><span>구분 <small>(이름 대신 · 예: U15 GK-1)</small></span><input data-k="group" maxlength="20" value="${esc(d.group)}" placeholder="예) U15 GK-1" /></label>
          <p class="mn-small span2">선수 이름은 넣지 않아요 — 공유돼도 누구인지 모르게 '구분'만 적어 주세요.</p>
        </div>
        <div class="mn-chips">${MEAS.map(([k, nm]) => `<button type="button" data-key="${k}" class="${k === key ? "on" : ""}">${nm}</button>`).join("")}</div>
        <div class="mn-card"><h3 class="mn-h3">${kn} <small>${dir === "low" ? "낮을수록 좋아요" : "높을수록 좋아요"}</small>${diff != null ? `<span class="mn-diff ${better}">처음보다 ${diff > 0 ? "+" : ""}${diff}${ku}</span>` : ""}</h3>${chart(S.map((r) => ({ x: fmtD(r.date).slice(2), y: has(r, key) ? +r.vals[key] : null })), ku)}</div>
        ${d.rows.map((r, i) => `<section class="mn-card" data-i="${i}"><div class="mn-bhead"><span class="mn-num">${String(i + 1).padStart(2, "0")}</span><label class="mn-fld" style="flex:1"><input type="date" data-r="date" value="${esc(r.date)}" /></label><button type="button" class="mn-ic" data-rm aria-label="이 측정 빼기">✕</button></div>
          <div class="mn-grid">${MEAS.map(([k, nm, u]) => `<label class="mn-fld"><span>${nm} <small>${u}</small></span><input data-v="${k}" inputmode="decimal" maxlength="7" value="${esc((r.vals || {})[k] ?? "")}" /></label>`).join("")}
          <label class="mn-fld span2"><span>코치 노트</span><textarea data-r="note" rows="2" maxlength="600" placeholder="좋아진 점 · 다음에 볼 점">${esc(r.note || "")}</textarea></label></div></section>`).join("")}
        <button type="button" class="mn-btn ghost full" data-add>+ 측정 추가</button>`;
      B = bar(host, () => d, onSave, print, (x) => ((x.rows || []).length ? "" : "측정을 하나 이상 넣어 주세요"));
      $$("[data-k]", host).forEach((i) => (i.oninput = () => { d[i.dataset.k] = i.value; B.upd(); }));
      $$("[data-key]", host).forEach((b) => (b.onclick = () => { key = b.dataset.key; draw(); }));
      $$("[data-i]", host).forEach((sec) => {
        const r = d.rows[+sec.dataset.i]; r.vals = r.vals || {};
        $$("[data-r]", sec).forEach((i) => (i.oninput = i.onchange = () => { r[i.dataset.r] = i.value; B.upd(); if (i.dataset.r === "date") draw(); }));
        $$("[data-v]", sec).forEach((i) => (i.onchange = () => { i.value = i.value.replace(/[^\d.]/g, ""); r.vals[i.dataset.v] = i.value; draw(); }));
        $("[data-rm]", sec).onclick = () => { if (!confirm("이 측정을 뺄까요?")) return; d.rows.splice(+sec.dataset.i, 1); draw(); };
      });
      $("[data-add]", host).onclick = () => { d.rows.push({ date: today(), vals: {}, note: "" }); draw(); };
    };
    draw();
    return { get: () => clone(d) };
  }

  function print(d) {
    const S = sorted(d);
    printHtml(`${prHead("GK GROWTH REPORT", `${d.title || "측정 · 성장 기록"}${d.group ? ` · ${d.group}` : ""}`, S.length ? `${fmtD(S[0].date)} ~ ${fmtD(S[S.length - 1].date)}` : "")}
      <table class="pr-tbl"><tr><th>날짜</th>${MEAS.map(([, nm, u]) => `<th>${nm}<br><small>${u}</small></th>`).join("")}</tr>${S.map((r) => `<tr><td>${fmtD(r.date)}</td>${MEAS.map(([k]) => `<td>${esc((r.vals || {})[k] ?? "")}</td>`).join("")}</tr>`).join("")}</table>
      ${MEAS.filter(([k]) => S.filter((r) => has(r, k)).length > 1).map(([k, nm, u]) => `<div class="pr-chart"><h3>${nm} (${u})</h3>${chart(S.map((r) => ({ x: fmtD(r.date).slice(2), y: has(r, k) ? +r.vals[k] : null })), u, 0, true)}</div>`).join("")}
      <h3 class="pr-h3">코치 노트</h3>${S.filter((r) => r.note).map((r) => `<p class="pr-note"><b>${fmtD(r.date)}</b> ${esc(r.note).replace(/\n/g, "<br>")}</p>`).join("") || "<p>-</p>"}
      ${prFoot}`);
  }
  function thumb(d) {
    const S = sorted(d), last = S[S.length - 1] || { vals: {} };
    const k = MEAS.find(([x]) => has(last, x));
    return [k ? `${last.vals[k[0]]}${k[2]}` : `${S.length}회`, `${d.title || "측정 · 성장 기록"}${d.group ? ` · ${d.group}` : ""}`, `측정 ${S.length}번${S.length ? ` · 최근 ${fmtD(last.date)}` : ""}${k ? ` · ${k[1]}` : ""}`];
  }
  KT.measure = { open, print, thumb, blank, MEAS };
})();
