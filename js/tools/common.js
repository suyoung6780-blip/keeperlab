/* =========================================================
   KEEPER LAB — 홈페이지 도구 공용 (세션 계획표 · 경기 분석 · 측정 기록)
   plan.js · match.js · measure.js 보다 먼저 불러요. 저장 방식은 모름 — onSave(data) 로 돌려주기만 해요
   window.KLTools.plan / .match / .measure = { open(host, data, onSave), print(data), thumb(data) }
   ========================================================= */
(function () {
  const KT = (window.KLTools = window.KLTools || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const fmtD = (s) => (s ? String(s).replaceAll("-", ".") : "-");
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const MAX = 900 * 1024; // 저장 한 건 (사진 포함) — Firestore 문서 1MB 아래
  const sizeOf = (d) => new Blob([JSON.stringify(d)]).size;
  const kb = (n) => `${Math.round(n / 1024)}KB`;

  let toastT;
  function toast(m) {
    let t = $("#ktToast"); if (!t) { t = document.createElement("div"); t.id = "ktToast"; t.className = "mn-toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
  }
  function modal(html, wide) {
    const el = document.createElement("div"); el.className = "mn-modal";
    el.innerHTML = `<div class="mn-sheet ${wide ? "wide" : ""}" role="dialog" aria-modal="true"><button type="button" class="mn-x" aria-label="닫기">✕</button>${html}</div>`;
    document.body.append(el); document.body.style.overflow = "hidden";
    const close = () => { el.remove(); if (!$(".mn-modal")) document.body.style.overflow = ""; };
    $(".mn-x", el).onclick = close; el.addEventListener("mousedown", (e) => { if (e.target === el) close(); });
    return { el, close };
  }
  function printHtml(html) {
    let host = $("#printArea"); if (!host) { host = document.createElement("div"); host.id = "printArea"; document.body.append(host); }
    host.innerHTML = html; document.body.classList.add("mn-printing");
    const done = () => { document.body.classList.remove("mn-printing"); host.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(() => window.print(), 120);
  }
  const prHead = (eye, title, meta) => `<header class="pr-head"><div><p class="pr-eye">KEEPER LAB · ${eye}</p><h1>${esc(title)}</h1></div><p class="pr-meta">${meta || ""}</p></header>`;
  const prFoot = `<footer class="pr-foot">KEEPER LAB · keeperlab.co.kr</footer>`;

  // 작은 선 그래프 (SVG)
  function chart(pts, unit, max, print) {
    const P = pts.filter((p) => p.y != null && !isNaN(p.y));
    if (P.length < 2) return `<p class="mn-small">${P.length ? "기록이 2개 이상이면 그래프가 그려져요" : "숫자가 있는 기록이 아직 없어요"}</p>`;
    const W = 640, H = 200, pad = 32, ys = P.map((p) => +p.y);
    const lo = max ? 0 : Math.min(...ys), hi = max || Math.max(...ys), span = hi - lo || 1;
    const X = (i) => pad + (i * (W - pad * 2)) / (P.length - 1), Y = (v) => H - pad - ((v - lo) / span) * (H - pad * 2);
    const c = print ? "#111" : "#f4f4f2";
    return `<svg class="mn-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="기록 그래프"><line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="${print ? "#bbb" : "#333"}" />
      <polyline fill="none" stroke="${c}" stroke-width="2.5" points="${P.map((p, i) => `${X(i)},${Y(+p.y)}`).join(" ")}" />
      ${P.map((p, i) => `<circle cx="${X(i)}" cy="${Y(+p.y)}" r="4" fill="${c}" /><text x="${X(i)}" y="${Y(+p.y) - 10}" text-anchor="middle" font-size="12" fill="${c}">${p.y}${unit || ""}</text><text x="${X(i)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="${print ? "#666" : "#8b8b8b"}">${esc(p.x)}</text>`).join("")}</svg>`;
  }

  // 저장 줄: 크기 표시 + [PDF] + [저장] (900KB 넘으면 저장 막음)
  function bar(host, getData, onSave, printFn, check) {
    const b = document.createElement("div"); b.className = "kt-bar";
    b.innerHTML = `<span class="kt-size"></span><button type="button" class="mn-btn ghost" data-kt="print">PDF · 인쇄</button><button type="button" class="mn-btn" data-kt="save">저장</button>`;
    host.prepend(b);
    const upd = () => { const n = sizeOf(getData()); const s = $(".kt-size", b); s.textContent = `크기 ${kb(n)} / ${kb(MAX)}`; s.classList.toggle("over", n > MAX); return n; };
    $("[data-kt=print]", b).onclick = () => printFn(getData());
    $("[data-kt=save]", b).onclick = async (e) => {
      const err = check ? check(getData()) : ""; // 각 도구의 필수 칸 검사
      if (err) return toast(err);
      if (upd() > MAX) return toast("사진(택티컬 장면)이 많아 너무 커요 · 장면 몇 개를 빼 주세요");
      e.target.disabled = true;
      try { await onSave(clone(getData())); } finally { e.target.disabled = false; }
    };
    upd();
    return { upd };
  }

  // 택티컬 장면 편집 (키퍼랩 3D 패드) → block.img (jpeg 720px) · block.board
  const EMPTY_BOARD = () => ({ v: 3, angle: "fbox", turf: "green", items: [], lines: [], marks: [], zones: [] });
  function padEditor(block, after) {
    const T3 = window.Tactics3D;
    if (!T3) return toast("3D 엔진을 불러오지 못했어요 · 새로고침해 주세요");
    const m = modal(`<div class="mn-padhead"><h3>택티컬 장면 — ${esc(block.name || "훈련")}</h3><div class="mn-row"><button type="button" class="mn-btn ghost sm" data-a="undo">↶ 되돌리기</button><button type="button" class="mn-btn ghost sm" data-a="play">▶ 재생</button><button type="button" class="mn-btn ghost sm" data-a="clear">전체 지우기</button>${block.img ? '<button type="button" class="mn-btn ghost danger sm" data-a="rm">장면 빼기</button>' : ""}<button type="button" class="mn-btn sm" data-a="ok">이 장면 붙이기</button></div></div>
      <div class="pad pad2"><div class="pad2-top"><div class="pitch-picker" data-r="pitch"></div></div><div class="pad-stage"><p class="pad-hint"></p></div><div class="pad-palette"></div></div>`, true);
    const el = m.el;
    const pad = T3.createPad({ stage: $(".pad-stage", el), palette: $(".pad-palette", el), hint: $(".pad-hint", el),
      onPlayChange: (on) => { $("[data-a=play]", el).textContent = on ? "■ 정지" : "▶ 재생"; }, onChange: () => segs() });
    const segs = () => { $("[data-r=pitch]", el).innerHTML = (T3.anglesFor ? T3.anglesFor(pad.state.turf) : Object.entries(T3.ANGLES)).map(([k, a]) => `<button type="button" role="radio" aria-checked="${pad.state.angle === k}" data-angle="${k}" title="${a.name}"><img src="${T3.boardImage({ angle: k, turf: pad.state.turf }, 240, 150)}" alt="" /><span>${a.name}</span></button>`).join(""); };
    pad.load(block.board ? clone(block.board) : EMPTY_BOARD());
    segs(); requestAnimationFrame(() => pad.refresh()); setTimeout(() => pad.refresh(), 250);
    if (T3.ready) T3.ready.then(segs);
    el.addEventListener("click", async (e) => {
      const ang = e.target.closest("[data-angle]"); if (ang) { pad.setAngle(ang.dataset.angle); segs(); return; }
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a;
      if (a === "undo") pad.undo();
      else if (a === "clear") pad.clear();
      else if (a === "play") { if (!pad.play()) toast("선수나 공을 누르고 [+ 장면]으로 움직일 순서를 먼저 만들어 주세요"); }
      else if (a === "rm") { block.img = ""; block.board = null; m.close(); after(); }
      else if (a === "ok") {
        if (pad.isEmpty()) return toast("먼저 보드에 선수나 도구를 놓아 주세요");
        b.disabled = true;
        try {
          const blob = await pad.snapshot(); const bmp = await createImageBitmap(blob); const c = document.createElement("canvas");
          c.width = 720; c.height = Math.round(720 * bmp.height / bmp.width); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
          block.img = c.toDataURL("image/jpeg", 0.72); block.board = clone(pad.state); m.close(); after(); toast("장면을 붙였어요 · [저장]을 눌러 주세요");
        } catch { toast("장면을 그림으로 만들지 못했어요"); b.disabled = false; }
      }
    });
  }

  KT._u = { $, $$, esc, today, fmtD, clone, toast, modal, printHtml, prHead, prFoot, chart, bar, padEditor, sizeOf, MAX };
})();
