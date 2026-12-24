/* =========================================================
   LAB — 키퍼랩 연구 · 분석을 읽는 글로 (STUDY 논문 · ANALYSIS 경기 데이터)
   글 · 장면 그림은 js/lab-items.js · 주소 #/lab/study-12
   ========================================================= */
(function () {
  const items = (window.LAB_ITEMS || []).slice();
  if (!items.length) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const em = (s = "") => esc(s).replace(/\*(.+?)\*/g, "<b>$1</b>");
  const SER = { STUDY: ["STUDY", "논문 · 연구"], ANALYSIS: ["ANALYSIS", "경기 데이터 분석"] };
  const of = (s) => items.filter((x) => x.s === s).sort((a, b) => +a.n - +b.n);
  const S = of("STUDY"), A = of("ANALYSIS");
  const card = (x) => `<a class="lab-card" href="#/lab/${x.k}"><span class="lab-img"><img src="${esc(x.img)}" alt="" loading="lazy" /></span><span class="lab-meta"><i>${SER[x.s][0]} N°${esc(x.n)}</i><b>${esc(x.t)}</b></span></a>`;

  // 홈: 새로 나온 6개 (번호 큰 것부터, 연구 · 분석 번갈아)
  const home = $("#labLatest");
  if (home) {
    const a = A.slice().reverse(), s = S.slice().reverse(), m = [];
    for (let i = 0; m.length < 6 && i < 9; i++) { if (a[i]) m.push(a[i]); if (s[i] && m.length < 6) m.push(s[i]); }
    home.innerHTML = `<div class="lab-strip-head"><div><p class="sec-kicker">From the Lab</p><h2>연구하고, 분석하고, 기록합니다</h2></div><a class="btn btn-ghost btn-sm" href="#/lab">LAB 전체 보기</a></div><div class="lab-row">${m.map(card).join("")}</div>`;
  }

  // LAB 목록: 번호 순서대로
  let tab = "ALL";
  const list = $("#labList"), tabs = $("#labTabs"), art = $("#labArticle");
  const drawList = () => {
    if (!list) return;
    tabs.innerHTML = [["ALL", "전체", items.length], ["STUDY", "STUDY · 논문 연구", S.length], ["ANALYSIS", "ANALYSIS · 경기 분석", A.length]].map(([k, n, c]) => `<button data-tab="${k}" class="${k === tab ? "is-on" : ""}">${n}<em>${c}</em></button>`).join("");
    const block = (arr, s) => `<div class="lab-block"><h3 class="lab-bh"><i>${SER[s][0]}</i>${SER[s][1]}<span>${arr.length}</span></h3><div class="lab-grid">${arr.map(card).join("")}</div></div>`;
    list.innerHTML = (tab !== "ANALYSIS" ? block(S, "STUDY") : "") + (tab !== "STUDY" ? block(A, "ANALYSIS") : "");
  };
  if (tabs) tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; tab = b.dataset.tab; drawList(); });

  // 글 한 편
  const drawArticle = (x) => {
    const sib = of(x.s), i = sib.indexOf(x), prev = sib[i - 1], next = sib[i + 1];
    const quiz = x.quiz && x.quiz.opts ? `<div class="la-quiz"><b>QUIZ</b><p>${em(x.hook)}</p><div class="la-opts">${x.quiz.opts.map((o, j) => `<button data-opt="${j}">${String.fromCharCode(65 + j)} · ${esc(o)}</button>`).join("")}</div><small id="laQ">골라 보세요 · 정답은 글 끝에도 있어요</small></div>` : "";
    art.innerHTML = `<a class="la-back" href="#/lab">← LAB 목록</a>
      <header class="la-head"><div><p class="la-kick">${SER[x.s][0]} N°${esc(x.n)} · ${SER[x.s][1]}</p><h1>${esc(x.t)}</h1>${x.hook ? `<p class="la-lead">${em(x.hook)}</p>` : ""}${x.en ? `<p class="la-en">${esc(x.en)}</p>` : ""}</div><img class="la-cover" src="${esc(x.img)}" alt="" /></header>
      ${quiz}
      <div class="la-body">${x.secs.map((s, j) => `<section class="la-sec"><figure>${s.img ? `<img src="${esc(s.img)}" alt="" loading="lazy" />` : ""}</figure><div class="la-txt">${s.h ? `<p class="la-tag">${esc(s.h)}</p>` : `<p class="la-tag">${String(j + 1).padStart(2, "0")}</p>`}${s.ko.length ? `<h3>${s.ko.map(em).join("<br>")}</h3>` : ""}${s.say ? `<p>${em(s.say)}</p>` : ""}${s.en.length ? `<p class="la-en">${s.en.map(esc).join(" · ")}</p>` : ""}</div></section>`).join("")}</div>
      ${x.sum.length ? `<div class="la-sum"><p class="la-kick">KEY POINTS · 핵심 정리</p><ol>${x.sum.map((p) => `<li><b>${em(p[0])}</b>${p[1] ? `<span>${em(p[1])}</span>` : ""}</li>`).join("")}</ol></div>` : ""}
      ${x.refs.length || x.src ? `<div class="la-src"><p class="la-kick">SOURCE · 자료</p>${x.refs.map((r) => `<p>${esc(r)}</p>`).join("")}${x.src ? `<p>${esc(x.src)}</p>` : ""}<p class="la-note">장면 그림은 이해를 돕기 위한 재구성이에요.</p></div>` : ""}
      <nav class="la-nav">${prev ? `<a href="#/lab/${prev.k}"><small>← 이전 · N°${prev.n}</small><b>${esc(prev.t)}</b></a>` : "<span></span>"}${next ? `<a class="r" href="#/lab/${next.k}"><small>다음 · N°${next.n} →</small><b>${esc(next.t)}</b></a>` : ""}</nav>`;
    const opts = art.querySelectorAll("[data-opt]");
    opts.forEach((b) => b.onclick = () => { const ans = x.quiz.ans; opts.forEach((o, j) => { o.classList.toggle("ok", j === ans); o.classList.toggle("no", j === +b.dataset.opt && j !== ans); o.disabled = true; }); const q = $("#laQ"); if (q) q.textContent = ans == null ? "정답은 아래 글에서 확인해 보세요" : +b.dataset.opt === ans ? "정답이에요!" : `정답은 ${String.fromCharCode(65 + ans)} · ${x.quiz.opts[ans]}`; });
  };

  const show = () => {
    const m = location.hash.match(/^#\/lab\/([\w-]+)/), x = m && items.find((i) => i.k === m[1]);
    if (!list) return;
    list.hidden = !!x; tabs.hidden = !!x; art.hidden = !x; const head = $("#lab .sec-head"); if (head) head.hidden = !!x;
    if (x) { drawArticle(x); document.title = `${x.t} — KEEPER LAB`; window.scrollTo({ top: 0, behavior: "instant" }); } else drawList();
  };
  window.addEventListener("hashchange", show); show();
})();
