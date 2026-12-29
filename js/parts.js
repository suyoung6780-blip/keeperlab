/* =========================================================
   택티컬 파트 (12/29 대표 지시: 들어가면 편집 화면이 바로 · 아래에 '내 문서' / '공유된 문서' — 택티컬 패드 밑 보드 목록처럼)
   #/tactics              = 택티컬 작전판
   #/tactics/plan|week|load|match|measure = 그 도구의 새 문서 편집 + 목록
   #/tactics/t/14         = 내 문서 14번 (비공개 · 번호 + 4자리 비밀번호 · 관리자 · 코치룸 코치 열람)
   #/tactics/s/14         = 공유된 문서 14번 (공개 복사본 · 저장하면 내 문서로 복사)
   - 편집 화면 · 인쇄: KLTools (js/tools) · 저장: KLShare.api.TOOL(비공개) / DB(공개 공유)
   ========================================================= */
(function () {
  const sec = document.getElementById("tactics"), nav = document.getElementById("tacParts"), box = document.getElementById("toolPart");
  if (!sec || !nav || !box || !window.KLShare || !window.KLTools) return;
  const S = window.KLShare.api, KT = window.KLTools, T = S.TOOL;
  const PARTS = [["board", "택티컬 작전판", "TACTICAL"], ["plan", "세션 계획표", "SESSION PLAN"], ["week", "주간 계획 (MD)", "MICROCYCLE"], ["load", "부하 기록", "TRAINING LOAD"], ["match", "경기 분석", "MATCH ANALYSIS"], ["measure", "측정 기록", "TESTING"]];
  const PN = (k) => (PARTS.find((x) => x[0] === k) || PARTS[0])[1], PE = (k) => (PARTS.find((x) => x[0] === k) || PARTS[0])[2];
  const $ = (s, r = document) => r.querySelector(s);
  const esc = S.esc;
  let part = "board", cur = null, curPin = "", mode = "new", handle = null; // mode: new | mine | shared
  const drafts = {}; // 파트마다 저장 안 한 새 문서 (다른 파트에 갔다 와도 남음)

  // 파트마다 색 · 선 아이콘 (12/29 대표: "색 · 글씨체 · 그림 포인트로 더 편하게")
  const ACC = { board: "#e8ebee", plan: "#4fc3f7", week: "#6fdc8c", load: "#ff9f43", match: "#ff6b5e", measure: "#b49cff" };
  const ICON = {
    board: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12 5v14M3 9.5h3v5H3M21 9.5h-3v5h3"/><circle cx="12" cy="12" r="2"/>',
    plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 13.5h7M8.5 17h4"/>',
    week: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2" />',
    load: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    match: '<path d="M3 18V7h18v11"/><path d="M3 11h18M9 7v11M15 7v11" opacity=".45"/><circle cx="17.5" cy="16" r="2.3"/>',
    measure: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M10 3h4M18.5 7l1.5-1.5"/>',
  };
  const ico = (k, cls = "tp-ico") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  KT.ico = ico; // 도구 화면에서도 씀
  nav.innerHTML = PARTS.map(([k, n, en]) => `<a href="#/tactics${k === "board" ? "" : "/" + k}" data-part="${k}" style="--pc:${ACC[k]}">${ico(k)}<small>${en}</small><b>${n}</b></a>`).join("");
  function setPart(k) {
    if (handle && mode === "new" && part !== "board") drafts[part] = handle.get();
    part = k; sec.dataset.part = k; handle = null; box.style.setProperty("--tp-acc", ACC[k] || "#ff7a45"); box.dataset.k = k;
    nav.querySelectorAll("[data-part]").forEach((a) => a.classList.toggle("on", a.dataset.part === k));
    box.hidden = k === "board";
  }

  /* ---------- 작업 화면: 위 = 편집 · 아래 = 내 문서 / 공유된 문서 ---------- */
  function workspace(k, doc, pin, how) {
    mode = how; cur = doc || null; curPin = pin || "";
    const shared = how === "shared";
    box.innerHTML = `<div class="tp-bar"><div class="tp-id">${ico(k, "tp-hico")}<small>${PE(k)}</small><b>${how === "new" ? "새 문서" : `${shared ? "공유 " : ""}${S.noTxt(doc.no)} · ${esc(doc.title)}`}</b>${how === "mine" ? `<span class="tp-badge">비공개</span>` : shared ? `<span class="tp-badge pub">공유됨 · ${esc(doc.nick || "코치")}</span>` : ""}</div>
        <div class="tp-acts">${how !== "new" ? `<a class="tp-btn" href="#/tactics/${k}" data-new>새 문서</a>` : `<button type="button" class="tp-btn" data-reset>비우기</button>`}${how === "mine" ? `<button type="button" class="tp-btn" data-share>공유하기</button><button type="button" class="tp-btn danger" data-del>지우기</button>` : ""}${shared && S.mine.pin(doc.no) ? `<button type="button" class="tp-btn danger" data-unshare>공유 내리기</button>` : ""}</div></div>
      ${shared ? `<p class="tp-note">공유된 문서예요. 고쳐서 [저장]하면 내 문서로 복사돼요 (원본은 그대로).</p>` : ""}
      <div id="tpHost"></div>
      <div class="tp-libs">
        <section><div class="tp-lh"><h3>내 문서 <em id="tpMineN"></em></h3><form class="tp-open" id="tpFind"><input name="no" inputmode="numeric" maxlength="6" placeholder="번호" aria-label="문서 번호" /><input name="pin" inputmode="numeric" maxlength="4" type="password" placeholder="PIN" aria-label="비밀번호 4자리" /><button class="tp-btn">불러오기</button></form></div>
          <div class="board-grid sh-grid" id="tpMine"><div class="empty sh-gempty">불러오는 중…</div></div></section>
        <section><div class="tp-lh"><h3>공유된 문서 <em id="tpPubN"></em></h3><span class="tp-sub">다른 코치가 공유한 ${PN(k)}</span></div>
          <div class="board-grid sh-grid" id="tpPub"><div class="empty sh-gempty">불러오는 중…</div></div></section>
      </div>`;
    handle = KT[k].open($("#tpHost", box), doc ? JSON.parse(JSON.stringify(doc.data || {})) : drafts[k] || null, (data) => save(k, data));
    const rs = $("[data-reset]", box); if (rs) rs.onclick = () => { if (!confirm("적은 내용을 비울까요?")) return; delete drafts[k]; handle = null; workspace(k, null, "", "new"); };
    const sh = $("[data-share]", box); if (sh) sh.onclick = () => shareDoc(k);
    const us = $("[data-unshare]", box); if (us) us.onclick = () => S.delPost(doc.no, S.mine.pin(doc.no));
    const dl = $("[data-del]", box); if (dl) dl.onclick = () => {
      const b = S.openModal(`<h3>${S.noTxt(doc.no)} 지우기</h3><p class="form-hint">서버에서 지워요. 되돌릴 수 없어요.</p><div class="form-actions"><button class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm" id="tpDel">지우기</button></div>`);
      b.querySelector("#tpDel").onclick = async () => { try { await T.remove(doc.no, curPin); S.tmine.drop(doc.no); S.closeModal(); S.toast(`${S.noTxt(doc.no)}을 지웠어요`); location.hash = "#/tactics/" + k; } catch (e) { S.toast(S.errMsg(e)); } };
    };
    $("#tpFind", box).onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, no = parseInt(f.no.value.replace(/\D/g, ""), 10), p = f.pin.value.trim(), admin = S.tAdmin();
      if (!no || (!admin && !/^\d{4}$/.test(p))) return S.toast("번호와 PIN 4자리를 넣어 주세요");
      try { const d = await T.get(no, p); if (!d) return S.toast(`${S.noTxt(no)}이 없어요`); if (!admin) S.tmine.put(no, p); location.hash = "#/tactics/t/" + no; } catch (er) { S.toast(S.errMsg(er)); }
    };
    libs(k);
  }
  function card(p, where) {
    const t = KT[p.kind] ? KT[p.kind].thumb(p.data || {}) : ["", p.title, ""], img = p.img || t.img;
    const on = (where === "mine" && mode === "mine" && cur && cur.no === p.no) || (where === "pub" && mode === "shared" && cur && cur.no === p.no);
    return `<button type="button" class="board-card sh-card ${on ? "is-open" : ""}" data-${where}="${p.no}">
      ${img ? `<img alt="" src="${esc(img)}" loading="lazy" />` : `<div class="sh-thumb" data-k="${p.kind}"><b>${esc(t[0])}</b>${t.slice(1).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</div>`}
      <div class="bc-body"><span class="bc-cat"><b class="sh-no">${S.noTxt(p.no)}</b>${where === "pub" && S.mine.pin(p.no) ? ' <i class="sh-mine">내 공유</i>' : ""}</span>
        <h4 class="bc-title">${esc(p.title)}</h4>
        <div class="bc-foot"><span>${esc(p.nick || "")}</span><span>${S.when(p.createdAt)}</span></div></div></button>`;
  }
  async function libs(k) {
    const admin = S.tAdmin();
    try {
      const mine = (admin ? await T.listAll(k) : await T.listMine(k)).sort((a, b) => b.no - a.no);
      if (part !== k) return;
      $("#tpMineN", box).textContent = mine.length + (admin ? " · 관리자 보기" : "");
      $("#tpMine", box).innerHTML = mine.map((p) => card(p, "mine")).join("") || `<div class="empty sh-gempty tp-empty">${ico(k, "tp-eico")}<b>저장한 ${PN(k)}이 없어요</b><span>위에서 작성하고 [저장]을 누르면 여기에 쌓여요</span></div>`;
      $("#tpMine", box).onclick = (e) => { const c = e.target.closest("[data-mine]"); if (c) location.hash = "#/tactics/t/" + c.dataset.mine; };
    } catch (e) { $("#tpMine", box).innerHTML = `<div class="empty sh-gempty">불러오지 못했어요 · ${esc(S.errMsg(e))}</div>`; }
    try {
      const pub = (await S.DB.recent()).filter((p) => p.kind === k);
      if (part !== k) return;
      $("#tpPubN", box).textContent = pub.length;
      $("#tpPub", box).innerHTML = pub.map((p) => card(p, "pub")).join("") || `<div class="empty sh-gempty tp-empty">${ico(k, "tp-eico")}<b>아직 공유된 ${PN(k)}이 없어요</b><span>내 문서를 열고 [공유하기]로 나눌 수 있어요</span></div>`;
      $("#tpPub", box).onclick = (e) => { const c = e.target.closest("[data-pub]"); if (c) location.hash = "#/tactics/s/" + c.dataset.pub; };
    } catch (e) { $("#tpPub", box).innerHTML = `<div class="empty sh-gempty">불러오지 못했어요</div>`; }
  }

  const titleOf = (k, d) => (k === "plan" ? d.title || "세션 계획" : k === "week" ? d.name || "시즌 계획" : k === "load" ? `${d.label || "부하 기록"} · 부하` : k === "match" ? `${d.date || ""} vs ${d.opp || "상대"}${d.comp ? ` · ${d.comp}` : ""}` : `${d.title || "측정 기록"}${d.group ? ` · ${d.group}` : ""}`).slice(0, 60);
  // 다른 도구가 내 세션을 읽을 때 (주간 계획 · 부하 기록의 '세션 #번호' 채우기)
  KT.hooks = { async getPlan(no) { const d = await T.get(no, S.tmine.pin(no) || ""); return d && d.kind === "plan" ? d.data : null; } };

  async function save(k, data) {
    const t = KT[k].thumb(data), patch = { title: titleOf(k, data), img: (t && t.img) || "", data };
    if (mode === "mine" && cur) { // 내 문서: 그대로 고치기
      try { await T.update(cur.no, curPin, patch); Object.assign(cur, patch); S.toast(`${S.noTxt(cur.no)} 저장`); libs(k); } catch (e) { S.toast(S.errMsg(e)); }
      return;
    }
    // 새 문서 · 공유된 문서 복사: PIN 정하고 비공개로 저장
    const body = S.openModal(`<h3>${mode === "shared" ? "내 문서로 저장" : "저장"}</h3>
      <form class="form" id="tpSave" autocomplete="off">
        <div class="form-row"><label>작성자 (선택)<input name="nick" maxlength="20" value="${esc(localStorage.getItem("kl_name") || "")}" placeholder="예) 수원 GK코치" /></label>
          <label>PIN 4자리<input name="pin" inputmode="numeric" maxlength="4" type="password" placeholder="0000" /></label></div>
        <p class="form-hint">비공개 문서 · 본인(번호 + PIN)과 관리자만 열람 · PIN은 다시 찾을 수 없어요</p>
        <div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm">저장</button></div></form>`);
    body.querySelector("#tpSave").onsubmit = async (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), btn = e.submitter || e.target.querySelector("button.btn-solid");
      const nick = String(f.nick || "").trim(), pn = String(f.pin || "").trim();
      if (!/^\d{4}$/.test(pn)) return S.toast("PIN은 숫자 4자리예요");
      try { if (nick) localStorage.setItem("kl_name", nick); } catch {}
      btn.disabled = true;
      try {
        const no = await T.create({ kind: k, ...patch, nick }, pn); S.tmine.put(no, pn); delete drafts[k];
        S.openModal(`<div class="sh-done"><p class="sh-dmeta">저장했어요 · 비공개</p><b class="sh-bigno">${S.noTxt(no)}</b><p class="form-hint">번호 + PIN으로 어느 기기에서든 열 수 있어요.</p><div class="form-actions"><button class="btn btn-solid btn-sm" data-close>확인</button></div></div>`);
        history.replaceState(null, "", location.pathname + location.search + "#/tactics/t/" + no); route(true);
      } catch (er) { console.error(er); S.toast(S.errMsg(er)); btn.disabled = false; }
    };
  }
  // 내 문서 공유: 지금 내용의 복사본을 공개 목록에 (같은 PIN으로 내리기)
  function shareDoc(k) {
    if (!cur) return;
    const data = handle ? handle.get() : cur.data, t = KT[k].thumb(data);
    const b = S.openModal(`<h3>${S.noTxt(cur.no)} 공유하기</h3><p class="form-hint">지금 내용의 복사본이 [공유된 문서]에 올라가요. 내 원본은 비공개 그대로예요. 선수 실명 · 얼굴 사진이 없는지 확인해 주세요.</p>
      <div class="form-actions"><button class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm" id="tpShGo">공유</button></div>`);
    b.querySelector("#tpShGo").onclick = async (e) => {
      e.target.disabled = true;
      try { const no = await S.DB.create({ kind: k, title: titleOf(k, data), body: "", nick: (cur.nick || localStorage.getItem("kl_name") || "코치").slice(0, 20), img: (t && t.img) || "", data }, curPin); S.mine.put(no, curPin); S.closeModal(); S.toast(`공유 ${S.noTxt(no)} · 같은 PIN으로 내릴 수 있어요`); libs(k); }
      catch (er) { S.toast(S.errMsg(er)); e.target.disabled = false; }
    };
  }

  /* ---------- 주소 ---------- */
  async function route(force) {
    const m = location.hash.match(/^#\/tactics(?:\/(plan|week|load|match|measure|p|t|s)(?:\/(\w+))?)?/);
    if (!m) return;
    if (!m[1]) return setPart("board");
    if (m[1] === "p") { // 공개 택티컬 보드
      const no = parseInt(m[2], 10); setPart("board"); history.replaceState(null, "", location.pathname + location.search + "#/tactics");
      const p = no && (await S.DB.get(no).catch(() => null)); if (p) S.detail(p); else if (no) S.toast(`${S.noTxt(no)}이 없어요`); return;
    }
    if (m[1] === "t" || m[1] === "s") {
      const no = parseInt(m[2], 10); if (!no) return;
      if (!force && cur && cur.no === no && mode === (m[1] === "t" ? "mine" : "shared")) return;
      if (m[1] === "t") {
        const pin = S.tmine.pin(no) || ""; let doc = null; try { doc = await T.get(no, pin); } catch (e) { doc = null; }
        if (!doc || !KT[doc.kind]) { S.toast(`${S.noTxt(no)}을 열 수 없어요 · 내 문서 옆 칸에 번호 + PIN을 넣어 주세요`); location.replace(location.pathname + location.search + "#/tactics/" + (part !== "board" ? part : "plan")); return; }
        setPart(doc.kind); workspace(doc.kind, doc, pin, "mine"); return;
      }
      const p = await S.DB.get(no).catch(() => null);
      if (!p || !KT[p.kind]) { S.toast(`공유 ${S.noTxt(no)}이 없어요`); location.replace(location.pathname + location.search + "#/tactics/" + (part !== "board" ? part : "plan")); return; }
      setPart(p.kind); workspace(p.kind, p, "", "shared"); return;
    }
    if (!force && part === m[1] && mode === "new" && handle) return;
    setPart(m[1]); workspace(m[1], null, "", "new");
  }
  window.addEventListener("hashchange", () => route());
  window.addEventListener("kltool-change", () => { if (part !== "board") libs(part); });
  window.addEventListener("klshare-change", () => { if (part === "board") return; if (mode === "shared" && cur) S.DB.get(cur.no).then((p) => { if (!p) location.hash = "#/tactics/" + part; else libs(part); }); else libs(part); });
  if (window.KLFB) KLFB.onAuth(() => { if (part !== "board") libs(part); }); // 관리자 로그인하면 전체 보기
  route();
})();
