/* =========================================================
   택티컬 파트 (12/29 대표 지시)
   #/tactics            = 택티컬 작전판 (패드 + 공유된 택티컬 + 내 보드)
   #/tactics/plan · match · measure (· week · load 는 설계서 받은 뒤) = 도구 파트 — 저장하면 아래 목록에 쌓임
   #/tactics/plan/new   = 새로 만들기  · #/tactics/t/14 = 도구 문서 14번 열기 · #/tactics/p/14 = 공개 택티컬 14번
   - 도구 문서는 비공개: 본인(번호 + 4자리 비밀번호)과 관리자만 열람 (KLShare.api.TOOL · toolDocs)
   - 이 기기에서 만든 것은 [내 것] 목록에 자동으로 · 다른 기기는 번호 + 비밀번호로 불러오기
   - 편집 화면 · 인쇄는 KLTools (js/tools)
   ========================================================= */
(function () {
  const sec = document.getElementById("tactics"), nav = document.getElementById("tacParts"), box = document.getElementById("toolPart");
  if (!sec || !nav || !box || !window.KLShare || !window.KLTools) return;
  const S = window.KLShare.api, KT = window.KLTools, T = S.TOOL;
  const PARTS = [["board", "택티컬 작전판", "TACTICAL"], ["plan", "세션 계획표", "SESSION PLAN"], ["week", "주간 계획 (MD)", "WEEK PLAN"], ["load", "부하 기록", "LOAD"], ["match", "경기 분석", "MATCH"], ["measure", "측정 기록", "TEST"]];
  const PN = (k) => (PARTS.find((x) => x[0] === k) || PARTS[0])[1];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = S.esc;
  let part = "board", posts = [], cur = null, curPin = ""; // cur: 지금 열린 문서 (없으면 새로 만들기)

  nav.innerHTML = PARTS.map(([k, n, en]) => `<a href="#/tactics${k === "board" ? "" : "/" + k}" data-part="${k}"><small>${en}</small><b>${n}</b></a>`).join("");

  function setPart(k) {
    part = k; sec.dataset.part = k;
    nav.querySelectorAll("[data-part]").forEach((a) => a.classList.toggle("on", a.dataset.part === k));
    box.hidden = k === "board";
  }

  /* ---------- 목록 (택티컬 보드 목록처럼 카드) — 내 것만 · 관리자는 전체 ---------- */
  function card(p) {
    const t = KT[p.kind] ? KT[p.kind].thumb(p.data || {}) : ["", p.title, ""];
    const img = p.img || t.img;
    return `<button type="button" class="board-card sh-card" data-no="${p.no}">
      ${img ? `<img alt="" src="${esc(img)}" loading="lazy" />` : `<div class="sh-thumb" data-k="${p.kind}"><b>${esc(t[0])}</b>${t.slice(1).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</div>`}
      <div class="bc-body"><span class="bc-cat"><b class="sh-no">${S.noTxt(p.no)}</b> · ${PN(p.kind)}${S.tmine.pin(p.no) ? ' <i class="sh-mine">내 것</i>' : ""}</span>
        <h4 class="bc-title">${esc(p.title)}</h4>
        <div class="bc-foot"><span>${esc(p.nick || "")}</span><span>${S.when(p.createdAt)}</span></div></div></button>`;
  }
  async function list(k) {
    cur = null; curPin = "";
    const admin = S.tAdmin();
    box.innerHTML = `<div class="boards-head sh-head"><h3><span class="sh-en">${PARTS.find((x) => x[0] === k)[2]}</span>${PN(k)}<em id="tpCnt"></em></h3>
        <div class="sh-hacts"><span class="tp-scope">${admin ? "관리자 보기 · 모든 코치의 문서" : "🔒 내 것만 보여요 · 본인과 관리자만 열람"}</span>
        <form class="sh-find tp-open" id="tpFind"><span>#</span><input name="no" inputmode="numeric" maxlength="6" placeholder="번호" aria-label="문서 번호" /><input name="pin" inputmode="numeric" maxlength="4" type="password" placeholder="비밀번호" aria-label="비밀번호 4자리" /><button class="btn btn-ghost btn-sm">불러오기</button></form>
        <a class="btn btn-solid btn-sm" href="#/tactics/${k}/new">+ 새로 만들기</a></div></div>
      <div class="board-grid sh-grid" id="tpGrid"><div class="empty sh-gempty">불러오는 중…</div></div>
      <p class="form-hint tp-hint">로그인 없이 만들어요. 처음 저장할 때 4자리 비밀번호를 정하면 <b>#번호</b>가 붙고, 이 기기의 목록에 모여요. 다른 기기에서는 위 칸에 번호 + 비밀번호를 넣어 불러와요. 다른 코치에게는 보이지 않아요 (관리자만 열람). 선수 실명 · 얼굴 사진은 넣지 말아 주세요.</p>`;
    $("#tpFind", box).onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, no = parseInt(f.no.value.replace(/\D/g, ""), 10), pin = f.pin.value.trim();
      if (!no || (!admin && !/^\d{4}$/.test(pin))) return S.toast("번호와 비밀번호 4자리를 넣어 주세요");
      try { const p = await T.get(no, pin); if (!p) return S.toast(`${S.noTxt(no)}이 없어요`); if (!admin) S.tmine.put(no, pin); location.hash = "#/tactics/t/" + no; }
      catch (er) { S.toast(S.errMsg(er)); }
    };
    try {
      const all = admin ? await T.listAll(k) : await T.listMine(k);
      posts = all.sort((a, b) => b.no - a.no);
      if (part !== k || cur) return; // 그사이 다른 화면으로 감
      $("#tpCnt", box).textContent = posts.length;
      $("#tpGrid", box).innerHTML = posts.map(card).join("") || `<div class="empty sh-gempty">아직 저장한 ${PN(k)}이 없어요 · [+ 새로 만들기]로 시작해 보세요</div>`;
      $("#tpGrid", box).onclick = (e) => { const c = e.target.closest(".sh-card"); if (c) location.hash = "#/tactics/t/" + c.dataset.no; };
    } catch (e) { console.error(e); $("#tpGrid", box).innerHTML = `<div class="empty sh-gempty">불러오지 못했어요 · ${esc(S.errMsg(e))}</div>`; }
  }

  /* ---------- 편집 화면 ---------- */
  function editor(k, doc, pin) {
    cur = doc || { kind: k }; curPin = pin || "";
    box.innerHTML = `<div class="tp-top"><a class="btn btn-ghost btn-sm" href="#/tactics/${k}">← ${PN(k)} 목록</a>
        <span class="tp-meta">${doc ? `<b class="sh-no">${S.noTxt(doc.no)}</b> ${esc(doc.title)} · 🔒 본인 · 관리자만` : "새로 만들기 · 저장하면 번호가 붙어요"}</span>
        <span class="tp-acts">${doc ? `<button type="button" class="btn btn-ghost btn-sm" data-tp="del">지우기</button>` : ""}</span></div>
      <div id="tpHost"></div>`;
    const del = box.querySelector("[data-tp=del]");
    if (del) del.onclick = () => {
      const b = S.openModal(`<h3>${S.noTxt(doc.no)} 지우기</h3><p class="form-hint">서버에서 지워요. 되돌릴 수 없어요.</p><div class="form-actions"><button class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm" id="tpDel">지우기</button></div>`);
      b.querySelector("#tpDel").onclick = async () => { try { await T.remove(doc.no, curPin); S.tmine.drop(doc.no); S.closeModal(); S.toast(`${S.noTxt(doc.no)}을 지웠어요`); location.hash = "#/tactics/" + k; } catch (e) { S.toast(S.errMsg(e)); } };
    };
    KT[k].open($("#tpHost", box), doc ? JSON.parse(JSON.stringify(doc.data || {})) : null, (data) => save(k, doc, data));
  }
  const titleOf = (k, d) => (k === "plan" ? d.title || "세션 계획" : k === "week" ? d.name || "시즌 계획" : k === "load" ? `${d.label || "부하 기록"} · 부하` : k === "match" ? `${d.date || ""} vs ${d.opp || "상대"}${d.comp ? ` · ${d.comp}` : ""}` : `${d.title || "측정 기록"}${d.group ? ` · ${d.group}` : ""}`).slice(0, 60);
  // 다른 도구가 내 세션을 읽을 때 (주간 계획 · 부하 기록의 '세션 #번호' 채우기)
  KT.hooks = { async getPlan(no) { const d = await T.get(no, S.tmine.pin(no) || ""); return d && d.kind === "plan" ? d.data : null; } };

  async function save(k, doc, data) {
    const t = KT[k].thumb(data), patch = { title: titleOf(k, data), img: (t && t.img) || "", data };
    if (doc) { // 이미 번호가 있음: 그대로 고치기
      try { await T.update(doc.no, curPin, patch); Object.assign(doc, patch); S.toast(`${S.noTxt(doc.no)}을 저장했어요`); } catch (e) { S.toast(S.errMsg(e)); }
      return;
    }
    const body = S.openModal(`<h3>저장하기</h3>
      <form class="form" id="tpSave" autocomplete="off">
        <div class="form-row"><label>이름표 (선택)<input name="nick" maxlength="20" value="${esc(localStorage.getItem("kl_name") || "")}" placeholder="예) 수원 GK코치" /></label>
          <label>비밀번호 4자리 <small>다시 열 때 · 다른 기기에서</small><input name="pin" inputmode="numeric" maxlength="4" type="password" placeholder="0000" /></label></div>
        <p class="form-hint">🔒 본인(번호 + 비밀번호)과 관리자만 볼 수 있어요. 비밀번호는 다시 찾을 수 없으니 꼭 기억해 두세요.</p>
        <div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm">저장</button></div></form>`);
    body.querySelector("#tpSave").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), btn = e.submitter || e.target.querySelector("button.btn-solid");
      const nick = String(f.nick || "").trim(), pn = String(f.pin || "").trim();
      if (!/^\d{4}$/.test(pn)) return S.toast("비밀번호는 숫자 4자리예요");
      try { if (nick) localStorage.setItem("kl_name", nick); } catch {}
      btn.disabled = true;
      try {
        const no = await T.create({ kind: k, ...patch, nick }, pn); S.tmine.put(no, pn);
        S.openModal(`<div class="sh-done"><p class="sh-dmeta">저장했어요</p><b class="sh-bigno">${S.noTxt(no)}</b><p class="form-hint">이 번호와 비밀번호로 어느 기기에서든 다시 열 수 있어요. 이 기기에서는 ${PN(k)} 목록에 모여 있어요.</p><div class="form-actions"><button class="btn btn-solid btn-sm" data-close>확인</button></div></div>`);
        history.replaceState(null, "", location.pathname + location.search + "#/tactics/t/" + no); route(true);
      } catch (er) { console.error(er); S.toast(S.errMsg(er)); btn.disabled = false; }
    };
  }

  /* ---------- 주소 ---------- */
  async function route(force) {
    const m = location.hash.match(/^#\/tactics(?:\/(plan|week|load|match|measure|p|t)(?:\/(\w+))?)?/);
    if (!m) return;
    if (!m[1]) return setPart("board");
    if (m[1] === "p") { // 공개 택티컬
      const no = parseInt(m[2], 10); setPart("board"); history.replaceState(null, "", location.pathname + location.search + "#/tactics");
      const p = no && (await S.DB.get(no).catch(() => null)); if (p) S.detail(p); else if (no) S.toast(`${S.noTxt(no)}이 없어요`); return;
    }
    if (m[1] === "t") { // 도구 문서
      const no = parseInt(m[2], 10); if (!no) return;
      if (!force && cur && cur.no === no) return;
      const pin = S.tmine.pin(no) || "";
      let doc = null; try { doc = await T.get(no, pin); } catch (e) { doc = null; }
      if (!doc) { S.toast(`${S.noTxt(no)}을 열 수 없어요 · 목록 위 칸에 번호 + 비밀번호를 넣어 주세요`); location.replace(location.pathname + location.search + "#/tactics/" + (part !== "board" ? part : "plan")); return; }
      if (!KT[doc.kind]) return;
      setPart(doc.kind); editor(doc.kind, doc, pin); return;
    }
    setPart(m[1]);
    if (m[2] === "new") editor(m[1], null); else list(m[1]);
  }
  window.addEventListener("hashchange", () => route());
  window.addEventListener("kltool-change", () => { if (part !== "board" && !cur) list(part); });
  if (window.KLFB) KLFB.onAuth(() => { if (part !== "board" && !cur) list(part); }); // 관리자 로그인하면 전체 보기
  route();
})();
