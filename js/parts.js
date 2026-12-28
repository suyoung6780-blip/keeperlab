/* =========================================================
   택티컬 파트 (12/29 대표 지시: "커뮤니티 보드처럼 택티컬에 각 파트에서 누르게")
   #/tactics            = 택티컬 작전판 (패드 + 공유된 택티컬 + 내 보드)
   #/tactics/plan       = 세션 계획표  · #/tactics/match = 경기 분석 · #/tactics/measure = 측정 기록
   #/tactics/plan/new   = 새로 만들기  · #/tactics/p/14  = 14번 열기 (어느 파트든)
   - 편집 화면 · 인쇄는 KLTools (js/tools · 자비스 쪽에서 만듦), 저장 · 번호 · 비밀번호는 KLShare (js/share.js)
   - 로그인 없이: 처음 저장할 때 이름 + 4자리 비밀번호 → #번호 · 이 기기의 [내 것]에 모임
   - 남의 글을 열어 고친 뒤 저장하면 '내 것으로 새로 저장' (원본은 그대로)
   ========================================================= */
(function () {
  const sec = document.getElementById("tactics"), nav = document.getElementById("tacParts"), box = document.getElementById("toolPart");
  if (!sec || !nav || !box || !window.KLShare || !window.KLTools) return;
  const S = window.KLShare.api, KT = window.KLTools;
  const PARTS = [["board", "택티컬 작전판", "TACTICAL"], ["plan", "세션 계획표", "SESSION PLAN"], ["match", "경기 분석", "MATCH"], ["measure", "측정 기록", "TEST"]];
  const PN = (k) => (PARTS.find((x) => x[0] === k) || PARTS[0])[1];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = S.esc;
  let part = "board", filter = "", posts = [], cur = null; // cur: 지금 열린 글 (없으면 새로 만들기)

  nav.innerHTML = PARTS.map(([k, n, en]) => `<a href="#/tactics${k === "board" ? "" : "/" + k}" data-part="${k}"><small>${en}</small><b>${n}</b></a>`).join("");

  function setPart(k) {
    part = k; sec.dataset.part = k;
    nav.querySelectorAll("[data-part]").forEach((a) => a.classList.toggle("on", a.dataset.part === k));
    box.hidden = k === "board";
  }

  /* ---------- 목록 (커뮤니티 보드처럼 카드) ---------- */
  function card(p) {
    const t = KT[p.kind] ? KT[p.kind].thumb(p.data || {}) : ["", p.title, ""];
    const img = p.img || t.img;
    return `<button type="button" class="board-card sh-card" data-no="${p.no}">
      ${img ? `<img alt="" src="${esc(img)}" loading="lazy" />` : `<div class="sh-thumb" data-k="${p.kind}"><b>${esc(t[0])}</b>${t.slice(1).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</div>`}
      <div class="bc-body"><span class="bc-cat"><b class="sh-no">${S.noTxt(p.no)}</b> · ${PN(p.kind)}${S.mine.pin(p.no) ? ' <i class="sh-mine">내 것</i>' : ""}</span>
        <h4 class="bc-title">${esc(p.title)}</h4>
        <div class="bc-foot"><span>${esc(p.nick || "익명")}</span><span>${S.when(p.createdAt)}</span></div></div></button>`;
  }
  async function list(k) {
    cur = null;
    box.innerHTML = `<div class="boards-head sh-head"><h3><span class="sh-en">${PARTS.find((x) => x[0] === k)[2]}</span>${PN(k)}<em id="tpCnt"></em></h3>
        <div class="sh-hacts"><div class="tp-seg"><button type="button" data-f="" class="${!filter ? "on" : ""}">전체</button><button type="button" data-f="mine" class="${filter ? "on" : ""}">내 것</button></div>
        <form class="sh-find" id="tpFind"><span>#</span><input inputmode="numeric" maxlength="6" placeholder="번호로 열기" aria-label="번호로 열기" /></form>
        <a class="btn btn-solid btn-sm" href="#/tactics/${k}/new">+ 새로 만들기</a></div></div>
      <div class="board-grid sh-grid" id="tpGrid"><div class="empty sh-gempty">불러오는 중…</div></div>
      <p class="form-hint tp-hint">로그인 없이 만들어요. 처음 저장할 때 이름과 4자리 비밀번호를 정하면 <b>#번호</b>가 붙고, 이 기기의 [내 것]에 모여요. 다른 기기에서는 번호 + 비밀번호로 고쳐요. 선수 실명 · 얼굴 사진은 넣지 말아 주세요.</p>`;
    box.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { filter = b.dataset.f; list(k); }));
    $("#tpFind", box).onsubmit = (e) => { e.preventDefault(); const n = parseInt(e.target.querySelector("input").value.replace(/\D/g, ""), 10); if (n) location.hash = "#/tactics/p/" + n; };
    try {
      const all = (await S.DB.recent()).filter((p) => p.kind === k);
      posts = filter ? all.filter((p) => S.mine.pin(p.no)) : all;
      if (part !== k || cur) return; // 그사이 다른 화면으로 감
      $("#tpCnt", box).textContent = posts.length;
      $("#tpGrid", box).innerHTML = posts.map(card).join("") || `<div class="empty sh-gempty">${filter ? "이 기기에서 만든 것이 없어요" : "아직 없어요"} · [+ 새로 만들기]로 시작해 보세요</div>`;
      $("#tpGrid", box).onclick = (e) => { const c = e.target.closest(".sh-card"); if (c) location.hash = "#/tactics/p/" + c.dataset.no; };
    } catch (e) { console.error(e); $("#tpGrid", box).innerHTML = `<div class="empty sh-gempty">불러오지 못했어요 · ${esc(S.errMsg(e))}</div>`; }
  }

  /* ---------- 편집 화면 ---------- */
  function editor(k, post) {
    cur = post || { kind: k };
    const pin = post && S.mine.pin(post.no);
    box.innerHTML = `<div class="tp-top"><a class="btn btn-ghost btn-sm" href="#/tactics/${k}">← ${PN(k)} 목록</a>
        <span class="tp-meta">${post ? `<b class="sh-no">${S.noTxt(post.no)}</b> ${esc(post.title)} · ${esc(post.nick || "익명")}${pin ? ' <i class="sh-mine">내 것</i>' : ""}` : "새로 만들기 · 저장하면 번호가 붙어요"}</span>
        <span class="tp-acts">${post ? `<button type="button" class="btn btn-ghost btn-sm" data-tp="link">링크 복사</button>${pin || S.isAdmin() ? `<button type="button" class="btn btn-ghost btn-sm" data-tp="del">내리기</button>` : `<button type="button" class="sh-report" data-tp="report">신고</button>`}` : ""}</span></div>
      ${post && !pin ? `<p class="form-hint tp-note">${esc(post.nick || "다른 코치")}의 ${S.noTxt(post.no)}예요. 고쳐서 저장하면 <b>내 것으로 새로</b> 저장돼요 (원본은 그대로). 내가 올린 글이면 저장할 때 비밀번호로 고칠 수 있어요.</p>` : ""}
      <div id="tpHost"></div>`;
    box.querySelectorAll("[data-tp]").forEach((b) => (b.onclick = () => {
      const a = b.dataset.tp;
      if (a === "link") S.copyText(S.linkOf(post.no), `${S.noTxt(post.no)} 링크를 복사했어요`);
      if (a === "del") S.delPost(post.no, pin);
      if (a === "report") S.report(post.no);
    }));
    KT[k].open($("#tpHost", box), post ? JSON.parse(JSON.stringify(post.data || {})) : null, (data) => save(k, post, data));
  }
  const titleOf = (k, d) => (k === "plan" ? d.title || "세션 계획" : k === "match" ? `${d.date || ""} vs ${d.opp || "상대"}${d.comp ? ` · ${d.comp}` : ""}` : `${d.title || "측정 기록"}${d.group ? ` · ${d.group}` : ""}`).slice(0, 60);

  async function save(k, post, data) {
    const t = KT[k].thumb(data), patch = { title: titleOf(k, data), img: (t && t.img) || "", data };
    const pin = post && S.mine.pin(post.no);
    if (post && (pin || S.isAdmin())) { // 내 것: 그대로 고치기
      try { await S.DB.update(post.no, pin, patch); S.toast(`${S.noTxt(post.no)}을 고쳐 저장했어요`); post.data = data; Object.assign(post, patch); } catch (e) { S.toast(S.errMsg(e)); }
      return;
    }
    // 새로 저장 (처음 만든 것 · 남의 글을 고친 것) — 남의 글이면 비밀번호로 고치기도 고를 수 있음
    const body = S.openModal(`<h3>${post ? "어떻게 저장할까요?" : "저장하기"}</h3>
      ${post ? `<div class="sh-kinds tp-choose"><button type="button" data-m="new" class="on"><b>내 것으로 새로 저장</b><span>새 번호가 붙어요 · ${S.noTxt(post.no)} 원본은 그대로</span></button><button type="button" data-m="pin"><b>${S.noTxt(post.no)} 고치기</b><span>내가 올린 글 · 비밀번호 필요</span></button></div>` : ""}
      <form class="form" id="tpSave" autocomplete="off">
        <div class="form-row" data-new><label>이름 (닉네임)<input name="nick" maxlength="20" value="${esc(localStorage.getItem("kl_name") || "")}" placeholder="예) 수원 GK코치" /></label>
          <label>비밀번호 4자리 <small>고치기 · 내리기 할 때</small><input name="pin" inputmode="numeric" maxlength="4" type="password" placeholder="0000" /></label></div>
        <label data-old hidden>${post ? S.noTxt(post.no) : ""} 비밀번호<input name="opin" inputmode="numeric" maxlength="4" type="password" /></label>
        <p class="form-hint">저장하면 다른 코치도 목록에서 보고 가져갈 수 있어요. 선수 실명 · 얼굴 사진은 넣지 말아 주세요.</p>
        <div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm">저장</button></div></form>`);
    let mode = "new";
    body.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { mode = b.dataset.m; body.querySelectorAll("[data-m]").forEach((x) => x.classList.toggle("on", x === b)); body.querySelector("[data-new]").hidden = mode !== "new"; body.querySelector("[data-old]").hidden = mode === "new"; }));
    body.querySelector("#tpSave").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), btn = e.submitter || e.target.querySelector("button.btn-solid");
      if (mode === "pin") {
        const op = String(f.opin || "").trim(); if (!/^\d{4}$/.test(op)) return S.toast("비밀번호 4자리를 넣어 주세요");
        btn.disabled = true;
        try { await S.DB.update(post.no, op, patch); S.mine.put(post.no, op); S.closeModal(); S.toast(`${S.noTxt(post.no)}을 고쳐 저장했어요`); location.hash = "#/tactics/p/" + post.no; route(true); }
        catch (er) { S.toast(S.errMsg(er)); btn.disabled = false; }
        return;
      }
      const nick = String(f.nick || "").trim(), pn = String(f.pin || "").trim();
      if (!nick) return S.toast("이름(닉네임)을 적어 주세요");
      if (!/^\d{4}$/.test(pn)) return S.toast("비밀번호는 숫자 4자리예요");
      try { localStorage.setItem("kl_name", nick); } catch {}
      btn.disabled = true;
      try {
        const no = await S.DB.create({ kind: k, ...patch, body: "", nick }, pn); S.mine.put(no, pn);
        const done = S.openModal(`<div class="sh-done"><p class="sh-dmeta">저장했어요</p><b class="sh-bigno">${S.noTxt(no)}</b><p class="form-hint">이 번호와 비밀번호로 어느 기기에서든 고치거나 내릴 수 있어요. 이 기기에서는 [내 것]에 모여 있어요.</p><div class="form-actions"><button class="btn btn-ghost btn-sm" id="dnLink">링크 복사</button><button class="btn btn-solid btn-sm" data-close>확인</button></div></div>`);
        done.querySelector("#dnLink").onclick = () => S.copyText(S.linkOf(no), `${S.noTxt(no)} 링크를 복사했어요`);
        history.replaceState(null, "", location.pathname + location.search + "#/tactics/p/" + no); route(true);
      } catch (er) { console.error(er); S.toast(S.errMsg(er)); btn.disabled = false; }
    };
  }

  /* ---------- 주소 ---------- */
  async function route(force) {
    const m = location.hash.match(/^#\/tactics(?:\/(plan|match|measure|p)(?:\/(\w+))?)?/);
    if (!m) return;
    if (!m[1]) return setPart("board");
    if (m[1] === "p") {
      const no = parseInt(m[2], 10); if (!no) return;
      if (!force && cur && cur.no === no) return;
      const p = await S.DB.get(no).catch(() => null);
      if (!p) { S.toast(`${S.noTxt(no)}이 없어요 (내려졌거나 번호가 달라요)`); location.replace(location.pathname + location.search + "#/tactics"); return; }
      if (p.kind === "board" || !KT[p.kind]) { setPart("board"); history.replaceState(null, "", location.pathname + location.search + "#/tactics"); S.detail(p); return; }
      setPart(p.kind); editor(p.kind, p); return;
    }
    setPart(m[1]);
    if (m[2] === "new") editor(m[1], null); else list(m[1]);
  }
  window.addEventListener("hashchange", () => route());
  window.addEventListener("klshare-change", () => { if (part !== "board" && !cur) list(part); if (cur && cur.no && !S.mine.pin(cur.no) && !S.isAdmin() && /^#\/tactics\/p\//.test(location.hash)) { /* 내린 경우 */ S.DB.get(cur.no).then((p) => { if (!p) location.hash = "#/tactics/" + part; }); } });
  route();
})();
