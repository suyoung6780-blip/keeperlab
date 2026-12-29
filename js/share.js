/* =========================================================
   SHARE — 코치 공유 게시판 (밴드 게시물처럼)
   - 로그인 없이: 이름(닉네임) + 4자리 비밀번호로 올려요 · 글마다 번호(#001 …)
   - 같은 기기: [내 글]에 내 번호가 자동으로 모여요 · 다른 기기: 번호 + 비밀번호로 고치기 · 내리기
   - 종류: 작전판(택티컬) · 훈련 계획 · 경기 분석 · 측정 기록(선수 이름 칸 없음) · 자유 글
   - 관리자(admin@keeperlab.co.kr 로그인)는 어떤 글이든 내릴 수 있어요 · 신고 3번이면 잠시 가려져요
   - ?demo: Firebase 대신 이 브라우저에만 저장 (실제 서버 안 건드림)
   Firestore (실제): sharePosts/{000014} · shareMeta/counter {n} · shareKeys/{id} {h} (읽기 막힘) · shareProof/{id} {h, by} (읽기 막힘)
   ========================================================= */
(function () {
  const root = document.getElementById("sharePanel");
  if (!root) return;

  const DEMO = new URLSearchParams(location.search).has("demo");
  const PER = 20;
  const KINDS = [
    ["board", "택티컬", "택티컬 패드에서 그린 그림"],
    ["plan", "훈련 계획", "세션 순서 · 시간 · 코칭 포인트"],
    ["match", "경기 분석", "GK 경기 기록 (선수 이름 없이)"],
    ["growth", "측정 기록", "측정값 (선수 이름 없이)"],
    ["measure", "측정 기록", "측정 기록 (선수 이름 없이)"],
    ["free", "자유 글", "자료 · 질문 · 이야기"],
  ];
  const KN = (k) => (KINDS.find((x) => x[0] === k) || KINDS[4])[1];
  const MEAS = [["react", "반응 속도", "초"], ["sprint5", "5m 스프린트", "초"], ["side", "사이드 스텝 5m 왕복", "초"], ["jump", "제자리 점프", "cm"], ["dive", "다이빙 거리", "m"], ["kick", "골킥 거리", "m"], ["throw", "스로 거리", "m"]];
  const MSTAT = [["saves", "선방"], ["conceded", "실점"], ["crossOk", "크로스 성공"], ["crossFail", "크로스 실패"], ["oneOk", "1대1 성공"], ["oneFail", "1대1 실패"], ["passOk", "패스 성공"], ["passFail", "패스 실패"]];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s = "") => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const paras = (t = "") => (t.trim() ? t.trim().split(/\n\s*\n/).map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("") : "");
  const pad2 = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
  const idOf = (no) => String(no).padStart(6, "0");
  const noTxt = (no) => "#" + String(no).padStart(3, "0");
  const ms = (t) => (t && t.toMillis ? t.toMillis() : +t || Date.now());
  const when = (t) => { const m = ms(t), d = Date.now() - m; if (d < 60e3) return "방금"; if (d < 3600e3) return `${Math.floor(d / 60e3)}분 전`; if (d < 86400e3) return `${Math.floor(d / 3600e3)}시간 전`; const x = new Date(m); return `${x.getFullYear()}.${pad2(x.getMonth() + 1)}.${pad2(x.getDate())}`; };
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const keyOf = (no, pin) => sha(`keeperlab-share-v1|${idOf(no)}|${pin}`);
  const modal = document.getElementById("modal"), modalBody = document.getElementById("modalBody");
  function openModal(html, wide = false) { modalBody.innerHTML = `<button class="icon-btn modal-close" data-close aria-label="닫기">✕</button>${html}`; modal.classList.toggle("wide", wide); if (!modal.open) modal.showModal(); return modalBody; }
  const closeModal = () => { if (modal.open) modal.close(); };
  function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2400); }
  const copyText = async (t, msg = "복사했어요") => { try { await navigator.clipboard.writeText(t); toast(msg); } catch { window.prompt("아래를 복사하세요", t); } };
  const isAdmin = () => !DEMO && window.KLFB && KLFB.isAdmin();
  const shown = (p) => !p.hidden && ((p.reports || 0) < 3 || isAdmin()); // 신고 3번이면 관리자만 봄

  /* ---------- 내 글 (이 기기) : [{ no, pin }] ---------- */
  const MINE_KEY = DEMO ? "kl_share_demo_mine" : "kl_share_mine";
  const mine = { all() { try { return JSON.parse(localStorage.getItem(MINE_KEY)) || []; } catch { return []; } }, put(no, pin) { const a = mine.all().filter((x) => x.no !== no); a.unshift({ no, pin }); localStorage.setItem(MINE_KEY, JSON.stringify(a)); }, drop(no) { localStorage.setItem(MINE_KEY, JSON.stringify(mine.all().filter((x) => x.no !== no))); }, pin(no) { const x = mine.all().find((y) => y.no === no); return x && x.pin; } };

  /* ---------- 저장소: 미리보기(이 브라우저) / Firebase ---------- */
  const Demo = (() => {
    const K = "kl_share_demo_db";
    const read = () => { try { return JSON.parse(localStorage.getItem(K)) || { n: 0, posts: {}, keys: {} }; } catch { return { n: 0, posts: {}, keys: {} }; } };
    const write = (d) => { try { localStorage.setItem(K, JSON.stringify(d)); } catch { throw new Error("브라우저 저장 공간이 꽉 찼어요"); } };
    const check = async (d, no, pin) => { if (d.keys[idOf(no)] !== (await keyOf(no, pin))) throw { code: "pin" }; };
    return {
      async list({ kind, after }) {
        const d = read(); let a = Object.values(d.posts).filter((p) => shown(p) && (!kind || p.kind === kind)).sort((x, y) => y.no - x.no);
        if (after) a = a.filter((p) => p.no < after);
        return a.slice(0, PER);
      },
      async recent() { return Object.values(read().posts).filter(shown).sort((x, y) => y.no - x.no).slice(0, 120); },
      async get(no) { const p = read().posts[idOf(no)]; return p && shown(p) ? p : null; },
      async create(post, pin) { const d = read(), no = d.n + 1; d.n = no; d.posts[idOf(no)] = { ...post, no, createdAt: Date.now(), reports: 0 }; d.keys[idOf(no)] = await keyOf(no, pin); write(d); return no; },
      async update(no, pin, patch) { const d = read(); await check(d, no, pin); if (Object.keys(patch).length) Object.assign(d.posts[idOf(no)], patch, { editedAt: Date.now() }); write(d); },
      async remove(no, pin) { const d = read(); await check(d, no, pin); delete d.posts[idOf(no)]; delete d.keys[idOf(no)]; write(d); },
      async report(no) { const d = read(), p = d.posts[idOf(no)]; if (!p) return; p.reports = (p.reports || 0) + 1; write(d); },
    };
  })();
  const Fire = (() => {
    let fb = null;
    const boot = async () => {
      fb = await KLFB.boot();
      if (!fb.auth.currentUser) await fb.auth.signInAnonymously(); // 화면에 안 보이는 확인 (브라우저마다 자동)
      return fb;
    };
    const col = () => fb.db.collection("sharePosts");
    const proof = async (no, pin) => { const b = fb.db.batch(); b.set(fb.db.doc(`shareProof/${idOf(no)}`), { h: await keyOf(no, pin), by: fb.auth.currentUser.uid }); return b; };
    return {
      async list({ kind, after }) {
        // 색인(index) 없이: 번호 순으로 40개씩 읽고 종류는 여기서 거름
        await boot(); let out = [], cur = after, rounds = 0;
        while (out.length < PER && rounds < 4) {
          let q = col().orderBy("no", "desc"); if (cur) q = q.startAfter(cur);
          const a = (await q.limit(40).get()).docs.map((d) => d.data()); if (!a.length) break;
          cur = a[a.length - 1].no; rounds++;
          out = out.concat(a.filter((p) => shown(p) && (!kind || p.kind === kind)));
          if (a.length < 40) break;
        }
        return out.slice(0, PER);
      },
      async recent() { await boot(); return (await col().orderBy("no", "desc").limit(120).get()).docs.map((d) => d.data()).filter(shown); }, // 전체 화면: 한 번만 읽음
      async get(no) { await boot(); const d = await col().doc(idOf(no)).get(); const p = d.exists && d.data(); return p && shown(p) ? p : null; },
      async create(post, pin) {
        await boot(); const uid = fb.auth.currentUser.uid, meta = fb.db.doc("shareMeta/counter");
        return fb.db.runTransaction(async (tx) => {
          const m = await tx.get(meta), no = (m.exists ? m.data().n : 0) + 1;
          tx.set(meta, { n: no });
          tx.set(col().doc(idOf(no)), { ...post, no, owner: uid, createdAt: fb.FV.serverTimestamp(), reports: 0 });
          tx.set(fb.db.doc(`shareKeys/${idOf(no)}`), { h: await keyOf(no, pin) });
          return no;
        });
      },
      async update(no, pin, patch) { await boot(); const b = isAdmin() ? fb.db.batch() : await proof(no, pin); b.update(col().doc(idOf(no)), Object.keys(patch).length ? { ...patch, editedAt: fb.FV.serverTimestamp() } : { checkedAt: fb.FV.serverTimestamp() }); await b.commit(); },
      async remove(no, pin) { await boot(); const b = isAdmin() ? fb.db.batch() : await proof(no, pin); b.delete(col().doc(idOf(no))); b.delete(fb.db.doc(`shareKeys/${idOf(no)}`)); await b.commit(); }, // 내리기 = 서버에서 진짜 지움
      async report(no) { await boot(); const b = fb.db.batch(); b.set(fb.db.doc(`shareReports/${idOf(no)}_${fb.auth.currentUser.uid}`), { no }); b.update(col().doc(idOf(no)), { reports: fb.FV.increment(1) }); await b.commit(); }, // 한 사람 한 번
    };
  })();
  const DB = DEMO ? Demo : Fire;

  /* ---------- 도구 문서 (계획표 · 경기 분석 · 측정 · 주간 계획 · 부하) — 비공개 (12/29 대표 지시) ----------
     본인(번호 + 비밀번호)과 관리자만 열람. 공개 게시판(sharePosts)과 따로: toolDocs/{000014} · toolKeys · toolProof · toolMeta/counter
     다른 기기: 번호 + 비밀번호 → 확인 문서(toolProof)를 먼저 쓰고 읽음 (규칙이 비밀번호 지문을 대조) */
  const TMINE_KEY = DEMO ? "kl_tool_demo_mine" : "kl_tool_mine";
  const tmine = { all() { try { return JSON.parse(localStorage.getItem(TMINE_KEY)) || []; } catch { return []; } }, put(no, pin) { const a = tmine.all().filter((x) => x.no !== no); a.unshift({ no, pin }); localStorage.setItem(TMINE_KEY, JSON.stringify(a)); }, drop(no) { localStorage.setItem(TMINE_KEY, JSON.stringify(tmine.all().filter((x) => x.no !== no))); }, pin(no) { const x = tmine.all().find((y) => y.no === no); return x && x.pin; } };
  const DEMO_ADMIN = DEMO && new URLSearchParams(location.search).has("admin"); // 미리보기에서 관리자 화면 보기
  const tAdmin = () => DEMO_ADMIN || isAdmin();
  const ToolDemo = (() => {
    const K = "kl_tool_demo_db";
    const read = () => { try { return JSON.parse(localStorage.getItem(K)) || { n: 0, docs: {}, keys: {} }; } catch { return { n: 0, docs: {}, keys: {} }; } };
    const write = (d) => { try { localStorage.setItem(K, JSON.stringify(d)); } catch { throw new Error("브라우저 저장 공간이 꽉 찼어요"); } };
    const check = async (d, no, pin) => { if (!tAdmin() && d.keys[idOf(no)] !== (await keyOf(no, pin))) throw { code: "pin" }; };
    return {
      async get(no, pin) { const d = read(), p = d.docs[idOf(no)]; if (!p) return null; await check(d, no, pin); return p; },
      async listAll(kind) { return Object.values(read().docs).filter((p) => !kind || p.kind === kind).sort((x, y) => y.no - x.no); },
      async create(doc, pin) { const d = read(), no = d.n + 1; d.n = no; d.docs[idOf(no)] = { ...doc, no, createdAt: Date.now() }; d.keys[idOf(no)] = await keyOf(no, pin); write(d); return no; },
      async update(no, pin, patch) { const d = read(); await check(d, no, pin); Object.assign(d.docs[idOf(no)], patch, { editedAt: Date.now() }); write(d); },
      async remove(no, pin) { const d = read(); await check(d, no, pin); delete d.docs[idOf(no)]; delete d.keys[idOf(no)]; write(d); },
    };
  })();
  const ToolFire = (() => {
    let fb = null;
    const boot = async () => { fb = await KLFB.boot(); if (!fb.auth.currentUser) await fb.auth.signInAnonymously(); return fb; };
    const col = () => fb.db.collection("toolDocs");
    const proofSet = async (no, pin) => fb.db.doc(`toolProof/${idOf(no)}`).set({ h: await keyOf(no, pin), by: fb.auth.currentUser.uid });
    const proofBatch = async (no, pin) => { const b = fb.db.batch(); b.set(fb.db.doc(`toolProof/${idOf(no)}`), { h: await keyOf(no, pin), by: fb.auth.currentUser.uid }); return b; };
    return {
      async get(no, pin) {
        await boot();
        if (!isAdmin() && pin) await proofSet(no, pin);
        try { const d = await col().doc(idOf(no)).get(); return d.exists ? d.data() : null; }
        catch (e) { if (/permission/.test(e.code || "")) throw { code: "pin" }; throw e; }
      },
      async listAll(kind) { await boot(); return (await col().orderBy("no", "desc").limit(200).get()).docs.map((d) => d.data()).filter((p) => !kind || p.kind === kind); }, // 관리자만 (규칙)
      async create(doc, pin) {
        await boot(); const uid = fb.auth.currentUser.uid, meta = fb.db.doc("toolMeta/counter");
        return fb.db.runTransaction(async (tx) => {
          const m = await tx.get(meta), no = (m.exists ? m.data().n : 0) + 1;
          tx.set(meta, { n: no });
          tx.set(col().doc(idOf(no)), { ...doc, no, owner: uid, createdAt: fb.FV.serverTimestamp() });
          tx.set(fb.db.doc(`toolKeys/${idOf(no)}`), { h: await keyOf(no, pin) });
          return no;
        });
      },
      async update(no, pin, patch) { await boot(); const b = isAdmin() ? fb.db.batch() : await proofBatch(no, pin); b.update(col().doc(idOf(no)), { ...patch, editedAt: fb.FV.serverTimestamp() }); await b.commit(); },
      async remove(no, pin) { await boot(); const b = isAdmin() ? fb.db.batch() : await proofBatch(no, pin); b.delete(col().doc(idOf(no))); b.delete(fb.db.doc(`toolKeys/${idOf(no)}`)); await b.commit(); },
    };
  })();
  const TOOL = DEMO ? ToolDemo : ToolFire;
  ["create", "update", "remove"].forEach((m) => { const f = TOOL[m]; TOOL[m] = async (...a) => { const r = await f(...a); window.dispatchEvent(new Event("kltool-change")); return r; }; });
  // 이 기기의 내 문서 (번호 + 비밀번호로 하나씩 열기)
  TOOL.listMine = async (kind) => (await Promise.all(tmine.all().map((x) => TOOL.get(x.no, x.pin).catch(() => null)))).filter((p) => p && (!kind || p.kind === kind));
  // 저장 · 고치기 · 내리기 · 신고가 끝나면 알림 (택티컬 파트 목록이 새로 그림)
  ["create", "update", "remove", "report"].forEach((m) => { const f = DB[m]; DB[m] = async (...a) => { const r = await f(...a); window.dispatchEvent(new Event("klshare-change")); return r; }; });
  const errMsg = (e) => (e && e.code === "pin") || /permission/.test((e && e.code) || "") ? "번호와 비밀번호가 맞지 않아요" : /network|unavailable/.test((e && e.code) || "") ? "인터넷 연결을 확인해 주세요" : (e && e.message) || "문제가 생겼어요 · 잠시 후 다시";

  /* ---------- 사진 줄이기 (긴 쪽 960px · jpeg) ---------- */
  const shrink = (file, max = 960) => new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const r = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.8)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("사진을 읽지 못했어요")); }; img.src = url;
  });

  /* ---------- 화면: 종류마다 따로 목록 (택티컬 패드 밑 보드 목록처럼) ---------- */
  const SEC = { board: ["TACTICAL", "택티컬"], plan: ["TRAINING PLAN", "훈련 계획"], match: ["MATCH", "경기 분석"], growth: ["TEST", "측정 기록"], measure: ["TEST", "측정 기록"], free: ["FREE", "자유 글"] };
  const SHOW = 4; // 전체 화면에서 종류마다 보이는 개수
  let tab = "", posts = [], more = false, busy = false;
  root.innerHTML = `
    ${DEMO ? '<p class="sh-demo">미리보기 — 이 브라우저에만 저장돼요 (실제 서버에 안 올라감)</p>' : ""}
    <div class="sh-top">
      <div class="chips" id="shTabs"></div>
      <form class="sh-find" id="shFind"><span>#</span><input id="shNo" inputmode="numeric" maxlength="6" placeholder="번호로 찾기" aria-label="글 번호로 찾기" /><button class="btn btn-ghost btn-sm">열기</button></form>
    </div>
    <div id="shFeed"></div>
    <div class="sh-more"><button class="btn btn-ghost btn-sm" id="shMore" hidden>더 보기</button></div>`;
  const drawTabs = () => {
    const n = mine.all().length;
    $("#shTabs").innerHTML = [["", "전체"], ...KINDS.map((k) => [k[0], SEC[k[0]][1]]), ["mine", `내 글${n ? " " + n : ""}`]].map(([k, l]) => `<button type="button" class="chip ${tab === k ? "is-active" : ""}" data-tab="${k}">${l}</button>`).join("");
  };
  const setTab = (k) => { tab = k; load(); window.scrollTo({ top: root.getBoundingClientRect().top + scrollY - 120, behavior: "smooth" }); };
  $("#shTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) setTab(b.dataset.tab); });
  $("#shFind").addEventListener("submit", (e) => { e.preventDefault(); const n = parseInt($("#shNo").value.replace(/\D/g, ""), 10); if (n) { $("#shNo").value = ""; openPost(n); } });
  $("#shMore").addEventListener("click", () => load(true));
  document.getElementById("shareWrite").addEventListener("click", () => compose(null, "", tab && tab !== "mine" ? { kind: tab } : null));
  const addBtn = (k) => (k === "board" ? `<a class="btn btn-ghost btn-sm" href="#/tactics">택티컬에서 그리기</a>` : `<button type="button" class="btn btn-ghost btn-sm" data-add="${k}">+ 올리기</button>`);
  const secHead = (k, n, all) => `<div class="boards-head sh-head"><h3><span class="sh-en">${SEC[k][0]}</span>${SEC[k][1]}<em>${n}</em></h3><div class="sh-hacts">${addBtn(k)}${all ? `<button type="button" class="btn btn-ghost btn-sm" data-all="${k}">전체 보기 →</button>` : ""}</div></div>`;
  const emptyOf = (k) => `<div class="empty sh-gempty">${k === "board" ? "택티컬 패드에서 그린 뒤 [저장 &amp; 공유] → [공유 게시판에 올리기]" : "아직 올라온 글이 없어요"}</div>`;

  async function load(append = false) {
    if (busy) return; busy = true; drawTabs();
    const feed = $("#shFeed");
    if (!append) { posts = []; feed.innerHTML = `<div class="sh-empty">불러오는 중…</div>`; }
    try {
      if (tab === "") {
        // 전체: 최근 글을 한 번에 읽어 종류별 칸에 나눠 담음
        posts = await DB.recent(); more = false;
        feed.innerHTML = KINDS.map(([k]) => { const a = posts.filter((p) => p.kind === k); return `<section class="sh-sec">${secHead(k, a.length, a.length > SHOW)}<div class="board-grid sh-grid">${a.slice(0, SHOW).map(gcard).join("") || emptyOf(k)}</div></section>`; }).join("");
      } else if (tab === "mine") {
        const ids = mine.all(); const got = (await Promise.all(ids.map((x) => DB.get(x.no).catch(() => null)))).filter(Boolean);
        ids.filter((x) => !got.some((p) => p.no === x.no)).forEach((x) => mine.drop(x.no)); // 내려진 글은 목록에서 빼요
        posts = got; more = false; drawTabs();
        feed.innerHTML = mineTools() + (posts.length ? `<div class="board-grid sh-grid">${posts.map(gcard).join("")}</div>` : `<div class="sh-empty"><b>이 기기에서 올린 글이 없어요</b><span>다른 기기에서 올린 글은 위에서 번호 + 비밀번호로 고치거나 내릴 수 있어요</span></div>`);
        bindMine();
      } else {
        const a = await DB.list({ kind: tab, after: append && posts.length ? posts[posts.length - 1].no : 0 });
        posts = append ? posts.concat(a) : a; more = a.length === PER;
        feed.innerHTML = `<section class="sh-sec">${secHead(tab, posts.length + (more ? "+" : ""), false)}<div class="board-grid sh-grid">${posts.map(gcard).join("") || emptyOf(tab)}</div></section>`;
      }
      $("#shMore").hidden = !more;
    } catch (e) { console.error(e); feed.innerHTML = `<div class="sh-empty"><b>글을 불러오지 못했어요</b><span>${esc(errMsg(e))}</span></div>`; }
    busy = false;
  }
  const mineTools = () => `<form class="sh-manage" id="shManage"><b>번호로 관리</b><span>다른 기기에서 올린 글</span><input id="mgNo" inputmode="numeric" maxlength="6" placeholder="글 번호" aria-label="글 번호" /><input id="mgPin" inputmode="numeric" maxlength="4" type="password" placeholder="비밀번호 4자리" aria-label="비밀번호 4자리" /><button class="btn btn-ghost btn-sm" data-mg="edit">고치기</button><button class="btn btn-ghost btn-sm" data-mg="del" type="button">내리기</button></form>`;
  function bindMine() {
    const f = $("#shManage"); if (!f) return;
    const go = async (act) => {
      const no = parseInt($("#mgNo", f).value.replace(/\D/g, ""), 10), pin = $("#mgPin", f).value.trim();
      if (!no || !/^\d{4}$/.test(pin)) return toast("글 번호와 비밀번호 4자리를 넣어 주세요");
      const p = await DB.get(no).catch(() => null); if (!p) return toast("그 번호의 글이 없어요");
      if (act === "edit") { if (!(await pinOk(no, pin))) return; compose(p, pin); }
      else delPost(no, pin);
    };
    f.addEventListener("submit", (e) => { e.preventDefault(); go("edit"); });
    $("[data-mg=del]", f).onclick = () => go("del");
  }
  // 실제 서버에서는 고치기 화면을 열기 전에 비밀번호를 먼저 확인 (손대지 않는 확인용 쓰기)
  async function pinOk(no, pin) { if (isAdmin()) return true; try { await DB.update(no, pin, {}); mine.put(no, pin); return true; } catch (e) { toast(errMsg(e)); return false; } }

  /* ---------- 목록 카드 (그림 + 번호 · 제목 · 이름) ---------- */
  function thumb(p) {
    const d = p.data || {}, img = p.kind === "board" ? d.img : p.img;
    if (img) return `<img alt="" src="${esc(img)}" loading="lazy" />`;
    let big = "", lines = [];
    if (p.kind === "plan") { big = `${(d.blocks || []).reduce((a, b) => a + (+b.min || 0), 0)}<small>분</small>`; lines = (d.blocks || []).slice(0, 3).map((b, i) => `${i + 1}. ${b.name}`); }
    else if (p.kind === "match") { big = `${esc(d.us ?? "-")}<small>:</small>${esc(d.them ?? "-")}`; lines = [`vs ${d.opp || "상대"}`, MSTAT.filter(([k]) => +((d.stats || {})[k]) > 0).slice(0, 2).map(([k, n]) => `${n} ${+d.stats[k]}`).join(" · ")]; }
    else if (p.kind === "growth") { const l = (d.measures || [])[0]; big = `${(d.measures || []).length}<small>회 측정</small>`; lines = [d.group || "", l ? MEAS.filter(([k]) => l.vals[k] !== "" && l.vals[k] != null).slice(0, 2).map(([k, n, u]) => `${n} ${l.vals[k]}${u}`).join(" · ") : ""]; }
    else { lines = (p.body || "").split("\n").filter(Boolean).slice(0, 3); }
    return `<div class="sh-thumb" data-k="${p.kind}">${big ? `<b>${big}</b>` : ""}${lines.filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</div>`;
  }
  function gcard(p) {
    return `<button type="button" class="board-card sh-card" data-no="${p.no}">${thumb(p)}
      <div class="bc-body"><span class="bc-cat"><b class="sh-no">${noTxt(p.no)}</b> · ${SEC[p.kind] ? SEC[p.kind][1] : KN(p.kind)}${mine.pin(p.no) ? ' <i class="sh-mine">내 글</i>' : ""}</span>
        <h4 class="bc-title">${esc(p.title)}</h4>
        <div class="bc-foot"><span>${esc(p.nick || "익명")}</span><span>${when(p.createdAt)}</span></div></div></button>`;
  }
  $("#shFeed").addEventListener("click", (e) => {
    const all = e.target.closest("[data-all]"); if (all) return setTab(all.dataset.all);
    const add = e.target.closest("[data-add]"); if (add) return compose(null, "", { kind: add.dataset.add });
    const c = e.target.closest(".sh-card"); if (!c) return;
    const p = posts.find((x) => x.no === +c.dataset.no); if (p) detail(p);
  });
  const linkOf = (no) => `${location.origin}${location.pathname}${DEMO ? "?demo" : ""}#/tactics/p/${no}`;

  async function openPost(no) {
    let p = posts.find((x) => x.no === no);
    if (!p) p = await DB.get(no).catch(() => null);
    if (!p) return toast(`${noTxt(no)} 글이 없어요 (내려졌거나 번호가 달라요)`);
    detail(p);
  }
  function detail(p) {
    const d = p.data || {}, img = p.kind === "board" ? d.img : p.img;
    let extra = "";
    if (p.kind === "plan") extra = `<table class="sh-tbl"><tr><th>NO</th><th>훈련</th><th>분</th><th>코칭 포인트</th></tr>${(d.blocks || []).map((b, i) => `<tr><td>${i + 1}</td><td>${esc(b.name)}</td><td>${esc(b.min)}</td><td>${esc(b.points || "").replace(/\n/g, "<br>")}</td></tr>`).join("")}</table>`;
    if (p.kind === "match") extra = `<table class="sh-tbl"><tr><th>날짜</th><th>대회</th><th>상대</th><th>스코어</th><th>출전</th></tr><tr><td>${esc(d.date || "")}</td><td>${esc(d.comp || "")}</td><td>${esc(d.opp || "")}</td><td>${esc(d.us ?? "")}:${esc(d.them ?? "")}</td><td>${esc(d.mins || "")}분</td></tr></table><table class="sh-tbl"><tr>${MSTAT.map(([, n]) => `<th>${n}</th>`).join("")}</tr><tr>${MSTAT.map(([k]) => `<td>${+((d.stats || {})[k]) || 0}</td>`).join("")}</tr></table>${d.note ? paras(d.note) : ""}`;
    if (p.kind === "growth") extra = `<table class="sh-tbl"><tr><th>날짜</th>${MEAS.map(([, n, u]) => `<th>${n}<br><small>${u}</small></th>`).join("")}</tr>${(d.measures || []).map((m) => `<tr><td>${esc(m.date)}</td>${MEAS.map(([k]) => `<td>${esc((m.vals || {})[k] ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const body = openModal(`<div class="sh-detail"><p class="sh-dmeta"><span class="sh-no">${noTxt(p.no)}</span> ${SEC[p.kind] ? SEC[p.kind][1] : KN(p.kind)} · ${esc(p.nick || "익명")} · ${when(p.createdAt)}</p><h3>${esc(p.title)}</h3>
      ${img ? `<img class="sh-dimg" src="${esc(img)}" alt="" />` : ""}${p.body ? paras(p.body) : ""}${extra}
      <div class="form-actions sh-dacts">${mine.pin(p.no) || isAdmin() ? `<button class="btn btn-ghost btn-sm" data-edit>고치기</button><button class="btn btn-ghost btn-sm" data-del>내리기</button>` : `<button class="sh-report" data-report>신고</button>`}<span style="flex:1"></span><button class="btn btn-ghost btn-sm" data-link>링크 복사</button><button class="btn btn-solid btn-sm" data-take>${p.kind === "board" ? "택티컬에서 열기" : "가져가기"}</button></div></div>`, true);
    $("[data-link]", body).onclick = () => copyText(linkOf(p.no), `${noTxt(p.no)} 링크를 복사했어요`);
    $("[data-take]", body).onclick = () => { if (p.kind === "board") closeModal(); take(p); };
    const ed = $("[data-edit]", body); if (ed) ed.onclick = () => compose(p, mine.pin(p.no));
    const dl = $("[data-del]", body); if (dl) dl.onclick = () => delPost(p.no, mine.pin(p.no));
    const rp = $("[data-report]", body); if (rp) rp.onclick = () => report(p.no);
  }

  // 가져가기: 작전판은 내 택티컬 패드로 · 나머지는 글로 복사 (내 노트 · 코치룸에 붙여 넣기)
  function asText(p) {
    const d = p.data || {}, L = [`[KEEPER LAB 공유 ${noTxt(p.no)}] ${p.title}`, `${KN(p.kind)} · ${p.nick || "익명"}`];
    if (p.kind === "plan") { if (d.goal) L.push(`목표: ${d.goal}`); (d.blocks || []).forEach((b, i) => L.push(`${i + 1}. ${b.name} (${b.min}분)${b.points ? "\n   - " + b.points.split("\n").filter(Boolean).join("\n   - ") : ""}`)); }
    if (p.kind === "match") { L.push(`${d.date || ""} ${d.comp || ""} vs ${d.opp || ""} ${d.us ?? ""}:${d.them ?? ""} · ${d.mins || ""}분`); L.push(MSTAT.map(([k, n]) => `${n} ${+((d.stats || {})[k]) || 0}`).join(" · ")); if (d.note) L.push(d.note); }
    if (p.kind === "growth") (d.measures || []).forEach((m) => L.push(`${m.date}: ${MEAS.filter(([k]) => m.vals[k] !== "" && m.vals[k] != null).map(([k, n, u]) => `${n} ${m.vals[k]}${u}`).join(" · ")}`));
    if (p.body) L.push("", p.body);
    L.push("", linkOf(p.no));
    return L.join("\n");
  }
  function take(p) {
    if (p.kind === "board") { if (window.KLPad && (p.data || {}).state) return window.KLPad.open(p.data.state, `${noTxt(p.no)} ${p.title}`); return toast("작전판을 열 수 없어요"); }
    copyText(asText(p), "글로 복사했어요 · 내 노트나 코치룸에 붙여 넣으세요");
  }

  async function report(no) {
    const key = "kl_share_rep_" + no; if (localStorage.getItem(key)) return toast("이미 신고했어요");
    const body = openModal(`<h3>${noTxt(no)} 신고</h3><p class="form-hint">선수 개인 정보 · 광고 · 욕설 같은 글이면 신고해 주세요. 신고가 3번 쌓이면 관리자가 볼 때까지 가려져요.</p><div class="form-actions"><button class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm" id="repOk">신고하기</button></div>`);
    $("#repOk", body).onclick = async () => { try { await DB.report(no); localStorage.setItem(key, "1"); closeModal(); toast("신고했어요 · 고마워요"); load(); } catch (e) { toast(errMsg(e)); } };
  }
  function delPost(no, pin) {
    const body = openModal(`<h3>${noTxt(no)} 내리기</h3><p class="form-hint">게시판에서 지워요 (되돌릴 수 없어요). 다른 코치가 이미 가져간 복사본은 그대로 남아요.</p>
      ${pin || isAdmin() ? "" : `<label class="form"><span class="form-hint">비밀번호 4자리</span><input id="dlPin" inputmode="numeric" maxlength="4" type="password" /></label>`}
      <div class="form-actions"><button class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm" id="dlOk">내리기</button></div>`);
    $("#dlOk", body).onclick = async () => {
      const p = pin || ($("#dlPin", body) ? $("#dlPin", body).value.trim() : "");
      if (!isAdmin() && !/^\d{4}$/.test(p)) return toast("비밀번호 4자리를 넣어 주세요");
      try { await DB.remove(no, p); mine.drop(no); closeModal(); toast(`${noTxt(no)} 글을 내렸어요`); load(); } catch (e) { toast(errMsg(e)); }
    };
  }

  /* ---------- 쓰기 · 고치기 ---------- */
  function compose(old = null, oldPin = "", preset = null) {
    const src = old || preset || {};
    let kind = src.kind || "free", data = JSON.parse(JSON.stringify(src.data || {})), img = src.img || "";
    const nick = src.nick || localStorage.getItem("kl_name") || "";
    const body = openModal(`<h3>${old ? `${noTxt(old.no)} 고치기` : "공유하기"}</h3>
      <form class="form" id="shForm" autocomplete="off">
        <div class="sh-kinds" id="shKinds">${KINDS.map(([k, n, d]) => `<button type="button" data-k="${k}" class="${k === kind ? "on" : ""}" ${old && old.kind !== k ? "disabled" : ""}><b>${n}</b><span>${d}</span></button>`).join("")}</div>
        <label>제목<input name="title" required maxlength="60" value="${esc(src.title || "")}" placeholder="예) 니어 포스트 크로스 처리 3단계" /></label>
        <div id="shKindBox"></div>
        <label>내용 (선택)<textarea name="body" maxlength="2000" rows="4" placeholder="상황 · 코칭 포인트 · 같이 써 보면 좋은 점">${esc(src.body || "")}</textarea></label>
        <div class="sh-photo" id="shPhoto"></div>
        <div class="form-row">
          <label>이름 (닉네임)<input name="nick" required maxlength="20" value="${esc(nick)}" placeholder="예) 수원 GK코치" /></label>
          ${old ? `<label>비밀번호<input value="그대로" disabled /></label>` : `<label>비밀번호 4자리 <small>고치기 · 내리기 할 때</small><input name="pin" required inputmode="numeric" pattern="\\d{4}" maxlength="4" type="password" placeholder="0000" /></label>`}
        </div>
        <p class="form-hint">로그인 없이 올라가요. 올리면 <b>번호</b>가 붙고, 이 기기의 [내 글]에 모여요. 다른 기기에서는 번호 + 비밀번호로 고칠 수 있어요.<br>선수 실명 · 얼굴 사진은 올리지 말아 주세요.</p>
        <div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-close>취소</button><button class="btn btn-solid btn-sm">${old ? "고쳐 올리기" : "올리기"}</button></div>
      </form>`, true);
    const box = $("#shKindBox", body);
    const num = (v) => (v === "" || v == null ? "" : String(v).replace(/[^\d.]/g, "").slice(0, 7));
    function drawKind() {
      $$("#shKinds [data-k]", body).forEach((b) => b.classList.toggle("on", b.dataset.k === kind));
      if (kind === "board") box.innerHTML = data.state ? `<img class="sh-dimg" src="${esc(data.img || "")}" alt="올릴 작전판" />` : `<div class="sh-empty sm"><b>작전판은 택티컬 패드에서 올려요</b><span>보드를 그린 뒤 [저장 &amp; 공유] → [공유 게시판에 올리기]</span><a class="btn btn-ghost btn-sm" href="#/tactics" data-close>택티컬 패드 열기</a></div>`;
      else if (kind === "plan") { data.blocks ||= [{ name: "", min: 15, points: "" }]; box.innerHTML = `<div class="form-row"><label>날짜<input data-f="date" type="date" value="${esc(data.date || today())}" /></label><label>세션 목표<input data-f="goal" maxlength="60" value="${esc(data.goal || "")}" placeholder="예) 각도 좁히기 · 1대1" /></label></div>
          <div class="sh-blocks">${data.blocks.map((b, i) => `<div class="sh-blk"><span>${i + 1}</span><input data-b="${i}" data-bf="name" maxlength="50" value="${esc(b.name)}" placeholder="훈련 이름" /><input data-b="${i}" data-bf="min" inputmode="numeric" maxlength="3" value="${esc(b.min)}" placeholder="분" /><textarea data-b="${i}" data-bf="points" rows="2" maxlength="300" placeholder="코칭 포인트 (한 줄에 하나)">${esc(b.points)}</textarea><button type="button" data-rm="${i}" aria-label="빼기">✕</button></div>`).join("")}</div>
          <button type="button" class="btn btn-ghost btn-sm" id="addBlk">+ 훈련 더하기</button>`; }
      else if (kind === "match") { data.stats ||= {}; box.innerHTML = `<div class="sh-grid4"><label>날짜<input data-f="date" type="date" value="${esc(data.date || today())}" /></label><label>대회<input data-f="comp" maxlength="30" value="${esc(data.comp || "")}" placeholder="주말리그" /></label><label>상대<input data-f="opp" maxlength="30" value="${esc(data.opp || "")}" /></label><label>출전(분)<input data-f="mins" inputmode="numeric" maxlength="3" value="${esc(data.mins || "")}" /></label><label>우리 골<input data-f="us" inputmode="numeric" maxlength="2" value="${esc(data.us ?? "")}" /></label><label>상대 골<input data-f="them" inputmode="numeric" maxlength="2" value="${esc(data.them ?? "")}" /></label></div>
          <div class="sh-grid4">${MSTAT.map(([k, n]) => `<label>${n}<input data-s="${k}" inputmode="numeric" maxlength="3" value="${esc(data.stats[k] ?? "")}" /></label>`).join("")}</div>
          <label>경기 메모<textarea data-f="note" rows="2" maxlength="500" placeholder="실점 장면 · 좋았던 점 (선수 이름 없이)">${esc(data.note || "")}</textarea></label><p class="form-hint">선수 이름 칸은 없어요. 공유 글에는 이름을 넣지 말아 주세요.</p>`; }
      else if (kind === "growth") { data.measures ||= [{ date: today(), vals: {} }]; box.innerHTML = `<label>나이대 (선택)<input data-f="group" maxlength="20" value="${esc(data.group || "")}" placeholder="예) U15 · 중2" /></label>
          ${data.measures.map((m, i) => `<div class="sh-meas"><div class="sh-mh"><input data-m="${i}" data-mf="date" type="date" value="${esc(m.date)}" /><button type="button" data-mrm="${i}" aria-label="빼기">✕</button></div><div class="sh-grid4">${MEAS.map(([k, n, u]) => `<label>${n} <small>${u}</small><input data-m="${i}" data-mv="${k}" inputmode="decimal" maxlength="7" value="${esc((m.vals || {})[k] ?? "")}" /></label>`).join("")}</div></div>`).join("")}
          <button type="button" class="btn btn-ghost btn-sm" id="addMeas">+ 측정 날짜 더하기</button><p class="form-hint">선수 이름 칸은 없어요 (개인 정보 보호). 코치 노트도 보내지 않아요.</p>`; }
      else box.innerHTML = "";
      box.oninput = (e) => { const t = e.target;
        if (t.dataset.f) data[t.dataset.f] = ["mins", "us", "them"].includes(t.dataset.f) ? num(t.value) : t.value;
        if (t.dataset.s) data.stats[t.dataset.s] = num(t.value);
        if (t.dataset.bf) data.blocks[+t.dataset.b][t.dataset.bf] = t.dataset.bf === "min" ? num(t.value) : t.value;
        if (t.dataset.mf) data.measures[+t.dataset.m].date = t.value;
        if (t.dataset.mv) { const m = data.measures[+t.dataset.m]; m.vals ||= {}; m.vals[t.dataset.mv] = num(t.value); } };
      box.onclick = (e) => { const t = e.target;
        if (t.id === "addBlk") { if (data.blocks.length >= 8) return toast("훈련은 8개까지"); data.blocks.push({ name: "", min: 15, points: "" }); drawKind(); }
        if (t.dataset.rm) { data.blocks.splice(+t.dataset.rm, 1); if (!data.blocks.length) data.blocks.push({ name: "", min: 15, points: "" }); drawKind(); }
        if (t.id === "addMeas") { if (data.measures.length >= 12) return toast("측정은 12번까지"); data.measures.unshift({ date: today(), vals: {} }); drawKind(); }
        if (t.dataset.mrm) { data.measures.splice(+t.dataset.mrm, 1); if (!data.measures.length) data.measures.push({ date: today(), vals: {} }); drawKind(); } };
      drawPhoto();
    }
    function drawPhoto() {
      const el = $("#shPhoto", body); if (kind === "board") { el.innerHTML = ""; return; }
      el.innerHTML = img ? `<img src="${esc(img)}" alt="" /><button type="button" class="btn btn-ghost btn-sm" id="phRm">사진 빼기</button>` : `<label class="btn btn-ghost btn-sm sh-phbtn">사진 1장 넣기 (선택)<input type="file" accept="image/*" id="phIn" hidden /></label>`;
      const inp = $("#phIn", el); if (inp) inp.onchange = async () => { try { img = await shrink(inp.files[0]); drawPhoto(); } catch (e) { toast(e.message); } };
      const rm = $("#phRm", el); if (rm) rm.onclick = () => { img = ""; drawPhoto(); };
    }
    $("#shKinds", body).onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b || b.disabled) return; if (b.dataset.k !== kind) { kind = b.dataset.k; if (!(preset && preset.kind === kind)) data = {}; drawKind(); } };
    drawKind();
    $("#shForm", body).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target)), btn = e.submitter || $("button.btn-solid", e.target);
      if (kind === "board" && !data.state) return toast("작전판은 택티컬 패드에서 올려 주세요");
      if (kind === "plan") { data.blocks = data.blocks.filter((b) => b.name.trim()); if (!data.blocks.length) { data.blocks = [{ name: "", min: 15, points: "" }]; return toast("훈련 이름을 하나 이상 적어 주세요"); } }
      if (kind === "growth") data.measures = data.measures.filter((m) => Object.values(m.vals || {}).some((v) => v !== ""));
      if (kind === "growth" && !data.measures.length) { data.measures = [{ date: today(), vals: {} }]; return toast("측정값을 하나 이상 적어 주세요"); }
      const post = { kind, title: f.title.trim().slice(0, 60), body: (f.body || "").trim().slice(0, 2000), nick: f.nick.trim().slice(0, 20), img: kind === "board" ? "" : img, data };
      if (JSON.stringify(post).length > 900000) return toast("사진이 너무 커요 · 다른 사진으로 해 주세요");
      try { localStorage.setItem("kl_name", post.nick); } catch {}
      btn.disabled = true;
      try {
        if (old) { await DB.update(old.no, oldPin, post); closeModal(); toast(`${noTxt(old.no)} 글을 고쳤어요`); }
        else {
          const pin = String(f.pin || "").trim(); if (!/^\d{4}$/.test(pin)) { btn.disabled = false; return toast("비밀번호는 숫자 4자리예요"); }
          const no = await DB.create(post, pin); mine.put(no, pin); // 창을 닫지 않고 내용만 바꿈 (닫힘 이벤트가 새 내용을 지우지 않게)
          const done = openModal(`<div class="sh-done"><p class="sh-dmeta">올렸어요</p><b class="sh-bigno">${noTxt(no)}</b><p class="form-hint">이 번호와 비밀번호로 어느 기기에서든 고치거나 내릴 수 있어요. 이 기기에서는 [내 글]에 모여 있어요.</p><div class="form-actions"><button class="btn btn-ghost btn-sm" id="dnLink">링크 복사</button><button class="btn btn-solid btn-sm" data-close>확인</button></div></div>`);
          $("#dnLink", done).onclick = () => copyText(linkOf(no), `${noTxt(no)} 링크를 복사했어요`);
        }
        if (/^#\/share/.test(location.hash)) { tab = old ? tab : ""; load(); }
        renderTac(); // 택티컬 패드 밑 목록도 새로
      } catch (er) { console.error(er); toast(errMsg(er)); btn.disabled = false; }
    });
  }

  // 택티컬 패드에서 부름: KLShare.fromPad({ state, img, title, body })
  window.KLShare = {
    api: { DB, mine, TOOL, tmine, tAdmin, noTxt, idOf, when, esc, errMsg, openModal, closeModal, toast, copyText, linkOf, isAdmin, delPost, report, detail, renderTac },
    fromPad(o) { setTimeout(() => compose(null, "", { kind: "board", title: o.title || "", body: o.body || "", data: { state: o.state, img: o.img } }), 60); },
  };

  // 택티컬 패드 밑: 공유된 택티컬 목록 (SHARE 의 택티컬 칸과 같은 것)
  let tacPosts = [];
  async function renderTac() {
    const box = document.getElementById("tacShare"); if (!box) return;
    try {
      tacPosts = (await DB.recent()).filter((p) => p.kind === "board");
      box.innerHTML = `<div class="boards-head sh-head"><h3><span class="sh-en">SHARED</span>공유된 택티컬<em>${tacPosts.length}</em></h3><div class="sh-hacts"><a class="btn btn-ghost btn-sm" href="#/share">SHARE 전체 보기 →</a></div></div>
        <div class="board-grid sh-grid">${tacPosts.slice(0, 8).map(gcard).join("") || emptyOf("board")}</div>`;
    } catch (e) { box.innerHTML = ""; }
  }
  document.getElementById("tacShare")?.addEventListener("click", (e) => { const c = e.target.closest(".sh-card"); if (!c) return; const p = tacPosts.find((x) => x.no === +c.dataset.no); if (p) detail(p); });

  // #/share · #/share/14
  let loaded = false;
  function route() {
    if (/^#\/tactics/.test(location.hash)) return renderTac();
    const m = location.hash.match(/^#\/share(?:\/(\d+))?/); if (!m) return;
    if (!loaded) { loaded = true; load(); }
    if (m[1]) openPost(+m[1]);
  }
  window.addEventListener("hashchange", route);
  if (window.KLFB) KLFB.onAuth(() => { if (loaded) load(); });
  route();
})();
