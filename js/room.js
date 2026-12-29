/* =========================================================
   KEEPER LAB — COACH ROOM (room.html) · 프로 코치 · 분석가용
   넷플릭스처럼 내 프로필 → 선수(첫 화면) · 기록 · 일지(작전판 포함 · 한달 계획 · 자료실) · 일정 · 분석영상 · 측정 · 내보내기
   ─────────────────────────────────────────────────────────
   지금 단계: 기록은 이 브라우저에 저장 (프로필마다 따로 · 파일은 IndexedDB) · [내보내기 → 컴퓨터에 백업]
   다음 단계: keeperlab-gk Firebase (이메일 로그인 · 주인만 읽기/쓰기)
   ========================================================= */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast("브라우저 저장 공간이 꽉 찼어요 · 내보내기에서 백업해 주세요"); return false; } },
    del(k) { try { localStorage.removeItem(k); } catch { /* */ } },
  };
  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); }
  const pad2 = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const today = () => ymd(new Date());
  const fmtD = (s) => (s ? s.slice(5).replace("-", ".") : "");
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  const wdOf = (s) => WD[new Date(s + "T00:00").getDay()];
  const hashPin = (p) => { let h = 2166136261; for (const c of "klroom:" + p) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const ageOf = (b) => { if (!b) return ""; const d = new Date(b + "T00:00"), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return isFinite(a) ? a : ""; };

  /* ---------- 아이콘 (선 그림) ---------- */
  const IC = {
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    ball: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m12 7.5 4 2.9-1.5 4.6h-5L8 10.4z" fill="currentColor"/>',
    body: '<path d="M12 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 9h10M12 9v6m0 0-3 6m3-6 3 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    home: '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    players: '<path d="M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm8.5 0a3 3 0 1 0 0-6M2.5 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6M15 14c3 0 6.5 1.6 6.5 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    records: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    log: '<path d="M6 3h10l3 3v15H6zM9 9h7M9 13h7M9 17h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/>',
    cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v5m8-5v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    video: '<path d="M3 6h13v12H3zM16 10l5-3v10l-5-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    lab: '<path d="M12 5a2 2 0 1 0 0-.01M12 7v6m0 0-3 7m3-7 3 7M7 10l5-1 5 1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    export: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    room: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-1.8-1L15 3.6h-4l-.3 2.4a7.5 7.5 0 0 0-1.8 1l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.4 2.3-.9a7.5 7.5 0 0 0 1.8 1l.3 2.4h4l.3-2.4a7.5 7.5 0 0 0 1.8-1l2.3.9 2-3.4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    search: '<circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    back: '<path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    x: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

  /* ---------- 주제 3파트 (코치님 양식) ---------- */
  const THEMES = [
    { k: "G", n: "GOAL DEFENCE", ko: "골 디펜스", c: "#e8251a", items: ["Medium&Far distance situations(Push-off diving, Deflecting)", "Close distance & 1v1 situations(Blocking, Interceptions, Collapse diving, Hand/Foot reactions)", "Ball Handling Skills"] },
    { k: "S", n: "SPACE DEFENCE", ko: "스페이스 디펜스", c: "#ffe600", items: ["Through balls(Sweeping)", "Cut-backs", "Crosses(High/Low/Catching/Punching)"] },
    { k: "A", n: "ATTACKING GAME", ko: "어택킹 게임", c: "#3fd14a", items: ["Passing&Receiving", "Kicking/Clearances", "Throwing/Rolling"] },
  ];
  const TH = (k) => THEMES.find((t) => t.k === k) || THEMES[0];
  const DEF_PROGRAMS = {
    G: ["상황에 맞는 공·수 전환과 1v1", "땅볼세이빙 범위늘리기", "각도에 따른 선방 능력 향상", "다양한 각도 선방 능력 향상 및 N차 동작", "포지셔닝과 풋스텝"],
    S: ["상황에 따른 크로스 위치 잡기", "컷백과 크로스 능력 향상"],
    A: ["상대블록을 무너뜨리는 빌드업", "빌드업과 트렌지션"],
  };
  const tchip = (k) => `<span class="tchip" style="--c:${TH(k).c}">${TH(k).n}</span>`;
  const PCOLORS = ["#ffd23f", "#3fd0e0", "#b49cff", "#6fdc8c", "#ff9f43", "#e8ebee", "#ff6b8a", "#8bb4ff"];
  // 기록 항목 (b: 1 높을수록 좋음 · -1 낮을수록 좋음 · 0 그냥)
  const DEF_METRICS = [
    { k: "weight", n: "체중", u: "kg", b: 0, cat: "신체" }, { k: "height", n: "키", u: "cm", b: 0, cat: "신체" }, { k: "fat", n: "체지방률", u: "%", b: -1, cat: "신체" },
    { k: "sp10", n: "10m 스프린트", u: "s", b: -1, cat: "체력" }, { k: "sp30", n: "30m 스프린트", u: "s", b: -1, cat: "체력" }, { k: "cmj", n: "수직 점프", u: "cm", b: 1, cat: "체력" },
    { k: "react", n: "반응 시간", u: "s", b: -1, cat: "측정" }, { k: "push", n: "밀기 시간", u: "ms", b: -1, cat: "측정" }, { k: "flight", n: "체공", u: "s", b: 0, cat: "측정" }, { k: "reach", n: "손 도달", u: "m", b: 1, cat: "측정" }, { k: "peak", n: "최고 속도", u: "m/s", b: 1, cat: "측정" }, { k: "set", n: "셋 성공", u: "%", b: 1, cat: "측정" },
    { k: "mins", n: "출전 시간", u: "분", b: 1, cat: "경기" }, { k: "saves", n: "세이브", u: "개", b: 1, cat: "경기" }, { k: "ga", n: "실점", u: "골", b: -1, cat: "경기" },
  ];
  const ETYPES = [["train", "훈련", "#ffd23f"], ["game", "경기", "#ff9f43"], ["test", "측정", "#3fd0e0"], ["mind", "상담", "#b49cff"], ["lesson", "레슨", "#6fdc8c"], ["due", "마감", "#e8ebee"], ["etc", "기타", "#7d8691"]];
  const ET = (k) => ETYPES.find((e) => e[0] === k) || ETYPES[6];
  // 일정 구분: 어느 일정인지 (내 팀 · 프로 비시즌 · 레슨 …) · 코치가 직접 추가
  const CTXC = ["#ffd23f", "#3fd0e0", "#6fdc8c", "#b49cff", "#ff9f43", "#ff6b81", "#e8ebee"];
  const DEF_CTX = ["내 팀 일정", "프로 비시즌 트레이닝", "레슨", "개인"];
  const ctxList = () => (D.ctxs ||= DEF_CTX.slice());
  const ctxColor = (c) => CTXC[Math.max(0, ctxList().indexOf(c)) % CTXC.length];

  /* =========================================================
     프로필 (넷플릭스처럼) · 이 기기에 저장된 프로필만 보임
     ========================================================= */
  const PKEY = "kl_room_profiles", IKEY = "kl_room_invites";
  // 코치룸 코치 (2026-12-24) — 로그인은 키퍼랩 Firebase 계정 · 비밀번호는 코치가 직접 바꿈 (코드엔 없음)
  // 코치를 더할 땐: 여기 한 줄 + Firebase 계정 하나
  const COACHES = [
    { id: "c-yoo", name: "YOO", role: "KEEPER LAB 대표 · GK 코치", color: "#ffd23f", owner: true, email: "coach-yoo@coach.keeperlab.co.kr" },
    { id: "c-bang", name: "BANG", role: "GK 코치 · 방하승", color: "#3fd0e0", email: "coach-bang@coach.keeperlab.co.kr" },
    { id: "c-park", name: "PARK", role: "GK 코치 · 박석민", color: "#6fdc8c", email: "coach-park@coach.keeperlab.co.kr" },
  ];
  let profiles = COACHES;
  const FB_SDK = "https://www.gstatic.com/firebasejs/10.12.5/";
  const jsOnce = (src) => new Promise((ok, no) => { if ([...document.scripts].some((x) => x.src === src && x.dataset.ok)) return ok(); const sc = document.createElement("script"); sc.src = src; sc.onload = () => { sc.dataset.ok = 1; ok(); }; sc.onerror = no; document.head.append(sc); });
  let AUTH = null;
  const fbAuth = () => (AUTH ||= (async () => {
    if (!window.firebase) await jsOnce(FB_SDK + "firebase-app-compat.js");
    if (!window.firebase.auth) await jsOnce(FB_SDK + "firebase-auth-compat.js");
    if (!window.firebase.firestore) await jsOnce(FB_SDK + "firebase-firestore-compat.js");
    const app = firebase.apps.find((a) => a.name === "kl-room") || firebase.initializeApp(window.KL_FIREBASE, "kl-room");
    const a = app.auth(); await new Promise((r) => { const off = a.onAuthStateChanged(() => { off(); r(); }); }); return a;
  })().catch((e) => { AUTH = null; throw e; }));
  const fbErr = (e) => { const c = (e && e.code) || ""; return /wrong-password|invalid-credential|invalid-login|user-not-found/.test(c) ? "비밀번호가 맞지 않아요" : /too-many-requests/.test(c) ? "여러 번 틀려서 잠시 막혔어요 · 몇 분 뒤에 다시" : /network/.test(c) ? "인터넷 연결을 확인해 주세요" : /weak-password/.test(c) ? "비밀번호가 너무 짧아요 (6자 이상)" : /requires-recent-login/.test(c) ? "다시 로그인한 뒤에 바꿔 주세요" : "문제가 생겼어요 · 잠시 후 다시"; };
  const signedIn = () => (AUTH_USER && COACHES.find((c) => c.email === AUTH_USER.email)) || null;
  let AUTH_USER = null;
  const saveProfiles = () => {};
  const owner = () => profiles.find((p) => p.owner);
  let me = null, D = null;
  const dataKey = (p) => "kl_room2_" + p.id;
  // persist = 그냥 저장(이 기기 + 내 계정) · save = 진짜 저장 (방금 [저장]을 누른 칸의 임시 저장은 지움)
  const persist = () => { if (!me || !D) return; D.updatedAt = Date.now(); LS.set(dataKey(me), D); Cloud.queue(); };
  const FD = { clicked: null, restored: {} };
  const save = () => { if (!me) return; if (FD.clicked && Date.now() - FD.clicked.at < 2500) { if (D.fdrafts) delete D.fdrafts[FD.clicked.key]; FD.clicked = null; } persist(); };
  /* ---------- 온라인 저장: 로그인한 코치 계정에 (Firestore coachroom/{uid}) ----------
     큰 그림(사진 · 작전판 그림)은 따로 한 번만 올리고, 나머지 기록은 조각으로 나눠 저장 · 어느 기기에서 로그인해도 같은 기록 */
  const Cloud = (() => {
    let tmr = null, busy = false, again = false, sent = new Set(), st = "";
    const setSt = (t) => { st = t; const el = $("#sync"); if (el) { el.textContent = t; el.dataset.s = /실패|안 됨/.test(t) ? "err" : /중/.test(t) ? "busy" : "ok"; } };
    const db = async () => { const a = await fbAuth(); return { a, db: firebase.app("kl-room").firestore(), uid: a.currentUser && a.currentUser.uid }; };
    const hash = (str) => { let h1 = 0x811c9dc5, h2 = 0; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 31) + c) | 0; } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + str.length.toString(36); };
    // 큰 그림을 꺼내서 따로 (같은 그림은 한 번만)
    function strip(obj, imgs) { if (Array.isArray(obj)) return obj.map((x) => strip(x, imgs)); if (obj && typeof obj === "object") { const o = {}; for (const k in obj) o[k] = strip(obj[k], imgs); return o; } if (typeof obj === "string" && obj.length > 3000 && obj.startsWith("data:")) { const h = hash(obj); imgs[h] = obj; return "@img:" + h; } return obj; }
    function fill(obj, imgs) { if (Array.isArray(obj)) return obj.map((x) => fill(x, imgs)); if (obj && typeof obj === "object") { const o = {}; for (const k in obj) o[k] = fill(obj[k], imgs); return o; } if (typeof obj === "string" && obj.startsWith("@img:")) return imgs[obj.slice(5)] || ""; return obj; }
    const CH = 250000; // 조각 크기 (글자)
    async function push() {
      if (me && me.demo) { setSt("미리보기 · 이 브라우저에만"); return; } // 예시 · 미리보기 코치는 서버에 안 올림
      if (!me || busy) { again = true; return; }
      busy = true; again = false; setSt("저장 중…");
      try {
        const { a, db: fs, uid } = await db(); if (!uid) throw new Error("login");
        if (!me || a.currentUser.email !== me.email) { busy = false; return; } // 다른 코치 계정으로 바뀌었으면 올리지 않음
        const imgs = {}, body = JSON.stringify(strip(D, imgs)), root = fs.collection("coachroom").doc(uid);
        for (const [h, data] of Object.entries(imgs)) { if (sent.has(h)) continue; if (data.length > 900000) continue; await root.collection("imgs").doc(h).set({ d: data }); sent.add(h); }
        const n = Math.ceil(body.length / CH) || 1, batch = fs.batch();
        for (let i = 0; i < n; i++) batch.set(root.collection("parts").doc(String(i)), { d: body.slice(i * CH, (i + 1) * CH) });
        batch.set(root, { n, at: D.updatedAt || Date.now(), name: me.name, imgs: Object.keys(imgs) });
        await batch.commit(); setSt("저장됨 · 내 계정");
      } catch (e) { console.warn(e); setSt(/permission/.test(String(e && e.code)) ? "온라인 저장 안 됨 · 권한" : "온라인 저장 실패 · 다시 시도"); }
      busy = false; if (again) queue();
    }
    function queue() { clearTimeout(tmr); setSt("저장 대기…"); tmr = setTimeout(push, 1500); }
    async function pull() {
      const { db: fs, uid } = await db(); if (!uid) return null;
      const root = fs.collection("coachroom").doc(uid), meta = await root.get(); if (!meta.exists) return { none: true };
      const m = meta.data(), parts = await root.collection("parts").get(), arr = [];
      parts.forEach((d) => { const i = +d.id; if (i < m.n) arr[i] = d.data().d; });
      const obj = JSON.parse(arr.join("")), imgs = {};
      await Promise.all((m.imgs || []).map(async (h) => { const x = await root.collection("imgs").doc(h).get(); if (x.exists) { imgs[h] = x.data().d; sent.add(h); } }));
      return { data: fill(obj, imgs), at: m.at || 0 };
    }
    return { queue, push, pull, setSt, get st() { return st; }, reset() { sent = new Set(); clearTimeout(tmr); } };
  })();

  function modal(html, onMount) {
    const m = document.createElement("div"); m.className = "rm-modal"; m.innerHTML = `<div class="rm-card" role="dialog" aria-modal="true">${html}</div>`;
    document.body.append(m);
    const close = () => { m.remove(); document.removeEventListener("keydown", k); };
    const k = (e) => { if (e.key === "Escape") close(); };
    m.addEventListener("click", (e) => { if (e.target === m) close(); }); document.addEventListener("keydown", k);
    onMount && onMount(m.firstElementChild, close); return close;
  }
  // 오른쪽 서랍 (입력 창)
  function drawer(title, body, foot, onMount) {
    const bg = document.createElement("div"); bg.className = "drawer-bg";
    const d = document.createElement("aside"); d.className = "drawer"; d.setAttribute("role", "dialog");
    d.innerHTML = `<header><h3>${title}</h3><button class="b icon ghost" data-close aria-label="닫기">${ic("x")}</button></header><div class="db">${body}</div><footer>${foot}</footer>`;
    document.body.append(bg, d);
    const close = () => { bg.remove(); d.remove(); document.removeEventListener("keydown", k); };
    const k = (e) => { if (e.key === "Escape") close(); };
    bg.onclick = close; $("[data-close]", d).onclick = close; document.addEventListener("keydown", k);
    onMount && onMount(d, close); fdAttach(d, title); return close;
  }
  const armDel = (btn, fn, label = "정말 지울까요?") => { btn.onclick = () => { if (!btn.dataset.arm) { btn.dataset.arm = 1; btn.textContent = label; setTimeout(() => { delete btn.dataset.arm; }, 3000); return; } fn(); }; };

  // 잠금: 입장 코드를 아는 코치만 (코드는 저장하지 않고 지문(해시)만 비교 · 한 번 맞히면 이 기기는 기억)
  const ROOM_HASH = "d6c0a9d7698887170beea1619e9d65e104e2655e4b5e95a3018e56c0610591a3", ROOM_SALT = "keeperlab-coach-room-v1|", KEY_LS = "kl_room_key";
  const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const unlocked = () => LS.get(KEY_LS, "") === ROOM_HASH;
  function lockScreen() {
    me = null; D = null; document.body.classList.remove("in");
    $("#app").hidden = true; $("#gate").hidden = false;
    $("#gate").innerHTML = `<div class="gate-box lock">
      <img class="gate-logo" src="assets/logo-word.png" alt="KEEPER LAB" />
      <div class="lock-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="15.4" r="1.4" fill="currentColor"/></svg></div>
      <h1>Coach Room<small>KEEPER LAB 코치 전용 공간이에요 · 입장 코드를 넣어 주세요</small></h1>
      <form class="lock-form" id="lockF" autocomplete="off"><input class="inp" id="lockIn" type="password" placeholder="입장 코드" aria-label="입장 코드" autocomplete="off" /><button class="b pri" type="submit">들어가기</button></form>
      <p class="lock-msg" id="lockMsg"></p>
      <div class="acts" style="justify-content:center"><a class="b ghost" href="index.html">KEEPER LAB 사이트로</a></div></div>`;
    const inp = $("#lockIn"); setTimeout(() => inp.focus(), 50);
    $("#lockF").onsubmit = async (e) => {
      e.preventDefault(); const v = inp.value.trim(); if (!v) return;
      if ((await sha(ROOM_SALT + v)) === ROOM_HASH) { LS.set(KEY_LS, ROOM_HASH); gate(); }
      else { $("#lockMsg").textContent = "코드가 맞지 않아요"; const b = $(".lock-form"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); inp.select(); }
    };
  }
  function gate(managing = false) {
    Cloud.reset();
    if (!AUTH) fbAuth().then((a) => { AUTH_USER = a.currentUser; if (!me && $(".profiles")) gate(); }).catch(() => {});
    me = null; D = null; document.body.classList.remove("in");
    $("#app").hidden = true; $("#gate").hidden = false;
    $("#gate").innerHTML = `<div class="gate-box">
      <img class="gate-logo" src="assets/logo-word.png" alt="KEEPER LAB" />
      <h1>Who's Coaching?<small>내 이름을 누르고 비밀번호로 들어가요</small></h1>
      <div class="profiles ${managing ? "managing" : ""}">
        ${profiles.map((p) => `<button class="pf" data-pf="${p.id}"><span class="pf-ava" style="--c:${p.color}">${esc(p.name.trim().slice(0, 1))}</span><b>${esc(p.name)}</b><small>${p.owner ? "HEAD COACH" : "COACH"}</small>${signedIn() && signedIn().id === p.id ? `<em class="pf-keep">로그인 중</em>` : ""}</button>`).join("")}
      </div>
      <div class="acts" style="justify-content:center"><a class="b ghost" href="index.html">KEEPER LAB 사이트로</a></div>
      <p class="gate-note">KEEPER LAB 코치 전용 공간이에요.</p></div>`;
    $$("[data-pf]").forEach((b) => b.onclick = () => { const p = profiles.find((x) => x.id === b.dataset.pf); signedIn() && signedIn().id === p.id ? enter(p) : login(p); });
  }
  function login(p) {
    $("#gate").innerHTML = `<div class="login" style="--c:${p.color}">
      <button class="login-back" id="lgBack">← 다른 코치</button>
      <div class="login-card">
        <div class="login-ava"><span>${esc(p.name.slice(0, 1))}</span></div>
        <p class="login-kick">KEEPER LAB · COACH ROOM</p>
        <h1>${esc(p.name)}</h1><p class="login-role">${esc(p.role || "")}</p>
        <form id="lgF" autocomplete="on">
          <input type="email" name="username" value="${esc(p.email)}" autocomplete="username" hidden />
          <label class="login-field"><input id="lgPw" type="password" placeholder="비밀번호" aria-label="비밀번호" autocomplete="current-password" /><button type="button" class="login-eye" id="lgEye" aria-label="비밀번호 보기"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button></label>
          <label class="login-keep"><input type="checkbox" id="lgKeep" checked /> 이 기기에서 로그인 유지</label>
          <button class="login-go" type="submit"><span>로그인</span><svg viewBox="0 0 24 24"><path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <p class="login-msg" id="lgMsg"></p>
        </form>
      </div></div>`;
    const pw = $("#lgPw"); setTimeout(() => pw.focus(), 60);
    $("#lgBack").onclick = () => gate();
    $("#lgEye").onclick = () => { pw.type = pw.type === "password" ? "text" : "password"; pw.focus(); };
    const fail = (t) => { $("#lgMsg").textContent = t; const c = $(".login-card"); c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); pw.select(); };
    $("#lgF").onsubmit = async (e) => {
      e.preventDefault(); const v = pw.value; if (!v) return; const go = $(".login-go"); go.disabled = true; $("#lgMsg").textContent = "";
      try {
        const a = await fbAuth(); await a.setPersistence($("#lgKeep").checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION);
        const r = await a.signInWithEmailAndPassword(p.email, v); AUTH_USER = r.user;
        $(".login").classList.add("ok"); setTimeout(() => enter(p), 380);
      } catch (err) { fail(fbErr(err)); } finally { go.disabled = false; }
    };
  }
  // 비밀번호 바꾸기 (지금 비밀번호 확인 → 새 비밀번호) · 어느 기기에서나 바뀜
  function pwChange() {
    modal(`<h3>비밀번호 바꾸기</h3><p class="sub" style="margin:0 0 14px">${esc(me.name)} · 바꾸면 휴대폰 · 컴퓨터 어디서나 새 비밀번호로 들어가요</p>
      <form id="pcF" style="display:grid;gap:10px" autocomplete="on"><input type="email" name="username" value="${esc(me.email)}" autocomplete="username" hidden />
        <input class="inp" id="pc0" type="password" placeholder="지금 비밀번호" autocomplete="current-password" />
        <input class="inp" id="pc1" type="password" placeholder="새 비밀번호 (8자 이상 추천)" autocomplete="new-password" />
        <input class="inp" id="pc2" type="password" placeholder="새 비밀번호 한 번 더" autocomplete="new-password" />
        <p class="login-msg" id="pcMsg" style="text-align:left"></p>
        <div class="acts" style="justify-content:flex-end"><button type="button" class="b ghost" data-x>취소</button><button class="b pri" type="submit">바꾸기</button></div></form>`, (c, close) => {
      $("[data-x]", c).onclick = close; setTimeout(() => $("#pc0", c).focus(), 50);
      $("#pcF", c).onsubmit = async (e) => {
        e.preventDefault(); const o = $("#pc0", c).value, n = $("#pc1", c).value, n2 = $("#pc2", c).value, msg = $("#pcMsg", c);
        if (n.length < 6) return msg.textContent = "새 비밀번호는 6자 이상"; if (n !== n2) return msg.textContent = "새 비밀번호 두 개가 달라요"; if (n === o) return msg.textContent = "지금 비밀번호와 같아요";
        try { const a = await fbAuth(); let u = a.currentUser; if (!u || u.email !== me.email) u = (await a.signInWithEmailAndPassword(me.email, o)).user; await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(me.email, o)); await u.updatePassword(n); close(); toast("비밀번호를 바꿨어요 · 다음부터 새 비밀번호로"); }
        catch (err) { msg.textContent = fbErr(err).replace("비밀번호가 맞지 않아요", "지금 비밀번호가 맞지 않아요"); }
      };
    });
  }
  function pinPrompt(p) {
    let v = "";
    modal(`<h3 style="display:flex;align-items:center;gap:12px"><span class="ava" style="background:${p.color};color:#08090b">${esc(p.name.slice(0, 1))}</span>${esc(p.name)}</h3>
      <p>PIN 4자리</p><div class="pin-dots">${"<i></i>".repeat(4)}</div><div class="err"></div>
      <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map((k) => (k === "" ? "<span></span>" : `<button data-k="${k}">${k}</button>`)).join("")}</div>`, (c, close) => {
      const draw = () => $$(".pin-dots i", c).forEach((d, i) => d.classList.toggle("on", i < v.length));
      const press = (k) => {
        if (k === "⌫") v = v.slice(0, -1); else if (v.length < 4) v += k;
        draw();
        if (v.length === 4) { if (hashPin(v) === p.pin) { close(); enter(p); } else { $(".err", c).textContent = "PIN이 달라요"; v = ""; setTimeout(draw, 250); } }
      };
      $$("[data-k]", c).forEach((b) => b.onclick = () => press(b.dataset.k));
      c.tabIndex = -1; c.focus(); c.addEventListener("keydown", (e) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("⌫"); });
    });
  }
  function editProfile(p) {
    const isNew = !p, needCode = isNew && !!owner();
    let color = p ? p.color : PCOLORS[profiles.length % PCOLORS.length];
    modal(`<h3>${isNew ? "프로필 만들기" : "프로필 고치기"}</h3>
      ${isNew ? `<p>${owner() ? "코치룸 주인에게 받은 초대 코드가 필요해요." : "이 기기의 첫 프로필이라 코치룸 주인(OWNER)이 돼요."}</p>` : ""}
      <label class="fld"><span>이름</span><input class="inp" id="pfName" maxlength="12" value="${esc(p ? p.name : "")}" placeholder="예) 유수영 코치" /></label>
      <div class="fld"><span>색</span><div class="colors">${PCOLORS.map((c) => `<button data-c="${c}" style="--c:${c}" class="${c === color ? "on" : ""}" aria-label="색"></button>`).join("")}</div></div>
      <label class="fld"><span>${isNew ? "PIN 4자리" : "새 PIN (바꿀 때만)"}</span><input class="inp mono" id="pfPin" inputmode="numeric" maxlength="4" placeholder="••••" /></label>
      ${needCode ? `<label class="fld"><span>초대 코드</span><input class="inp mono" id="pfCode" placeholder="KL-XXXX-XX" /></label>` : ""}
      <div class="err" id="pfErr"></div>
      <div class="acts" style="justify-content:flex-end">${!isNew ? `<button class="b ghost danger" id="pfDel">${p.demo ? "예시 숨기기" : "이 기기에서 지우기"}</button>` : ""}<button class="b ghost" data-x>취소</button><button class="b pri" id="pfOk">${isNew ? "만들기" : "저장"}</button></div>`, (c, close) => {
      $$("[data-c]", c).forEach((b) => b.onclick = () => { color = b.dataset.c; $$("[data-c]", c).forEach((x) => x.classList.toggle("on", x === b)); });
      $("[data-x]", c).onclick = close;
      const del = $("#pfDel", c); if (del) armDel(del, () => { profiles = profiles.filter((x) => x.id !== p.id); saveProfiles(); if (!p.demo) LS.del(dataKey(p)); close(); gate(true); });
      $("#pfOk", c).onclick = () => {
        const name = $("#pfName", c).value.trim(), pin = $("#pfPin", c).value.trim(), err = $("#pfErr", c);
        if (!name) return (err.textContent = "이름을 적어 주세요");
        if ((isNew || pin) && !/^\d{4}$/.test(pin)) return (err.textContent = "PIN은 숫자 4자리");
        if (needCode) { const code = ($("#pfCode", c).value || "").trim().toUpperCase(), inv = LS.get(IKEY, []), hit = inv.find((x) => x.code === code && !x.off && !x.usedBy); if (!hit) return (err.textContent = "쓸 수 없는 초대 코드예요"); hit.usedBy = name; hit.usedAt = today(); LS.set(IKEY, inv); }
        if (isNew) profiles.push({ id: uid(), name, color, pin: hashPin(pin), owner: !owner() });
        else { p.name = name; p.color = color; if (pin) p.pin = hashPin(pin); }
        saveProfiles(); close();
        if (me && p === me) { $("#me").innerHTML = meHtml(); } else gate(!isNew);
        if (isNew) toast("프로필을 만들었어요 · 눌러서 들어가세요");
      };
    });
  }

  /* =========================================================
     데이터 · 예시 코치만 예시 데이터
     ========================================================= */
  const emptyData = () => ({ v: 2, players: [], records: [], metrics: JSON.parse(JSON.stringify(DEF_METRICS)), logs: [], events: [], minds: [], labReps: [], programs: JSON.parse(JSON.stringify(DEF_PROGRAMS)), monthEval: {}, matches: [], evals: [], ctxs: DEF_CTX.slice(), drills: [], vnotes: [], draft: null, lastBackup: null });
  const DEMO_V = 7;
  function demoData() {
    if (window.KL_ROOM_SAMPLE) { const sm = window.KL_ROOM_SAMPLE(uid), d = Object.assign(emptyData(), sm); if (!sm.drills) delete d.drills; d.demoV = DEMO_V; return d; }
    const d = emptyData(); d.demoV = DEMO_V;
    const P = (id, n, no, birth, h, w, team, foot) => ({ id, n, no, birth, h, w, team, foot, since: "2026-03-02", photo: "", memo: "" });
    d.players = [
      P("a", "예시 선수 A", 1, "2012-04-11", 172, 61, "예시중학교", "오른발"), P("b", "예시 선수 B", 21, "2011-08-02", 178, 66, "예시중학교", "왼발"), P("c", "예시 선수 C", 23, "2013-01-19", 165, 54, "예시중학교", "오른발"),
      P("d", "예시 선수 D", 31, "1999-06-30", 189, 84, "예시FC (프로)", "오른발"), P("e", "예시 선수 E", 41, "2001-11-12", 186, 80, "예시 유나이티드", "왼발"), P("f", "예시 선수 F", "", "2014-09-05", 152, 43, "개인 레슨", "오른발"),
    ];
    const R = (pid, date, k, v) => ({ id: uid(), pid, date, k, v, note: "", src: "manual" });
    [["2026-10-20", 0.62, 50, 0.27, 2.1, 61.5, 4.62], ["2026-11-20", 0.598, 60, 0.26, 2.2, 61.2, 4.55], ["2026-12-18", 0.54, 80, 0.24, 2.34, 61, 4.48]].forEach(([dt, push, set, react, reach, w, sp30]) => {
      d.records.push(R("a", dt, "push", Math.round(push * 1000)), R("a", dt, "set", set), R("a", dt, "react", react), R("a", dt, "reach", reach), R("a", dt, "weight", w), R("a", dt, "sp30", sp30));
    });
    [["2026-10-20", 4.41, 41], ["2026-12-18", 4.36, 43]].forEach(([dt, sp, j]) => { d.records.push(R("b", dt, "sp30", sp), R("b", dt, "cmj", j), R("d", dt, "sp30", sp - 0.3), R("d", dt, "cmj", j + 14)); });
    d.matches = [
      { id: "m1", date: "2026-11-29", time: "14:00", comp: "주말리그", opp: "예시중B", venue: "홈", team: "예시중학교", gf: 2, ga: 1, memo: "실점은 컷백 · 셋 늦음", gks: [{ pid: "a", mins: 80, ga: 1, saves: 4, rating: 6.5, eval: "컷백 실점 때 셋이 늦음 · 크로스 처리 좋음" }] },
      { id: "m2", date: "2026-12-06", time: "13:00", comp: "주말리그", opp: "예시중C", venue: "원정", team: "예시중학교", gf: 0, ga: 0, memo: "", gks: [{ pid: "a", mins: 80, ga: 0, saves: 6, rating: 7.5, eval: "1대1 두 번 막음 · 빌드업 첫 패스 안정" }] },
      { id: "m3", date: "2026-12-13", time: "14:00", comp: "K리그 연습경기", opp: "예시FC B", venue: "홈", team: "예시FC (프로)", gf: 1, ga: 1, memo: "", gks: [{ pid: "d", mins: 90, ga: 1, saves: 5, rating: 7, eval: "스위핑 범위 넓음 · 실점은 굴절" }] },
      { id: "m4", date: "2026-12-20", time: "11:00", comp: "주말리그", opp: "예시중D", venue: "홈", team: "예시중학교", gf: 1, ga: 2, memo: "2실점 모두 니어", gks: [{ pid: "a", mins: 40, ga: 1, saves: 2, rating: 6, eval: "니어 포스트 스텝 짧음" }, { pid: "b", mins: 40, ga: 1, saves: 3, rating: 6.5, eval: "발 빌드업 좋음 · 1대1 자세 일찍 무너짐" }] },
    ];
    d.evals = [
      { id: "e1", pid: "a", kind: "month", ym: "2026-11", date: "2026-11-30", ratings: { pos: 6, set: 5, catch: 7, dive: 6, ovo: 6, aerial: 7, feet: 5, comm: 6, mental: 5 }, text: "크로스 처리는 좋다. 셋 타이밍이 늦어 실점으로 이어짐. 12월 목표: 셋 + 니어 스텝." },
      { id: "e2", pid: "a", kind: "month", ym: "2026-12", date: "2026-12-31", ratings: { pos: 7, set: 7, catch: 7, dive: 7, ovo: 7, aerial: 7, feet: 6, comm: 6, mental: 6 }, text: "셋 타이밍이 좋아졌다. 니어 포스트 스텝이 아직 짧아 1월에도 반복 필요." },
      { id: "e3", pid: "a", kind: "match", matchId: "m2", date: "2026-12-06", ratings: { pos: 8, set: 7, ovo: 8, feet: 7, mental: 7 }, text: "1대1 두 번 막은 장면 좋음. 각도를 먼저 좁힘." },
      { id: "e4", pid: "b", kind: "month", ym: "2026-12", date: "2026-12-31", ratings: { pos: 6, set: 6, catch: 6, dive: 6, ovo: 5, aerial: 6, feet: 8, comm: 7, mental: 7 }, text: "빌드업 첫 패스 판단 빨라짐. 1대1 자세가 일찍 무너지는 습관은 계속 수정 중." },
      { id: "e5", pid: "c", kind: "month", ym: "2026-12", date: "2026-12-31", ratings: { pos: 5, set: 6, catch: 6, dive: 5, ovo: 5, aerial: 5, feet: 5, comm: 4, mental: 4 }, text: "경기 전 긴장이 커서 루틴을 정함. 기본 자세 유지는 좋아짐." },
      { id: "e6", pid: "d", kind: "general", date: "2026-12-10", ratings: { pos: 8, set: 8, catch: 8, dive: 8, ovo: 7, aerial: 9, feet: 7, comm: 8, mental: 8 }, text: "비시즌 목표: 반응 속도 · 첫 스텝." },
    ];
    const S = (it) => ({ v: 3, angle: "fbox", turf: "green", lines: [], marks: [], zones: [], ...it });
    d.logs = [{
      id: "g03", no: "#G-03", date: "2026-12-18", theme: "G", en: "Improving Goalkeeping Save Ability Based on Shooting Angles", ko: "각도에 따른 선방능력 향상",
      num: "GK3 + C1", total: 120, inten: 5, recep: 8, self: 8, team: "예시중학교", attend: ["a", "b", "c"], memo: "니어 포스트 스텝이 짧음. 2세트부터 좋아짐.",
      items: [["Positioning According to Angles", 10], ["Catching from Various Angles", 20], ["Saving from Various Angles", 20], ["Positioning & Saving in the Penalty Area", 20], ["Integrated Team Training(팀훈련 합류)", 40], ["Cool-Down", 10]],
      notes: { a: "니어 스텝 짧음 · 셋 좋아짐", c: "자세 유지 좋음" },
      drills: [
        { t: "Positioning According to Angles", m: 10, steps: ["Adjust positioning according to the coach’s position", "Coach performs only the kicking motion", "GK gets into the ready position", "All players rotate through the drill"], warn: "",
          state: S({ items: [{ id: "d1g", kind: "gk", x: 0, z: 1.6, rot: 0.35, pose: "set", label: "GK" }, { id: "d1c", kind: "coach", x: -7, z: 12.5, rot: 2.6, pose: "shoot", label: "" }, { id: "d1b", kind: "ball", x: -6.6, z: 11.9, h: 0, rot: 0, label: "" }], lines: [{ type: "run", pts: [[0, 1.6], [-1.3, 3.3]] }] }) },
        { t: "Catching from Various Angles", m: 20, steps: ["Forward step for angle adjustment", "After catching, side-step back to the center", "After catching, perform a back-step", "Re-adjust the angle, step forward, and catch"], warn: "*Perform high, mid & low catches",
          state: S({ items: [{ id: "d2g", kind: "gk", x: 0, z: 2.6, rot: 0, pose: "set", label: "GK" }, { id: "d2a", kind: "opp", x: -9, z: 12, rot: 2.5, pose: "shoot", label: "" }, { id: "d2b", kind: "coach", x: 0, z: 14, rot: Math.PI, pose: "shoot", label: "" }, { id: "d2c", kind: "opp", x: 9, z: 12, rot: -2.5, pose: "shoot", label: "" }], lines: [{ type: "pass", pts: [[-9, 12], [-2.5, 4]] }, { type: "pass", pts: [[9, 12], [2.5, 4]] }] }) },
      ],
    }, { id: "s02", no: "#S-02", date: "2026-12-17", theme: "S", en: "Improving Cut-back and Cross Ability", ko: "컷백과 크로스 능력 향상", num: "GK3", total: 100, inten: 6, recep: 7, self: 6, team: "예시중학교", attend: ["a", "b"], memo: "컷백 때 무게가 뒤로 · 다음 주 반복", items: [["Crosses (High/Low)", 25], ["Cut-backs", 25], ["Team training", 40], ["Cool-Down", 10]], notes: {}, drills: [] },
    { id: "g05", no: "#G-05", date: "2026-12-16", theme: "G", en: "Positioning and Footstep", ko: "포지셔닝과 풋스텝", num: "GK2", total: 90, inten: 7, recep: 9, self: 8, team: "예시FC (프로)", attend: ["d", "e"], memo: "예시 선수 E 각도 좋아짐", items: [["Footstep", 30], ["Positioning", 30], ["Saving", 30]], notes: {}, drills: [] },
    { id: "a02", no: "#A-02", date: "2026-12-11", theme: "A", en: "Build-up and Transition", ko: "빌드업과 트렌지션", num: "GK3", total: 100, inten: 5, recep: 6, self: 7, team: "예시중학교", attend: ["a", "b", "c"], memo: "첫 패스 판단 빨라짐", items: [["Passing", 30], ["Build-up game", 50], ["Cool-Down", 10]], notes: {}, drills: [] }];
    const E = (date, time, type, title, extra = {}) => ({ id: uid(), date, time, type, title, ...extra });
    d.events = [E("2026-12-22", "15:00", "train", "소속팀 훈련 · 골 디펜스"), E("2026-12-23", "18:30", "test", "프로 선수 측정"), E("2026-12-24", "15:00", "train", "소속팀 훈련"), E("2026-12-25", "", "due", "1월 훈련계획 마감"), E("2026-12-26", "10:00", "lesson", "레슨 · 예시 선수 F"), E("2026-12-27", "13:00", "game", "예시고 · 연습경기"), E("2026-12-13", "14:00", "game", "예시FC · 리그"), E("2026-12-11", "17:00", "mind", "상담 · 예시 선수 A")];
    d.minds = [{ id: uid(), pid: "a", date: "2026-12-11", topic: "경기 전 긴장", conf: 3, tense: 4, motiv: 5, tired: 2, sum: "긴장 4/5 → 경기 전 루틴 (호흡 3번 + 장갑)" }];
    d.monthEval = { "예시중학교|2026-12": { a: "셋 타이밍이 좋아졌다. 니어 포스트 스텝이 아직 짧아 1월에도 반복 필요.", b: "빌드업 첫 패스 판단 빨라짐. 1대1 자세가 일찍 무너지는 습관은 계속 수정 중.", c: "경기 전 긴장이 커서 루틴을 정함. 기본 자세 유지는 좋아짐." } };
    return d;
  }
  function upgrade(d) {
    // 12/29: GK 측정 항목 (LS-Keeper · S-Keeper · G-RAT · 5m · T-test · 505) — 없으면 더함 (예전 기록은 그대로)
    if (window.GK && d.metrics) GK.NEW_METRICS.forEach((m) => { if (!d.metrics.some((x) => x.k === m.k)) d.metrics.push({ ...m }); });
    d.matches ||= []; d.evals ||= []; d.labReps ||= []; d.ctxs ||= DEF_CTX.slice(); d.vnotes ||= [];
    // 내 훈련: 처음이면 지금까지 일지의 작전판 훈련을 모아서
    if (!d.drills) { d.drills = []; (d.logs || []).forEach((l) => (l.drills || []).forEach((x) => { if (x.state && x.t && !d.drills.some((y) => y.t === x.t)) d.drills.push({ id: uid(), t: x.t, theme: l.theme, m: x.m, steps: x.steps || [], warn: x.warn || "", state: x.state, img: x.img || "", used: 1, upd: Date.parse(l.date) || 0 }); })); }
    for (const [k, v] of Object.entries(d.monthEval || {})) { const ym = k.split("|")[1]; for (const [pid, text] of Object.entries(v || {})) if (text && !d.evals.some((e) => e.kind === "month" && e.pid === pid && e.ym === ym)) d.evals.push({ id: uid(), pid, kind: "month", ym, date: `${ym}-28`, ratings: {}, text }); }
    d.monthEval = {}; return d;
  }
  const PL = (id) => D.players.find((p) => p.id === id);
  const MT = (k) => D.metrics.find((m) => m.k === k) || { k, n: k, u: "", b: 0, cat: "기타" };
  const teams = () => [...new Set(D.players.map((p) => p.team).filter(Boolean))];
  const avaHtml = (p, cls = "ava") => (p && p.photo ? `<span class="${cls}" style="background-image:url(${p.photo})"></span>` : `<span class="${cls}">${esc(p ? String(p.no || p.n.slice(-1)) : "?")}</span>`);
  const recsOf = (pid, k) => D.records.filter((r) => r.pid === pid && (!k || r.k === k)).sort((a, b) => a.date.localeCompare(b.date));
  const lastRec = (pid, k) => { const r = recsOf(pid, k); return r[r.length - 1]; };
  const fmtV = (v, u) => (v == null || v === "" ? "—" : (Math.abs(v) < 10 && v % 1 ? (+v).toFixed(2) : String(+(+v).toFixed(1))));

  /* =========================================================
     작전판: 한 개만 만들어 두고 필요한 칸으로 옮겨 씀
     ========================================================= */
  let PAD = null;
  const EMPTY_BOARD = () => ({ v: 3, angle: "fbox", turf: "green", items: [], lines: [], marks: [], zones: [] });
  function padDom() {
    const el = document.createElement("div"); el.className = "pad pad2";
    el.innerHTML = `<div class="pad2-top"><div class="pitch-picker" data-r="pitch" role="radiogroup" aria-label="경기장 각도"></div><div class="seg" data-r="turf" role="radiogroup" aria-label="경기장 색"></div></div>
      <div class="pad2-bar" role="toolbar" aria-label="보드 도구"><button class="tool tool-text" data-a="undo">↶ 되돌리기</button><button class="tool tool-text" data-a="redo">↷ 다시</button><span class="bar-sep"></span><button class="tool tool-text play-btn" data-a="play">▶ 재생</button><button class="tool tool-text" data-a="full">⛶ 전체화면</button><span class="bar-grow"></span><button class="tool tool-text" data-a="clear">전체 지우기</button><span class="bar-sep"></span><button class="tool tool-text" data-a="shot">이미지 저장</button><button class="tool tool-text" data-a="rec">영상 저장</button></div>
      <div class="pad-stage"><p class="pad-hint"></p><div class="pad-fallback" hidden>3D 엔진을 불러오지 못했어요</div></div><div class="pad-palette"></div>`;
    return el;
  }
  function renderSegs() {
    if (!PAD) return; const T3 = window.Tactics3D, st = PAD.pad.state, el = PAD.el;
    $("[data-r=pitch]", el).innerHTML = (T3.anglesFor ? T3.anglesFor(st.turf) : Object.entries(T3.ANGLES)).map(([id, a]) => `<button type="button" role="radio" aria-checked="${st.angle === id}" data-angle="${id}" title="${a.name}"><img src="${T3.boardImage({ angle: id, turf: st.turf }, 240, 150)}" alt="" /><span>${a.name}</span></button>`).join("");
    $("[data-r=turf]", el).innerHTML = Object.entries(T3.TURFS).map(([id, n]) => `<button type="button" role="radio" data-turf="${id}" aria-checked="${st.turf === id}">${n}</button>`).join("");
    $("[data-a=undo]", el).disabled = !PAD.pad.canUndo; $("[data-a=redo]", el).disabled = !PAD.pad.canRedo;
  }
  async function saveBlob(blob, name) {
    const file = new File([blob], name, { type: blob.type });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
    const url = URL.createObjectURL(blob), a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast("컴퓨터에 저장했어요 · 다운로드 폴더");
  }
  function mountPad(host, state, onChange) {
    const T3 = window.Tactics3D;
    if (!T3) { host.innerHTML = `<div class="empty"><b>3D 엔진을 불러오지 못했어요</b><span>인터넷 연결을 확인한 뒤 새로고침</span></div>`; return null; }
    if (!PAD) {
      const el = padDom(); host.append(el);
      const pad = T3.createPad({ stage: $(".pad-stage", el), palette: $(".pad-palette", el), hint: $(".pad-hint", el),
        onPlayChange: (on) => { const b = $("[data-a=play]", el); b.textContent = on ? "■ 정지" : "▶ 재생"; b.classList.toggle("is-active", on); },
        onChange: () => { renderSegs(); PAD.onChange && PAD.onChange(); } });
      PAD = { el, pad, onChange: null };
      const setFull = (on) => { el.classList.toggle("is-full", on); document.body.classList.toggle("pad-full", on); $("[data-a=full]", el).textContent = on ? "✕ 나가기" : "⛶ 전체화면"; requestAnimationFrame(() => pad.refresh()); setTimeout(() => pad.refresh(), 250); };
      PAD.setFull = setFull;
      el.addEventListener("click", async (e) => {
        const ang = e.target.closest("[data-angle]"); if (ang) { pad.setAngle(ang.dataset.angle); renderSegs(); PAD.onChange && PAD.onChange(); return; }
        const tf = e.target.closest("[data-turf]"); if (tf) { pad.setTurf(tf.dataset.turf); renderSegs(); PAD.onChange && PAD.onChange(); return; }
        const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
        if (a === "undo") pad.undo(); else if (a === "redo") pad.redo();
        else if (a === "play") { if (!pad.isRecording && !pad.play()) toast("선수나 공을 누르고 [+ 장면]으로 움직일 순서를 먼저 만들어 주세요"); }
        else if (a === "full") setFull(!el.classList.contains("is-full"));
        else if (a === "clear") pad.clear();
        else if (a === "shot") { if (pad.isEmpty()) return toast("먼저 보드에 선수나 선을 놓아 주세요"); const blob = await pad.snapshot(); if (blob) saveBlob(blob, `KEEPERLAB-보드-${today()}.png`); }
        else if (a === "rec") { if (pad.isRecording) return; if (!pad.canRecord()) return toast("이 브라우저는 영상 저장을 지원하지 않아요"); const job = pad.record(); if (!job) return toast("움직일 순서(장면)를 먼저 만들어 주세요"); b.disabled = true; b.textContent = "● 녹화 중…"; const blob = await job; b.disabled = false; b.textContent = "영상 저장"; saveBlob(blob, `KEEPERLAB-보드-${today()}.${blob.type.includes("mp4") ? "mp4" : "webm"}`); }
        renderSegs();
      });
      document.addEventListener("keydown", (e) => {
        if (!document.body.contains(el) || (e.target.closest && e.target.closest("input, textarea, select")) || $(".rm-modal, .drawer")) return;
        const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey;
        if (mod && k === "z") { e.preventDefault(); (e.shiftKey ? pad.redo() : pad.undo()); renderSegs(); return; }
        if (mod && k === "d") { e.preventDefault(); pad.duplicateSelected(); return; }
        if (mod && k === "c" && !window.getSelection().toString()) { if (pad.copyToClip()) e.preventDefault(); return; }
        if (mod && k === "v") { e.preventDefault(); pad.pasteClip(); return; }
        if (k === "escape") { if (el.classList.contains("is-full")) setFull(false); else pad.escape(); return; }
        if ((k === "delete" || k === "backspace") && pad.hasSelection()) { e.preventDefault(); pad.deleteSelected(); }
      });
      if (T3.ready) T3.ready.then(() => renderSegs());
    } else host.append(PAD.el);
    PAD.onChange = null; PAD.pad.load(state ? JSON.parse(JSON.stringify(state)) : EMPTY_BOARD()); PAD.onChange = onChange || null;
    renderSegs(); requestAnimationFrame(() => PAD.pad.refresh()); setTimeout(() => PAD.pad.refresh(), 200);
    return PAD.pad;
  }
  async function padThumb(w = 960) {
    if (!PAD || PAD.pad.isEmpty()) return "";
    try { const blob = await PAD.pad.snapshot(); const bmp = await createImageBitmap(blob); const c = document.createElement("canvas"); c.width = w; c.height = Math.round(w * bmp.height / bmp.width); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.8); } catch { return ""; }
  }

  /* =========================================================
     파일 (자료실) · IndexedDB (큰 파일도 이 브라우저에)
     ========================================================= */
  const IDB = {
    p: null,
    db() { return (this.p ||= new Promise((ok, no) => { const r = indexedDB.open("kl_room_files", 1); r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
    async tx(mode, fn) { const db = await this.db(); return new Promise((ok, no) => { const t = db.transaction("files", mode), s = t.objectStore("files"); const r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); },
    put(o) { return this.tx("readwrite", (s) => s.put(o)); },
    del(id) { return this.tx("readwrite", (s) => s.delete(id)); },
    async all() { const db = await this.db(); return new Promise((ok) => { const r = db.transaction("files").objectStore("files").getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); }); },
  };
  const FCATS = ["훈련 일지", "한달 계획", "상담", "선수 분석", "경기 분석", "기타"];
  const guessCat = (n) => /일지|디펜스|어택킹|훈련계획표/.test(n) ? "훈련 일지" : /계획|일정표/.test(n) ? "한달 계획" : /상담/.test(n) ? "상담" : /경기/.test(n) ? "경기 분석" : /분석/.test(n) ? "선수 분석" : "기타";
  async function myFiles() { return (await IDB.all()).filter((f) => f.owner === me.id).sort((a, b) => b.added - a.added); }
  async function addFiles(list, extra = {}) {
    let n = 0;
    for (const f of list) {
      const pid = extra.pid || (D.players.find((p) => f.name.includes(p.n)) || {}).id || "";
      await IDB.put({ id: uid(), owner: me.id, name: f.name, type: f.type || "", size: f.size, cat: extra.cat || guessCat(f.name), pid, date: today(), added: Date.now() + n, blob: f }); n++;
    }
    toast(`파일 ${n}개를 자료실에 넣었어요`);
  }
  function viewFile(f) {
    const url = URL.createObjectURL(f.blob), v = document.createElement("div"); v.className = "viewer";
    const isImg = /^image\//.test(f.type), isPdf = /pdf/.test(f.type) || /\.pdf$/i.test(f.name);
    v.innerHTML = `<header><b>${esc(f.name)}</b><span class="sub">${esc(f.cat)} · ${(f.size / 1e6).toFixed(1)}MB</span><button class="b sm" data-dl>컴퓨터에 저장</button><button class="b sm icon ghost" data-x aria-label="닫기">${ic("x")}</button></header>
      <div class="vb">${isImg ? `<img src="${url}" alt="" />` : isPdf ? `<iframe src="${url}" title="${esc(f.name)}"></iframe>` : `<div class="empty"><b>미리보기가 안 되는 파일이에요</b><span>컴퓨터에 저장해서 여세요</span></div>`}</div>`;
    document.body.append(v);
    const close = () => { v.remove(); URL.revokeObjectURL(url); document.removeEventListener("keydown", k); }; const k = (e) => { if (e.key === "Escape") close(); };
    $("[data-x]", v).onclick = close; document.addEventListener("keydown", k);
    $("[data-dl]", v).onclick = () => saveBlob(f.blob, f.name);
  }
  // 사진 → 작은 JPEG
  const shrinkImg = (file, w = 520) => new Promise((ok) => { const img = new Image(); img.onload = () => { const s = Math.min(1, w / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.82)); URL.revokeObjectURL(img.src); }; img.onerror = () => ok(""); img.src = URL.createObjectURL(file); });

  /* =========================================================
     틀 · 이동
     ========================================================= */
  const NAV = [["home", "오늘", "home"], ["players", "선수", "players"], ["log", "나의 훈련노트", "log"], ["cal", "나의 일정", "cal"], ["share", "코치 공유방", "msg"], ["room", "설정", "room"]];
  // 메뉴에 없는 화면은 어느 방에 속하는지
  const ROOM_OF = { p: "players", records: "players", video: "players", lab: "players", export: "room" };
  const CRUMB = { records: "선수 / 한꺼번에 기록", video: "선수 / 영상 분석", lab: "선수 / 측정", export: "설정 / 내보내기", p: "선수" };
  const meHtml = () => `<i style="--c:${me.color}">${esc(me.name.slice(0, 1))}</i><span><b>${esc(me.name)}</b><small>${me.owner ? "HEAD COACH" : "COACH"} · 바꾸기</small></span>`;
  async function enter(p) {
    Cloud.reset();
    let raw = LS.get(dataKey(p), null);
    if (!p.demo) {
      $("#gate").innerHTML = `<div class="gate-box"><div class="sync-load"><i></i><b>${esc(p.name)} 코치 기록 불러오는 중…</b><span>내 계정에 저장된 기록을 가져와요</span></div></div>`;
      try { const r = await Cloud.pull(); if (r && r.data && (!raw || (r.at || 0) >= (raw.updatedAt || 0))) raw = r.data; else if (r && (r.none || (raw && (raw.updatedAt || 0) > (r.at || 0)))) setTimeout(() => Cloud.push(), 400); }
      catch (e) { console.warn(e); toast("온라인 기록을 못 불러왔어요 · 이 기기 기록으로 열어요"); }
    }
    if (p.demo && raw && (raw.demoV || 0) < DEMO_V) raw = null; // 예시 코치만: 경기·평가 예시가 없는 예전 예시는 새 예시로
    me = p; D = upgrade(raw || (p.demo ? demoData() : emptyData())); LS.set(dataKey(p), D);
    $("#gate").hidden = true; $("#app").hidden = false; document.body.classList.add("in");
    $("#me").innerHTML = meHtml();
    $("#snav").innerHTML = NAV.slice(0, 5).map(([k, n, i]) => `<a href="#${k}" data-nav="${k}">${ic(i)}${n}<em data-cnt="${k}"></em></a>`).join("") + `<div class="lab">바로가기</div><a href="#lab" data-nav2="lab">${ic("lab")}측정</a><a href="#video" data-nav2="video">${ic("video")}영상 분석</a><div class="lab"></div>` + `<a href="#room" data-nav="room">${ic("room")}설정</a>`;
    $("#bnav").innerHTML = NAV.map(([k, n, i]) => `<a href="#${k}" data-nav="${k}">${ic(i)}${n.replace("나의 ", "").replace("코치 공유방", "공유방")}</a>`).join("");
    const legacy = sessionStorage.getItem("kl_room_legacy");
    if (legacy) { sessionStorage.removeItem("kl_room_legacy"); location.hash = legacy.startsWith("#b=") ? legacy : "#log"; }
    else if (!location.hash || location.hash === "#") location.hash = "#home";
    route();
  }
  $("#me").onclick = () => { if (PAD && PAD.setFull) PAD.setFull(false); if (window.KLLab) window.KLLab.unmount(); history.replaceState(null, "", location.pathname); gate(); };
  window.addEventListener("hashchange", route);
  function counts() { const c = { home: "", players: D.players.length, records: D.records.length, log: (D.drills || []).length + D.logs.length, cal: D.events.filter((e) => e.date >= today()).length }; $$("[data-cnt]").forEach((e) => { e.textContent = c[e.dataset.cnt] || ""; }); }
  function route() {
    if (!me) return;
    const h = location.hash.slice(1);
    if (h.startsWith("b=")) return openShared(h.slice(2));
    const [r, ...rest] = h.split("/"), arg = rest.join("/");
    const navKey = ROOM_OF[r] || (V[r] ? r : "home");
    document.body.classList.toggle("vwide", r === "video" && !!arg); // 영상 분석 도구는 넓게 (왼쪽 메뉴 접기)
    $$("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === navKey));
    $$("[data-nav2]").forEach((a) => a.classList.toggle("on", a.dataset.nav2 === r));
    if (PAD) { PAD.onChange = null; if (PAD.setFull) PAD.setFull(false); }
    if (shUnsub) { shUnsub(); shUnsub = null; } // 코치 공유방을 나가면 실시간 받기 끔
    if (window.KLLab && r !== "lab") window.KLLab.unmount();
    $("#crumb").innerHTML = `KEEPER LAB / <b>${esc(CRUMB[r] || (NAV.find((n) => n[0] === navKey) || NAV[0])[1])}</b>`;
    (V[r] || V.home)(arg);
    counts(); window.scrollTo({ top: 0, behavior: "instant" });
  }
  const main = () => $("#content");
  const hd = (k, title, desc, acts = "") => `<header class="hd"><div><p class="k">${k}</p><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ""}</div><div class="acts">${acts}</div></header>`;
  const V = {};
  // 위쪽 검색: 선수 이름
  $("#q").addEventListener("keydown", (e) => { if (e.key !== "Enter") return; const q = e.target.value.trim(); if (!q || !D) return; const p = D.players.find((x) => x.n.includes(q)); if (p) { location.hash = "#p/" + p.id; e.target.value = ""; e.target.blur(); } else toast("그 이름의 선수가 없어요"); });
  document.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && me) { e.preventDefault(); $("#q").focus(); } });
  setInterval(() => { const c = $("#clock"); if (c) { const d = new Date(); c.textContent = `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${WD[d.getDay()]} · ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; } }, 1000);

  /* =========================================================
     선수 (첫 화면)
     ========================================================= */
  let pq = "", pteam = "", pview = "grid";
  V.players = () => {
    main().innerHTML = hd("Roster", "내 선수", `${D.players.length}명 · 선수를 누르면 기록 · 일지 · 측정 · 상담이 한 화면에`, `<button class="b pri" id="addP">${ic("plus")}선수 추가</button>`) + `
      <div class="ptools"><label class="search">${ic("search")}<input id="pq" placeholder="이름 검색" value="${esc(pq)}" /></label>
        <div class="seg" id="pteam"><button data-t="" class="${!pteam ? "on" : ""}">전체</button>${teams().map((t) => `<button data-t="${esc(t)}" class="${pteam === t ? "on" : ""}">${esc(t)}</button>`).join("")}</div>
        <span style="flex:1"></span><div class="seg" id="pview"><button data-v="grid" class="${pview === "grid" ? "on" : ""}">카드</button><button data-v="list" class="${pview === "list" ? "on" : ""}">표</button></div></div>
      <div id="plist"></div>`;
    const draw = () => {
      const list = D.players.filter((p) => (!pteam || p.team === pteam) && (!pq || p.n.includes(pq)));
      if (pview === "list") {
        $("#plist").innerHTML = `<div class="panel tbl"><table><tr><th>선수</th><th>소속</th><th class="r">나이</th><th class="r">키</th><th class="r">몸무게</th><th>주발</th><th class="r">최근 기록</th><th class="r">일지</th></tr>${list.map((p) => { const lr = D.records.filter((r) => r.pid === p.id).sort((a, b) => b.date.localeCompare(a.date))[0]; return `<tr class="click" data-p="${p.id}"><td><div class="cell-p">${avaHtml(p)}<b>${esc(p.n)}</b>${p.no !== "" ? `<span class="sub mono">#${esc(p.no)}</span>` : ""}</div></td><td>${esc(p.team || "—")}</td><td class="r num">${ageOf(p.birth) || "—"}</td><td class="r num">${p.h || "—"}</td><td class="r num">${p.w || "—"}</td><td>${esc(p.foot || "")}</td><td class="r num">${lr ? fmtD(lr.date) : "—"}</td><td class="r num">${D.logs.filter((l) => (l.attend || []).includes(p.id)).length}</td></tr>`; }).join("")}</table></div>`;
        $$("[data-p]").forEach((tr) => tr.onclick = () => { location.hash = "#p/" + tr.dataset.p; });
      } else {
        $("#plist").innerHTML = `<div class="roster">${list.map((p) => { const lr = D.records.filter((r) => r.pid === p.id).sort((a, b) => b.date.localeCompare(a.date))[0], ll = D.logs.filter((l) => (l.attend || []).includes(p.id)).sort((a, b) => b.date.localeCompare(a.date))[0];
          return `<a class="pcard" href="#p/${p.id}"><div class="ph2">${p.photo ? `<img src="${p.photo}" alt="" />` : `<span class="ini">${esc(p.n.slice(-1))}</span>`}${p.no !== "" && p.no != null ? `<span class="no">${esc(p.no)}</span>` : ""}${p.team ? `<span class="team">${esc(p.team)}</span>` : ""}<div class="nm"><b>${esc(p.n)}</b></div></div>
            <div class="bio"><div><small>AGE</small><span>${ageOf(p.birth) || "—"}</span></div><div><small>HT cm</small><span>${p.h || "—"}</span></div><div><small>WT kg</small><span>${p.w || "—"}</span></div></div>
            <div class="last"><span>${ll ? "일지 " + fmtD(ll.date) : "일지 없음"}</span><span>${lr ? "기록 " + fmtD(lr.date) : ""}</span></div></a>`; }).join("")}<button class="pcard add" id="addP2">+ 선수 추가</button></div>`;
        $("#addP2").onclick = () => playerForm(null);
      }
    };
    draw();
    $("#pq").oninput = (e) => { pq = e.target.value.trim(); draw(); };
    $$("#pteam button").forEach((b) => b.onclick = () => { pteam = b.dataset.t; V.players(); });
    $$("#pview button").forEach((b) => b.onclick = () => { pview = b.dataset.v; V.players(); });
    $("#addP").onclick = () => playerForm(null);
  };
  function playerForm(p) {
    let photo = p ? p.photo : "";
    const f = (k, l, ph = "", t = "text", w = "") => `<label class="fld ${w}"><span>${l}</span><input class="inp" data-f="${k}" type="${t}" value="${esc(p ? p[k] ?? "" : "")}" placeholder="${ph}" ${t === "number" ? 'step="any"' : ""} /></label>`;
    drawer(p ? "선수 정보" : "선수 추가", `
      <div style="display:flex;gap:14px;align-items:center"><span id="phPrev" class="ava" style="width:84px;height:84px;font-size:34px;${photo ? `background-image:url(${photo})` : ""}">${photo ? "" : "+"}</span>
        <label class="b">사진 고르기<input type="file" accept="image/*" id="phIn" hidden /></label>${photo ? `<button class="b ghost" id="phDel">사진 빼기</button>` : ""}</div>
      ${f("n", "이름", "예) 홍길동", "text", "w2")}
      <div class="form2">${f("team", "소속", "예) 용강중학교")}${f("no", "등번호", "1")}${f("birth", "생년월일", "", "date")}${f("foot", "주발", "오른발")}${f("h", "키 (cm)", "175", "number")}${f("w", "몸무게 (kg)", "65", "number")}${f("since", "함께한 날", "", "date")}</div>
      <label class="fld"><span>메모 · 특징</span><textarea class="inp" data-f="memo" placeholder="장점 · 고칠 점 · 습관">${esc(p ? p.memo || "" : "")}</textarea></label>
      <datalist id="teamList">${teams().map((t) => `<option value="${esc(t)}">`).join("")}</datalist>`,
      `${p ? `<button class="b ghost danger" id="pDel">선수 지우기</button>` : ""}<span class="sp"></span><button class="b ghost" data-close2>취소</button><button class="b pri" id="pOk">${p ? "저장" : "추가"}</button>`, (d, close) => {
        $("[data-f=team]", d).setAttribute("list", "teamList");
        $("[data-close2]", d).onclick = close;
        $("#phIn", d).onchange = async (e) => { const file = e.target.files[0]; if (!file) return; photo = await shrinkImg(file); const pv = $("#phPrev", d); pv.style.backgroundImage = `url(${photo})`; pv.textContent = ""; };
        const pd = $("#phDel", d); if (pd) pd.onclick = () => { photo = ""; const pv = $("#phPrev", d); pv.style.backgroundImage = ""; pv.textContent = "+"; };
        const del = $("#pDel", d); if (del) armDel(del, () => { D.players = D.players.filter((x) => x.id !== p.id); save(); close(); location.hash = "#players"; });
        $("#pOk", d).onclick = () => {
          const v = Object.fromEntries($$("[data-f]", d).map((i) => [i.dataset.f, i.type === "number" ? (i.value === "" ? "" : +i.value) : i.value.trim()]));
          if (!v.n) return toast("이름을 적어 주세요");
          v.photo = photo;
          // 키·몸무게가 바뀌면 기록에도 남김 (추이)
          const pid = p ? p.id : uid();
          [["w", "weight"], ["h", "height"]].forEach(([fk, mk]) => { if (v[fk] !== "" && (!p || +p[fk] !== +v[fk])) D.records.push({ id: uid(), pid, date: today(), k: mk, v: +v[fk], note: "선수 정보에서", src: "profile" }); });
          if (p) Object.assign(p, v); else D.players.push({ id: pid, ...v });
          save(); close(); p ? V.p(p.id) : V.players(); toast(p ? "저장했어요" : "선수를 추가했어요");
        };
      });
  }

  /* ---------- 선수 한 명: 모든 것이 한 화면에 ---------- */
  /* ---------- 평가 (일반 · 월간 · 경기) · 경기 기록 ---------- */
  const SKILLS = [["pos", "포지셔닝"], ["set", "기본자세·셋"], ["catch", "캐칭"], ["dive", "다이빙·선방"], ["ovo", "1대1"], ["aerial", "공중볼"], ["feet", "빌드업·발"], ["comm", "리더십·소통"], ["mental", "멘탈"]];
  const EKIND = { general: ["일반 평가", "#e8ebee"], month: ["월간 평가", "#ffd23f"], match: ["경기 평가", "#ff9f43"] };
  const evalsOf = (pid) => D.evals.filter((e) => e.pid === pid).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const avgR = (r) => { const v = Object.values(r || {}).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const lastDayOf = (ym) => `${ym}-${pad2(new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate())}`;
  const monthEvalOf = (pid, ym) => D.evals.find((e) => e.kind === "month" && e.pid === pid && e.ym === ym);
  function setMonthEval(pid, ym, patch) { let e = monthEvalOf(pid, ym); if (!e) { e = { id: uid(), pid, kind: "month", ym, date: lastDayOf(ym), ratings: {}, text: "" }; D.evals.push(e); } Object.assign(e, patch); return e; }
  const gkRows = (pid) => D.matches.flatMap((m) => (m.gks || []).filter((g) => g.pid === pid).map((g) => ({ m, g }))).sort((a, b) => b.m.date.localeCompare(a.m.date));
  function mstats(rows) {
    const n = rows.length, sum = (k) => rows.reduce((a, r) => a + (+r.g[k] || 0), 0), mins = sum("mins"), ga = sum("ga"), sv = sum("saves");
    const rt = rows.map((r) => +r.g.rating).filter((x) => x > 0);
    return { n, mins, ga, sv, gaP90: mins ? ga / mins * 90 : null, svp: sv + ga ? sv / (sv + ga) * 100 : null, cs: rows.filter((r) => +r.g.mins >= 45 && +r.g.ga === 0).length, rating: rt.length ? rt.reduce((a, b) => a + b, 0) / rt.length : null };
  }
  const resOf = (m) => (+m.gf > +m.ga ? ["승", "var(--gr)"] : +m.gf < +m.ga ? ["패", "var(--rd)"] : ["무", "var(--mu)"]);
  // 레이더: 이번 평가(노랑) · 지난 평가(회색)
  function radar(c, cur, prev, o = {}) {
    if (!c) return; const d = devicePixelRatio || 1, r = c.getBoundingClientRect(); if (!r.width) return; c.width = r.width * d; c.height = r.height * d; const x = c.getContext("2d"); x.scale(d, d);
    const W = r.width, H = r.height, cx = W / 2, cy = H / 2 + 6, R = Math.min(W, H) / 2 - (o.pad || 42), n = SKILLS.length, ang = (i) => -Math.PI / 2 + i * 2 * Math.PI / n, pt = (i, v) => [cx + Math.cos(ang(i)) * R * v / 10, cy + Math.sin(ang(i)) * R * v / 10];
    x.strokeStyle = "#22272e"; x.lineWidth = 1;
    for (let k = 2; k <= 10; k += 2) { x.beginPath(); SKILLS.forEach((_, i) => { const [a, b] = pt(i, k); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); }
    SKILLS.forEach((s, i) => { const [a, b] = pt(i, 10); x.beginPath(); x.moveTo(cx, cy); x.lineTo(a, b); x.stroke(); const [lx, ly] = pt(i, 12.4); x.fillStyle = "#b7bec7"; x.font = `600 ${o.fs || 11.5}px Pretendard, sans-serif`; x.textAlign = Math.abs(lx - cx) < 8 ? "center" : lx > cx ? "left" : "right"; x.textBaseline = "middle"; x.fillText(s[1], lx, ly); });
    const poly = (rt, stroke, fill, dash) => { if (!rt) return; x.beginPath(); SKILLS.forEach(([k], i) => { const [a, b] = pt(i, +rt[k] || 0); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } x.setLineDash(dash || []); x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); x.setLineDash([]); };
    poly(prev, "#7d8691", null, [4, 4]); poly(cur, "#ffd23f", "rgba(255,210,63,.18)");
    if (cur) SKILLS.forEach(([k], i) => { const v = +cur[k] || 0; if (!v) return; const [a, b] = pt(i, v); x.beginPath(); x.arc(a, b, 3.2, 0, 7); x.fillStyle = "#ffd23f"; x.fill(); });
    x.font = "600 10px 'JetBrains Mono', monospace"; x.fillStyle = "#59616b"; x.textAlign = "left"; x.fillText("10", cx + 3, cy - R - 2);
  }
  const ratedEvals = (pid) => evalsOf(pid).filter((e) => avgR(e.ratings));
  // 지난 평가: 같은 종류(월간은 지난 월간)와 비교 · 없으면 바로 전 평가
  const FB = { good: "잘한 점", fix: "고칠 점", cause: "실점 장면 · 원인", next: "다음 목표" };
  const FBPH = { good: "예) 크로스 처리 안정 · 첫 패스 판단 빠름", fix: "예) 셋 타이밍 늦음 · 니어 스텝 짧음", cause: "예) 23' 컷백 실점 — 무게가 뒤로 · 영상 12:40", next: "예) 셋 + 니어 스텝 반복" };
  const nextLabel = (k) => (k === "month" ? "다음 달 목표" : k === "match" ? "다음 훈련 포인트" : "다음 목표");
  const fbLabel = (k, kind) => (k === "next" ? nextLabel(kind) : FB[k]);
  const hasFb = (e) => !!(e && ((e.fb && Object.values(e.fb).some(Boolean)) || e.text));
  const fbText = (fb, kind) => Object.keys(FB).filter((k) => fb && fb[k]).map((k) => `${fbLabel(k, kind)}: ${fb[k]}`).join("\n");
  const fbHtml = (e) => (e.fb && Object.values(e.fb).some(Boolean)) ? `<div class="fbk">${Object.keys(FB).filter((k) => e.fb[k]).map((k) => `<div class="fb-${k}"><small>${fbLabel(k, e.kind)}</small><p>${esc(e.fb[k])}</p></div>`).join("")}${e.note ? `<div><small>메모</small><p>${esc(e.note)}</p></div>` : ""}</div>`
    : (e.text ? `<p style="margin:0;color:var(--tx2);font-size:14px;white-space:pre-wrap">${esc(e.text)}</p>` : "");
  const matchEvalOf = (pid, mid) => D.evals.find((e) => e.kind === "match" && e.pid === pid && e.matchId === mid);
  const fbBtn = (pid, mid) => { const e = matchEvalOf(pid, mid); return `<button class="b sm ${hasFb(e) ? "ghost" : "pri"}" data-fbm="${mid}" data-fbp="${pid}">${hasFb(e) ? "피드백 보기" : "피드백 쓰기"}</button>`; };
  const bindFb = (root) => $$("[data-fbm]", root).forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); const p = PL(b.dataset.fbp); if (p) evalForm(p, matchEvalOf(p.id, b.dataset.fbm) || null, { kind: "match", matchId: b.dataset.fbm }); });
  const prevOf = (re) => (re.length > 1 ? re.slice(1).find((e) => e.kind === re[0].kind) || null : null);
  function evalForm(p, ev, preset = {}) {
    const isNew = !ev; let kind = ev ? ev.kind : preset.kind || "general";
    const base = ev ? ev.ratings || {} : (ratedEvals(p.id)[0] || {}).ratings || {};
    const rows = gkRows(p.id);
    const after = () => { if (location.hash.startsWith("#records") || location.hash.startsWith("#home")) route(); else pRefresh(p.id); };
    formBox(`${isNew ? "평가 쓰기" : "평가 고치기"} · ${esc(p.n)}`, `
      <div class="seg" id="eK">${Object.entries(EKIND).map(([k, [n]]) => `<button data-k="${k}" class="${k === kind ? "on" : ""}">${n}</button>`).join("")}</div>
      <div id="eWhen"></div><div id="eMinfo"></div>
      <div class="fld"><span>능력 평가 (1–10 · 지난 평가에서 시작)</span>${SKILLS.map(([k, n]) => `<div class="rng" style="grid-template-columns:110px 1fr 34px"><span class="sub" style="color:var(--tx2)">${n}</span><input type="range" min="0" max="10" step="1" data-sk="${k}" value="${base[k] ?? 0}" /><b data-so="${k}">${base[k] ? base[k] : "—"}</b></div>`).join("")}</div>
      <div class="fld"><span>피드백</span><div class="fbin">${Object.keys(FB).map((k) => `<label class="fb-${k}" data-fbw="${k}"><small data-fbl="${k}">${fbLabel(k, kind)}</small><textarea class="inp" rows="2" data-fb="${k}" placeholder="${esc(FBPH[k])}">${esc((ev && ev.fb && ev.fb[k]) || "")}</textarea></label>`).join("")}</div></div>
      <label class="fld"><span>메모 (자유)</span><textarea class="inp" id="eTx" rows="2" placeholder="그 밖에 남길 말">${esc(ev ? (ev.fb ? ev.note || "" : ev.text || "") : "")}</textarea></label>`,
      `${!isNew ? `<button class="b ghost danger" id="eDel">지우기</button>` : ""}<span class="sp"></span><button class="b ghost" data-close2>취소</button><button class="b pri" id="eOk">저장</button>`, (d, close) => {
        const when = () => {
          $("#eWhen", d).innerHTML = kind === "month" ? `<label class="fld"><span>달</span><input class="inp mono" type="month" id="eYm" value="${ev && ev.ym ? ev.ym : preset.ym || today().slice(0, 7)}" /></label>`
            : kind === "match" ? `<label class="fld"><span>경기</span><select class="inp" id="eMt">${rows.map((r) => `<option value="${r.m.id}" ${(ev && ev.matchId === r.m.id) || preset.matchId === r.m.id ? "selected" : ""}>${fmtD(r.m.date)} vs ${esc(r.m.opp)} ${r.m.gf}:${r.m.ga}</option>`).join("") || "<option value=''>경기 기록이 없어요</option>"}</select></label>`
            : `<label class="fld"><span>날짜</span><input class="inp mono" type="date" id="eDt" value="${ev ? ev.date : today()}" /></label>`;
          $$("[data-fbl]", d).forEach((x) => { x.textContent = fbLabel(x.dataset.fbl, kind); });
          $("[data-fbw=cause]", d).hidden = kind !== "match";
          const mi = () => { const sel = $("#eMt", d), r = sel && rows.find((x) => x.m.id === sel.value); $("#eMinfo", d).innerHTML = r ? `<div class="minfo"><b>${fmtD(r.m.date)} vs ${esc(r.m.opp)}</b><span style="color:${resOf(r.m)[1]}">${resOf(r.m)[0]} ${r.m.gf}:${r.m.ga}</span><span>출전 <b>${r.g.mins ?? "—"}'</b></span><span>실점 <b>${r.g.ga ?? "—"}</b></span><span>세이브 <b>${r.g.saves ?? "—"}</b></span><span>평점 <b>${r.g.rating || "—"}</b></span>${r.g.eval ? `<em>${esc(r.g.eval)}</em>` : ""}</div>` : ""; };
          mi(); const sel = $("#eMt", d); if (sel) sel.onchange = mi;
        };
        when();
        $$("#eK button", d).forEach((b) => b.onclick = () => { kind = b.dataset.k; $$("#eK button", d).forEach((x) => x.classList.toggle("on", x === b)); when(); });
        $$("[data-sk]", d).forEach((r) => r.oninput = () => { $(`[data-so=${r.dataset.sk}]`, d).textContent = +r.value ? r.value : "—"; });
        $("[data-close2]", d).onclick = close;
        const del = $("#eDel", d); if (del) armDel(del, () => { D.evals = D.evals.filter((x) => x.id !== ev.id); save(); close(); after(); });
        $("#eOk", d).onclick = () => {
          const ratings = Object.fromEntries($$("[data-sk]", d).map((r) => [r.dataset.sk, +r.value]).filter(([, v]) => v > 0));
          const fb = Object.fromEntries($$("[data-fb]", d).map((t) => [t.dataset.fb, t.value.trim()]).filter(([k, v]) => v && (k !== "cause" || kind === "match"))), note = $("#eTx", d).value.trim();
          const text = [fbText(fb, kind), note].filter(Boolean).join("\n");
          let o = { kind, ratings, fb, note, text };
          if (kind === "month") { const ym = $("#eYm", d).value || today().slice(0, 7); Object.assign(o, { ym, date: lastDayOf(ym) }); const ex = monthEvalOf(p.id, ym); if (ex && (!ev || ex.id !== ev.id)) { Object.assign(ex, o); if (ev) D.evals = D.evals.filter((x) => x.id !== ev.id); save(); close(); after(); toast("월간 평가를 저장했어요"); return; } }
          else if (kind === "match") { const mid = $("#eMt", d).value; if (!mid) return toast("경기를 먼저 기록해 주세요"); const m = D.matches.find((x) => x.id === mid); Object.assign(o, { matchId: mid, date: m.date }); }
          else o.date = $("#eDt", d).value || today();
          if (!avgR(ratings) && !text) return toast("점수나 글을 넣어 주세요");
          if (ev) Object.assign(ev, o); else D.evals.push({ id: uid(), pid: p.id, ...o });
          save(); close(); after(); toast("평가를 저장했어요");
        };
      });
  }
  // 경기 기록: 골키퍼 여러 명을 한 번에 · 달력에도
  // 경기 장면 기록 (12/29): 슈팅마다 골문 9칸(슈터 시점) · 결과 → 선수 경기 화면에 누적 골문 그림
  function gkScenes(g, after) {
    const G = window.GK; if (!G) return toast("불러오지 못했어요");
    g.events ||= []; let e = { t: "", act: "SHOT", res: "", gm: "" };
    modal(`<h3>장면 기록 · 골문 9칸</h3><p class="note">슈터 시점(차는 사람이 골대를 보는 방향)이에요. 선방률 · 9칸은 Opta 정의(막은 유효 슈팅)로 셉니다.</p><div id="scBody"></div>
      <div class="acts" style="justify-content:flex-end;margin-top:12px"><button class="b pri" data-x>닫기</button></div>`, (c, close) => {
      const draw = () => {
        $("#scBody", c).innerHTML = `<div class="form3"><label class="fld"><span>분</span><input class="inp mono" id="scT" inputmode="numeric" maxlength="3" value="${esc(e.t)}" /></label>
          <label class="fld"><span>행동</span><select class="inp" id="scA">${G.ACT.map(([k, n]) => `<option value="${k}" ${e.act === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="fld"><span>결과</span><select class="inp" id="scR"><option value="">—</option>${G.RES.map(([k, n]) => `<option value="${k}" ${e.res === k ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
          <div class="gk-pick">${G.GM.map(([k, n]) => `<button type="button" data-gm="${k}" class="${e.gm === k ? "on" : ""}">${n}</button>`).join("")}</div>
          <div class="acts" style="margin:8px 0 12px"><button class="b sm pri" id="scAdd" type="button">장면 넣기</button></div>
          <div class="gk-slist">${g.events.map((x, i) => `<div class="row"><b class="num">${x.t ? x.t + "'" : "-"}</b><span>${(G.ACT.find((y) => y[0] === x.act) || [, ""])[1]} · ${(G.RES.find((y) => y[0] === x.res) || [, "—"])[1]} · ${(G.GM.find((y) => y[0] === x.gm) || [, "—"])[1]}</span><button class="b sm ghost" data-out="${i}">빼기</button></div>`).join("") || `<div class="sub">아직 장면이 없어요</div>`}</div>
          ${g.events.some((x) => x.gm) ? G.goalHtml(g.events) : ""}`;
        $("#scT", c).oninput = (ev) => (e.t = ev.target.value.replace(/\D/g, "")); $("#scA", c).onchange = (ev) => (e.act = ev.target.value); $("#scR", c).onchange = (ev) => (e.res = ev.target.value);
        $$("[data-gm]", c).forEach((b) => b.onclick = () => { e.gm = e.gm === b.dataset.gm ? "" : b.dataset.gm; $$("[data-gm]", c).forEach((x) => x.classList.toggle("on", x.dataset.gm === e.gm)); });
        $("#scAdd", c).onclick = () => { g.events.push({ ...e }); e = { t: "", act: e.act, res: "", gm: "" }; draw(); };
        $$("[data-out]", c).forEach((b) => b.onclick = () => { g.events.splice(+b.dataset.out, 1); draw(); });
      };
      draw(); $("[data-x]", c).onclick = () => { close(); after && after(); };
    });
  }
  function matchForm(m, presetPid, pre) {
    const isNew = !m;
    const st = m ? JSON.parse(JSON.stringify(m)) : { id: uid(), date: today(), time: "", comp: "", opp: "", venue: "홈", team: (presetPid && PL(presetPid) ? PL(presetPid).team : teams()[0]) || "", gf: 0, ga: 0, memo: "", gks: presetPid ? [{ pid: presetPid, mins: 90, ga: 0, saves: 0, rating: 6.5, eval: "" }] : [] };
    if (isNew && pre) { Object.assign(st, { date: pre.date || st.date, time: pre.time || "", opp: pre.opp || "" }); (pre.pids || []).forEach((pid) => { if (!st.gks.some((g) => g.pid === pid)) st.gks.push({ pid, mins: 90, ga: 0, saves: 0, rating: 6.5, eval: "" }); }); if (st.gks[0] && PL(st.gks[0].pid)) st.team = PL(st.gks[0].pid).team || st.team; }
    formBox(isNew ? "경기 기록" : "경기 고치기", `
      <div class="form2"><label class="fld"><span>날짜</span><input class="inp mono" type="date" data-m="date" value="${st.date}" /></label><label class="fld"><span>시간</span><input class="inp mono" type="time" data-m="time" value="${st.time || ""}" /></label>
        <label class="fld"><span>대회</span><input class="inp" data-m="comp" list="compL" value="${esc(st.comp)}" placeholder="주말리그 · 연습경기 · 협회장배" /></label><label class="fld"><span>상대</span><input class="inp" data-m="opp" value="${esc(st.opp)}" placeholder="예시고" /></label>
        <label class="fld"><span>우리 소속</span><input class="inp" data-m="team" list="teamL2" value="${esc(st.team)}" /></label><div class="fld"><span>홈 · 원정</span><div class="seg" id="mV">${["홈", "원정", "중립"].map((v) => `<button data-v="${v}" class="${v === st.venue ? "on" : ""}">${v}</button>`).join("")}</div></div></div>
      <datalist id="compL">${[...new Set(D.matches.map((x) => x.comp).filter(Boolean))].map((c) => `<option value="${esc(c)}">`).join("")}</datalist><datalist id="teamL2">${teams().map((t) => `<option value="${esc(t)}">`).join("")}</datalist>
      <div class="fld"><span>스코어 (우리 : 상대)</span><div style="display:flex;gap:10px;align-items:center"><input class="inp mono" type="number" min="0" data-m="gf" value="${st.gf}" style="width:90px;text-align:center;font-size:22px" /><b class="disp" style="font-size:26px">:</b><input class="inp mono" type="number" min="0" data-m="ga" value="${st.ga}" style="width:90px;text-align:center;font-size:22px" /></div></div>
      <div class="fld"><span>뛴 골키퍼</span><div class="chips" id="mG">${D.players.map((p) => `<button data-p="${p.id}" class="${st.gks.some((g) => g.pid === p.id) ? "on" : ""}">${avaHtml(p)}${esc(p.n)}</button>`).join("")}</div></div>
      <div id="mRows" style="display:grid;gap:10px"></div>
      <label class="fld"><span>경기 메모</span><textarea class="inp" data-m="memo" placeholder="실점 장면 · 영상 시간 · 전술">${esc(st.memo || "")}</textarea></label>`,
      `${!isNew ? `<button class="b ghost danger" id="mDel">지우기</button>` : ""}<span class="sp"></span><button class="b ghost" data-close2>취소</button><button class="b pri" id="mOk">저장</button>`, (d, close) => {
        const rowsH = () => { $("#mRows", d).innerHTML = st.gks.map((g, i) => { const p = PL(g.pid); return `<div class="panel"><div class="pb" style="display:grid;gap:10px"><div class="cell-p">${avaHtml(p)}<b>${esc(p ? p.n : "")}</b></div>
          <div class="form3">${[["mins", "출전 (분)"], ["ga", "실점"], ["saves", "세이브"], ["rpe", "RPE (0~10)"], ["dive", "다이빙 수"], ["xgot", "xGOT (FotMob 등)"]].map(([k, l]) => `<label class="fld"><span>${l}</span><input class="inp mono" type="number" min="0" ${k === "xgot" ? 'step="0.1"' : k === "rpe" ? 'max="10"' : ""} data-g="${i}" data-gk="${k}" value="${g[k] ?? ""}" /></label>`).join("")}</div>
          <div class="gk-mrow"><button class="b sm" type="button" data-scn="${i}">장면 기록 · 골문 9칸</button><span class="sub">${(g.events || []).length ? `장면 ${(g.events || []).length}개` : "선택 · 슈팅마다 골문 어디로 · 결과"}${g.xgot !== "" && g.xgot != null ? ` · Goals prevented ${(Math.round((+g.xgot - (+g.ga || 0)) * 10) / 10 > 0 ? "+" : "") + Math.round((+g.xgot - (+g.ga || 0)) * 10) / 10}` : ""}</span></div>
          <label class="fld"><span>평점 (1–10)</span><div class="rng"><input type="range" min="1" max="10" step="0.5" data-g="${i}" data-gk="rating" value="${g.rating || 6}" /><b data-ro="${i}">${g.rating || 6}</b></div></label>
          <label class="fld"><span>경기 평가 한 줄</span><input class="inp" data-g="${i}" data-gk="eval" value="${esc(g.eval || "")}" placeholder="판단 · 실점 원인 · 잘한 장면" /></label></div></div>`; }).join("");
          $$("[data-gk]", d).forEach((inp) => inp.oninput = () => { const g = st.gks[+inp.dataset.g], k = inp.dataset.gk; g[k] = k === "eval" ? inp.value : ["rpe", "dive", "xgot"].includes(k) && inp.value === "" ? "" : +inp.value; if (k === "rpe" && +g.rpe > 10) g.rpe = 10; if (k === "rating") $(`[data-ro="${inp.dataset.g}"]`, d).textContent = inp.value; });
          $$("[data-scn]", d).forEach((b) => b.onclick = () => gkScenes(st.gks[+b.dataset.scn], rowsH)); };
        rowsH();
        $$("#mG [data-p]", d).forEach((b) => b.onclick = () => { const id = b.dataset.p, i = st.gks.findIndex((g) => g.pid === id); if (i >= 0) st.gks.splice(i, 1); else st.gks.push({ pid: id, mins: 90, ga: +st.ga || 0, saves: 0, rating: 6.5, eval: "" }); b.classList.toggle("on"); rowsH(); });
        $$("#mV button", d).forEach((b) => b.onclick = () => { st.venue = b.dataset.v; $$("#mV button", d).forEach((x) => x.classList.toggle("on", x === b)); });
        $$("[data-m]", d).forEach((i) => i.oninput = () => { st[i.dataset.m] = i.type === "number" ? +i.value : i.value; });
        $("[data-close2]", d).onclick = close;
        const del = $("#mDel", d); if (del) armDel(del, () => { D.matches = D.matches.filter((x) => x.id !== m.id); D.evals = D.evals.filter((e) => e.matchId !== m.id); save(); close(); route(); });
        $("#mOk", d).onclick = () => {
          if (!st.opp) return toast("상대 팀을 적어 주세요");
          if (isNew) { D.matches.push(st); const ge = D.events.find((e) => e.date === st.date && e.type === "game"); if (ge) ge.matchId = st.id; else D.events.push({ id: uid(), date: st.date, time: st.time, type: "game", title: `${st.opp}${st.comp ? " · " + st.comp : ""}`, pids: st.gks.map((g) => g.pid), memo: "" }); }
          else Object.assign(m, st);
          save(); close(); toast(isNew ? "경기를 기록했어요 · 달력에도 넣었어요" : "저장했어요"); route();
        };
      });
  }

  /* ---------- 선수 한 명: 모든 것이 한 화면에 ---------- */
  let ptab = "over", pcat = "", lastPid = null;
  const BODY_CATS = (m) => m.cat !== "측정" && m.cat !== "경기";
  /* ---------- 자동 분석: 내 기록끼리 비교 (규칙 · 무료) ---------- */
  const HINT = {
    react: "슈팅 순간 셋(두 발 착지)이 늦지 않은지 · 체중이 뒤에 있지 않은지 영상에서 확인",
    push: "무릎을 너무 깊게 굽히는지(로딩 과다) · 첫 스텝이 옆으로 새는지 확인",
    flight: "도약 높이 · 각도 확인",
    reach: "도약 각도가 너무 위로 가는지 · 팔 뻗는 타이밍이 늦은지 확인",
    peak: "첫 스텝 파워 · 피로도 확인 · 하체 파워 훈련",
    set: "슈팅 직전 스플릿 스텝 타이밍 반복",
    weight: "컨디션 · 식사 · 수면 확인",
    fat: "식단 · 회복 확인",
  };
  const byDate = (pid, m) => { const o = {}; recsOf(pid, m.k).forEach((r) => { const v = +r.v, c = o[r.date]; o[r.date] = c == null ? v : m.b === -1 ? Math.min(c, v) : m.b === 1 ? Math.max(c, v) : v; }); return Object.keys(o).sort().map((d) => ({ d, v: o[d] })); };
  function cmpMetric(pid, m) {
    const s = byDate(pid, m); if (!s.length) return null;
    const last = s[s.length - 1], prevs = s.slice(0, -1), prev = prevs[prevs.length - 1];
    const mean = prevs.length ? prevs.reduce((a, b) => a + b.v, 0) / prevs.length : null;
    const sd = prevs.length > 2 ? Math.sqrt(prevs.reduce((a, b) => a + (b.v - mean) ** 2, 0) / (prevs.length - 1)) : 0;
    const best = s.reduce((a, b) => (a == null ? b.v : m.b === -1 ? Math.min(a, b.v) : Math.max(a, b.v)), null);
    const pct = (a, b) => (b ? (a - b) / Math.abs(b) * 100 : 0);
    const good = (a, b) => (m.b ? (a - b) * m.b > 0 : null);
    let st = "same";
    if (m.b && mean != null) {
      const dM = pct(last.v, mean), dP = pct(last.v, prev.v);
      if (!good(last.v, mean) && Math.abs(dM) >= 4 && (!sd || Math.abs(last.v - mean) > sd)) st = "low";
      else if (!good(last.v, prev.v) && Math.abs(dP) >= 4) st = "down";
      else if (good(last.v, prev.v) && Math.abs(dP) >= 4) st = "up";
    }
    const rec = D.records.filter((r) => r.pid === pid && r.k === m.k && r.date === last.d).pop();
    return { m, s, last, prev, mean, best, st, place: rec && rec.place, dPrev: prev ? last.v - prev.v : null };
  }
  const ST = { low: ["평균 아래", "var(--rd)"], down: ["나빠짐", "var(--or)"], up: ["좋아짐", "var(--gr)"], same: ["비슷", "var(--mu)"] };
  function analyzeP(pid) {
    const out = [], p = PL(pid);
    // 1) 측정 · 신체: 지난번 · 내 평균과 비교
    D.metrics.filter((m) => m.cat === "측정" || m.k === "weight" || m.k === "fat").forEach((m) => {
      const c = cmpMetric(pid, m); if (!c || !c.prev) return;
      const val = `${fmtV(c.last.v)}${m.u}`;
      if (m.b === 0) { if (m.k === "weight" && Math.abs(c.last.v - c.prev.v) / c.prev.v >= 0.03) out.push({ lv: "info", t: `체중 ${fmtV(c.prev.v)} → ${val}`, d: "3% 넘게 바뀜", h: HINT.weight }); return; }
      if (c.st === "low") out.push({ lv: "bad", t: `${m.n} ${val}`, d: `내 평균 ${fmtV(c.mean)}${m.u}보다 나쁨 · ${fmtD(c.last.d)}${c.place ? " · " + c.place : ""}`, h: HINT[m.k] || "" });
      else if (c.st === "down") out.push({ lv: "warn", t: `${m.n} ${val}`, d: `지난번 ${fmtV(c.prev.v)}${m.u}보다 나빠짐`, h: HINT[m.k] || "" });
      else if (c.st === "up") out.push({ lv: "good", t: `${m.n} ${val}`, d: `지난번 ${fmtV(c.prev.v)}${m.u} → 좋아짐${c.best === c.last.v ? " · 최고 기록" : ""}`, h: "" });
      // 우리 선수 평균과
      const others = D.players.filter((x) => x.id !== pid).map((x) => lastRec(x.id, m.k)).filter(Boolean).map((r) => +r.v);
      if (others.length >= 2) { const avg = others.reduce((a, b) => a + b, 0) / others.length; if ((c.last.v - avg) * m.b < 0 && Math.abs(c.last.v - avg) / Math.abs(avg) >= 0.1) out.push({ lv: "info", t: `${m.n} · 우리 선수 평균 ${fmtV(avg)}${m.u}`, d: `${p ? p.n : ""} ${val} · 10% 넘게 차이`, h: "" }); }
    });
    // 2) 평가: 같은 종류 지난 평가와 능력별 비교
    const re = ratedEvals(pid), pv = prevOf(re);
    if (re[0] && pv) {
      SKILLS.forEach(([k, n]) => { const a = +re[0].ratings[k], b = +pv.ratings[k]; if (a && b && a - b <= -2) out.push({ lv: "bad", t: `${n} ${b} → ${a}`, d: `평가 점수 하락 · ${EKIND[re[0].kind][0]}`, h: "" }); else if (a && b && a - b >= 2) out.push({ lv: "good", t: `${n} ${b} → ${a}`, d: "평가 점수 상승", h: "" }); });
    }
    // 3) 경기: 평점 3경기 연속 하락 · 실점 흐름
    const rows = gkRows(pid), rt = rows.slice(0, 3).map((r) => +r.g.rating).filter(Boolean);
    if (rt.length === 3 && rt[0] < rt[1] && rt[1] < rt[2]) out.push({ lv: "warn", t: `경기 평점 3경기 연속 하락`, d: `${rt.slice().reverse().join(" → ")}`, h: "최근 경기 피드백 · 영상 장면 다시 보기" });
    // 4) 영상 분석: 최근 60일 같은 문제가 2번 넘게
    const since = ymd(new Date(Date.now() - 60 * 864e5)), tags = {};
    (D.vnotes || []).filter((v) => v.pid === pid && v.date >= since).forEach((v) => (v.scenes || []).filter((s) => s.bad).forEach((s) => { tags[s.tag || "기타"] = (tags[s.tag || "기타"] || 0) + 1; }));
    Object.entries(tags).filter(([, n]) => n >= 2).forEach(([t, n]) => out.push({ lv: "warn", t: `영상에서 '${t}' 문제 ${n}번`, d: "최근 60일 분석영상 메모", h: "다음 훈련 주제로" }));
    // 5) 빠진 것
    const lastLab = (D.labReps || []).filter((r) => r.pid === pid).map((r) => r.date).sort().pop();
    if (!lastLab || lastLab < ymd(new Date(Date.now() - 30 * 864e5))) out.push({ lv: "info", t: lastLab ? `마지막 측정 ${fmtD(lastLab)}` : "측정 기록 없음", d: "30일 넘게 측정 안 함", h: "", go: `#lab/${today()}/${pid}` });
    const order = { bad: 0, warn: 1, good: 2, info: 3 };
    return out.sort((a, b) => order[a.lv] - order[b.lv]);
  }
  const LV = { bad: ["확인 필요", "var(--rd)"], warn: ["주의", "var(--or)"], good: ["좋아짐", "var(--gr)"], info: ["참고", "var(--mu)"] };
  const alertsHtml = (al, max = 99) => al.length ? `<div class="alerts">${al.slice(0, max).map((a) => `<div class="al" style="--c:${LV[a.lv][1]}"><span class="lv">${LV[a.lv][0]}</span><div><b>${esc(a.t)}</b><span>${esc(a.d)}</span>${a.h ? `<em>${esc(a.h)}</em>` : ""}</div>${a.go ? `<a class="b sm" href="${a.go}">측정하기</a>` : ""}</div>`).join("")}</div>` : `<div class="sub">특별히 떨어진 기록이 없어요</div>`;

  /* ---------- 선수 한 명: 색으로 나눈 카드 6개 → 누르면 그 칸 전용 화면 (왼쪽 보기 · 오른쪽 바로 쓰기) ---------- */
  const PSEC = [["eval", "평가", "#ffd23f", "star"], ["load", "부하", "#ff7a45", "pulse"], ["match", "경기", "#ff9f43", "ball"], ["lab", "측정", "#3fd0e0", "lab"], ["body", "신체", "#6fdc8c", "body"], ["vid", "영상 분석", "#ff6b81", "video"], ["more", "훈련 · 상담 · 파일", "#b49cff", "log"]];
  const PS = (k) => PSEC.find((x) => x[0] === k) || PSEC[0];
  const PTAB2SEC = { eval: "eval", match: "match", spec: "lab", body: "body", mind: "more", log: "more", file: "more", vid: "vid" };
  const pRefresh = (id) => { if (location.hash.startsWith("#p/")) { const y = window.scrollY; route(); requestAnimationFrame(() => window.scrollTo(0, y)); } else V.p(id); };
  function pctx(id) {
    const p = PL(id);
    const logs = D.logs.filter((l) => (l.attend || []).includes(id)).sort((a, b) => b.date.localeCompare(a.date));
    const minds = D.minds.filter((m) => m.pid === id).sort((a, b) => b.date.localeCompare(a.date));
    const labs = (D.labReps || []).filter((r) => r.pid === id).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0));
    const evs = evalsOf(id), rows = gkRows(id), ms = mstats(rows), re = ratedEvals(id), pv = prevOf(re), al = analyzeP(id);
    const vns = (D.vnotes || []).filter((v) => v.pid === id).sort((a, b) => b.date.localeCompare(a.date));
    const labMets = D.metrics.filter((m) => m.cat === "측정").map((m) => cmpMetric(id, m)).filter(Boolean);
    const bodyMets = D.metrics.filter(BODY_CATS).map((m) => cmpMetric(id, m)).filter(Boolean);
    const skDiff = re[0] && pv ? SKILLS.map(([k, n]) => [n, (+re[0].ratings[k] || 0) - (+pv.ratings[k] || 0), k]).filter(([, d]) => d).sort((a, b) => a[1] - b[1]) : [];
    const noFb = rows.filter((r) => !hasFb(matchEvalOf(id, r.m.id)));
    const badScn = vns.flatMap((v) => (v.scenes || []).filter((s) => s.bad).map((s) => ({ ...s, v })));
    return { p, logs, minds, labs, evs, rows, ms, re, pv, al, vns, labMets, bodyMets, skDiff, noFb, badScn };
  }
  const cmpTable = (list) => `<div class="panel tbl"><table class="cmp"><tr><th>항목</th><th class="r">이번</th><th>언제 · 어디서</th><th class="r">지난번</th><th class="r">변화</th><th class="r">내 평균</th><th class="r">최고</th><th>상태</th><th style="width:120px">흐름</th></tr>${list.map((c) => { const m = c.m, [sn, sc] = m.b ? ST[c.st] : ["—", "var(--mu)"]; return `<tr class="click" data-met="${m.k}"><td><b>${esc(m.n)}</b> <span class="sub">${esc(m.u)}</span></td><td class="r"><b class="disp" style="font-size:20px">${fmtV(c.last.v)}</b></td><td class="sub">${fmtD(c.last.d)}${c.place ? " · " + esc(c.place) : ""}</td><td class="r num">${c.prev ? fmtV(c.prev.v) : "—"}</td><td class="r num" style="color:${c.dPrev == null || !m.b ? "var(--mu)" : c.dPrev * m.b > 0 ? "var(--gr)" : c.dPrev * m.b < 0 ? "var(--rd)" : "var(--mu)"}">${c.dPrev == null ? "—" : (c.dPrev > 0 ? "+" : "") + fmtV(c.dPrev)}</td><td class="r num">${c.mean != null ? fmtV(c.mean) : "—"}</td><td class="r num">${m.b ? fmtV(c.best) : "—"}</td><td><span class="st" style="color:${sc};background:color-mix(in srgb, ${sc} 14%, transparent)">${sn}</span></td><td><canvas class="spark" data-sp="${m.k}" style="height:26px"></canvas></td></tr>`; }).join("")}</table></div>`;
  const evRow = (e) => { const a = avgR(e.ratings), m = e.matchId && D.matches.find((x) => x.id === e.matchId); return `<div class="evr" data-ev="${e.id}"><div class="h"><span class="pill"><i style="--c:${EKIND[e.kind][1]}"></i>${EKIND[e.kind][0]}</span><b class="num">${e.kind === "month" ? e.ym : fmtD(e.date)}</b>${m ? `<span class="sub">vs ${esc(m.opp)} ${m.gf}:${m.ga}</span>` : ""}<span style="flex:1"></span>${a ? `<b class="disp" style="font-size:22px">${a.toFixed(1)}</b>` : ""}</div>${fbHtml(e)}</div>`; };
  const pHead = (p, ms, small) => `<section class="phead ${small ? "sm" : ""}"><div class="pic">${p.photo ? `<img src="${p.photo}" alt="" />` : `<span class="ini">${esc(p.n.slice(-1))}</span>`}${small ? "" : `<label>사진 바꾸기<input type="file" accept="image/*" id="picIn" /></label>`}</div>
      <div><div class="tm">${esc(p.team || "소속 없음")}${p.foot ? " · " + esc(p.foot) : ""}</div><h2>${p.no !== "" && p.no != null ? `<em>${esc(p.no)}</em>` : ""}${esc(p.n)}</h2>
        ${small ? "" : `<div class="bio2"><div><small>나이</small><span>${ageOf(p.birth) || "—"}<u>세</u></span></div><div><small>키</small><span>${p.h || "—"}<u>cm</u></span></div><div><small>몸무게</small><span>${p.w || "—"}<u>kg</u></span></div><div><small>경기</small><span>${ms.n}</span></div><div><small>평점</small><span>${ms.rating ? ms.rating.toFixed(1) : "—"}</span></div></div>${p.memo ? `<p class="sub" style="margin:12px 0 0;max-width:620px">${esc(p.memo)}</p>` : ""}`}</div>
      <div class="acts"><button class="b pri" id="pShare">${ic("export")}리포트 · 카톡으로 보내기</button>${small ? "" : `<button class="b ghost" id="pToRoom">${ic("msg")}코치 공유</button><button class="b ghost" id="pEdit">정보 고치기</button>`}</div></section>`;
  const kp = (l, v, u, s, c) => `<div class="kpi"><small>${l}</small><b${c ? ` style="color:${c}"` : ""}>${v}${u ? `<u>${u}</u>` : ""}</b>${s ? `<i>${s}</i>` : ""}</div>`;

  V.p = (arg) => {
    const [id, sec] = String(arg || "").split("/"), X = pctx(id), p = X.p; if (!p) { location.hash = "#players"; return; }
    if (!sec && lastPid !== id && ptab !== "over" && PTAB2SEC[ptab]) { const s = PTAB2SEC[ptab]; ptab = "over"; location.replace(`#p/${id}/${s}`); return; }
    lastPid = id; ptab = "over";
    if (sec && PSEC.some((x) => x[0] === sec)) return pSection(X, sec);
    const { logs, minds, labs, evs, rows, ms, re, pv, al, vns, labMets, bodyMets, skDiff, noFb, badScn } = X;
    const labBad = labMets.filter((c) => c.m.b && (c.st === "low" || c.st === "down")), labUp = labMets.filter((c) => c.m.b && c.st === "up");
    const lastFb = evs.find(hasFb);
    // 부하 카드 (12/29): 일지 · 경기에서 모인 이번 주 부하
    const gkW = window.GK ? GK.weeks(GK.loadRows(id, D)) : [], gkL = gkW[gkW.length - 1], gkP = gkW[gkW.length - 2], gkPc = gkL && gkP && gkP.srpe ? Math.round(((gkL.srpe - gkP.srpe) / gkP.srpe) * 100) : null;
    const CARDS = {
      load: { add: "일지 쓰기", big: gkL ? Math.round(gkL.srpe) : "—", u: "AU", sub: gkL ? `${fmtD(gkL.k)} 주 sRPE · 다이빙 ${gkL.dive}${gkL.diveP ? ` / 계획 ${gkL.diveP}` : ""}` : "부하 기록 없음",
        lines: [gkPc != null ? `<span class="${gkPc > 0 ? "up" : "dn"}">지난주 대비 ${gkPc > 0 ? "+" : ""}${gkPc}%</span>` : "", gkL && gkL.noRpe ? `RPE 빈 기록 ${gkL.noRpe}개` : ""], viz: "", flag: !!(gkL && gkL.noRpe) },
      eval: { add: "평가 쓰기", big: re[0] ? avgR(re[0].ratings).toFixed(1) : "—", u: "/10", sub: re[0] ? `${EKIND[re[0].kind][0]} ${re[0].kind === "month" ? re[0].ym : fmtD(re[0].date)}` : "평가 없음",
        lines: [skDiff[0] && skDiff[0][1] < 0 ? `<span class="dn">▼ ${skDiff[0][0]} ${skDiff[0][1]}</span>` : "", skDiff.length && skDiff[skDiff.length - 1][1] > 0 ? `<span class="up">▲ ${skDiff[skDiff.length - 1][0]} +${skDiff[skDiff.length - 1][1]}</span>` : "", lastFb && lastFb.fb && lastFb.fb.next ? `다음: ${esc(lastFb.fb.next)}` : ""], viz: `<canvas id="pcRad" class="pc-viz"></canvas>`, flag: skDiff[0] && skDiff[0][1] <= -2 },
      match: { add: "경기 기록", big: ms.n, u: "경기", sub: ms.n ? `평균 평점 ${ms.rating ? ms.rating.toFixed(1) : "—"} · 세이브율 ${ms.svp != null ? ms.svp.toFixed(0) + "%" : "—"}` : "경기 기록 없음",
        lines: [rows[0] ? `최근 ${fmtD(rows[0].m.date)} vs ${esc(rows[0].m.opp)} · <b>${rows[0].g.rating || "—"}</b>` : "", noFb.length ? `<span class="wn">피드백 안 쓴 경기 ${noFb.length}</span>` : ""], viz: rows.length > 1 ? `<canvas class="spark pc-viz" data-rt="1"></canvas>` : "", flag: noFb.length > 0 },
      lab: { add: "측정하기", big: labs.length, u: "회", sub: labs[0] ? `마지막 ${fmtD(labs[0].date)}${labs[0].place ? " · " + esc(labs[0].place) : ""}` : "측정 기록 없음",
        lines: [...labBad.slice(0, 2).map((c) => `<span class="${c.st === "low" ? "dn" : "wn"}">● ${esc(c.m.n)} ${fmtV(c.last.v)}${esc(c.m.u)} ${ST[c.st][0]}</span>`), ...labUp.slice(0, labBad.length ? 1 : 2).map((c) => `<span class="up">● ${esc(c.m.n)} 좋아짐</span>`)], viz: labMets[0] ? `<canvas class="spark pc-viz" data-sp="${labBad[0] ? labBad[0].m.k : labMets[0].m.k}"></canvas>` : "", flag: labBad.length > 0 },
      body: { add: "기록 넣기", big: p.w || "—", u: "kg", sub: `키 ${p.h || "—"}cm${lastRec(id, "fat") ? " · 체지방 " + fmtV(lastRec(id, "fat").v) + "%" : ""}`, lines: [(() => { const c = bodyMets.find((x) => x.m.k === "weight" && x.prev); return c ? `체중 지난번 ${fmtV(c.prev.v)} → ${fmtV(c.last.v)}kg` : ""; })()], viz: recsOf(id, "weight").length > 1 ? `<canvas class="spark pc-viz" data-sp="weight"></canvas>` : "", flag: false },
      vid: { add: "영상 분석 쓰기", big: vns.length, u: "개", sub: vns[0] ? `${fmtD(vns[0].date)} · ${esc(vns[0].title || "")}` : "영상 분석 없음", lines: badScn.slice(0, 2).map((s) => `<span class="dn">${esc(s.t || "")} ${esc(s.tag || "")}</span> · ${esc(s.bad)}`), viz: "", flag: al.some((a) => a.t.includes("영상")) },
      more: { add: "상담 쓰기", big: logs.length, u: "훈련", sub: `상담 ${minds.length} · 파일은 안에서`, lines: [logs[0] ? `최근 ${fmtD(logs[0].date)} ${esc(logs[0].no)} ${esc(logs[0].ko || "")}` : "", logs[0] && logs[0].notes && logs[0].notes[id] ? `"${esc(logs[0].notes[id])}"` : ""], viz: "", flag: false },
    };
    const keepY = window.scrollY;
    const up = D.events.filter((e) => e.date >= today() && (e.pids || []).includes(id)).sort((a, c) => (a.date + (a.time || "")).localeCompare(c.date + (c.time || ""))).slice(0, 4);
    const bad = al.filter((a) => a.lv === "bad" || a.lv === "warn");
    main().innerHTML = `<a href="#players" class="b ghost sm" style="margin-bottom:12px">${ic("back")}선수</a>${pHead(p, ms)}
      ${bad.length ? `<div class="alstrip"><span class="k">자동 분석</span>${bad.slice(0, 3).map((a) => `<span class="chip" style="--c:${LV[a.lv][1]}"><b>${esc(a.t)}</b> ${esc(a.d)}</span>`).join("")}<button class="b sm ghost" id="alAll">모두 보기 ${al.length}</button></div>` : `<div class="alstrip ok"><span class="k">자동 분석</span><span class="sub">떨어진 기록이 없어요</span>${al.length ? `<button class="b sm ghost" id="alAll">자세히 ${al.length}</button>` : ""}</div>`}
      ${pGlance(X)}
      <div class="pcards">${PSEC.map(([k, n, col, icn]) => { const c = CARDS[k]; return `<a class="pc" href="#p/${id}/${k}" style="--k:${col}"><div class="pc-h"><span class="pc-ic">${ic(icn)}</span><h3>${n}</h3>${c.flag ? `<span class="pc-flag">확인</span>` : ""}<span style="flex:1"></span><button class="b sm" data-add="${k}">${ic("plus")}${c.add}</button></div>
          <div class="pc-b"><div><div class="pc-big">${c.big}<u>${c.u}</u></div><div class="pc-sub">${c.sub}</div></div>${c.viz}</div>
          <div class="pc-l">${c.lines.filter(Boolean).map((x) => `<div>${x}</div>`).join("") || `<div class="sub">—</div>`}</div><div class="pc-go">들어가기 →</div></a>`; }).join("")}</div>
      ${up.length ? `<div class="upnext" style="margin-top:16px"><span class="k">다음 일정</span>${up.map((e) => `<button class="upev" data-upev="${e.id}" style="--c:${ET(e.type)[2]}"><b class="num">${fmtD(e.date)} ${wdOf(e.date)}</b>${e.time ? `<span class="num">${e.time}</span>` : ""}<span>${esc(e.title)}</span>${e.ctx ? `<i class="cx" style="background:${ctxColor(e.ctx)}" title="${esc(e.ctx)}"></i>` : ""}</button>`).join("")}</div>` : ""}`;
    pBind(X);
    const aa = $("#alAll"); if (aa) aa.onclick = () => drawer(`${esc(p.n)} · 자동 분석`, alertsHtml(al), `<span class="sp"></span><button class="b ghost" data-close2>닫기</button>`, (d, close) => { $("[data-close2]", d).onclick = close; });
    $$("[data-add]").forEach((b) => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); location.hash = b.dataset.add === "load" ? "#log/new" : `#p/${id}/${b.dataset.add}`; });
    const pr = $("#pcRad"); if (pr && re[0]) { pr.style.height = "120px"; radarMini(pr, re[0].ratings, pv && pv.ratings); }
    sparksIn(main(), id);
    $$("canvas[data-rt]").forEach((c) => spark(c, rows.slice().reverse().map((r) => +r.g.rating || 0)));
    if (lastPid === id) requestAnimationFrame(() => window.scrollTo(0, keepY));
  };
  // 선수 첫 화면 '한눈에' (12/29): 부하 신호등 · 이번 주 MD · 훈련 주제 · 실점 지도 · 측정 화살표 — 글 대신 그림
  function pGlance(X) {
    const { p, logs, rows, labMets } = X, id = p.id, G = window.GK;
    // 1) 부하 신호등: 이번 주 sRPE ÷ 지난 4주 평균 (키퍼랩 제안 기준 · 참고용)
    const W = G ? G.weeks(G.loadRows(id, D)) : [], L = W[W.length - 1], past = W.slice(-5, -1).filter((w) => w.srpe > 0);
    const avg = past.length ? past.reduce((a, w) => a + w.srpe, 0) / past.length : 0, ratio = L && avg ? L.srpe / avg : null, pc = ratio != null ? Math.round(ratio * 100) : null;
    const RD = "#ff4d4f", YL = "#ffcf1f", GN = "#3fd14a";
    const lv = ratio == null ? ["", "기록이 2주 넘게 쌓이면 켜져요"] : ratio > 1.5 ? [RD, `평소의 ${pc}% · 많이 높아요`] : ratio > 1.3 ? [YL, `평소의 ${pc}% · 조금 높아요`] : ratio < 0.7 ? [YL, `평소의 ${pc}% · 낮아요`] : [GN, `평소의 ${pc}% · 알맞아요`];
    const t1 = `<a class="gl" href="#p/${id}/load" style="--k:${lv[0] || "#7d8691"}"><small>부하 신호등</small><div class="gl-tl">${[RD, YL, GN].map((c) => `<i style="--c:${c}" class="${lv[0] === c ? "on" : ""}"></i>`).join("")}</div><b>${L ? Math.round(L.srpe) : "—"}<u>AU</u></b><span>${L ? `${fmtD(L.k)} 주 · ` : ""}${lv[1]}</span><em>키퍼랩 제안 · 참고용</em></a>`;
    // 2) 이번 주 MD 막대 (월~일) · ● = 이 선수가 참여한 훈련
    const t0 = new Date(today() + "T00:00"); t0.setDate(t0.getDate() - ((t0.getDay() + 6) % 7));
    const days = [...Array(7)].map((_, i) => { const d = new Date(t0); d.setDate(t0.getDate() + i); return ymd(d); });
    const bars = days.map((ds, i) => { const x = gkMdDay(ds), g = x.md === "MD", h = g ? 100 : { l: 34, m: 64, h: 90 }[x.int] || 8; return `<div class="gl-d ${ds === today() ? "now" : ""}"><span class="gl-bar"><i style="height:${h}%;--c:${g ? "#ff7a45" : GK_INTC[x.int] || "#3a3d44"}"></i></span><b>${g ? "⚽" : x.md ? x.md.replace("MD", "") : "·"}</b><small>${"월화수목금토일"[i]}</small><em>${logs.some((l) => l.date === ds) ? "●" : ""}</em></div>`; }).join("");
    const t2 = `<a class="gl" href="#cal" style="--k:#4fc3f7"><small>이번 주 MD</small><div class="gl-md">${bars}</div><span>막대 = 강도 · ● = 참여한 훈련</span></a>`;
    // 3) 훈련 주제 도넛 (최근 90일 참여 일지 · 3 큰 틀)
    const since = ymd(new Date(Date.now() - 90 * 864e5)), lg = logs.filter((l) => l.date >= since), cnt = THEMES.map((t) => lg.filter((l) => l.theme === t.k).length), tot = cnt.reduce((a, b) => a + b, 0);
    let off = 0; const C = 2 * Math.PI * 15.9;
    const arcs = tot ? THEMES.map((t, i) => { const len = (cnt[i] / tot) * C, a = `<circle r="15.9" cx="18" cy="18" fill="none" stroke="${t.c}" stroke-width="5" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}"/>`; off += len; return a; }).join("") : "";
    const t3 = `<a class="gl" href="#p/${id}/more" style="--k:#b49cff"><small>훈련 주제 · 90일</small><div class="gl-dn"><svg viewBox="0 0 36 36"><circle r="15.9" cx="18" cy="18" fill="none" stroke="#2a2d33" stroke-width="5"/><g transform="rotate(-90 18 18)">${arcs}</g><text x="18" y="21" text-anchor="middle">${tot}</text></svg><ul>${THEMES.map((t, i) => `<li><i style="background:${t.c}"></i>${t.ko}<b>${tot ? Math.round((cnt[i] / tot) * 100) : 0}%</b></li>`).join("")}</ul></div></a>`;
    // 4) 실점 지도 (슈터 시점 9칸 · 실점 수)
    const by = G ? G.goalBy(rows.flatMap(({ g }) => g.events || [])) : {}, gs = G ? G.GM.map(([k]) => (by[k] || {}).g || 0) : [], gmax = Math.max(0, ...gs), gsum = gs.reduce((a, b) => a + b, 0), top = gmax ? G.GM[gs.indexOf(gmax)][1] : "";
    const t4 = `<a class="gl" href="#p/${id}/match" style="--k:#ff9f43"><small>실점 지도 · 슈터 시점</small><div class="gl-goal">${(G ? G.GM : []).map((_, i) => `<i style="--a:${gmax ? gs[i] / gmax : 0}">${gs[i] || ""}</i>`).join("")}</div><span>${gsum ? `실점 ${gsum}골 · 많이 먹은 곳 <b>${top}</b>` : "경기 장면을 넣으면 보여요"}</span></a>`;
    // 5) 측정 화살표
    const ms = labMets.filter((c) => c.st && c.st !== "same").sort((a, b) => (a.st === "up" ? 1 : 0) - (b.st === "up" ? 1 : 0)).slice(0, 4);
    const t5 = `<a class="gl" href="#p/${id}/lab" style="--k:#3fd0e0"><small>측정 · 지난번 대비</small><div class="gl-ms">${ms.map((c) => `<div><b style="color:${c.st === "up" ? GN : c.st === "down" ? "#ff9f43" : RD}">${c.st === "up" ? "▲" : "▼"}</b><span>${esc(c.m.n)}</span><em>${fmtV(c.last.v)}${esc(c.m.u || "")}</em></div>`).join("") || `<p class="sub">측정이 2번 넘으면 보여요</p>`}</div></a>`;
    return `<div class="glance">${t1}${t2}${t3}${t4}${t5}</div>`;
  }
  function pBind(X) {
    const p = X.p, id = p.id;
    const pi = $("#picIn"); if (pi) pi.onchange = async (e) => { const f = e.target.files[0]; if (!f) return; p.photo = await shrinkImg(f); save(); V.p(id); };
    const pe = $("#pEdit"); if (pe) pe.onclick = () => playerForm(p);
    const pr = $("#pToRoom"); if (pr) pr.onclick = () => shareOut("player", p.n, { player: p, records: D.records.filter((r) => r.pid === p.id), evals: D.evals.filter((e) => e.pid === p.id && e.kind !== "match"), minds: (D.minds || []).filter((m) => m.pid === p.id) });
    $("#pShare").onclick = () => shareCard(p);
    $$("[data-upev]").forEach((x) => x.onclick = () => { const e = D.events.find((y) => y.id === x.dataset.upev); if (e) eventForm(e.date, e); });
  }
  // 오른쪽 '바로 쓰기': 입력 창을 서랍 대신 이 칸 안에 그대로
  let FORM_HOST = null;
  function formBox(title, body, foot, onMount) {
    if (!FORM_HOST) return drawer(title, body, foot, onMount);
    const host = FORM_HOST; FORM_HOST = null;
    host.innerHTML = `<div class="iform"><header><h3>${title}</h3></header><div class="db">${body}</div><footer>${foot}</footer></div>`;
    const d = host.firstElementChild; onMount && onMount(d, () => {}); fdAttach(d, title); return () => {};
  }
  /* ---------- 임시 저장: 쓰다가 나가도 그대로 (이 기기 + 내 계정) ----------
     칸에 쓰는 대로 0.7초 뒤 저장 · 다시 열면 이어서 · [저장]을 누르면 임시 저장은 지움 */
  const fdFields = (el) => [...el.querySelectorAll("input,select,textarea")].filter((i) => !["file", "button", "submit", "hidden", "range", "password", "email"].includes(i.type));
  const fdRead = (el) => fdFields(el).map((i) => i.type === "checkbox" || i.type === "radio" ? (i.checked ? 1 : 0) : i.value);
  const fdHash = (str) => { let h = 0; for (let i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const agoTxt = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.round(m / 60) + "시간 전" : Math.round(m / 1440) + "일 전"; };
  function fdPut(el, vals) {
    fdFields(el).forEach((i, n) => { const x = vals[n]; if (x === undefined) return;
      if (i.type === "checkbox" || i.type === "radio") { if (!!x !== i.checked) { i.checked = !!x; i.dispatchEvent(new Event("change", { bubbles: true })); } }
      else if (String(x) !== i.value) { i.value = x; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); } });
  }
  function fdAttach(el, title) {
    if (!el || !D || !fdFields(el).length) return;
    const init = fdRead(el), key = (location.hash.split("?")[0] || "#") + "|" + String(title).replace(/<[^>]+>/g, "").trim() + "|" + fdHash(JSON.stringify(init));
    D.fdrafts ||= {};
    const dr = D.fdrafts[key];
    if (dr && Array.isArray(dr.vals) && dr.vals.length === init.length && JSON.stringify(dr.vals) !== JSON.stringify(init) && !(FD.restored[key] > Date.now() - 1500)) {
      FD.restored[key] = Date.now(); fdPut(el, dr.vals);
      const db = el.querySelector(".db") || el; const bar = document.createElement("div"); bar.className = "fdbar";
      bar.innerHTML = `<span>쓰던 내용을 불러왔어요 · ${agoTxt(dr.at)} 임시 저장</span><button type="button" class="b ghost sm">처음 상태로</button>`;
      db.prepend(bar); bar.querySelector("button").onclick = () => { delete D.fdrafts[key]; persist(); fdPut(el, init); bar.remove(); };
    }
    let t = null;
    const store = () => { clearTimeout(t); if (!el.isConnected || !D) return; const vals = fdRead(el); if (vals.length !== init.length) return;
      if (JSON.stringify(vals) === JSON.stringify(init)) { if (!D.fdrafts[key]) return; delete D.fdrafts[key]; } else D.fdrafts[key] = { vals, at: Date.now() };
      // 오래된 임시 저장 (30일) · 너무 많으면 정리
      const ks = Object.keys(D.fdrafts); if (ks.length > 40) ks.sort((a, b) => D.fdrafts[a].at - D.fdrafts[b].at).slice(0, ks.length - 40).forEach((k) => delete D.fdrafts[k]);
      persist(); };
    el.addEventListener("input", () => { clearTimeout(t); t = setTimeout(store, 700); });
    el.addEventListener("change", () => { clearTimeout(t); t = setTimeout(store, 300); });
    el.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.closest(".fdbar")) return; store(); FD.clicked = { key, at: Date.now() }; }, true);
  }
  // 쓰던 화면(영상 분석 · 훈련 만들기)도 통째로 임시 저장
  const PD = (() => { const tm = {};
    return {
      get: (k) => (D && D.pdrafts && D.pdrafts[k]) || null,
      queue(k, obj, savedCopy) { clearTimeout(tm[k]); tm[k] = setTimeout(() => { if (!D) return; D.pdrafts ||= {}; const c = JSON.parse(JSON.stringify(obj));
        if (savedCopy && JSON.stringify(savedCopy) === JSON.stringify(c)) { if (!D.pdrafts[k]) return; delete D.pdrafts[k]; } else D.pdrafts[k] = { ...c, _at: Date.now() };
        persist(); }, 600); },
      clear(k) { clearTimeout(tm[k]); if (D && D.pdrafts && D.pdrafts[k]) delete D.pdrafts[k]; },
      take(k, id) { const d = PD.get(k); if (!d || d.id !== id) return null; const c = JSON.parse(JSON.stringify(d)); delete c._at; return c; },
    }; })();
  const inlineForm = (host, fn) => { FORM_HOST = host; try { fn(); } finally { FORM_HOST = null; } };

  function pSection(X, sec) {
    const { p, logs, minds, labs, evs, rows, ms, re, pv, al, vns, labMets, bodyMets, skDiff, noFb, badScn } = X, id = p.id, [, name, col, icn] = PS(sec);
    const alS = (keys) => al.filter((a) => keys.some((k) => a.t.includes(k)));
    let kpis = "", left = "", right = "";
    if (sec === "eval") {
      const a0 = re[0] ? avgR(re[0].ratings) : null, a1 = pv ? avgR(pv.ratings) : null, best = re[0] ? SKILLS.filter(([k]) => re[0].ratings[k]).sort((a, b) => re[0].ratings[b[0]] - re[0].ratings[a[0]]) : [];
      kpis = kp("최근 평가", a0 ? a0.toFixed(1) : "—", "/10", re[0] ? `${EKIND[re[0].kind][0]} ${re[0].kind === "month" ? re[0].ym : fmtD(re[0].date)}` : "") + kp("지난번보다", a0 != null && a1 != null ? (a0 - a1 > 0 ? "+" : "") + (a0 - a1).toFixed(1) : "—", "", pv ? `지난 ${pv.kind === "month" ? pv.ym : fmtD(pv.date)}` : "같은 종류 지난 평가 없음", a0 != null && a1 != null ? (a0 >= a1 ? "var(--gr)" : "var(--rd)") : "") + kp("제일 좋은 능력", best[0] ? best[0][1] : "—", "", best[0] ? re[0].ratings[best[0][0]] + "점" : "") + kp("보완할 능력", best.length ? best[best.length - 1][1] : "—", "", best.length ? re[0].ratings[best[best.length - 1][0]] + "점" : "", "var(--or)");
      left = re[0] ? `<div class="grid g2 tight"><div class="panel"><div class="ph"><h3>이번 vs 지난</h3></div><div class="pb"><canvas id="rad" style="width:100%;height:300px;display:block"></canvas></div></div>
          <div class="panel"><div class="ph"><h3>능력별</h3></div><div class="pb skbars">${SKILLS.map(([k, n]) => { const a = +re[0].ratings[k] || 0, b = pv ? +pv.ratings[k] || 0 : 0, d = a && b ? a - b : 0; return `<div class="skb"><span>${n}</span><div class="bar"><i style="width:${a * 10}%"></i>${b ? `<s style="left:${b * 10}%"></s>` : ""}</div><b class="num">${a || "—"}</b><em class="${d > 0 ? "up" : d < 0 ? "dn" : ""}">${d ? (d > 0 ? "+" : "") + d : ""}</em></div>`; }).join("")}</div></div></div>
        ${re.length > 1 ? `<div class="panel"><div class="ph"><h3>평균 점수 흐름</h3></div><div class="pb"><canvas id="evTrend" style="width:100%;height:150px;display:block"></canvas></div></div>` : ""}` : "";
      left += `<h4 class="dh">지난 평가 · 피드백 ${evs.length}</h4><div class="evlist">${evs.map(evRow).join("") || `<div class="sub">평가가 없어요 · 오른쪽에서 바로 써요</div>`}</div>`;
    } else if (sec === "match") {
      kpis = kp("경기", ms.n, "", `${ms.mins}분 출전`) + kp("평균 평점", ms.rating ? ms.rating.toFixed(1) : "—", "", rows[0] ? `최근 ${rows[0].g.rating || "—"}` : "") + kp("세이브율", ms.svp != null ? ms.svp.toFixed(0) : "—", "%", `세이브 ${ms.sv} · 실점 ${ms.ga}`) + kp("90분당 실점", ms.gaP90 != null ? ms.gaP90.toFixed(2) : "—", "", `클린시트 ${ms.cs}`) + kp("피드백 안 씀", noFb.length, "경기", "", noFb.length ? "var(--or)" : "");
      left = rows.length ? `<div class="panel"><div class="ph"><h3>평점 흐름</h3></div><div class="pb"><canvas id="rtChart" style="width:100%;height:170px;display:block"></canvas></div></div>
        <h4 class="dh">경기 ${rows.length}</h4><div class="mlist">${rows.map(({ m, g }) => { const [rs, rc] = resOf(m), fe = matchEvalOf(id, m.id); return `<div class="mrow" data-mt="${m.id}"><div class="d"><b class="num">${fmtD(m.date)}</b><span>${esc(m.comp || "")}</span></div><div class="o"><b>vs ${esc(m.opp)}</b><span><b style="color:${rc}">${rs}</b> ${m.gf}:${m.ga} · ${g.mins ?? "—"}분 · 실점 ${g.ga ?? 0} · 세이브 ${g.saves ?? 0}</span>${g.eval ? `<em>${esc(g.eval)}</em>` : ""}</div><b class="disp rt" style="color:${+g.rating >= 7 ? "var(--gr)" : +g.rating < 5.5 ? "var(--rd)" : "var(--tx)"}">${g.rating || "—"}</b>${fbBtn(id, m.id)}${hasFb(fe) ? `<div class="mfb">${fbHtml(fe)}</div>` : ""}</div>`; }).join("")}</div>` : `<div class="empty"><b>경기 기록이 없어요</b><span>오른쪽에서 바로 기록해요</span></div>`;
      { const G = window.GK, ev2 = rows.flatMap(({ g }) => g.events || []); if (G && ev2.some((e) => e.gm)) left = `<div class="panel"><div class="ph"><h3>골문 9칸 누적 <small>경기 장면 ${ev2.length}개</small></h3></div><div class="pb">${G.goalHtml(ev2)}</div></div>` + left; }
    } else if (sec === "lab") {
      const labBad = labMets.filter((c) => c.m.b && (c.st === "low" || c.st === "down")), labUp = labMets.filter((c) => c.m.b && c.st === "up");
      kpis = kp("측정", labs.length, "회", labs[0] ? `마지막 ${fmtD(labs[0].date)}` : "") + kp("어디서", labs[0] && labs[0].place ? esc(labs[0].place.split(" · ").pop()) : "—", "", labs[0] && labs[0].place ? esc(labs[0].place) : "") + kp("좋아짐", labUp.length, "개", "", "var(--gr)") + kp("나빠짐 · 평균 아래", labBad.length, "개", "", labBad.length ? "var(--rd)" : "");
      const segR = labs.filter((r) => r.seg && r.seg.sum).slice(0, 12);
      left = (segR.length ? `<div class="panel"><div class="ph"><h3>상황 구간 · AI 정리 <small>${segR.length}</small></h3></div><div class="pb segl">${segR.map((r) => `<div class="segr"><div class="h"><span class="pill"><i style="--c:${SEGC[r.type] || "var(--mu)"}"></i>${esc(r.type)}</span><b class="num">${fmtD(r.date)}</b><span class="sub">${esc(r.place || "")}${r.seg.a != null ? ` · 영상 ${Math.floor(r.seg.a / 60)}:${String(Math.floor(r.seg.a % 60)).padStart(2, "0")}` : ""}</span></div><p>${esc(r.seg.sum).replace(/\n/g, "<br>").replace(/(좋은 점 ·[^<]*)/g, '<span class="g">$1</span>').replace(/(고칠 점 ·[^<]*)/g, '<span class="r">$1</span>')}</p></div>`).join("")}</div></div>` : "") + (alS(labMets.map((c) => c.m.n)).length ? `<div class="panel"><div class="ph"><h3>자동 분석</h3></div><div class="pb">${alertsHtml(alS(labMets.map((c) => c.m.n)))}</div></div>` : "") + (labMets.length ? `<h4 class="dh">지난번 · 내 평균과 비교 <small>줄을 누르면 그래프</small></h4>${cmpTable(labMets)}<div id="mdet" style="margin-top:12px"></div>` + (labs.length ? `<h4 class="dh">측정한 동작 ${labs.length}</h4><div class="panel tbl"><table><tr><th>날짜</th><th>어디서</th><th>종류</th><th>방향</th><th class="r">반응</th><th class="r">밀기</th><th class="r">체공</th><th class="r">손 도달</th><th class="r">최고 속도</th></tr>${labs.map((r) => `<tr><td class="num">${fmtD(r.date)}</td><td>${esc(r.place || "—")}</td><td>${esc(r.type)}</td><td>${esc(r.side || "")}</td><td class="r num">${r.react != null ? Math.round(r.react * 1000) + "ms" : "—"}</td><td class="r num">${r.push != null ? Math.round(r.push * 1000) + "ms" : "—"}</td><td class="r num">${r.flight != null ? Math.round(r.flight * 1000) + "ms" : "—"}</td><td class="r num">${r.reach != null ? r.reach.toFixed(2) + "m" : "—"}</td><td class="r num">${r.peak != null ? r.peak.toFixed(1) : "—"}</td></tr>`).join("")}</table></div>` : "") : `<div class="empty"><b>측정 기록이 없어요</b></div>`);
      right = `<div class="iform"><header><h3>측정하기</h3></header><div class="db"><p class="sub" style="margin:0">영상을 찍거나 열어서 반응 · 밀기 · 체공 · 손 도달 · 최고 속도를 재요. 저장하면 여기 비교표에 바로 들어와요.</p>
        <label class="fld"><span>날짜</span><input class="inp mono" type="date" id="lbD" value="${today()}" /></label>
        <ol class="howto"><li>휴대폰 고정 · 키퍼가 화면의 1/3 이상</li><li>콘 2개를 2m 간격으로 (정확도 올라감)</li><li>슬로모션 240fps가 가장 좋아요</li></ol></div><footer><span class="sp"></span><button class="b pri" id="lbGo">${ic("lab")}${esc(p.n)} 측정 시작</button></footer></div>`;
    } else if (sec === "body") {
      kpis = kp("키", p.h || "—", "cm") + kp("몸무게", p.w || "—", "kg") + kp("체지방", lastRec(id, "fat") ? fmtV(lastRec(id, "fat").v) : "—", "%") + kp("마지막 기록", (() => { const r = D.records.filter((x) => x.pid === id && BODY_CATS(MT(x.k)) && x.src !== "profile").map((x) => x.date).sort().pop(); return r ? fmtD(r) : "—"; })(), "");
      left = bodyMets.length ? `<h4 class="dh">지난번 · 내 평균과 비교 <small>줄을 누르면 그래프</small></h4>${cmpTable(bodyMets)}<div id="mdet" style="margin-top:12px"></div>` : `<div class="empty"><b>신체 기록이 없어요</b><span>오른쪽에서 바로 넣어요</span></div>`;
    } else if (sec === "vid") {
      const tags = {}; badScn.forEach((s) => { tags[s.tag || "기타"] = (tags[s.tag || "기타"] || 0) + 1; }); const tg = Object.entries(tags).sort((a, b) => b[1] - a[1]);
      kpis = kp("영상 분석", vns.length, "개", vns[0] ? `마지막 ${fmtD(vns[0].date)}` : "") + kp("고칠 장면", badScn.length, "개", "", badScn.length ? "var(--rd)" : "") + kp("제일 많은 문제", tg[0] ? esc(tg[0][0]) : "—", "", tg[0] ? tg[0][1] + "번" : "");
      left = (tg.length ? `<div class="panel"><div class="ph"><h3>문제 종류</h3></div><div class="pb skbars">${tg.map(([t, n]) => `<div class="skb"><span>${esc(t)}</span><div class="bar red"><i style="width:${n / tg[0][1] * 100}%"></i></div><b class="num">${n}</b><em></em></div>`).join("")}</div></div>` : "") + `<h4 class="dh">영상 분석 ${vns.length} <small>누르면 열려요</small></h4><div class="vnl">${vns.map(vnCard).join("") || `<div class="sub">영상 분석이 없어요</div>`}</div>`;
      right = `<div class="iform"><header><h3>영상 분석 쓰기</h3></header><div class="db"><p class="sub" style="margin:0">영상을 열고 보다가 [지금 장면 추가] → 안 좋은 점 · 고칠 점. 영상은 이 컴퓨터에서만 재생돼요.</p>
        <div class="fld"><span>어느 경기 (선택)</span><select class="inp" id="vnM"><option value="">훈련 영상</option>${rows.map((r) => `<option value="${r.m.id}">${fmtD(r.m.date)} vs ${esc(r.m.opp)}</option>`).join("")}</select></div></div><footer><span class="sp"></span><button class="b pri" id="vnGo">${ic("video")}영상 열고 시작</button></footer></div>`;
    } else if (sec === "load") {
      // 부하 (12/29): 일지(참여 · 선수별 RPE · 다이빙 · 점프) + 경기 출전 → 주간 sRPE · 다이빙 · 점프 · 계획 vs 실제
      const G = window.GK, rws = G ? G.loadRows(id, D) : [], W = G ? G.weeks(rws) : [], l = W[W.length - 1], pr = W[W.length - 2], L8 = W.slice(-8);
      const pc = l && pr && pr.srpe ? Math.round(((l.srpe - pr.srpe) / pr.srpe) * 100) : null;
      kpis = kp("이번 주 sRPE", l ? Math.round(l.srpe) : "—", "AU", pc != null ? `지난주 대비 ${pc > 0 ? "+" : ""}${pc}%` : l ? `${fmtD(l.k)} 주` : "") + kp("다이빙", l ? l.dive : "—", "회", l && l.diveP ? `계획 ${l.diveP}` : "") + kp("점프", l ? l.jump : "—", "회") + kp("RPE 빈 기록", l ? l.noRpe : 0, "개", l && l.noRpe ? "일지에서 적어 주세요" : "", l && l.noRpe ? "var(--or)" : "");
      const mx = (f) => Math.max(1, ...L8.map(f)), bars = (ttl, a, b, u) => { const m = mx((w) => Math.max(a(w) || 0, b ? b(w) || 0 : 0)); return `<div class="gk-wb"><p>${ttl}</p><div class="gk-bars">${L8.map((w) => `<div title="${fmtD(w.k)} 주"><span class="g" style="height:${b && b(w) != null ? (b(w) / m) * 100 : 0}%"></span><span class="o" style="height:${((a(w) || 0) / m) * 100}%"></span><small>${+w.k.slice(5, 7)}/${+w.k.slice(8)}</small></div>`).join("")}</div></div>`; };
      const mon = today().slice(0, 7), tagMin = {}; logs.filter((x) => x.date.startsWith(mon)).forEach((x) => (x.drills || []).forEach((d) => (d.tags || []).forEach((t) => { tagMin[t] = (tagMin[t] || 0) + (+d.m || 0); })));
      const tagRows = Object.entries(tagMin).sort((a, b) => b[1] - a[1]), tmax = tagRows[0] ? tagRows[0][1] : 1, TG = window.KLTools && KLTools.tags;
      left = rws.length ? `<div class="panel"><div class="ph"><h3>주간 부하 <small>최근 8주 · 회색 = 계획</small></h3></div><div class="pb gk-wbs">${bars("sRPE (AU)", (w) => w.srpe, (w) => w.pSrpe)}${bars("다이빙 (회)", (w) => w.dive, (w) => w.diveP)}${bars("점프 (회)", (w) => w.jump)}</div></div>
        <div class="panel tbl"><table><tr><th>주</th><th class="r">세션</th><th class="r">분</th><th class="r">sRPE</th><th class="r">계획 sRPE</th><th class="r">다이빙</th><th class="r">점프</th><th class="r">단조로움</th></tr>${W.slice().reverse().slice(0, 12).map((w) => `<tr><td class="num">${fmtD(w.k)}</td><td class="r num">${w.n}</td><td class="r num">${w.min}</td><td class="r num"><b>${Math.round(w.srpe)}</b></td><td class="r num">${w.pSrpe == null ? "—" : Math.round(w.pSrpe)}</td><td class="r num">${w.dive}${w.diveP ? `<span class="sub"> / ${w.diveP}</span>` : ""}</td><td class="r num">${w.jump || "—"}</td><td class="r num">${w.mono == null ? "—" : w.mono.toFixed(2)}</td></tr>`).join("")}</table></div>
        <h4 class="dh">기록 ${rws.length} <small>일지 · 경기에서 자동</small></h4><div class="panel jlist">${rws.slice().reverse().slice(0, 30).map((r) => `<div class="jrow gk-lrow" ${r.kind === "훈련" ? `data-log="${r.src}"` : ""}><b class="num">${fmtD(r.date)}</b><span class="tchip" style="--c:${r.kind === "경기" ? "#ff9f43" : "#4fc3f7"}">${r.kind}</span><span>${esc(r.ref)} ${esc(r.title)}</span><span class="num">${r.min}분 · RPE ${r.rpe ?? "—"} · <b>${r.srpe == null ? "—" : r.srpe}</b> AU</span><span class="num sub">다이빙 ${r.dive ?? "—"}${r.diveP ? ` / 계획 ${r.diveP}` : ""}${r.jump != null ? ` · 점프 ${r.jump}` : ""}</span></div>`).join("")}</div>`
        : `<div class="empty"><b>부하 기록이 없어요</b><span>일지에서 이 선수를 참여로 고르고 RPE · 다이빙을 적으면 여기 쌓여요</span></div>`;
      left += `<h4 class="dh">이번 달 기술 훈련 시간 <small>일지 훈련의 기술 태그 · 분</small></h4>${tagRows.length && TG ? `<div class="panel"><div class="pb skbars">${tagRows.slice(0, 12).map(([t, n]) => `<div class="skb"><span>${esc(TG.name(t))}</span><div class="bar"><i style="width:${(n / tmax) * 100}%;background:${TG.colorOf(t)}"></i></div><b class="num">${n}분</b></div>`).join("")}</div></div>` : `<div class="sub">일지의 훈련에 기술 태그를 달면 여기 모여요</div>`}`;
      right = `<div class="iform"><header><h3>부하 적는 법</h3></header><div class="db"><ol class="howto"><li>일지 › 끝나고 평가 · 참여에서 이 선수를 고르기</li><li>선수 옆 칸에 <b>RPE</b>(0~10, 세션 전체가 얼마나 힘들었나) · 다이빙 · 점프</li><li>훈련마다 세트 · 반복 · 다이빙/반복을 적으면 <b>계획</b>이 자동으로 잡혀요</li><li>경기는 경기 기록의 RPE · 다이빙 칸</li></ol><p class="sub">${esc(G ? G.LOAD_NOTE : "")}</p></div><footer><span class="sp"></span><a class="b pri" href="#log/new">${ic("plus")}일지 쓰기</a></footer></div>`;
    } else {
      const fsN = "";
      kpis = kp("참여한 훈련", logs.length, "번", logs[0] ? `최근 ${fmtD(logs[0].date)}` : "") + kp("이번 달", logs.filter((l) => l.date.startsWith(today().slice(0, 7))).length, "번") + kp("상담", minds.length, "번", minds[0] ? `최근 ${fmtD(minds[0].date)}` : "");
      left = `<h4 class="dh">참여한 훈련 ${logs.length} <small>코치 한 줄과 같이</small></h4>${logs.length ? `<div class="panel jlist">${logs.map((l) => jrow(l) + (l.notes && l.notes[id] ? `<div class="jnote">"${esc(l.notes[id])}"</div>` : "")).join("")}</div>` : `<div class="sub">없음</div>`}
        <h4 class="dh">상담 <small>나만 보기 · 리포트에 안 들어감</small></h4><div class="panel"><div class="pb">${minds.map((x) => `<div class="row" style="align-items:flex-start"><span><b>${esc(x.topic)}</b><br><span class="sub">${esc(x.sum)}</span></span><span class="sub">자신감 ${x.conf} · 긴장 ${x.tense} · 동기 ${x.motiv} · 피로 ${x.tired}</span><span class="num sub">${fmtD(x.date)}</span></div>`).join("") || `<div class="sub">없음</div>`}</div></div>
        <h4 class="dh">파일</h4><div class="drop" id="pdrop">분석 이미지 · PDF를 끌어다 놓거나 <label class="b sm" style="display:inline-flex">고르기<input type="file" multiple hidden id="pfIn" /></label></div><div class="files" id="pfiles"></div>`;
    }
    main().innerHTML = `<div class="secnav"><a href="#p/${id}" class="b ghost sm">${ic("back")}${esc(p.n)}</a>${PSEC.map(([k, n, c, i]) => `<a href="#p/${id}/${k}" class="${k === sec ? "on" : ""}" style="--k:${c}">${ic(i)}${n}</a>`).join("")}<span style="flex:1"></span><button class="b sm" id="pShare">${ic("export")}리포트 · 카톡</button></div>
      <div class="sechero" style="--k:${col}"><div class="t"><span class="pc-ic">${ic(icn)}</span><div><small>${esc(p.n)} · ${esc(p.team || "")}</small><h1>${name}</h1></div></div><div class="kpis">${kpis}</div></div>
      <div class="secgrid"><div class="secl">${left}</div><aside class="secr" id="secR">${right}</aside></div>`;
    pBind(X);
    const R = $("#secR");
    if (sec === "eval") inlineForm(R, () => evalForm(p, null));
    if (sec === "match") inlineForm(R, () => matchForm(null, id));
    if (sec === "body") inlineForm(R, () => recordForm(p, "weight"));
    if (sec === "more") inlineForm(R, () => mindForm(p));
    const lg = $("#lbGo"); if (lg) lg.onclick = () => { location.hash = `#lab/${$("#lbD").value || today()}/${id}`; };
    const vg = $("#vnGo"); if (vg) vg.onclick = () => { const mid = $("#vnM").value, m = D.matches.find((x) => x.id === mid); VN = { id: uid(), pid: id, date: m ? m.date : today(), kind: m ? "경기" : "훈련", title: m ? `vs ${m.opp}` : "", matchId: mid, scenes: [], sum: "" }; location.hash = "#video/" + VN.id; };
    $$(".secl [data-ev]").forEach((c) => c.onclick = () => evalForm(p, D.evals.find((e) => e.id === c.dataset.ev)));
    $$(".secl [data-mt]").forEach((tr) => tr.onclick = (e) => { if (e.target.closest("[data-fbm]")) return; matchForm(D.matches.find((m) => m.id === tr.dataset.mt)); }); bindFb($(".secl"));
    $$(".secl [data-met]").forEach((tr) => tr.onclick = () => { metricDetail(id, tr.dataset.met); $("#mdet").scrollIntoView({ behavior: "smooth", block: "nearest" }); });
    $$(".secl [data-log]").forEach((r) => r.onclick = () => { location.hash = "#log/edit/" + r.dataset.log; });
    $$(".secl [data-vn]").forEach((c) => c.onclick = () => { location.hash = "#video/" + c.dataset.vn; });
    if ($("#rad")) radar($("#rad"), re[0] && re[0].ratings, pv && pv.ratings);
    if ($("#evTrend")) chart($("#evTrend"), re.slice().reverse().map((e) => ({ date: e.date, v: +avgR(e.ratings).toFixed(2) })), { u: "" });
    if ($("#rtChart")) chart($("#rtChart"), rows.slice().reverse().map(({ m, g }) => ({ date: m.date, v: +g.rating || 0 })), { u: "" });
    sparksIn($(".secl"), id);
    const first = (sec === "lab" ? labMets : sec === "body" ? bodyMets : [])[0]; if (first && $("#mdet")) metricDetail(id, first.m.k);
    if (sec === "more") { bindDrop($("#pdrop"), (list) => addFiles(list, { pid: id }).then(() => pRefresh(id))); $("#pfIn").onchange = (e) => addFiles([...e.target.files], { pid: id }).then(() => pRefresh(id)); myFiles().then((fs) => { const mine = fs.filter((f) => f.pid === id), h = $("#pfiles"); if (!h) return; h.innerHTML = mine.map(fcard).join("") || `<div class="sub">파일이 없어요</div>`; bindFiles(h, mine, () => pRefresh(id)); }); }
  }
  // 카드 안의 작은 레이더 (글자 없이)
  function radarMini(c, cur, prev) {
    const d = devicePixelRatio || 1, r = c.getBoundingClientRect(); if (!r.width) return; c.width = r.width * d; c.height = r.height * d; const x = c.getContext("2d"); x.scale(d, d);
    const cx = r.width / 2, cy = r.height / 2, R = Math.min(r.width, r.height) / 2 - 6, n = SKILLS.length, pt = (i, v) => [cx + Math.cos(-Math.PI / 2 + i * 2 * Math.PI / n) * R * v / 10, cy + Math.sin(-Math.PI / 2 + i * 2 * Math.PI / n) * R * v / 10];
    x.strokeStyle = "#22272e"; [5, 10].forEach((k) => { x.beginPath(); SKILLS.forEach((_, i) => { const [a, b] = pt(i, k); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.stroke(); });
    const poly = (rt, st, fl, ds) => { if (!rt) return; x.beginPath(); SKILLS.forEach(([k], i) => { const [a, b] = pt(i, +rt[k] || 0); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); if (fl) { x.fillStyle = fl; x.fill(); } x.setLineDash(ds || []); x.strokeStyle = st; x.lineWidth = 1.6; x.stroke(); x.setLineDash([]); };
    poly(prev, "#7d8691", null, [3, 3]); poly(cur, "#ffd23f", "rgba(255,210,63,.2)");
  }

  /* ---------- 오늘: 들어오면 제일 먼저 ---------- */
  V.home = () => {
    const t = today(), wk = ymd(new Date(Date.now() + 6 * 864e5)), ym = t.slice(0, 7);
    const evs = D.events.filter((e) => e.date >= t && e.date <= wk).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    const todo = [];
    D.players.forEach((p) => {
      analyzeP(p.id).filter((a) => a.lv === "bad").slice(0, 2).forEach((a) => todo.push({ c: "var(--rd)", t: `${p.n} · ${a.t}`, d: a.d, go: () => { location.hash = "#p/" + p.id; } }));
      gkRows(p.id).filter((r) => !hasFb(matchEvalOf(p.id, r.m.id)) && r.m.date >= ymd(new Date(Date.now() - 45 * 864e5))).slice(0, 1).forEach((r) => todo.push({ c: "var(--or)", t: `${p.n} · 경기 피드백`, d: `${fmtD(r.m.date)} vs ${r.m.opp}`, go: () => evalForm(p, null, { kind: "match", matchId: r.m.id }) }));
      if (+t.slice(8) >= 20 && !hasFb(monthEvalOf(p.id, ym))) todo.push({ c: "var(--acc)", t: `${p.n} · ${+ym.slice(5)}월 월간 피드백`, d: "이번 달 아직 안 씀", go: () => evalForm(p, monthEvalOf(p.id, ym) || null, { kind: "month", ym }) });
    });
    main().innerHTML = hd("Today", `${+t.slice(5, 7)}월 ${+t.slice(8)}일 ${wdOf(t)}요일`, `${esc(me.name)} · 오늘 할 일과 이번 주 일정`) + `
      <div class="quick">${[["#log/new", "plus", "일지 쓰기"], ["#log/drills", "log", "훈련 만들기"], ["#lab", "lab", "측정"], ["#video/new", "video", "영상 분석"], ["#cal", "cal", "일정 추가"]].map(([h, i, n]) => `<a class="qk" href="${h}">${ic(i)}<b>${n}</b></a>`).join("")}<button class="qk" id="qMatch">${ic("plus")}<b>경기 기록</b></button></div>
      <div class="grid g2" style="margin-top:14px">
        <div class="panel"><div class="ph"><h3>할 일 <small>${todo.length}</small></h3></div><div class="pb todo">${todo.slice(0, 10).map((x, i) => `<button class="td" data-td="${i}" style="--c:${x.c}"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></button>`).join("") || `<div class="sub">밀린 일이 없어요</div>`}</div></div>
        <div class="panel"><div class="ph"><h3>이번 주 일정 <small>${evs.length}</small></h3><a href="#cal">달력 →</a></div><div class="pb todo">${evs.map((e) => `<button class="td" data-hev="${e.id}" style="--c:${ET(e.type)[2]}"><b>${e.date === t ? "오늘" : fmtD(e.date) + " " + wdOf(e.date)} ${e.time || ""} · ${esc(e.title)}</b><span>${e.ctx ? `<i class="cx" style="background:${ctxColor(e.ctx)}"></i>${esc(e.ctx)}` : ""}${e.place ? " · " + esc(e.place) : ""}${(e.pids || []).length ? " · " + e.pids.map((x) => (PL(x) || {}).n).filter(Boolean).join(", ") : ""}</span></button>`).join("") || `<div class="sub">이번 주 일정이 없어요</div>`}</div></div></div>
      <h2 class="sech">My Players <b>내 선수 ${D.players.length}</b></h2>
      <div class="hplayers">${D.players.map((p) => { const n = analyzeP(p.id).filter((a) => a.lv === "bad" || a.lv === "warn").length; return `<a class="hp" href="#p/${p.id}">${avaHtml(p)}<span><b>${esc(p.n)}</b><small>${esc(p.team || "")}</small></span>${n ? `<em>${n}</em>` : ""}</a>`; }).join("")}<a class="hp add" href="#players">${ic("plus")}<span><b>선수 명단</b><small>선수 추가 · 정보</small></span></a></div>`;
    $$("[data-td]").forEach((b) => b.onclick = () => todo[+b.dataset.td].go());
    $$("[data-hev]").forEach((b) => b.onclick = () => { const e = D.events.find((x) => x.id === b.dataset.hev); if (e) eventForm(e.date, e); });
    $("#qMatch").onclick = () => matchForm(null);
  };
  const proomTabs = (cur) => `<div class="tabs proom">${[["players", "선수 명단", D.players.length], ["records", "한꺼번에 기록 · 체크 · 경기 · 평가 · 테스트"]].map(([k, l, n]) => `<a href="#${k}" class="${k === cur ? "on" : ""}">${l}${n ? `<em>${n}</em>` : ""}</a>`).join("")}</div>`;
  function mcard(pid, k) {
    const m = MT(k), rs = recsOf(pid, k), last = rs[rs.length - 1], prev = rs[rs.length - 2];
    const vals = rs.map((r) => +r.v), best = m.b === -1 ? Math.min(...vals) : Math.max(...vals);
    const dlt = last && prev ? +last.v - +prev.v : null, good = dlt == null || m.b === 0 ? "" : (dlt * m.b > 0 ? "up" : dlt * m.b < 0 ? "dn" : "");
    return `<button class="mcard" data-k="${k}"><small><span>${esc(m.n)}</span><span>${esc(m.cat)}</span></small><b>${fmtV(last && last.v)}<u>${esc(m.u)}</u></b><i class="${good}">${dlt == null ? (last ? fmtD(last.date) : "") : (dlt > 0 ? "+" : "") + fmtV(dlt) + " · 지난번"}</i>${m.b ? ` <i>· 최고 ${fmtV(best)}</i>` : ""}<canvas class="spark" data-sp="${k}"></canvas></button>`;
  }
  function sparksIn(root, pid) { $$("canvas[data-sp]", root).forEach((c) => spark(c, recsOf(pid, c.dataset.sp).map((r) => +r.v))); }
  function spark(c, v) {
    const d = devicePixelRatio || 1, r = c.getBoundingClientRect(); if (!r.width) return; c.width = r.width * d; c.height = r.height * d; const x = c.getContext("2d"); x.scale(d, d);
    const W = r.width, H = r.height; if (v.length < 2) return;
    const mn = Math.min(...v), mx = Math.max(...v), X = (i) => 2 + i / (v.length - 1) * (W - 4), Y = (a) => H - 3 - (a - mn) / ((mx - mn) || 1) * (H - 8);
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,210,63,.25)"); g.addColorStop(1, "rgba(255,210,63,0)");
    x.beginPath(); v.forEach((a, i) => (i ? x.lineTo(X(i), Y(a)) : x.moveTo(X(i), Y(a)))); x.lineTo(X(v.length - 1), H); x.lineTo(X(0), H); x.closePath(); x.fillStyle = g; x.fill();
    x.beginPath(); v.forEach((a, i) => (i ? x.lineTo(X(i), Y(a)) : x.moveTo(X(i), Y(a)))); x.strokeStyle = "#ffd23f"; x.lineWidth = 1.6; x.stroke();
    x.fillStyle = "#fff"; x.beginPath(); x.arc(X(v.length - 1), Y(v[v.length - 1]), 2.6, 0, 7); x.fill();
  }
  // 측정 연구 예시 · 내 최고 대비 · 측정 오차보다 큰 변화 (12/29 · js/gkcore.js)
  function gkRefHtml(k, rs, m) {
    const G = window.GK; if (!G) return ""; const R = G.REFS[k], vals = rs.map((r) => +r.v).filter((v) => !isNaN(v));
    if (!R && !vals.length) return "";
    const low = m.b === -1, best = vals.length ? (low ? Math.min(...vals) : Math.max(...vals)) : null, last = vals[vals.length - 1], first = vals[0];
    const ofBest = best && last ? Math.round((low ? best / last : last / best) * 1000) / 10 : null, ch = vals.length > 1 && first ? Math.round(((last - first) / first) * 1000) / 10 : null;
    const good = ch == null ? "" : (low ? ch < 0 : ch > 0) ? "up" : "down", sig = R && R.cv != null && ch != null ? Math.abs(ch) > R.cv : null;
    return `<div class="panel gk-ref"><div class="ph"><h3>비교 · 연구 예시</h3></div><div class="pb"><div class="gk-sum"><div><small>내 최고</small><b>${best == null ? "—" : fmtV(best)}<i>${esc(m.u)}</i></b></div><div><small>최근 = 최고의</small><b>${ofBest == null ? "—" : ofBest}<i>%</i></b></div><div class="${sig ? "gk-" + good : ""}"><small>처음 대비</small><b>${ch == null ? "—" : (ch > 0 ? "+" : "") + ch}<i>%</i></b><em>${sig === true ? "측정 오차보다 큼" : sig === false ? `측정 오차 안 (약 ${R.cv}%)` : "오차 기준 없음"}</em></div></div>
      ${R ? `<p class="sub"><b>방법:</b> ${esc(R.how)}</p><table class="gk-rt">${R.refs.map(([v, who]) => `<tr><td>${esc(v)}</td><td class="sub">${esc(who)}</td></tr>`).join("")}</table>` : `<p class="sub">공개 기준 없음 · 내 기록 변화로 봐요</p>`}<p class="sub">${esc(G.REF_NOTE)}</p></div></div>`;
  }
  function metricDetail(pid, k) {
    const host = $("#mdet"); if (!host) return; const m = MT(k), rs = recsOf(pid, k);
    host.innerHTML = `<div class="panel"><div class="ph"><h3>${esc(m.n)} <small>${esc(m.u)} · ${m.b === 1 ? "높을수록 좋음" : m.b === -1 ? "낮을수록 좋음" : ""}</small></h3></div><div class="pb"><canvas id="mchart" style="width:100%;height:200px;display:block"></canvas>
      <div class="tbl" style="margin-top:10px"><table><tr><th>날짜</th><th class="r">값</th><th>어디서 · 메모</th><th></th></tr>${rs.slice().reverse().map((r) => `<tr><td class="num">${r.date}</td><td class="r num">${fmtV(r.v)} ${esc(m.u)}</td><td class="sub">${esc(r.note || "")}</td><td class="r"><button class="b sm ghost" data-rdel="${r.id}">지우기</button></td></tr>`).join("")}</table></div></div></div>`;
    chart($("#mchart"), rs, m);
    host.insertAdjacentHTML("beforeend", gkRefHtml(k, rs, m));
    $$("[data-rdel]", host).forEach((b) => armDel(b, () => { D.records = D.records.filter((r) => r.id !== b.dataset.rdel); save(); pRefresh(pid); }, "지울까요?"));
  }
  function chart(c, rs, m) {
    const d = devicePixelRatio || 1, r = c.getBoundingClientRect(); c.width = r.width * d; c.height = r.height * d; const x = c.getContext("2d"); x.scale(d, d);
    const W = r.width, H = r.height, L = 46, R = 14, T = 14, B = 26, v = rs.map((q) => +q.v);
    if (v.length < 1) return;
    let mn = Math.min(...v), mx = Math.max(...v); if (mn === mx) { mn -= 1; mx += 1; } const pd = (mx - mn) * 0.15; mn -= pd; mx += pd;
    const X = (i) => L + (v.length === 1 ? (W - L - R) / 2 : i / (v.length - 1) * (W - L - R)), Y = (a) => H - B - (a - mn) / (mx - mn) * (H - T - B);
    x.font = "600 10.5px 'JetBrains Mono', monospace"; x.fillStyle = "#7d8691"; x.strokeStyle = "#1a1e23";
    for (let k = 0; k <= 4; k++) { const val = mn + (mx - mn) * k / 4, y = Y(val); x.beginPath(); x.moveTo(L, y); x.lineTo(W - R, y); x.stroke(); x.textAlign = "right"; x.fillText(fmtV(val), L - 8, y + 3); }
    x.textAlign = "center"; rs.forEach((q, i) => { if (rs.length <= 10 || i % Math.ceil(rs.length / 10) === 0) x.fillText(fmtD(q.date), X(i), H - 8); });
    const g = x.createLinearGradient(0, T, 0, H - B); g.addColorStop(0, "rgba(255,210,63,.22)"); g.addColorStop(1, "rgba(255,210,63,0)");
    x.beginPath(); v.forEach((a, i) => (i ? x.lineTo(X(i), Y(a)) : x.moveTo(X(i), Y(a)))); x.lineTo(X(v.length - 1), H - B); x.lineTo(X(0), H - B); x.closePath(); x.fillStyle = g; x.fill();
    x.beginPath(); v.forEach((a, i) => (i ? x.lineTo(X(i), Y(a)) : x.moveTo(X(i), Y(a)))); x.strokeStyle = "#ffd23f"; x.lineWidth = 2; x.stroke();
    v.forEach((a, i) => { x.beginPath(); x.arc(X(i), Y(a), 3.5, 0, 7); x.fillStyle = "#08090b"; x.fill(); x.strokeStyle = "#ffd23f"; x.lineWidth = 2; x.stroke(); });
    x.fillStyle = "#fff"; x.textAlign = "left"; x.font = "700 12px 'JetBrains Mono', monospace"; x.fillText(fmtV(v[v.length - 1]) + " " + m.u, Math.min(X(v.length - 1) + 8, W - 70), Y(v[v.length - 1]) - 8);
  }
  function recordForm(p, preset) {
    let cat = (preset && MT(preset).cat) || "체력";
    const cats = [...new Set(D.metrics.filter((m) => m.cat !== "측정" && m.cat !== "경기").map((m) => m.cat))];
    formBox(`신체 기록 · ${esc(p.n)}`, `<label class="fld"><span>날짜</span><input class="inp mono" type="date" id="rD" value="${today()}" /></label>
      <div class="seg" id="rCat">${cats.map((c) => `<button data-c="${c}" class="${c === cat ? "on" : ""}">${c}</button>`).join("")}</div>
      <div id="rFields" class="form2"></div>
      <label class="fld"><span>메모</span><input class="inp" id="rN" placeholder="예) 비 옴 · 인조잔디 · 2번째 시도" /></label>
      <details><summary class="sub" style="cursor:pointer">+ 새 기록 항목 만들기</summary><div class="form3" style="margin-top:10px"><input class="inp" id="nmN" placeholder="이름 (예: 펀칭 거리)" /><input class="inp" id="nmU" placeholder="단위 (m)" /><select class="inp" id="nmB"><option value="1">높을수록 좋음</option><option value="-1">낮을수록 좋음</option><option value="0">그냥</option></select></div><button class="b sm" id="nmOk" style="margin-top:8px">항목 추가</button></details>`,
      `<span class="sp"></span><button class="b ghost" data-close2>취소</button><button class="b pri" id="rOk">저장</button>`, (d, close) => {
        const vals = {};
        const drawF = () => { $("#rFields", d).innerHTML = D.metrics.filter((m) => m.cat === cat).map((m) => `<label class="fld"><span>${esc(m.n)} (${esc(m.u)})</span><input class="inp mono" type="number" step="any" data-m="${m.k}" value="${vals[m.k] ?? ""}" placeholder="${(lastRec(p.id, m.k) || {}).v ?? ""}" /></label>`).join(""); $$("[data-m]", d).forEach((i) => i.oninput = () => { vals[i.dataset.m] = i.value; }); };
        drawF();
        $$("#rCat button", d).forEach((b) => b.onclick = () => { cat = b.dataset.c; $$("#rCat button", d).forEach((x) => x.classList.toggle("on", x === b)); drawF(); });
        $("#nmOk", d).onclick = () => { const n = $("#nmN", d).value.trim(); if (!n) return; D.metrics.push({ k: "m" + uid(), n, u: $("#nmU", d).value.trim(), b: +$("#nmB", d).value, cat }); save(); drawF(); toast("항목을 만들었어요"); };
        $("[data-close2]", d).onclick = close;
        $("#rOk", d).onclick = () => {
          const date = $("#rD", d).value || today(), note = $("#rN", d).value.trim(); let n = 0;
          Object.entries(vals).forEach(([k, v]) => { if (v === "" || v == null) return; D.records.push({ id: uid(), pid: p.id, date, k, v: +v, note, src: "manual" }); n++; if (k === "weight") p.w = +v; if (k === "height") p.h = +v; });
          if (!n) return toast("값을 하나 이상 넣어 주세요");
          save(); close(); toast(`기록 ${n}개를 저장했어요`); pRefresh(p.id);
        };
      });
  }
  function mindForm(p, dt) {
    const rng = (k, l) => `<label class="fld"><span>${l}</span><div class="rng"><input type="range" min="1" max="5" value="3" data-k="${k}" /><b data-o="${k}">3</b></div></label>`;
    formBox(`상담 · ${esc(p.n)}`, `<p class="note">자세한 내용 대신 점수와 한 줄 요약만 (나만 보기 · 제출할 때 뺄 수 있음)</p>
      <div class="form2"><label class="fld"><span>날짜</span><input class="inp mono" type="date" id="mD" value="${dt || today()}" /></label><label class="fld"><span>주제</span><input class="inp" id="mT" placeholder="경기 전 긴장" /></label></div>
      <div class="form2">${rng("conf", "자신감")}${rng("tense", "긴장")}${rng("motiv", "동기")}${rng("tired", "피로")}</div>
      <label class="fld"><span>한 줄 요약 · 다음 조치</span><input class="inp" id="mS" /></label>`,
      `<span class="sp"></span><button class="b ghost" data-close2>취소</button><button class="b pri" id="mOk">저장</button>`, (d, close) => {
        $$("input[type=range]", d).forEach((r) => r.oninput = () => { $(`[data-o=${r.dataset.k}]`, d).textContent = r.value; });
        $("[data-close2]", d).onclick = close;
        $("#mOk", d).onclick = () => { const g = (k) => +$(`[data-k=${k}]`, d).value; D.minds.push({ id: uid(), pid: p.id, date: $("#mD", d).value || today(), topic: $("#mT", d).value.trim() || "상담", conf: g("conf"), tense: g("tense"), motiv: g("motiv"), tired: g("tired"), sum: $("#mS", d).value.trim() }); save(); close(); toast("상담을 저장했어요"); pRefresh(p.id); };
      });
  }

  /* =========================================================
     기록: 테스트 데이 (여러 선수를 표 한 장에) · 순위
     ========================================================= */
  /* =========================================================
     기록: 경기 · 평가(월간 한 표) · 테스트 데이(신체·체력 한 표) · 순위
     ========================================================= */
  let rdate = today(), rtab = "check", rsel = ["weight", "react", "push", "reach"], rteam = "", rym = today().slice(0, 7);
  V.records = (arg) => {
    if (arg && ["check", "match", "eval", "test"].includes(arg)) rtab = arg;
    main().innerHTML = hd("Records", "한꺼번에 기록", "경기 기록 · 선수 평가 · 테스트 날 기록을 한곳에 · 선수마다 추이는 선수 화면에서",
      rtab === "match" || rtab === "check" ? `<button class="b pri" id="rAdd">${ic("plus")}경기 기록</button>` : rtab === "eval" ? `<button class="b pri" id="rAdd">이 표 저장</button>` : `<button class="b pri" id="rAdd">이 표 저장</button>`) + `
      <div class="tabs" id="rtabs">${[["check", "선수별 체크"], ["match", "경기", D.matches.length], ["eval", "평가", D.evals.length], ["test", "테스트 데이"]].map(([k, l, n]) => `<button data-k="${k}" class="${k === rtab ? "on" : ""}">${l}${n ? `<em>${n}</em>` : ""}</button>`).join("")}</div><div id="rbody"></div>`;
    $$("#rtabs button").forEach((b) => b.onclick = () => { rtab = b.dataset.k; history.replaceState(null, "", "#records/" + rtab); V.records(); });
    if (rtab === "check") return recCheck();
    if (rtab === "match") return recMatches();
    if (rtab === "eval") return recEvals();
    recTest();
  };
  // 선수별 체크: 이 달에 선수마다 무엇이 기록됐고 무엇이 빠졌는지 한 표에 · 빠진 칸은 눌러서 바로 쓰기
  function recCheck() {
    $("#rAdd").onclick = () => matchForm(null);
    const ps = D.players.filter((p) => !rteam || p.team === rteam), ym = rym, inM = (d) => (d || "").startsWith(ym);
    const st = ps.map((p) => {
      const me = monthEvalOf(p.id, ym), mr = gkRows(p.id).filter((r) => inM(r.m.date)), miss = mr.filter((r) => !hasFb(matchEvalOf(p.id, r.m.id)));
      const body = D.records.filter((r) => r.pid === p.id && BODY_CATS(MT(r.k)) && r.src !== "profile").sort((a, b) => b.date.localeCompare(a.date));
      const labs = (D.labReps || []).filter((r) => r.pid === p.id).sort((a, b) => (b.date || "").localeCompare(a.date || "")), labM = labs.filter((r) => inM(r.date));
      const logs = D.logs.filter((l) => inM(l.date) && (l.attend || []).includes(p.id));
      const all = [me && me.date, mr[0] && mr[0].m.date, body[0] && body[0].date, labs[0] && labs[0].date, logs[0] && logs[0].date].filter(Boolean).sort().pop();
      return { p, me, mr, miss, body, labs, labM, logs, all };
    });
    const done = (ok, t) => `<span class="st ${ok ? "ok" : "no"}">${t}</span>`;
    const nMe = st.filter((x) => hasFb(x.me)).length, nM = st.reduce((a, x) => a + x.mr.length, 0), nMiss = st.reduce((a, x) => a + x.miss.length, 0);
    $("#rbody").innerHTML = `<div class="panel" style="margin-bottom:14px"><div class="pb"><div class="form3"><label class="fld"><span>달</span><input class="inp mono" type="month" id="cYm" value="${ym}" /></label><label class="fld"><span>소속</span><select class="inp" id="cTm"><option value="">전체</option>${teams().map((t) => `<option ${t === rteam ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label><div class="fld"><span>안내</span><span class="sub" style="text-transform:none;letter-spacing:0">빨간 칸 = 아직 안 쓴 것 · 누르면 바로 써요</span></div></div></div></div>
      <div class="kpis" style="margin-bottom:14px"><div class="kpi"><small>월간 피드백</small><b>${nMe}<u>/${ps.length}</u></b><i>${ym.replace("-", ".")} 완료</i></div><div class="kpi"><small>경기 피드백</small><b>${nM - nMiss}<u>/${nM}</u></b><i>남은 것 ${nMiss}</i></div><div class="kpi"><small>이 달 측정</small><b>${st.reduce((a, x) => a + x.labM.length, 0)}</b><i>영상 측정 횟수</i></div><div class="kpi"><small>이 달 훈련</small><b>${st.reduce((a, x) => a + x.logs.length, 0)}</b><i>일지 참여 합계</i></div></div>
      <div class="panel tbl chk"><table><tr><th>선수</th><th>월간 평가 · 피드백</th><th>경기 피드백</th><th>신체 · 체력</th><th>특별 기록 (측정)</th><th class="r">이 달 훈련</th><th>마지막 기록</th></tr>
        ${st.map((x) => { const p = x.p, r0 = gkRows(p.id)[0], b0 = x.body[0], l0 = x.labs[0]; return `<tr>
          <td><a class="cell-p" href="#p/${p.id}">${avaHtml(p)}<span><b>${esc(p.n)}</b><br><span class="sub">${esc(p.team || "")}</span></span></a></td>
          <td><button class="cbtn" data-cme="${p.id}">${x.me && avgR(x.me.ratings) ? `<b class="num">${avgR(x.me.ratings).toFixed(1)}</b> ` : ""}${done(hasFb(x.me), hasFb(x.me) ? "작성" : x.me ? "점수만" : "안 씀")}</button></td>
          <td>${x.mr.length ? `<button class="cbtn" data-cmm="${p.id}">${done(!x.miss.length, `${x.mr.length - x.miss.length}/${x.mr.length}`)}<span class="sub">${x.miss.length ? "남음 · vs " + esc(x.miss[0].m.opp) : "평점 " + (x.mr[0].g.rating || "—")}</span></button>` : `<span class="sub">이 달 경기 없음${r0 ? `<br>최근 ${fmtD(r0.m.date)} · 평점 ${r0.g.rating || "—"}` : ""}</span>`}</td>
          <td><button class="cbtn" data-cbd="${p.id}">${b0 ? `<span><span class="num">${fmtD(b0.date)}</span><br><span class="sub">${esc(MT(b0.k).n)} ${fmtV(b0.v)}${esc(MT(b0.k).u)}</span></span>` : done(false, "기록 없음")}</button></td>
          <td style="min-width:170px">${l0 ? `<a class="cbtn" href="#p/${p.id}" data-cspec="${p.id}">${done(x.labM.length > 0, `이 달 ${x.labM.length}회`)}<span class="sub" style="white-space:normal">${fmtD(l0.date)}${l0.place ? "<br>" + esc(l0.place) : ""}</span></a>` : `<a class="cbtn" href="#lab">${done(false, "측정 없음")}</a>`}</td>
          <td class="r num">${x.logs.length || "—"}</td>
          <td class="num sub">${x.all ? fmtD(x.all) : "—"}</td></tr>`; }).join("") || `<tr><td class="sub">선수가 없어요</td></tr>`}</table></div>`;
    $("#cYm").onchange = (e) => { rym = e.target.value || rym; recCheck(); };
    $("#cTm").onchange = (e) => { rteam = e.target.value; recCheck(); };
    $$("[data-cme]").forEach((b) => b.onclick = () => { const p = PL(b.dataset.cme); evalForm(p, monthEvalOf(p.id, ym) || null, { kind: "month", ym }); });
    $$("[data-cmm]").forEach((b) => b.onclick = () => { const x = st.find((y) => y.p.id === b.dataset.cmm), r = x.miss[0] || x.mr[0]; evalForm(x.p, matchEvalOf(x.p.id, r.m.id) || null, { kind: "match", matchId: r.m.id }); });
    $$("[data-cbd]").forEach((b) => b.onclick = () => recordForm(PL(b.dataset.cbd)));
    $$("[data-cspec]").forEach((a) => a.onclick = () => { ptab = "spec"; });
  }
  function recMatches() {
    $("#rAdd").onclick = () => matchForm(null);
    const list = D.matches.slice().sort((a, b) => b.date.localeCompare(a.date));
    const w = list.filter((m) => +m.gf > +m.ga).length, l = list.filter((m) => +m.gf < +m.ga).length, ga = list.reduce((a, m) => a + (+m.ga || 0), 0);
    $("#rbody").innerHTML = `<div class="kpis" style="margin-bottom:14px"><div class="kpi"><small>Matches</small><b>${list.length}</b><i>${w}승 ${list.length - w - l}무 ${l}패</i></div><div class="kpi"><small>Goals Against</small><b>${ga}</b><i>경기당 ${list.length ? (ga / list.length).toFixed(2) : "—"}</i></div><div class="kpi"><small>Clean Sheets</small><b>${list.filter((m) => +m.ga === 0).length}</b></div></div>
      ${list.length ? `<div class="panel tbl"><table><tr><th>날짜</th><th>대회</th><th>상대</th><th>결과</th><th>골키퍼 · 평점</th><th class="r">세이브</th><th>메모</th></tr>${list.map((m) => { const [rs, rc] = resOf(m); return `<tr class="click" data-mt="${m.id}"><td class="num">${m.date}</td><td>${esc(m.comp || "")}</td><td><b>${esc(m.opp)}</b> <span class="sub">${esc(m.venue || "")} · ${esc(m.team || "")}</span></td><td><b style="color:${rc}">${rs}</b> <span class="num">${m.gf}:${m.ga}</span></td><td><div style="display:flex;gap:10px;flex-wrap:wrap">${(m.gks || []).map((g) => { const p = PL(g.pid); return `<span class="cell-p">${avaHtml(p)}<span>${esc(p ? p.n : "")} <b class="num">${g.rating || "—"}</b></span></span>`; }).join("")}</div></td><td class="r num">${(m.gks || []).reduce((a, g) => a + (+g.saves || 0), 0)}</td><td class="sub" style="white-space:normal;min-width:180px">${esc(m.memo || "")}</td></tr>`; }).join("")}</table></div>`
        : `<div class="empty"><b>경기 기록이 없어요</b><span>경기마다 상대 · 스코어 · 뛴 골키퍼의 출전 · 실점 · 세이브 · 평점 · 한 줄 평가</span></div>`}`;
    $$("[data-mt]").forEach((tr) => tr.onclick = () => matchForm(D.matches.find((m) => m.id === tr.dataset.mt)));
  }
  // 월간 평가: 선수 전원을 한 표에 (이 글이 한달 계획 엑셀 양식 맨 아래 칸에 그대로)
  function recEvals() {
    const ps = D.players.filter((p) => !rteam || p.team === rteam);
    $("#rbody").innerHTML = `<div class="panel" style="margin-bottom:14px"><div class="pb"><div class="form3"><label class="fld"><span>달</span><input class="inp mono" type="month" id="eYm" value="${rym}" /></label><label class="fld"><span>소속</span><select class="inp" id="eTm"><option value="">전체</option>${teams().map((t) => `<option ${t === rteam ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label><div class="fld"><span>안내</span><span class="sub" style="text-transform:none;letter-spacing:0">점수 1–10 · 빈칸은 안 매김 · 평가 글은 한달 계획에도 들어가요</span></div></div></div></div>
      <div class="panel tbl sheet"><table><tr><th>선수</th>${SKILLS.map(([, n]) => `<th class="r">${n}</th>`).join("")}<th class="r">평균</th><th>피드백 (잘한 점 · 고칠 점 · 다음 달 목표)</th></tr>
        ${ps.map((p) => { const e = monthEvalOf(p.id, rym) || { ratings: {} }; return `<tr data-row="${p.id}"><td><div class="cell-p">${avaHtml(p)}<b>${esc(p.n)}</b></div></td>${SKILLS.map(([k]) => `<td class="r"><input type="number" min="1" max="10" step="1" data-p="${p.id}" data-k="${k}" value="${e.ratings[k] ?? ""}" style="min-width:56px" /></td>`).join("")}<td class="r"><b class="disp" data-avg="${p.id}" style="font-size:20px">${avgR(e.ratings) ? avgR(e.ratings).toFixed(1) : "—"}</b></td><td><button class="cbtn wide" data-mfb="${p.id}">${hasFb(e) ? `<span class="st ok">작성</span><span class="sub ell">${esc((e.fb && (e.fb.good || e.fb.fix || e.fb.next)) || e.text || "")}</span>` : `<span class="st no">피드백 쓰기</span>`}</button></td></tr>`; }).join("") || `<tr><td class="sub">선수가 없어요</td></tr>`}</table></div>
      <h2 class="sech">History <b>지난 평가 모아 보기</b></h2>
      <div class="panel tbl"><table><tr><th>선수</th><th>종류</th><th>날짜</th><th class="r">평균</th><th>글</th></tr>${D.evals.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 40).map((e) => { const p = PL(e.pid); return `<tr class="click" data-ev="${e.id}"><td><div class="cell-p">${avaHtml(p)}<b>${esc(p ? p.n : "")}</b></div></td><td><span class="pill"><i style="--c:${EKIND[e.kind][1]}"></i>${EKIND[e.kind][0]}</span></td><td class="num">${e.kind === "month" ? e.ym : e.date}</td><td class="r num">${avgR(e.ratings) ? avgR(e.ratings).toFixed(1) : "—"}</td><td class="sub" style="white-space:normal">${esc(e.text || "")}</td></tr>`; }).join("") || `<tr><td class="sub">없음</td></tr>`}</table></div>`;
    $("#eYm").onchange = (e) => { rym = e.target.value || rym; recEvals(); };
    $("#eTm").onchange = (e) => { rteam = e.target.value; recEvals(); };
    $$("[data-p][data-k]").forEach((i) => i.addEventListener("input", () => { const pid = i.dataset.p, r = Object.fromEntries($$(`[data-p="${pid}"][data-k]`).map((x) => [x.dataset.k, +x.value]).filter(([, v]) => v > 0)); const a = avgR(r); $(`[data-avg="${pid}"]`).textContent = a ? a.toFixed(1) : "—"; }));
    $$("[data-ev]").forEach((tr) => tr.onclick = () => { const e = D.evals.find((x) => x.id === tr.dataset.ev), p = PL(e.pid); if (p) evalForm(p, e); });
    const saveSheet = () => {
      let n = 0;
      $$("[data-row]").forEach((tr) => {
        const pid = tr.dataset.row, ratings = Object.fromEntries($$(`[data-p="${pid}"][data-k]`).map((x) => [x.dataset.k, Math.max(1, Math.min(10, +x.value))]).filter(([, v]) => v > 0 && $$(`[data-p="${pid}"][data-k]`).some((x) => x.value !== ""))), text = "";
        const clean = Object.fromEntries(Object.entries(ratings).filter(([k]) => $(`[data-p="${pid}"][data-k="${k}"]`).value !== ""));
        if (!Object.keys(clean).length && !text && !monthEvalOf(pid, rym)) return;
        setMonthEval(pid, rym, { ratings: clean }); n++;
      });
      return n;
    };
    $("#rAdd").onclick = () => { const n = saveSheet(); save(); toast(n ? `${rym} 평가 ${n}명을 저장했어요` : "넣은 평가가 없어요"); recEvals(); };
    $$("[data-mfb]").forEach((b) => b.onclick = () => { saveSheet(); save(); const p = PL(b.dataset.mfb); evalForm(p, monthEvalOf(p.id, rym) || null, { kind: "month", ym: rym }); });
  }
  function recTest() {
    // 테스트 데이 = 신체(키 · 몸무게 · 체지방)만 손으로 + 나머지는 모두 측정(영상)에서 나온 값
    const ps = D.players.filter((p) => !rteam || p.team === rteam), mets = D.metrics.filter((m) => m.cat === "신체" || m.cat === "측정");
    const tdate = () => ($("#rsD") && $("#rsD").value) || rdate;
    const labCell = (p, k) => { const m = MT(k), day = D.records.filter((r) => r.pid === p.id && r.k === k && r.date === tdate()); if (day.length) { const v = day.map((r) => +r.v).sort((a, b) => (m.b === -1 ? a - b : b - a))[0]; return `<b class="num">${fmtV(v)}</b>`; } const l = lastRec(p.id, k); return l ? `<span class="sub">최근 ${fmtV(l.v)} · ${fmtD(l.date)}</span>` : `<span class="sub">—</span>`; };
    rsel = rsel.filter((k) => mets.some((m) => m.k === k));
    $("#rbody").innerHTML = `<div class="panel" style="margin-bottom:14px"><div class="pb" style="display:grid;gap:12px">
        <div class="form3"><label class="fld"><span>날짜</span><input class="inp mono" type="date" id="rsD" value="${rdate}" /></label><label class="fld"><span>소속</span><select class="inp" id="rsT"><option value="">전체</option>${teams().map((t) => `<option ${t === rteam ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label><label class="fld"><span>메모</span><input class="inp" id="rsN" placeholder="예) 동계 1차 테스트" /></label></div>
        <div class="fld"><span>항목 고르기 · 신체는 직접 입력 · 나머지는 측정(영상)에서 자동 <a href="#lab" style="color:var(--acc);text-transform:none">측정하기 →</a></span><div class="chips" id="rsM">${mets.map((m) => `<button data-k="${m.k}" class="${rsel.includes(m.k) ? "on" : ""}">${esc(m.n)}<span class="sub">${esc(m.u)}</span></button>`).join("")}</div></div></div></div>
      <div class="panel tbl sheet"><table><tr><th>선수</th>${rsel.map((k) => `<th class="r">${esc(MT(k).n)} <span style="color:var(--mu2)">${esc(MT(k).u)}</span>${MT(k).cat === "측정" ? `<br><span class="st ok" style="font-size:10px;padding:1px 6px">측정</span>` : ""}</th>`).join("")}</tr>
        ${ps.map((p) => `<tr><td><div class="cell-p">${avaHtml(p)}<b>${esc(p.n)}</b></div></td>${rsel.map((k) => MT(k).cat === "측정" ? `<td class="r">${labCell(p, k)}</td>` : `<td class="r"><input type="number" step="any" data-p="${p.id}" data-k="${k}" placeholder="${(lastRec(p.id, k) || {}).v ?? ""}" /></td>`).join("")}</tr>`).join("") || `<tr><td class="sub">선수가 없어요</td></tr>`}</table></div>
      <h2 class="sech">Leaderboard <b>순위 · 최근 값</b></h2>
      <div class="grid g3">${rsel.map((k) => { const m = MT(k), rows = ps.map((p) => ({ p, r: lastRec(p.id, k) })).filter((x) => x.r).sort((a, b) => (m.b === -1 ? a.r.v - b.r.v : b.r.v - a.r.v)); return `<div class="panel"><div class="ph"><h3>${esc(m.n)} <small>${esc(m.u)}</small></h3></div><div class="pb">${rows.map((x, i) => `<div class="row"><span class="cell-p"><b class="num" style="width:18px;color:${i === 0 ? "var(--acc)" : "var(--mu)"}">${i + 1}</b>${avaHtml(x.p)}${esc(x.p.n)}</span><b class="num">${fmtV(x.r.v)}</b></div>`).join("") || `<div class="sub">기록 없음</div>`}</div></div>`; }).join("")}</div>`;
    $$("#rsM button").forEach((b) => b.onclick = () => { const k = b.dataset.k; rsel = rsel.includes(k) ? rsel.filter((x) => x !== k) : [...rsel, k]; recTest(); });
    $("#rsT").onchange = (e) => { rteam = e.target.value; recTest(); };
    $("#rsD").onchange = (e) => { rdate = e.target.value || today(); recTest(); };
    $$(".sheet input").forEach((i) => i.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); const all = $$(".sheet input"), n = all.indexOf(i); (all.slice(n + 1).find((x) => x.dataset.k === i.dataset.k) || all[n + 1] || i).focus(); } }));
    $("#rAdd").onclick = () => {
      const date = $("#rsD").value || today(), note = $("#rsN").value.trim(); let n = 0;
      $$(".sheet input").forEach((i) => { if (i.value === "") return; const p = PL(i.dataset.p); D.records.push({ id: uid(), pid: i.dataset.p, date, k: i.dataset.k, v: +i.value, note, src: "manual" }); if (i.dataset.k === "weight" && p) p.w = +i.value; if (i.dataset.k === "height" && p) p.h = +i.value; n++; });
      if (!n) return toast("신체 값을 넣어 주세요 · 측정 값은 측정에서 저장돼요"); save(); toast(`기록 ${n}개를 저장했어요`); recTest();
    };
  }

  /* =========================================================
     일지: 목록 · 빠른 일지 · 양식 일지(작전판) · 한달 계획 · 자료실
     ========================================================= */
  let jtab = "list", jth = "", L = null, dsel = 0;
  const jrow = (l) => `<div class="jr" data-log="${l.id}" style="--c:${TH(l.theme).c}"><span class="bar"></span><div class="d">${fmtD(l.date)}<small>${wdOf(l.date)}요일</small></div><div class="no">${esc(l.no)}</div>
    <div class="t"><b>${esc(l.ko || l.en || "(제목 없음)")}</b><span>${tchip(l.theme)} ${esc(l.team || "")}${l.memo ? " · " + esc(l.memo) : ""}</span></div>
    <div class="meta"><span class="pics">${(l.attend || []).slice(0, 5).map((id) => avaHtml(PL(id))).join("")}</span><span>강도 <b>${l.inten}</b></span><span>수용 <b>${l.recep}</b></span><span><b>${l.total}</b>분</span>${(l.drills || []).some((d) => d.state) ? `<span class="pill"><i style="--c:var(--acc)"></i>작전판</span>` : ""}</div></div>`;
  V.log = (arg) => {
    if (arg === "new" || (arg && arg.startsWith("new?"))) { const dt = (arg.split("date=")[1] || "").slice(0, 10), qth = (arg.match(/th=([GSA])/) || [])[1], qpg = +((arg.match(/pg=(\d+)/) || [])[1] || 0); L = newSession(); if (dt) L.date = dt;
      if (qth) { L.theme = qth; L.no = nextNo(qth); const pn = (D.programs[qth] || [])[qpg - 1]; if (pn) { L.ko = pn; L.no = `#${qth}-${pad2(qpg)}`; } } dsel = 0; history.replaceState(null, "", "#log/edit/" + L.id); return logEdit(); }
    if (arg && arg.startsWith("edit/")) { const id = arg.slice(5), l = D.logs.find((x) => x.id === id); if (l) { if (!L || L.id !== id) { L = JSON.parse(JSON.stringify(l)); dsel = 0; } } else if (!L || L.id !== id) { if (D.draft && D.draft.id === id) L = D.draft; else { location.hash = "#log"; return; } } return logEdit(); }
    if (arg && arg.startsWith("drill/")) return drillEdit(arg.slice(6));
    if (arg === "month") { location.replace("#cal/plan"); return; }
    if (arg === "files") jtab = "files"; else if (arg === "drills") jtab = "drills"; else if (!arg) jtab = jtab === "files" || jtab === "drills" ? jtab : "list";
    main().innerHTML = hd("Training Note", "나의 훈련노트", "① 작전판으로 훈련 만들기 → ② 골라서 일지 쓰기 · 지난 일지와 자료는 여기에", `<button class="b" id="qLog">${ic("plus")}빠른 일지</button><a class="b pri" href="#log/new">${ic("plus")}일지 쓰기</a>`) + `
      <div class="tabs" id="jtabs">${[["drills", "훈련 만들기", (D.drills || []).length], ["list", "일지", D.logs.length], ["files", "자료실"]].map(([k, l, n]) => `<button data-k="${k}" class="${k === jtab ? "on" : ""}">${l}${n ? `<em>${n}</em>` : ""}</button>`).join("")}</div><div id="jbody"></div>`;
    $$("#jtabs button").forEach((b) => b.onclick = () => { jtab = b.dataset.k; history.replaceState(null, "", "#log" + (jtab === "list" ? "" : "/" + jtab)); V.log(jtab === "list" ? "" : jtab); });
    $("#qLog").onclick = () => quickLog();
    if (jtab === "drills") return drillsView();
    if (jtab === "files") return filesView();
    logList();
  };
  function logList() {
    const mon = today().slice(0, 7), ml = D.logs.filter((l) => l.date.startsWith(mon));
    const rows = D.logs.filter((l) => !jth || l.theme === jth).sort((a, b) => b.date.localeCompare(a.date));
    $("#jbody").innerHTML = `<div class="jbar"><div><small>THIS MONTH</small><b>${ml.length}</b> <span class="sub">세션</span></div>${THEMES.map((t) => `<div><small style="color:${t.c}">${t.n}</small><b>${ml.filter((l) => l.theme === t.k).length}</b></div>`).join("")}<div><small>AVG INTENSITY</small><b>${ml.length ? (ml.reduce((a, l) => a + (+l.inten || 0), 0) / ml.length).toFixed(1) : "—"}</b></div><div><small>TOTAL TIME</small><b>${ml.reduce((a, l) => a + (+l.total || 0), 0)}</b> <span class="sub">분</span></div></div>
      <div class="ptools"><div class="seg" id="jth"><button data-t="" class="${!jth ? "on" : ""}">전체</button>${THEMES.map((t) => `<button data-t="${t.k}" class="${jth === t.k ? "on" : ""}">${t.ko}</button>`).join("")}</div></div>
      ${rows.length ? `<div class="panel jlist">${rows.map(jrow).join("")}</div>` : `<div class="empty"><b>아직 일지가 없어요</b><span>훈련 끝나고 [빠른 일지]로 30초 · 양식과 작전판은 [일지 쓰기]</span></div>`}`;
    $$("#jth button").forEach((b) => b.onclick = () => { jth = b.dataset.t; logList(); });
    $$("[data-log]").forEach((r) => r.onclick = () => { location.hash = "#log/edit/" + r.dataset.log; });
  }
  const nextNo = (k) => { const ns = D.logs.filter((l) => l.theme === k).map((l) => +String(l.no).split("-")[1] || 0); return `#${k}-${pad2(Math.max(0, ...ns) + 1)}`; };
  const newSession = (theme = "G") => ({ id: uid(), no: "", date: today(), theme, en: "", ko: "", num: "GK3 + C1", total: 120, inten: 5, recep: 7, self: 7, team: teams()[0] || "", attend: [], memo: "", notes: {}, items: [["Warm-up", 15], ["", 20], ["", 20], ["Cool-Down", 10]], drills: [{ t: "", m: 20, steps: [], warn: "", state: null }] });
  // 빠른 일지: 날짜 · 주제 · 세션 · 참여 · 강도 · 메모 (30초)
  function quickLog() {
    const s = newSession();
    const progBtns = () => (D.programs[s.theme] || []).map((p, i) => `<button data-pr="${i}" class="${s.ko === p ? "on" : ""}"><b>#${s.theme}-${pad2(i + 1)}</b>${esc(p)}</button>`).join("");
    drawer("빠른 일지", `<div class="form2"><label class="fld"><span>날짜</span><input class="inp mono" type="date" id="qD" value="${s.date}" /></label><label class="fld"><span>소속</span><input class="inp" id="qT" list="qTeams" value="${esc(s.team)}" /><datalist id="qTeams">${teams().map((t) => `<option value="${esc(t)}">`).join("")}</datalist></label></div>
      <div class="themes" id="qTh">${THEMES.map((t) => `<button data-t="${t.k}" style="--c:${t.c}" class="${t.k === s.theme ? "on" : ""}"><b>${t.n}</b><span>${t.ko}</span></button>`).join("")}</div>
      <div class="progs" id="qPr">${progBtns()}</div>
      <div class="fld"><span>참여 선수</span><div class="chips" id="qAt">${D.players.map((p) => `<button data-p="${p.id}">${avaHtml(p)}${esc(p.n)}</button>`).join("") || `<span class="sub">선수가 없어요</span>`}</div></div>
      <div class="form3">${[["inten", "강도"], ["recep", "수용성"], ["self", "자기성찰"]].map(([k, l]) => `<label class="fld"><span>${l}</span><div class="rng"><input type="range" min="0" max="10" value="${s[k]}" data-k="${k}" /><b data-o="${k}">${s[k]}</b></div></label>`).join("")}</div>
      <label class="fld"><span>총 시간 (분)</span><input class="inp mono" type="number" id="qM" value="${s.total}" /></label>
      <label class="fld"><span>코치 메모</span><textarea class="inp" id="qN" placeholder="잘 된 점 · 다음에 할 것"></textarea></label>`,
      `<span class="sp"></span><button class="b ghost" data-close2>취소</button><button class="b" id="qFull">양식으로 이어 쓰기</button><button class="b pri" id="qOk">저장</button>`, (d, close) => {
        const bindPr = () => $$("[data-pr]", d).forEach((b) => b.onclick = () => { const i = +b.dataset.pr; s.ko = D.programs[s.theme][i]; s.no = `#${s.theme}-${pad2(i + 1)}`; $("#qPr", d).innerHTML = progBtns(); bindPr(); });
        bindPr();
        $$("#qTh button", d).forEach((b) => b.onclick = () => { s.theme = b.dataset.t; s.ko = ""; s.no = ""; $$("#qTh button", d).forEach((x) => x.classList.toggle("on", x === b)); $("#qPr", d).innerHTML = progBtns(); bindPr(); });
        $$("#qAt [data-p]", d).forEach((b) => b.onclick = () => { const id = b.dataset.p; s.attend = s.attend.includes(id) ? s.attend.filter((x) => x !== id) : [...s.attend, id]; b.classList.toggle("on"); });
        $$("input[type=range]", d).forEach((r) => r.oninput = () => { s[r.dataset.k] = +r.value; $(`[data-o=${r.dataset.k}]`, d).textContent = r.value; });
        const collect = () => { s.date = $("#qD", d).value || today(); s.team = $("#qT", d).value.trim(); s.total = +$("#qM", d).value || 0; s.memo = $("#qN", d).value.trim(); if (!s.no) s.no = nextNo(s.theme); s.drills = s.drills.filter((x) => x.state || x.t); };
        $("[data-close2]", d).onclick = close;
        $("#qOk", d).onclick = () => { collect(); D.logs.push(JSON.parse(JSON.stringify(s))); save(); close(); toast("일지를 저장했어요"); jtab = "list"; V.log(); };
        $("#qFull", d).onclick = () => { collect(); if (!s.drills.length) s.drills = [{ t: "", m: 20, steps: [], warn: "", state: null }]; L = s; dsel = 0; D.draft = s; save(); close(); location.hash = "#log/edit/" + s.id; };
      });
  }
  // 양식 일지 (코치님 키노트 칸 그대로) + 작전판
  /* ---------- GK 훈련 블록 · 선수별 부하 (12/29 · 키퍼랩 도구와 같은 기준 · js/gkcore.js) ---------- */
  const GK_NUMK = ["sets", "reps", "work", "restR", "rpeT", "dpr"];
  function gkDrillHtml(d) {
    const G = window.GK, U = window.KLTools && KLTools.ui; if (!G || !U) return "";
    const dv = G.drillDive(d);
    return `<div class="w2 gk-dload" data-gkd><div class="gk-dh"><b>부하 · 기술</b>${U.kinds("kind", d.kind || "", G.KINDS.filter(([k]) => k))}</div>
      <div class="gk-dsteps">${U.step("sets", d.sets ?? "", { label: "세트", min: 1, max: 10 })}${U.step("reps", d.reps ?? "", { label: "반복", min: 1, max: 30 })}${U.step("dpr", d.dpr ?? "", { label: "다이빙/반복", min: 0, max: 4 })}${U.step("work", d.work ?? "", { label: "동작(초)", min: 1, max: 300 })}${U.step("restR", d.restR ?? "", { label: "쉼(초)", min: 0, max: 600, inc: 5 })}<span class="gk-dv"><small>예상 다이빙 / GK</small><b id="drDive">${dv ?? "—"}</b></span></div>
      <div class="gk-drpe"><small>목표 RPE</small>${U.rpe("rpeT", d.rpeT ?? "", { sm: true })}</div>
      <div class="gk-tags">${window.KLTools.tags ? KLTools.tags.chips(d.tags || []) : ""}<button class="b sm" type="button" id="drTags">${(d.tags || []).length ? "기술 태그" : "+ 기술 태그"}</button></div></div>`;
  }
  function gkSumHtml(s) {
    const G = window.GK; if (!G) return ""; const c = G.sessionCalc(s);
    return `<div><small>세션 시간</small><b>${c.min}<i>분</i></b></div><div><small>예상 다이빙 / GK</small><b>${c.dive}<i>회</i></b></div><div><small>계획 sRPE</small><b>${c.srpe == null ? "—" : c.srpe}<i>AU</i></b></div><div><small>기술 : 상황</small><b>${c.tec == null ? "—" : `${c.tec}:${100 - c.tec}`}</b></div>`;
  }
  function gkLogMdHtml(s) {
    const M = window.KLTools && KLTools.md; if (!M || !s.date) return ""; const x = gkMdDay(s.date), g = M.guide(x.md);
    if (!x.md) return `<p class="sub gk-mdhint">이날은 경기와 멀어요 · 일정에 경기를 넣으면 MD 추천이 떠요</p>`;
    return `<div class="gk-mdhint" style="--ic:${GK_INTC[x.int] || "#888"}"><b class="gk-mdtag">${x.md === "MD" ? "⚽ MD" : x.md}</b><span>${g ? `강도 ${M.INT_NAME[g.int]} · 다이빙 ${g.dive} · 위주 ${(x.focus.length ? x.focus : g.focus).map(M.focusName).join(" · ")}` : ""}</span></div>`;
  }
  function gkRefresh(s) { const G = window.GK; if (!G) return; const e = $("#sesSum"); if (e) e.innerHTML = gkSumHtml(s); const dd = $("#drDive"); if (dd) dd.textContent = G.drillDive(s.drills[dsel]) ?? "—"; }
  function gkPlHtml(s, pid) {
    const x = (s.pl || {})[pid] || {}, U = window.KLTools && KLTools.ui; if (!U) return "";
    return `<div class="gk-pl" data-plw="${pid}">${U.rpe("rpe", x.rpe ?? "", { sm: true })}<div class="gk-plst">${U.step("dive", x.dive ?? "", { label: "다이빙", min: 0, max: 150 })}${U.step("jump", x.jump ?? "", { label: "점프", min: 0, max: 150 })}${U.step("min", x.min ?? "", { label: "분", min: 0, max: 240, inc: 5 })}</div></div>`;
  }
  function gkTagPick(cur, done) { if (window.KLTools && KLTools.tags) KLTools.tags.picker(cur, done, { title: "GK 기술 태그" }); else toast("태그 목록을 불러오지 못했어요"); }
  function logEdit() {
    const s = L, progs = D.programs[s.theme] || [], saved = D.logs.some((x) => x.id === s.id);
    main().innerHTML = `<div class="hd"><div><a href="#log" class="b ghost sm" style="margin-bottom:10px">${ic("back")}일지 목록</a><p class="k">${saved ? "Edit Session" : "New Session"}</p><h1>${esc(s.no || nextNo(s.theme))} ${esc(s.ko || "새 일지")}</h1><p>${tchip(s.theme)} ${esc(s.date)} · 작전판 그림은 훈련마다 자동 저장</p></div>
      <div class="acts">${saved ? `<button class="b ghost danger" id="delLog">지우기</button><button class="b" id="logShare">${ic("msg")}코치 공유</button>` : ""}<button class="b" id="toExport">${ic("export")}양식으로 뽑기</button><button class="b pri" id="saveLog">저장</button></div></div>
      <div class="grid g2">
        <div class="panel"><div class="ph"><h3>주제 · 세션 <small>THEME</small></h3></div><div class="pb">
          <div class="themes">${THEMES.map((t) => `<button data-t="${t.k}" class="${t.k === s.theme ? "on" : ""}" style="--c:${t.c}"><b>${t.n}</b><span>${t.ko} · ${(D.programs[t.k] || []).length}</span></button>`).join("")}</div>
          <div class="progs">${progs.map((p, i) => `<button data-prog="${i}" class="${s.ko === p ? "on" : ""}"><b>#${s.theme}-${pad2(i + 1)}</b>${esc(p)}</button>`).join("")}</div>
          <div class="row"><input class="inp" id="newProg" placeholder="+ 새 세션 (#${s.theme}-${pad2(progs.length + 1)})" /><button class="b sm" id="addProg">추가</button></div></div></div>
        <div class="panel"><div class="ph"><h3>세션 표 <small>KEYNOTE P.2</small></h3><span class="sub mono">총 ${s.items.reduce((a, b) => a + (+b[1] || 0), 0)}분</span></div><div class="pb">
          <div class="form3"><label class="fld"><span>번호</span><input class="inp mono" data-k="no" value="${esc(s.no || nextNo(s.theme))}" /></label><label class="fld"><span>날짜</span><input class="inp mono" type="date" data-k="date" value="${esc(s.date)}" /></label><label class="fld"><span>인원</span><input class="inp mono" data-k="num" value="${esc(s.num)}" /></label>
            <label class="fld w2" style="grid-column:1/-1"><span>주제 (영어)</span><input class="inp" data-k="en" value="${esc(s.en)}" /></label><label class="fld" style="grid-column:1/-1"><span>주제 (한글)</span><input class="inp" data-k="ko" value="${esc(s.ko)}" /></label></div>
          <table class="mini" style="margin-top:12px"><tr><th style="width:40px">NO</th><th>세션</th><th style="width:64px">MIN</th><th style="width:30px"></th></tr>${s.items.map((it, i) => `<tr><td class="num">${i + 1}</td><td><input data-it="${i}" data-f="0" value="${esc(it[0])}" /></td><td><input class="num" data-it="${i}" data-f="1" value="${esc(it[1])}" /></td><td><button data-rm="${i}" style="background:none;border:0;color:var(--mu)" aria-label="줄 지우기">✕</button></td></tr>`).join("")}</table>
          <button class="b sm" id="addIt" style="margin-top:8px">+ 줄</button><div class="gk-sum" id="sesSum">${gkSumHtml(s)}</div>${gkLogMdHtml(s)}</div></div>
        <div class="panel span2"><div class="ph"><h3>훈련 그림 · 순서 <small>TACTICAL PAD</small></h3><span class="sub">출력하면 한 장에 훈련 2개</span></div><div class="pb">
          <div class="dtabs">${s.drills.map((d, i) => `<button data-d="${i}" class="${i === dsel ? "on" : ""}">훈련${i + 1}${d.t ? " · " + esc(d.t.slice(0, 20)) : ""}</button>`).join("")}<button class="add" id="addDrill">+ 훈련</button></div>
          <div class="pad-host" id="padHost"></div>
          <div class="form2" style="margin-top:14px"><label class="fld w2"><span>훈련${dsel + 1} 제목</span><input class="inp" data-dk="t" value="${esc(s.drills[dsel].t)}" /></label><label class="fld"><span>시간 (분)</span><input class="inp mono" data-dk="m" value="${esc(s.drills[dsel].m)}" /></label>
            <label class="fld"><span>내 훈련에서 불러오기</span><select class="inp" id="loadDr"><option value="">고르기</option>${(D.drills || []).map((x) => `<option value="${x.id}">${TH(x.theme).ko} · ${esc(x.t)}</option>`).join("")}</select></label>
            <div class="fld"><span>이 그림을</span><button class="b sm" id="toDr" type="button">내 훈련으로 저장</button></div>
            <label class="fld"><span>지난 일지 그림</span><select class="inp" id="loadPrev"><option value="">고르기</option>${D.logs.flatMap((l) => (l.drills || []).map((d, i) => (d.state ? `<option value="${l.id}|${i}">${esc(l.no)} 훈련${i + 1} ${esc(d.t || "")}</option>` : ""))).join("")}</select></label>
            <label class="fld w2"><span>순서 (한 줄에 하나)</span><textarea class="inp" data-dk="steps" rows="4">${esc((s.drills[dsel].steps || []).join("\n"))}</textarea></label><label class="fld w2"><span>주의 (빨간 글씨)</span><input class="inp" data-dk="warn" value="${esc(s.drills[dsel].warn)}" /></label>
            ${gkDrillHtml(s.drills[dsel])}
            ${s.drills.length > 1 ? `<div class="w2"><button class="b sm ghost danger" id="rmDrill">훈련${dsel + 1} 빼기</button></div>` : ""}</div></div></div>
        <div class="panel span2"><div class="ph"><h3>끝나고 평가 · 참여 <small>REVIEW</small></h3></div><div class="pb">
          <div class="form3">${[["inten", "강도 Intensity"], ["recep", "수용성 Receptiveness"], ["self", "자기성찰 Self-Reflection"]].map(([k, l]) => `<label class="fld"><span>${l}</span><div class="rng"><input type="range" min="0" max="10" data-k="${k}" value="${s[k]}" /><b data-o="${k}">${s[k]}</b></div></label>`).join("")}</div>
          <div class="form3" style="margin-top:12px"><label class="fld"><span>총 시간 (분)</span><input class="inp mono" data-k="total" value="${esc(s.total)}" /></label><label class="fld"><span>소속</span><input class="inp" data-k="team" list="lTeams" value="${esc(s.team || "")}" /><datalist id="lTeams">${teams().map((t) => `<option value="${esc(t)}">`).join("")}</datalist></label></div>
          <div class="fld" style="margin-top:12px"><span>참여 선수 · 선수별 한 줄 (선수 화면 타임라인에 붙음)</span>${D.players.map((p) => `<div class="row"><button class="chips-one" data-att="${p.id}" style="display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 4px;border-radius:999px;border:1px solid ${s.attend.includes(p.id) ? "var(--acc)" : "var(--ln2)"};background:${s.attend.includes(p.id) ? "var(--acc-d)" : "var(--p2)"};color:${s.attend.includes(p.id) ? "#fff" : "var(--mu)"};font-weight:700;white-space:nowrap">${avaHtml(p)}${esc(p.n)}</button><input class="inp" data-note="${p.id}" placeholder="잘한 점 / 고칠 점" value="${esc((s.notes || {})[p.id] || "")}" />${s.attend.includes(p.id) ? gkPlHtml(s, p.id) : ""}</div>`).join("")}<p class="sub gk-plnote">선수마다 RPE 한 번 누르기 → 선수 [부하]에 쌓여요</p></div>
          <label class="fld" style="margin-top:12px"><span>코치 메모</span><textarea class="inp" data-k="memo">${esc(s.memo)}</textarea></label></div></div>
      </div>
      <h2 class="sech">Preview <b>뽑으면 이렇게 · 키노트 양식</b></h2><div class="slides" id="prev"></div>`;
    const draft = () => { D.draft = s; save(); };
    const drawPrev = () => { $("#prev").innerHTML = slideCover(s.theme) + slideTable(s) + chunk(s.drills, 2).map((ds, k) => slideDrills(ds, k * 2)).join(""); };
    drawPrev();
    let tmr;
    mountPad($("#padHost"), s.drills[dsel].state, () => { clearTimeout(tmr); tmr = setTimeout(() => { s.drills[dsel].state = PAD.pad.getState(); s.drills[dsel].img = ""; draft(); }, 300); });
    const snapCur = async () => { if (!PAD) return; s.drills[dsel].state = PAD.pad.getState(); if (!s.drills[dsel].img) s.drills[dsel].img = await padThumb(); draft(); drawPrev(); };
    const snapAll = async () => {
      await snapCur(); if (!PAD) return; const keep = PAD.onChange; PAD.onChange = null;
      for (let i = 0; i < s.drills.length; i++) { const d = s.drills[i]; if (i === dsel || !d.state || d.img) continue; PAD.pad.load(JSON.parse(JSON.stringify(d.state))); await new Promise((r) => setTimeout(r, 120)); d.img = await padThumb(); }
      PAD.pad.load(JSON.parse(JSON.stringify(s.drills[dsel].state || EMPTY_BOARD()))); renderSegs(); PAD.onChange = keep; draft(); drawPrev();
    };
    $$(".themes button").forEach((b) => b.onclick = () => { s.theme = b.dataset.t; s.no = nextNo(s.theme); snapCur().then(logEdit); });
    $$("[data-prog]").forEach((b) => b.onclick = () => { const i = +b.dataset.prog; s.ko = D.programs[s.theme][i]; s.no = `#${s.theme}-${pad2(i + 1)}`; snapCur().then(logEdit); });
    $("#addProg").onclick = () => { const v = $("#newProg").value.trim(); if (!v) return; (D.programs[s.theme] ||= []).push(v); save(); snapCur().then(logEdit); };
    $$("[data-k]", main()).forEach((i) => i.addEventListener("input", () => { const k = i.dataset.k; s[k] = i.type === "range" ? +i.value : i.value; const o = $(`[data-o=${k}]`); if (o) o.textContent = i.value; draft(); drawPrev(); }));
    $$("[data-it]").forEach((i) => i.addEventListener("input", () => { s.items[+i.dataset.it][+i.dataset.f] = i.dataset.f === "1" ? +i.value || 0 : i.value; draft(); drawPrev(); }));
    $$("[data-rm]").forEach((b) => b.onclick = () => { s.items.splice(+b.dataset.rm, 1); snapCur().then(logEdit); });
    $("#addIt").onclick = () => { s.items.push(["", 10]); snapCur().then(logEdit); };
    $$("[data-dk]").forEach((i) => i.addEventListener("input", () => { const d = s.drills[dsel], k = i.dataset.dk; d[k] = k === "steps" ? i.value.split("\n").map((x) => x.trim()).filter(Boolean) : k === "m" ? +i.value || 0 : GK_NUMK.includes(k) ? i.value.replace(/\D/g, "") : i.value; if (GK_NUMK.includes(k) && i.value !== d[k]) i.value = d[k]; gkRefresh(s); draft(); drawPrev(); }));
    const dtg = $("#drTags"); if (dtg) dtg.onclick = () => gkTagPick(s.drills[dsel].tags || [], (v) => { s.drills[dsel].tags = v; draft(); snapCur().then(logEdit); });
    const gkd = $("[data-gkd]"); if (gkd && window.KLTools && KLTools.ui) KLTools.ui.bind(gkd, (k, v) => { s.drills[dsel][k] = v; gkRefresh(s); draft(); drawPrev(); });
    $$("[data-plw]").forEach((w) => KLTools.ui.bind(w, (k, v) => { const pid = w.dataset.plw; s.pl ||= {}; s.pl[pid] = { ...(s.pl[pid] || {}), [k]: v }; draft(); }));
    [...$$("[data-d]")].filter((b) => !b.closest(".ui-step")).forEach((b) => b.onclick = async () => { await snapCur(); dsel = +b.dataset.d; logEdit(); $("#padHost").scrollIntoView({ block: "center" }); });
    $("#addDrill").onclick = async () => { await snapCur(); s.drills.push({ t: "", m: 20, steps: [], warn: "", state: null }); dsel = s.drills.length - 1; logEdit(); };
    const rmD = $("#rmDrill"); if (rmD) rmD.onclick = () => { s.drills.splice(dsel, 1); dsel = Math.max(0, dsel - 1); draft(); logEdit(); };
    $("#loadPrev").onchange = (e) => { const [lid, i] = e.target.value.split("|"); const src = D.logs.find((x) => x.id === lid); if (!src) return; s.drills[dsel].state = JSON.parse(JSON.stringify(src.drills[+i].state)); s.drills[dsel].img = ""; if (!s.drills[dsel].t) s.drills[dsel].t = src.drills[+i].t; draft(); logEdit(); toast("지난 그림을 불러왔어요"); };
    $("#loadDr").onchange = (e) => { const x = (D.drills || []).find((y) => y.id === e.target.value); if (!x) return; Object.assign(s.drills[dsel], { t: x.t, m: x.m, steps: [...(x.steps || [])], warn: x.warn || "", state: x.state ? JSON.parse(JSON.stringify(x.state)) : null, img: x.img || "", from: x.id }); x.used = (x.used || 0) + 1; draft(); logEdit(); toast("내 훈련을 불러왔어요"); };
    $("#toDr").onclick = async () => { await snapCur(); const x = s.drills[dsel]; if (!x.t) return toast("훈련 제목을 먼저 적어 주세요"); D.drills ||= []; const ex = D.drills.find((y) => y.id === x.from); const o = { t: x.t, theme: s.theme, m: x.m, steps: [...(x.steps || [])], warn: x.warn || "", state: x.state, img: x.img || "", upd: Date.now() }; if (ex) Object.assign(ex, o); else { const n = { id: uid(), used: 1, ...o }; D.drills.push(n); x.from = n.id; } save(); toast(ex ? "내 훈련을 고쳐 저장했어요" : "내 훈련에 저장했어요"); };
    $$("[data-att]").forEach((b) => b.onclick = () => { const id = b.dataset.att; s.attend = s.attend.includes(id) ? s.attend.filter((x) => x !== id) : [...s.attend, id]; draft(); snapCur().then(logEdit); });
    $$("[data-note]").forEach((i) => i.addEventListener("input", () => { (s.notes ||= {})[i.dataset.note] = i.value; draft(); }));
    $("#saveLog").onclick = async () => { await snapAll(); if (!s.no) s.no = nextNo(s.theme); const i = D.logs.findIndex((x) => x.id === s.id), copy = JSON.parse(JSON.stringify(s)); if (i >= 0) D.logs[i] = copy; else D.logs.push(copy); D.draft = null; save(); toast("일지를 저장했어요 · 선수 화면에도 붙었어요"); logEdit(); };
    const del = $("#delLog"); if (del) armDel(del, () => { D.logs = D.logs.filter((x) => x.id !== s.id); L = null; D.draft = null; save(); location.hash = "#log"; });
    const lsh = $("#logShare"); if (lsh) lsh.onclick = () => { const l = D.logs.find((x) => x.id === s.id) || s; shareOut("log", `${l.no || ""} ${l.ko || l.en || "훈련 일지"}`.trim(), { log: l, attendNames: (l.attend || []).map((id) => (PL(id) || {}).n).filter(Boolean) }); };
    $("#toExport").onclick = async () => { await snapAll(); exportLog = s; location.hash = "#export/journal"; };
  }
  const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out.length ? out : [[]]; };
  function slideCover(k) { const t = TH(k); return `<div class="slide"><div class="sh2">KEEPER LAB</div><div class="cover"><div class="cbox" style="background:${t.c}">${t.n}</div><ul>${t.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div><div class="sf"></div>${sFoot()}</div>`; }
  const sFoot = () => `<div class="sfoot"><img src="assets/logo-mark.png" alt="" /><b>${esc(coachName())} · KEEPER LAB</b></div>`;
  function slideTable(s) {
    return `<div class="slide"><table class="st"><tr class="sth"><th>No.</th><th>${esc((s.date || "").replace(/-/g, "."))}</th><th class="w">Theme</th><th class="o">Number</th><th class="o">Total Time<br>(min)</th><th class="o">Intensity<br>강도<br>(0-10)</th><th class="o">Receptiveness<br>수용성<br>(0-10)</th><th class="o">Self-Reflection<br>자기성찰<br>(0-10)</th></tr>
      <tr><td><b>${esc(s.no)}</b></td><td class="th3">${THEMES.map((t) => `<div>- <span style="background:${t.c}">${t.n}</span>${t.k === s.theme ? " ☑" : ""}</div>`).join("")}</td><td class="w"><b>${esc(s.en)}</b>${s.ko ? `<br>(${esc(s.ko)})` : ""}</td><td class="o">${esc(s.num)}</td><td class="o">${esc(s.total)}</td><td class="o">${s.inten}</td><td class="o">${s.recep}</td><td class="o">${s.self}</td></tr>
      <tr class="sth"><th>No.</th><th colspan="6">세션</th><th class="o">Time</th></tr>${s.items.map((it, i) => `<tr class="it"><td>${i + 1}</td><td colspan="6">${esc(it[0])}</td><td class="o">${esc(it[1])}</td></tr>`).join("")}</table>${sFoot()}</div>`;
  }
  function slideDrills(ds, base = 0) { return `<div class="slide"><div class="dr2">${ds.map((d, i) => `<div><div class="dt"><b>훈련${base + i + 1} - ${esc(d.t)}</b><span>${esc(d.m)}min</span></div><div class="dpitch">${d.img ? `<img src="${d.img}" alt="" />` : "<span>작전판 그림</span>"}</div><ol>${(d.steps || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${d.warn ? `<p>${esc(d.warn)}</p>` : ""}</div>`).join("")}</div>${sFoot()}</div>`; }

  // 한달 계획 (엑셀 'YYYY년 M월 GK일정표(소속)' 모양)
  let mteam = null, mm = today().slice(0, 7);
  // 한달 일정표 = 내 일정표 (일정에 넣은 것이 그대로 · 엑셀 양식 모양으로 뽑기)
  function planView(b) {
    const ts = teams(); if (mteam === null || (mteam && !ts.includes(mteam))) mteam = "";
    b.innerHTML = `<div class="ptools"><label class="fld" style="min-width:220px"><span>소속 (훈련 · 경기 줄)</span><select class="inp" id="mT"><option value="">전체 (내 일정 모두)</option>${ts.map((t) => `<option ${t === mteam ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label><span class="sub">위의 구분 버튼으로 '프로 비시즌'만 · '레슨'만 볼 수 있어요 · 월 이동은 ‹ ›</span><span style="flex:1"></span><a class="b pri" href="#export/month">양식으로 뽑기 (PDF)</a></div>
      <div class="paper" id="msheet">${monthSheet(mteam, mm)}</div>`;
    $("#mT").onchange = (e) => { mteam = e.target.value; planView(b); };
  }
  function monthView() {
    const ts = teams(); if (!mteam || !ts.includes(mteam)) mteam = ts[0] || "";
    $("#jbody").innerHTML = `<div class="grid g2" style="margin-bottom:14px">
      <div class="panel"><div class="ph"><h3>범위 <small>MONTH</small></h3></div><div class="pb"><div class="form2"><label class="fld"><span>소속</span><select class="inp" id="mT">${ts.map((t) => `<option ${t === mteam ? "selected" : ""}>${esc(t)}</option>`).join("") || "<option value=''>소속 없음</option>"}</select></label><label class="fld"><span>달</span><input class="inp mono" type="month" id="mM" value="${mm}" /></label></div>
        <p class="note" style="margin-top:12px">일지의 세션 · 일정의 경기가 자동으로 칸에 들어가요. 매달 25일에 다음 달 계획을 확인하세요.</p></div></div>
      <div class="panel"><div class="ph"><h3>선수별 이달 평가 <small>월간 평가와 같은 글</small></h3><a href="#records/eval">점수까지 →</a></div><div class="pb">${D.players.filter((p) => p.team === mteam).map((p) => `<label class="fld" style="margin-bottom:10px"><span>${esc(p.n)}${p.no !== "" ? "(" + esc(p.no) + ")" : ""}</span><textarea class="inp" data-ev="${p.id}" rows="2">${esc((monthEvalOf(p.id, mm) || {}).text || "")}</textarea></label>`).join("") || `<div class="sub">이 소속 선수가 없어요</div>`}</div></div></div>
      <div class="paper" id="msheet">${monthSheet(mteam, mm)}</div>
      <div class="acts" style="justify-content:flex-end;margin-top:12px"><a class="b pri" href="#export/month">양식으로 뽑기</a></div>`;
    $("#mT").onchange = (e) => { mteam = e.target.value; monthView(); };
    $("#mM").onchange = (e) => { mm = e.target.value || mm; monthView(); };
    $$("[data-ev]").forEach((t) => t.addEventListener("input", () => { setMonthEval(t.dataset.ev, mm, { text: t.value }); save(); $("#msheet").innerHTML = monthSheet(mteam, mm); }));
  }
  // 날짜는 늘 한 모양: 2026. 12. 1 (화)
  const coachName = () => (me ? (/^[A-Za-z .]+$/.test(me.name) ? "COACH " + me.name : /코치$/.test(me.name) ? me.name : me.name + " 코치") : "");
  const kd = (s, wd) => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return `${y}. ${m}. ${d}${wd ? ` (${WD[new Date(y, m - 1, d).getDay()]})` : ""}`; };
  const kym = (s) => { const [y, m] = s.split("-").map(Number); return `${y}년 ${m}월`; };
  function monthSheet(team, ym) {
    const [y, m] = ym.split("-").map(Number), days = new Date(y, m, 0).getDate(), dow = (d) => new Date(y, m - 1, d).getDay(), ds = (d) => `${ym}-${pad2(d)}`;
    const cut = (t) => { const [a, ...b] = String(t).split(" · "); return `<b>${esc(a)}</b>${b.length ? `<span>${esc(b.join(" · "))}</span>` : ""}`; };
    const chip = (c, time, title) => `<div class="mc" style="--c:${c}">${time ? `<i>${time}</i>` : ""}${cut(title)}</div>`;
    const evs = (d) => D.events.filter((e) => e.date === ds(d) && e.type !== "game" && e.type !== "due" && (!cfil || e.ctx === cfil)).sort((a, c) => (a.time || "").localeCompare(c.time || ""));
    const ROWS = [
      ["매치데이", "Match day", (d) => { const x = gkMdDay(ds(d)); return x.md ? `<div class="mmd ${x.md === "MD" ? "g" : ""}" style="--ic:${x.md === "MD" ? "#ff7a45" : GK_INTC[x.int] || "#999"}"><b>${x.md === "MD" ? "⚽ MD" : x.md}</b>${x.md !== "MD" && x.type ? `<span>${esc(x.type)}${GK_INTN[x.int] ? " · " + GK_INTN[x.int] : ""}</span>` : ""}</div>` : ""; }],
      ["본 팀", "Main team", (d) => evs(d).filter(isMain).map((e) => chip(ctxColor(e.ctx || mainCtx()), e.time, e.title)).join("")],
      ["부수 일정", "Lesson · Off-season", (d) => evs(d).filter((e) => !isMain(e)).map((e) => chip(ctxColor(e.ctx), e.time, `${e.ctx} · ${e.title}`)).join("")],
      ["팀 경기", "Match", (d) => D.events.filter((e) => e.date === ds(d) && e.type === "game").map((e) => chip("#ff9f43", e.time, e.title)).join("")],
      ["GK 강도", "Intensity", (d) => D.logs.filter((l) => (!team || l.team === team) && l.date === ds(d)).map((l) => `<div class="mn">${l.inten * 10}<small>%</small></div>`).join("")],
      ["GK 훈련", "GK training", (d) => D.logs.filter((l) => (!team || l.team === team) && l.date === ds(d)).map((l) => `<div class="mt" style="--c:${TH(l.theme).c}"><i>${esc(l.no)}</i><b>${esc(l.ko || l.en)}</b></div>`).join("")],
      ["마감 · 기타", "Due", (d) => D.events.filter((e) => e.date === ds(d) && e.type === "due").map((e) => chip("#555", "", e.title)).join("")],
    ];
    const half = (a, b) => { const r = []; for (let d = a; d <= b; d++) r.push(d); while (r.length < 16) r.push(null); return r; };
    const block = (arr) => `<table class="ms2"><colgroup><col class="lc">${arr.map(() => "<col>").join("")}</colgroup>
      <tr><th class="lab"></th>${arr.map((d) => d ? `<th class="${dow(d) === 0 ? "sun" : dow(d) === 6 ? "sat" : ""}${ds(d) === today() ? " td" : ""}"><b>${d}</b><small>${WD[dow(d)]}</small></th>` : `<th class="nil"></th>`).join("")}</tr>
      ${ROWS.map(([ko, en, f]) => `<tr><th class="lab">${ko}<small>${en}</small></th>${arr.map((d) => `<td class="${!d ? "nil" : dow(d) === 0 || dow(d) === 6 ? "we" : ""}">${d ? f(d) : ""}</td>`).join("")}</tr>`).join("")}</table>`;
    const ps = D.players.filter((p) => !team || p.team === team);
    return `<div class="msh"><div><small><img src="assets/logo-mark.png" alt="" class="pmk" />KEEPER LAB · GK SCHEDULE · ${esc(coachName())}</small><h4>${y}년 ${m}월 GK 일정표</h4></div><span>${esc(team || cfil || "내 일정 전체")}</span></div>${block(half(1, 16))}${block(half(17, days))}
      <div class="mleg">${THEMES.map((t) => `<div><i style="background:${t.c}"></i><b>${t.n}</b><span>${esc(t.items.join(" · "))}</span></div>`).join("")}${ctxList().map((c) => `<div><i style="background:${ctxColor(c)}"></i><b>${esc(c)}</b></div>`).join("")}</div>
      ${ps.some((p) => monthEvalOf(p.id, ym)) ? `<table class="mev2"><tr><th>선수</th><th>${m}월 피드백</th></tr>${ps.map((p) => { const e = monthEvalOf(p.id, ym); if (!e) return ""; return `<tr><td><b>${esc(p.n)}</b>${p.no !== "" ? ` <small>${esc(p.no)}</small>` : ""}</td><td>${e.fb && Object.values(e.fb).some(Boolean) ? Object.keys(FB).filter((k) => e.fb[k]).map((k) => `<div><em class="fb-${k}">${fbLabel(k, "month")}</em>${esc(e.fb[k])}</div>`).join("") : esc(e.text || "")}</td></tr>`; }).join("")}</table>` : ""}`;
  }
  // 자료실: 지금까지의 파일 (키노트 PDF · 분석 이미지 · 엑셀 …)
  let fcat = "";
  const fcard = (f) => `<button class="fcard" data-f="${f.id}"><div class="th" ${/^image\//.test(f.type) ? `data-img="${f.id}"` : ""}>${/pdf/.test(f.type) || /\.pdf$/i.test(f.name) ? "PDF" : /^image\//.test(f.type) ? "" : esc((f.name.split(".").pop() || "").toUpperCase())}</div><div class="i"><b>${esc(f.name)}</b><span class="sub">${esc(f.cat)}${f.pid && PL(f.pid) ? " · " + esc(PL(f.pid).n) : ""}</span></div></button>`;
  function bindFiles(root, fs, redraw) {
    $$("[data-img]", root).forEach((el) => { const f = fs.find((x) => x.id === el.dataset.img); if (f) { const u = URL.createObjectURL(f.blob); el.style.backgroundImage = `url(${u})`; } });
    $$("[data-f]", root).forEach((b) => b.onclick = () => { const f = fs.find((x) => x.id === b.dataset.f); if (f) fileMenu(f, redraw); });
  }
  function fileMenu(f, redraw) {
    drawer(esc(f.name), `<div class="form2"><label class="fld"><span>분류</span><select class="inp" id="fC">${FCATS.map((c) => `<option ${c === f.cat ? "selected" : ""}>${c}</option>`).join("")}</select></label><label class="fld"><span>선수</span><select class="inp" id="fP"><option value="">없음</option>${D.players.map((p) => `<option value="${p.id}" ${p.id === f.pid ? "selected" : ""}>${esc(p.n)}</option>`).join("")}</select></label></div><p class="sub">${(f.size / 1e6).toFixed(1)}MB · 넣은 날 ${f.date}</p>`,
      `<button class="b ghost danger" id="fDel">자료실에서 지우기</button><span class="sp"></span><button class="b" id="fDl">컴퓨터에 저장</button><button class="b pri" id="fOpen">열기</button>`, (d, close) => {
        const upd = async () => { f.cat = $("#fC", d).value; f.pid = $("#fP", d).value; await IDB.put(f); };
        $("#fC", d).onchange = upd; $("#fP", d).onchange = upd;
        $("#fOpen", d).onclick = () => { close(); viewFile(f); redraw && redraw(); };
        $("#fDl", d).onclick = () => saveBlob(f.blob, f.name);
        armDel($("#fDel", d), async () => { await IDB.del(f.id); close(); redraw && redraw(); });
      });
  }
  function bindDrop(el, onFiles) {
    ["dragenter", "dragover"].forEach((t) => el.addEventListener(t, (e) => { e.preventDefault(); el.classList.add("on"); }));
    ["dragleave", "drop"].forEach((t) => el.addEventListener(t, (e) => { e.preventDefault(); el.classList.remove("on"); }));
    el.addEventListener("drop", (e) => { const fs = [...(e.dataTransfer.files || [])]; if (fs.length) onFiles(fs); });
  }
  async function filesView() {
    const fs = await myFiles(), cats = FCATS.filter((c) => fs.some((f) => f.cat === c));
    $("#jbody").innerHTML = `<div class="drop" id="fdrop"><b style="color:var(--tx)">지금까지의 파일을 여기에 끌어다 놓으세요</b><br><span class="sub">키노트 일지 PDF · 한달 계획 · 상담일지 · 선수 분석 이미지 · 경기 분석 — 이름을 보고 분류와 선수를 자동으로 붙여요</span><br><label class="b sm" style="display:inline-flex;margin-top:10px">파일 고르기<input type="file" multiple hidden id="fIn" /></label></div>
      <div class="ptools"><div class="seg" id="fcat"><button data-c="" class="${!fcat ? "on" : ""}">전체 ${fs.length}</button>${cats.map((c) => `<button data-c="${c}" class="${fcat === c ? "on" : ""}">${c} ${fs.filter((f) => f.cat === c).length}</button>`).join("")}</div></div>
      <div class="files">${fs.filter((f) => !fcat || f.cat === fcat).map(fcard).join("") || `<div class="sub">아직 파일이 없어요</div>`}</div>`;
    bindDrop($("#fdrop"), (list) => addFiles(list).then(filesView));
    $("#fIn").onchange = (e) => addFiles([...e.target.files]).then(filesView);
    $$("#fcat button").forEach((b) => b.onclick = () => { fcat = b.dataset.c; filesView(); });
    bindFiles($("#jbody"), fs, filesView);
  }

  /* =========================================================
     일정: 월 · 주 · 목록 · 반복 · 끌어서 옮기기
     ========================================================= */
  let cview = "month", cref = today(), cfil = "";
  // ---------- MD 관리 (12/29): 경기 날짜로 MD 자동 · 날 성격 · 강도는 기본값(키퍼랩 제안) 또는 코치가 누른 값 (D.mdPlan) ----------
  const GK_INTC = { l: "#4fc3f7", m: "#ffcf1f", h: "#ff7a45" }, GK_INTN = { l: "낮음", m: "중간", h: "높음" }, GK_TYPES = ["회복", "배우는 날", "경기 준비", "쉼"];
  // 본 팀 (12/29): 매치데이 · 훈련은 본 팀 기준 · 레슨 · 비시즌 · 개인은 부수 일정 (MD 계산에 안 들어감)
  const mainCtx = () => (D.mainCtx && ctxList().includes(D.mainCtx) ? D.mainCtx : ctxList()[0]);
  const isMain = (e) => (e.ctx ? e.ctx === mainCtx() : e.type !== "lesson");
  const gkGames = () => [...D.events.filter((e) => e.type === "game" && isMain(e)).map((e) => e.date), ...D.matches.map((m) => m.date)];
  function gkMdDay(ds) {
    const G = window.GK; if (!G) return {}; const md = G.mdOf(ds, gkGames()), def = G.MD_DEF[md] || ["", ""], o = (D.mdPlan || {})[ds] || {};
    const intK = { "낮음": "l", "중간": "m", "높음": "h" }[def[1]] || "";
    const ge = D.events.find((e) => e.date === ds && e.type === "game" && isMain(e)), gm = D.matches.find((m) => m.date === ds);
    return { md, type: o.type ?? (md === "MD" ? "경기" : def[0]), int: o.int ?? (md === "MD" ? "h" : intK), focus: o.focus || [], custom: !!(o.type || o.int || (o.focus && o.focus.length)), opp: gm ? gm.opp : ge ? ge.title : "" };
  }
  function gkMdPick(ds) {
    const x = gkMdDay(ds), ge = D.events.find((e) => e.date === ds && e.type === "game" && isMain(e));
    modal(`<h3>${fmtD(ds)} ${wdOf(ds)} <span class="gk-md gk-i-${x.int}">${x.md || "MD —"}</span></h3>
      <p class="sub">경기 · 날 성격 · 강도를 누르면 바로 저장돼요</p>
      <div class="gk-pk"><p>경기</p><button type="button" class="b ${ge ? "pri" : ""}" data-pg>${ge ? "⚽ 경기 있음 (누르면 빼기)" : "⚽ 이날 경기 넣기"}</button></div>
      ${(() => { const M = window.KLTools && KLTools.md, g = M && M.guide(x.md); return g && x.md !== "MD" ? `<div class="gk-rec"><b>키퍼랩 추천</b> 강도 ${M.INT_NAME[g.int]} · ${M.TYPE_NAME[g.type]} · 다이빙 ${g.dive}<br>위주: ${g.focus.map(M.focusName).join(" · ")}<br><small>${esc(g.tip)}</small></div>` : ""; })()}
      <div class="gk-pk"><p>날 성격</p><div class="seg">${GK_TYPES.map((t) => `<button data-pt="${t}" class="${x.type === t ? "on" : ""}">${t}</button>`).join("")}</div></div>
      <div class="gk-pk"><p>강도</p><div class="gk-ints">${["l", "m", "h"].map((k) => `<button data-pi="${k}" class="${x.int === k ? "on" : ""}" style="--c:${GK_INTC[k]}">${GK_INTN[k]}</button>`).join("")}</div></div>
      ${window.KLTools && KLTools.md && x.md !== "MD" ? `<div class="gk-pk"><p>위주 (여러 개)</p><div class="gk-fo">${KLTools.md.FOCUS.map(([k, n]) => `<button data-pf="${k}" class="${x.focus.includes(k) ? "on" : ""}">${esc(n)}</button>`).join("")}</div></div>` : ""}
      <div class="acts" style="justify-content:space-between;margin-top:14px">${x.custom ? `<button class="b ghost sm" data-pr>기본값으로</button>` : "<span></span>"}<span><a class="b" href="#log/new?date=${ds}" data-x2>${ic("plus")}이날 일지</a> <button class="b pri" data-x>닫기</button></span></div>`, (c, close) => {
      const done = () => { save(); close(); V.cal(); };
      const setO = (k, v) => { D.mdPlan ||= {}; D.mdPlan[ds] = { ...(D.mdPlan[ds] || {}), [k]: v }; done(); };
      $("[data-pg]", c).onclick = () => { if (ge) D.events = D.events.filter((e) => e !== ge); else D.events.push({ id: uid(), date: ds, time: "", type: "game", title: "경기", ctx: mainCtx() }); done(); toast(ge ? "경기를 뺐어요" : "경기를 넣었어요 · MD가 다시 계산돼요"); };
      $$("[data-pt]", c).forEach((b) => b.onclick = () => setO("type", b.dataset.pt));
      $$("[data-pi]", c).forEach((b) => b.onclick = () => setO("int", b.dataset.pi));
      $$("[data-pf]", c).forEach((b) => b.onclick = () => { D.mdPlan ||= {}; const cur = new Set((D.mdPlan[ds] || {}).focus || x.focus || []); cur.has(b.dataset.pf) ? cur.delete(b.dataset.pf) : cur.add(b.dataset.pf); D.mdPlan[ds] = { ...(D.mdPlan[ds] || {}), focus: [...cur] }; save(); b.classList.toggle("on"); });
      const pr = $("[data-pr]", c); if (pr) pr.onclick = () => { delete D.mdPlan[ds]; done(); };
      $("[data-x]", c).onclick = () => { close(); V.cal(); }; $("[data-x2]", c).onclick = close;
    });
  }
  // ---------- AI 리포트 · 이번 주 MD 추천 (12/29 · 규칙 기반 · 무료) ----------
  // 읽는 것: 이번 주 MD · 선수 최근 평가(약한 항목) · 최근 60일 경기 실점 칸 · 지난주 부하(평소 대비) · RPE 빈 기록
  const GK_TMAP = { "회복": "REC", "배우는 날": "LEARN", "경기 준비": "PREP", "쉼": "OFF" }, GK_TBACK = { REC: "회복", LEARN: "배우는 날", PREP: "경기 준비", OFF: "쉼" };
  function gkReport(wk) {
    const M = window.KLTools && KLTools.md, G = window.GK; if (!M || !G) return null;
    const days = [...Array(7)].map((_, i) => { const d = new Date(wk + "T00:00"); d.setDate(d.getDate() + i); return ymd(d); });
    const why = [];
    // 약한 평가 항목 (선수마다 최근 평가 → 항목 평균)
    const sum = {}, cnt = {};
    D.players.forEach((pl) => { const e = D.evals.filter((x) => x.pid === pl.id && x.ratings && Object.keys(x.ratings).length).sort((a, b) => b.date.localeCompare(a.date))[0]; if (!e) return; Object.entries(e.ratings).forEach(([k, v]) => { if (+v > 0) { sum[k] = (sum[k] || 0) + +v; cnt[k] = (cnt[k] || 0) + 1; } }); });
    const weak = Object.keys(sum).map((k) => [k, sum[k] / cnt[k]]).sort((a, b) => a[1] - b[1]).slice(0, 2);
    if (weak.length) why.push(`평가 낮은 항목: ${weak.map(([k, v]) => `${(SKILLS.find((x) => x[0] === k) || [, k])[1]} ${v.toFixed(1)}`).join(" · ")}`);
    // 최근 60일 실점 칸
    const since = ymd(new Date(Date.now() - 60 * 864e5)), zone = {};
    D.matches.filter((m) => m.date >= since).forEach((m) => (m.gks || []).forEach((g) => (g.events || []).forEach((e) => { if (e.res === "GOAL" && e.gm) zone[e.gm] = (zone[e.gm] || 0) + 1; })));
    const zTop = Object.entries(zone).sort((a, b) => b[1] - a[1])[0];
    if (zTop) why.push(`최근 실점 많은 칸: ${(G.GM.find((x) => x[0] === zTop[0]) || [, ""])[1]} ${zTop[1]}골 (슈터 시점)`);
    // 지난주 부하 vs 평소 (팀 합)
    let last = 0, avg = 0, n = 0, noRpe = 0;
    D.players.forEach((pl) => { const W = G.weeks(G.loadRows(pl.id, D)), prev = ymd(new Date(new Date(wk + "T00:00").getTime() - 7 * 864e5)); const lw = W.find((w) => w.k === prev); if (lw) { last += lw.srpe; noRpe += lw.noRpe; } const past = W.filter((w) => w.k < prev).slice(-4); if (past.length) { avg += past.reduce((a, w) => a + w.srpe, 0) / past.length; n++; } });
    const hi = avg && last > avg * 1.2 ? Math.round((last / avg - 1) * 100) : null;
    if (hi) why.push(`지난주 부하가 평소보다 ${hi}% 높아요 → 이번 주 무거운 날 볼륨 조금 줄이기`);
    if (noRpe) why.push(`지난주 RPE 빈 기록 ${noRpe}개 → 일지에서 채우면 추천이 정확해져요`);
    const plan = days.map((ds) => {
      const x = gkMdDay(ds), g = M.guide(x.md); if (!g || x.md === "MD") return { ds, x, g };
      let focus = g.focus.slice(), extra = [];
      weak.forEach(([k]) => { const sf = M.SKILL_FOCUS[k]; if (sf && sf[1].includes(x.md) && !focus.includes(sf[0])) { focus = [sf[0], ...focus].slice(0, 4); extra.push(sf[0]); } });
      if (zTop && x.md === "MD-4" && !focus.includes("dive")) { focus = ["dive", ...focus].slice(0, 4); extra.push("dive"); }
      let int = g.int; if (hi && g.int === "H") int = "M";
      return { ds, x, g, focus, extra, int };
    });
    return { wk, days, plan, why };
  }
  function gkReportHtml(R) {
    if (!R) return ""; const M = KLTools.md, INTL = { L: "l", M: "m", H: "h" };
    return `<div class="panel gk-ai"><div class="ph"><h3>AI 리포트 · 이번 주 MD 추천 <small>${fmtD(R.wk)} 주 · 규칙 기반 · 참고용</small></h3><button class="b sm pri" id="aiApply">이번 주에 적용</button></div><div class="pb">
      ${R.why.length ? `<ul class="gk-why">${R.why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="sub">평가 · 경기 장면 · 부하 기록이 쌓이면 우리 팀에 맞춰 바뀌어요</p>`}
      <div class="gk-aiw">${R.plan.map(({ ds, x, g, focus, extra, int }) => `<div class="gk-aid ${x.md === "MD" ? "game" : ""}" style="--ic:${g && int ? GK_INTC[INTL[int]] : "transparent"}"><small>${wdOf(ds)} ${+ds.slice(8)}</small><b>${x.md === "MD" ? "⚽ 경기" : x.md || "—"}</b>${g && x.md !== "MD" ? `<em>${M.INT_NAME[int]} · ${M.TYPE_NAME[g.type]}</em><div class="gk-aif">${focus.map((f) => `<span class="${(extra || []).includes(f) ? "mine" : ""}">${esc(M.focusName(f))}</span>`).join("")}</div><i>다이빙 ${esc(g.dive)}</i>` : x.md === "MD" ? `<em>${esc(x.opp || "")}</em>` : `<em class="sub">경기 일정을 넣으면 추천이 생겨요</em>`}</div>`).join("")}</div>
      <p class="sub">${esc(M.NOTE)} <span class="gk-aileg">노란 글씨 = 우리 기록으로 더한 주제</span></p></div></div>`;
  }
  V.cal = (arg) => {
    if (arg === "plan") cview = "plan";
    const ref = new Date(cref + "T00:00");
    const title = cview === "week" ? (() => { const s = new Date(ref); s.setDate(s.getDate() - s.getDay()); const e = new Date(s); e.setDate(e.getDate() + 6); return `${s.getMonth() + 1}.${s.getDate()} – ${e.getMonth() + 1}.${e.getDate()}`; })() : `${ref.getFullYear()}년 ${ref.getMonth() + 1}월`;
    main().innerHTML = hd("Schedule", title, "날짜를 누르면 추가 · 일정을 끌어서 다른 날로 옮겨요 · 매주 반복도 한 번에",
      `<div class="seg" id="cv"><button data-v="month" class="${cview === "month" ? "on" : ""}">월</button><button data-v="week" class="${cview === "week" ? "on" : ""}">주</button><button data-v="list" class="${cview === "list" ? "on" : ""}">목록</button><button data-v="md" class="${cview === "md" ? "on" : ""}">MD 계획</button><button data-v="plan" class="${cview === "plan" ? "on" : ""}">한달 일정표</button></div><button class="b" id="cPdf">${ic("export")}PDF</button><button class="b icon" id="cP" aria-label="이전">‹</button><button class="b" id="cT">오늘</button><button class="b icon" id="cN" aria-label="다음">›</button><button class="b pri" id="cA">${ic("plus")}일정</button>`) + `<div class="ptools"><div class="seg" id="cF"><button data-c="" class="${!cfil ? "on" : ""}">전체</button>${ctxList().map((c) => `<button data-c="${esc(c)}" class="${cfil === c ? "on" : ""}"><i class="cx" style="background:${ctxColor(c)}"></i>${esc(c)}${c === mainCtx() ? `<em class="gk-mainb">본 팀</em>` : ""}</button>`).join("")}</div><label class="gk-mainsel"><span>본 팀</span><select id="cMain">${ctxList().map((c) => `<option ${c === mainCtx() ? "selected" : ""}>${esc(c)}</option>`).join("")}</select><small>매치데이 · MD는 본 팀 경기로만 · 나머지는 부수 일정</small></label></div><div id="cbody"></div>
      <div class="acts" style="margin-top:12px">${ETYPES.map(([k, n, c]) => `<span class="pill"><i style="--c:${c}"></i>${n}</span>`).join("")}<span class="sub" style="margin-left:8px">네모 = 구분</span></div>`;
    $$("#cF button").forEach((b) => b.onclick = () => { cfil = b.dataset.c; V.cal(); });
    $$("#cv button").forEach((b) => b.onclick = () => { cview = b.dataset.v; history.replaceState(null, "", "#cal" + (cview === "plan" ? "/plan" : "")); V.cal(); });
    const mv = (k) => { const d = new Date(ref); if (cview === "week") d.setDate(d.getDate() + 7 * k); else d.setMonth(d.getMonth() + k, 1); cref = ymd(d); V.cal(); };
    $("#cP").onclick = () => mv(-1); $("#cN").onclick = () => mv(1); $("#cT").onclick = () => { cref = today(); V.cal(); };
    $("#cA").onclick = () => eventForm(cref);
    $("#cPdf").onclick = () => { mm = cref.slice(0, 7); location.hash = "#export/month"; };
    $("#cMain").onchange = (e) => { D.mainCtx = e.target.value; save(); V.cal(); toast(`본 팀: ${e.target.value} · MD를 다시 계산했어요`); };
    const evHtml = (e) => `<div class="ev ${isMain(e) ? "main" : "sub2"}" draggable="true" data-ev="${e.id}" style="--c:${ET(e.type)[2]}" title="${esc([e.ctx, e.title, e.place].filter(Boolean).join(" · "))}">${e.ctx ? `<i class="cx" style="background:${ctxColor(e.ctx)}"></i>` : ""}${e.time ? `<small>${e.time}</small>` : ""}${esc(e.title)}${e.series ? " ↻" : ""}</div>`;
    const logEvs = (ds) => D.logs.filter((l) => l.date === ds).map((l) => `<div class="ev" data-log="${l.id}" style="--c:${TH(l.theme).c};cursor:pointer">${esc(l.no)} ${esc(l.ko || "")}</div>`).join("");
    const dayEvs = (ds) => D.events.filter((e) => e.date === ds && (!cfil || e.ctx === cfil)).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    const b = $("#cbody");
    if (cview === "plan") { mm = cref.slice(0, 7); return planView(b); }
    if (cview === "md") {
      // MD 계획 (12/29): 한 달을 MD로 보기 · 날짜 누르면 날 성격 · 강도 · 경기를 버튼으로
      const first = new Date(ref.getFullYear(), ref.getMonth(), 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      let h = ["월", "화", "수", "목", "금", "토", "일"].map((d) => `<div class="h">${d}</div>`).join(""), wk = [];
      for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const ds = ymd(d), x = gkMdDay(ds), lg = D.logs.filter((l) => l.date === ds), G = window.GK;
        const ld = lg.reduce((a, l) => { const c = G ? G.sessionCalc(l) : { min: 0, dive: 0 }; return { min: a.min + c.min, dive: a.dive + c.dive }; }, { min: 0, dive: 0 });
        h += `<button type="button" class="gk-mdc ${d.getMonth() !== ref.getMonth() ? "out" : ""} ${ds === today() ? "today" : ""} ${x.md === "MD" ? "game" : ""}" data-mdday="${ds}" style="--ic:${GK_INTC[x.int] || "transparent"}"><span class="n">${d.getDate()}</span><b>${x.md === "MD" ? "⚽ 경기" : x.md || ""}</b><small>${x.md === "MD" ? esc(x.opp || "") : x.focus.length && window.KLTools && KLTools.md ? esc(x.focus.slice(0, 2).map(KLTools.md.focusName).join(" · ")) : esc(x.type || "")}</small>${lg.length ? `<i class="gk-mdl">${lg.length}일지 · ${ld.min}분${ld.dive ? ` · 다이빙 ${ld.dive}` : ""}</i>` : ""}</button>`;
        if (i % 7 === 6) { const ws = ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6)); wk.push(ws); } }
      const rwk = (() => { const t = today(); const base = t.slice(0, 7) === ymd(first).slice(0, 7) ? t : ymd(first); const d = new Date(base + "T00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); })(), REP = gkReport(rwk);
      b.innerHTML = gkReportHtml(REP) + `<div class="gk-mdcal">${h}</div><div class="gk-mdleg"><span><i style="background:${GK_INTC.l}"></i>낮음</span><span><i style="background:${GK_INTC.m}"></i>중간</span><span><i style="background:${GK_INTC.h}"></i>높음</span><span class="sub">날짜를 누르면 경기 · 날 성격 · 강도를 바꿔요 · 경기 날짜로 MD 자동</span></div><p class="sub">${esc(window.GK ? GK.MD_NOTE : "")}</p>`;
      $$("[data-mdday]", b).forEach((c) => c.onclick = () => gkMdPick(c.dataset.mdday));
      const ap = $("#aiApply", b); if (ap) ap.onclick = () => { D.mdPlan ||= {}; let k = 0; REP.plan.forEach(({ ds, x, g, focus, int }) => { if (!g || x.md === "MD") return; D.mdPlan[ds] = { type: GK_TBACK[g.type] || "", int: { L: "l", M: "m", H: "h" }[int], focus }; k++; }); save(); V.cal(); toast(`${k}일에 추천을 넣었어요 · 날짜를 눌러 고칠 수 있어요`); };
      return;
    }
    if (cview === "month") {
      const first = new Date(ref.getFullYear(), ref.getMonth(), 1), start = new Date(first); start.setDate(1 - first.getDay());
      let h = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => `<div class="h">${d}</div>`).join("");
      for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const ds = ymd(d); const mdx = gkMdDay(ds); h += `<div class="c ${d.getMonth() !== ref.getMonth() ? "out" : ""} ${ds === today() ? "today" : ""}" data-day="${ds}"><div class="gk-ch"><span class="n">${d.getDate()}</span>${mdx.md ? `<b class="gk-mdtag" style="--ic:${mdx.md === "MD" ? "#f4f4f2" : GK_INTC[mdx.int] || "#888"}">${mdx.md === "MD" ? "⚽ MD" : mdx.md}</b>` : ""}</div>${logEvs(ds)}${dayEvs(ds).map(evHtml).join("")}</div>`; }
      b.innerHTML = `<div class="cal">${h}</div>`;
    } else if (cview === "week") {
      const s = new Date(ref); s.setDate(s.getDate() - s.getDay()); let h = "";
      // MD (12/29): 경기 일정 · 경기 기록 날짜로 MD+1 ~ MD-1 자동 · 날 성격 · 강도 기본값(키퍼랩 제안) · 이번 주 계획 합계(일지 훈련)
      const G = window.GK, games = [...D.events.filter((e) => e.type === "game").map((e) => e.date), ...D.matches.map((m) => m.date)];
      let wMin = 0, wDive = 0, wS = 0, wHas = false;
      for (let i = 0; i < 7; i++) { const d = new Date(s); d.setDate(s.getDate() + i); const ds = ymd(d); const mx = gkMdDay(ds), md = mx.md || "", df = md && md !== "MD" ? [mx.type, GK_INTN[mx.int] || ""] : null;
        D.logs.filter((l) => l.date === ds).forEach((l) => { const c = G ? G.sessionCalc(l) : null; if (c) { wMin += c.min; wDive += c.dive; wS += c.srpe || 0; wHas = true; } });
        h += `<div class="wd ${ds === today() ? "today" : ""} ${md === "MD" ? "gk-mdday" : ""}" data-day="${ds}"><h4><span>${WD[i]}</span><b>${d.getDate()}</b>${md ? `<b class="gk-mdtag" style="--ic:${md === "MD" ? "#f4f4f2" : GK_INTC[mx.int] || "#888"}">${md === "MD" ? "⚽ MD" : md}</b>` : ""}</h4>${df && md !== "MD" ? `<p class="gk-dtype"><i class="gk-int gk-int-${df[1] === "높음" ? "h" : df[1] === "중간" ? "m" : "l"}"></i>${df[0]} · ${df[1]}</p>` : ""}${logEvs(ds)}${dayEvs(ds).map(evHtml).join("")}</div>`; }
      b.innerHTML = `<div class="week">${h}</div><div class="gk-wsum"><span>이번 주 일지 계획</span><b>${wMin}분</b><b>예상 다이빙 ${wDive}</b><b>계획 sRPE ${wHas && wS ? Math.round(wS) : "—"}</b><span class="sub">${esc(G ? G.MD_NOTE : "")}</span></div>`;
    } else {
      const from = today(), list = D.events.filter((e) => e.date >= from && (!cfil || e.ctx === cfil)).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || ""))).slice(0, 60);
      b.innerHTML = list.length ? `<div class="panel agenda">${list.map((e) => `<div class="ag" data-evl="${e.id}"><span class="num">${fmtD(e.date)} ${wdOf(e.date)}</span><span class="num sub">${e.time || "종일"}</span><span><span class="pill"><i style="--c:${ET(e.type)[2]}"></i>${ET(e.type)[1]}</span> ${e.ctx ? `<span class="pill"><i class="cx" style="background:${ctxColor(e.ctx)}"></i>${esc(e.ctx)}</span> ` : ""}<b>${esc(e.title)}</b>${e.place ? ` <span class="sub">· ${esc(e.place)}</span>` : ""}${e.series ? ' <span class="sub">↻ 매주</span>' : ""}</span><span class="sub">${e.pids && e.pids.length ? e.pids.map((id) => PL(id) ? esc(PL(id).n) : "").join(", ") : ""}</span></div>`).join("")}</div>` : `<div class="empty"><b>다가오는 일정이 없어요</b></div>`;
    }
    // 누르기 · 끌어 옮기기
    $$("[data-day]", b).forEach((c) => {
      c.addEventListener("click", (e) => { const ev = e.target.closest("[data-ev]"), lg = e.target.closest("[data-log]"); if (lg) { location.hash = "#log/edit/" + lg.dataset.log; return; } if (ev) eventForm(c.dataset.day, D.events.find((x) => x.id === ev.dataset.ev)); else eventForm(c.dataset.day); });
      c.addEventListener("dragover", (e) => { e.preventDefault(); c.classList.add("over"); });
      c.addEventListener("dragleave", () => c.classList.remove("over"));
      c.addEventListener("drop", (e) => { e.preventDefault(); c.classList.remove("over"); const id = e.dataTransfer.getData("text/plain"), ev = D.events.find((x) => x.id === id); if (ev && ev.date !== c.dataset.day) { ev.date = c.dataset.day; save(); toast(`${fmtD(ev.date)}로 옮겼어요`); V.cal(); } });
    });
    $$("[data-ev]", b).forEach((el) => el.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", el.dataset.ev); }));
    $$("[data-evl]", b).forEach((el) => el.onclick = () => { const ev = D.events.find((x) => x.id === el.dataset.evl); eventForm(ev.date, ev); });
  };
  function eventForm(date, ev) {
    const MAIN = mainCtx(), M = window.KLTools && KLTools.md;
    let type = ev ? ev.type : "train", pids = ev ? [...(ev.pids || [])] : [], days = [new Date(date + "T00:00").getDay()], ctx = ev ? ev.ctx || MAIN : cfil || MAIN, mdSel = null, mdOpen = false;
    let th = ev ? ev.theme || ((ev.title || "").match(/^#([GSA])-/) || [])[1] || "" : "", own = !!(ev && ev.type === "train" && ev.title && !/^#[GSA]-\d+/.test(ev.title));
    const TIMES = ["07:00", "09:00", "10:00", "14:00", "16:00", "18:00", "19:30"];
    const isM = () => !ctx || ctx === MAIN;
    drawer(ev ? "일정 고치기" : "일정 추가", `
      <div class="golinks" id="eGo"></div>
      <div class="ef-sec"><p class="ef-k"><b>1</b>어느 일정</p><div class="ef-who" id="eC"></div></div>
      <div class="ef-sec"><p class="ef-k"><b>2</b>무엇</p><div class="ef-types" id="eT">${ETYPES.map(([k, n, c]) => `<button type="button" data-t="${k}" class="${k === type ? "on" : ""}" style="--c:${c}">${n}</button>`).join("")}</div>
        <div id="eOpp"></div><div id="eTh"></div>
        <label class="fld" id="eXw"><span>제목</span><input class="inp" id="eX" value="${esc(ev ? ev.title : "")}" placeholder="예) 본 팀 훈련 · 골 디펜스" /></label></div>
      <div class="ef-sec"><p class="ef-k"><b>3</b>언제</p><div class="form2"><label class="fld"><span>날짜</span><input class="inp mono" type="date" id="eD" value="${ev ? ev.date : date}" /></label><label class="fld"><span>시간</span><input class="inp mono" type="time" id="eH" value="${ev ? ev.time || "" : ""}" /></label></div>
        <div class="ef-times" id="eTm">${TIMES.map((t) => `<button type="button" data-tm="${t}">${t}</button>`).join("")}<button type="button" data-tm="">종일</button></div></div>
      <div id="eMd"></div>
      <details class="ef-more" ${ev && (ev.place || ev.memo || (ev.pids || []).length) ? "open" : ""}><summary>선수 · 장소 · 메모</summary>
        <div class="fld"><span>선수 (선택)</span><div class="chips" id="eP">${D.players.map((p) => `<button data-p="${p.id}" class="${pids.includes(p.id) ? "on" : ""}">${avaHtml(p)}${esc(p.n)}</button>`).join("")}</div></div>
        <div class="form2"><label class="fld"><span>장소</span><input class="inp" id="eL" list="eLs" value="${esc(ev ? ev.place || "" : "")}" placeholder="예) 강진 종합운동장 B구장" /><datalist id="eLs">${[...new Set(D.events.map((x) => x.place).filter(Boolean))].map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label><label class="fld"><span>메모</span><input class="inp" id="eM" value="${esc(ev ? ev.memo || "" : "")}" placeholder="준비물 · 인원" /></label></div></details>
      ${ev ? (ev.series ? `<p class="note">매주 반복되는 일정이에요. 고치면 이 날짜만 바뀌어요.</p>` : "") : `<details id="rep" class="ef-more"><summary>↻ 매주 반복</summary><div class="fld" style="margin-top:10px"><span>요일</span><div class="chips" id="eW">${WD.map((w, i) => `<button data-w="${i}" class="${days.includes(i) ? "on" : ""}">${w}</button>`).join("")}</div></div><label class="fld" style="margin-top:10px"><span>언제까지</span><input class="inp mono" type="date" id="eU" /></label></details>`}`,
      `${ev ? `<button class="b ghost danger" id="eDel">지우기</button>${ev.series ? `<button class="b ghost danger" id="eDelS">반복 전체 지우기</button>` : ""}` : ""}<span class="sp"></span><button class="b pri" id="eOk">저장</button>`, (d, close) => {
        const X = $("#eX", d);
        const ctxDraw = () => {
          const subs = ctxList().filter((c) => c !== MAIN);
          $("#eC", d).innerHTML = `<button type="button" data-c="${esc(MAIN)}" class="ef-main ${isM() ? "on" : ""}" style="--c:${ctxColor(MAIN)}"><em>본 팀</em><b>${esc(MAIN)}</b><small>매치데이 · 훈련 · MD 강도 추천</small></button>
            <div class="ef-subs"><small>부수 일정 · MD 계산에 안 들어가요</small><div class="chips">${subs.map((c) => `<button type="button" data-c="${esc(c)}" class="${c === ctx ? "on" : ""}"><i style="width:9px;height:9px;border-radius:2px;background:${ctxColor(c)}"></i>${esc(c)}</button>`).join("")}<button type="button" data-cn class="ghost">+ 새 구분</button></div></div>`;
          $$("#eC [data-c]", d).forEach((b) => b.onclick = () => { ctx = b.dataset.c; if (!isM() && /레슨/.test(ctx) && type === "train") setType("lesson"); if (isM() && type === "lesson") setType("train"); ctxDraw(); mdDraw(); });
          $("#eC [data-cn]", d).onclick = (e) => { const w = document.createElement("input"); w.className = "inp"; w.placeholder = "예) 대표팀 소집 · 학교 일정"; w.style.width = "210px"; e.currentTarget.replaceWith(w); w.focus();
            const ok = () => { const v = w.value.trim(); if (v && !ctxList().includes(v)) { D.ctxs.push(v); save(); } if (v) ctx = v; ctxDraw(); mdDraw(); };
            w.onkeydown = (k) => { if (k.key === "Enter") { k.preventDefault(); ok(); } if (k.key === "Escape") { k.stopPropagation(); ctxDraw(); } }; w.onblur = ok; };
        };
        const oppDraw = () => {
          const o = $("#eOpp", d);
          if (type !== "game") { o.innerHTML = ""; return; }
          const cur = (X.value.match(/^vs\s+(.*)$/) || [])[1] || "";
          o.innerHTML = `<label class="fld"><span>상대</span><input class="inp" id="eO" value="${esc(cur)}" placeholder="예) 예시고" /></label>`;
          $("#eO", d).oninput = (e) => { if (!X.value || /^vs\s/.test(X.value)) X.value = e.target.value ? "vs " + e.target.value : ""; };
        };
        const setType = (t) => { type = t; $$("#eT button", d).forEach((x) => x.classList.toggle("on", x.dataset.t === t)); oppDraw(); thDraw(); };
        // 훈련 주제 (12/29): 3 큰 틀(골 디펜스 · 스페이스 디펜스 · 어택킹 게임) → 프로그램 누르기 · 직접 적기 · 지난 일지에서 가져오기
        const thDraw = () => {
          const box = $("#eTh", d), w = $("#eXw", d);
          if (type !== "train") { box.innerHTML = ""; w.hidden = false; return; }
          const progs = th ? D.programs[th] || [] : [], logs = D.logs.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
          box.innerHTML = `<div class="ef-th">${THEMES.map((t) => `<button type="button" data-th="${t.k}" class="${th === t.k ? "on" : ""}" style="--c:${t.c}"><b>${t.n}</b><small>${t.ko}</small></button>`).join("")}</div>
            ${th ? `<div class="ef-progs">${progs.map((n, i) => { const no = `#${th}-${pad2(i + 1)}`; return `<button type="button" data-pg="${i}" class="${X.value.startsWith(no + " ") ? "on" : ""}" style="--c:${TH(th).c}"><i>${no}</i>${esc(n)}</button>`; }).join("")}</div>` : `<p class="sub ef-hint">큰 틀을 누르면 그 안의 훈련 주제가 나와요</p>`}
            <div class="ef-thx"><button type="button" class="b sm ${own ? "pri" : "ghost"}" data-own>✎ 직접 적기</button><select class="inp" id="eImp"><option value="">↓ 지난 일지에서 가져오기</option>${logs.map((l) => `<option value="${l.id}">${fmtD(l.date)} · ${esc(l.no)} ${esc(l.ko || "")}</option>`).join("")}</select></div>`;
          w.hidden = !own; if (own) X.placeholder = th ? `${TH(th).ko} · 주제를 직접 적어요` : "주제를 직접 적어요";
          $$("[data-th]", box).forEach((b) => b.onclick = () => { th = th === b.dataset.th ? "" : b.dataset.th; thDraw(); });
          $$("[data-pg]", box).forEach((b) => b.onclick = () => { const i = +b.dataset.pg; X.value = `#${th}-${pad2(i + 1)} ${progs[i]}`; own = false; thDraw(); goDraw(); });
          $("[data-own]", box).onclick = () => { own = !own; if (own && /^#[GSA]-\d+ /.test(X.value)) X.value = ""; thDraw(); if (own) X.focus(); };
          $("#eImp", box).onchange = (e) => { const l = D.logs.find((x) => x.id === e.target.value); if (!l) return; th = l.theme || th; X.value = `${l.no} ${l.ko || ""}`.trim(); own = false; thDraw(); toast("지난 일지 주제를 가져왔어요"); };
        };
        const mdDraw = () => {
          const box = $("#eMd", d), dt = $("#eD", d).value || date, x = gkMdDay(dt);
          let md = x.md || ""; if (isM() && type === "game") md = "MD";
          const tag = (m, c) => `<span class="gk-mdtag" style="--ic:${c}">${m === "MD" ? "⚽ MD" : m}</span>`;
          if (!M) { box.innerHTML = ""; return; }
          if (!isM()) {
            const g = md && md !== "MD" ? M.guide(md) : null;
            const tip = md === "MD" ? "본 팀 경기 날이에요 · 레슨 · 개인 훈련은 쉬거나 아주 가볍게" : md === "MD-1" ? "본 팀 경기 전날 · 짧고 가볍게 (강도 낮게)" : md === "MD+1" ? "본 팀 경기 다음 날 · 회복 위주로 가볍게" : g ? `본 팀 강도 ${M.INT_NAME[g.int]} 날 · 합쳐서 너무 무겁지 않게` : "본 팀 MD가 없는 날이에요";
            box.innerHTML = `<div class="ef-md sub2">${md ? tag(md, md === "MD" ? "#f4f4f2" : GK_INTC[x.int] || "#888") : ""}<div><b>부수 일정 · ${esc(ctx)}</b><small>${tip}</small></div></div>`; return;
          }
          if (type === "game") { box.innerHTML = `<div class="ef-md game">${tag("MD", "#f4f4f2")}<div><b>본 팀 경기 · 매치데이</b><small>저장하면 앞뒤 날 MD-1 · MD+1 … 이 자동으로 다시 붙어요</small></div></div>`; return; }
          if (!md) { box.innerHTML = `<div class="ef-md"><div><b>MD 없음</b><small>본 팀 경기를 넣으면 앞뒤 날에 MD가 자동으로 붙어요</small></div></div>`; return; }
          if (md === "MD") { box.innerHTML = `<div class="ef-md game">${tag("MD", "#f4f4f2")}<div><b>본 팀 경기 날</b><small>${esc(x.opp || "")} 경기 · 경기 전 몸풀기만</small></div></div>`; return; }
          const g = M.guide(md); if (!g) { box.innerHTML = ""; return; }
          const dd = new Date(dt + "T00:00"); dd.setDate(dd.getDate() - ((dd.getDay() + 6) % 7));
          const R = gkReport(ymd(dd)), pl = R && R.plan.find((q) => q.ds === dt);
          const INTL = { L: "l", M: "m", H: "h" }, rec = { int: INTL[(pl && pl.int) || g.int], type: GK_TBACK[g.type] || "", focus: (pl && pl.focus) || g.focus };
          const cur = mdSel || { int: x.int, type: x.type, focus: x.focus.length ? x.focus : [] };
          if (type !== "train") { box.innerHTML = `<div class="ef-md">${tag(md, GK_INTC[cur.int] || "#888")}<div><b>본 팀 ${md} · ${esc(cur.type || "")} · 강도 ${GK_INTN[cur.int] || "—"}</b><small>${esc(g.tip)}</small></div></div>`; return; }
          box.innerHTML = `<div class="ef-md pro"><div class="ef-mdh">${tag(md, GK_INTC[cur.int] || "#888")}<div><b>${md} · AI 추천</b><small>규칙 기반 · 참고용 · ${esc(g.tip)}</small></div><button type="button" class="b sm pri" id="eRec">추천대로</button></div>
            <div class="ef-rec">강도 <b style="color:${GK_INTC[rec.int]}">${GK_INTN[rec.int]}</b> · ${esc(rec.type)} · 다이빙 ${esc(String(g.dive))} · 위주 ${rec.focus.map((f) => esc(M.focusName(f))).join(" · ")}${pl && pl.extra && pl.extra.length ? ` <em>+ 우리 기록으로 더함: ${pl.extra.map((f) => esc(M.focusName(f))).join(" · ")}</em>` : ""}</div>
            <div class="gk-pk"><p>강도</p><div class="gk-ints">${["l", "m", "h"].map((k) => `<button type="button" data-ei="${k}" class="${cur.int === k ? "on" : ""}" style="--c:${GK_INTC[k]}">${GK_INTN[k]}</button>`).join("")}</div></div>
            <details class="ef-det" ${mdOpen ? "open" : ""}><summary>날 성격 · 위주 바꾸기</summary>
            <div class="gk-pk"><p>날 성격</p><div class="seg">${GK_TYPES.map((t) => `<button type="button" data-ety="${t}" class="${cur.type === t ? "on" : ""}">${t}</button>`).join("")}</div></div>
            <div class="gk-pk"><p>위주</p><div class="gk-fo">${M.FOCUS.map(([k, n]) => `<button type="button" data-efo="${k}" class="${cur.focus.includes(k) ? "on" : ""}">${esc(n)}</button>`).join("")}</div></div></details></div>`;
          const det = $(".ef-det", box); if (det) det.ontoggle = () => { mdOpen = det.open; };
          const upd = (k, v) => { mdSel = { ...cur, [k]: v }; mdDraw(); };
          $("#eRec", d).onclick = () => { mdSel = { ...rec, focus: rec.focus.slice() }; mdDraw(); toast("추천을 넣었어요 · 저장하면 MD 계획에도 들어가요"); };
          $$("[data-ei]", box).forEach((b) => b.onclick = () => upd("int", b.dataset.ei));
          $$("[data-ety]", box).forEach((b) => b.onclick = () => upd("type", b.dataset.ety));
          $$("[data-efo]", box).forEach((b) => b.onclick = () => { const f = new Set(cur.focus); f.has(b.dataset.efo) ? f.delete(b.dataset.efo) : f.add(b.dataset.efo); upd("focus", [...f]); });
        };
        ctxDraw(); oppDraw(); thDraw();
        $$("#eT button", d).forEach((b) => b.onclick = () => { setType(b.dataset.t); mdDraw(); });
        $$("#eTm button", d).forEach((b) => b.onclick = () => { $("#eH", d).value = b.dataset.tm; $$("#eTm button", d).forEach((x) => x.classList.toggle("on", x === b)); });
        $$("#eP button", d).forEach((b) => b.onclick = () => { const id = b.dataset.p; pids = pids.includes(id) ? pids.filter((x) => x !== id) : [...pids, id]; b.classList.toggle("on"); });
        $$("#eW button", d).forEach((b) => b.onclick = () => { const w = +b.dataset.w; days = days.includes(w) ? days.filter((x) => x !== w) : [...days, w]; b.classList.toggle("on"); });
        const del = $("#eDel", d); if (del) armDel(del, () => { D.events = D.events.filter((x) => x.id !== ev.id); save(); close(); V.cal(); });
        const delS = $("#eDelS", d); if (delS) armDel(delS, () => { D.events = D.events.filter((x) => x.series !== ev.series); save(); close(); V.cal(); });
        // 바로 하기: 종류에 맞춰 일지 · 경기 기록 · 측정 · 상담으로 바로 (이미 있으면 열기)
        const goDraw = () => {
          const dt = $("#eD", d).value || date, ps = pids.map(PL).filter(Boolean), L0 = D.logs.filter((l) => l.date === dt), M0 = D.matches.filter((m) => m.date === dt);
          const items = [];
          if (type === "train" || type === "lesson") { L0.forEach((l) => items.push([`일지 열기 · ${l.no} ${l.ko || ""}`, () => { location.hash = "#log/edit/" + l.id; }, 0])); items.push(["이 날 일지 쓰기", () => { const m = $("#eX", d).value.match(/^#([GSA])-(\d+)/); location.hash = "#log/new?date=" + dt + (m ? `&th=${m[1]}&pg=${+m[2]}` : th ? `&th=${th}` : ""); }, !L0.length]); }
          if (type === "game") { M0.forEach((m) => items.push([`경기 기록 열기 · vs ${m.opp} ${m.gf}:${m.ga}`, () => matchForm(m), 0])); if (!M0.length) items.push(["경기 기록 쓰기", () => matchForm(null, null, { date: dt, time: $("#eH", d).value, opp: ($("#eX", d).value.split("·")[0] || "").trim(), pids }), 1]); }
          if (type === "test" || type === "train" || type === "lesson") items.push([`이 날 측정하기${ps[0] ? " · " + ps[0].n : ""}`, () => { location.hash = `#lab/${dt}${ps[0] ? "/" + ps[0].id : ""}`; }, type === "test"]);
          if (type === "mind") (ps.length ? ps : []).forEach((p) => items.push([`상담 쓰기 · ${p.n}`, () => mindForm(p, dt), 1]));
          ps.slice(0, 4).forEach((p) => items.push([`${p.n} 보기`, () => { location.hash = "#p/" + p.id; }, 0, 1]));
          $("#eGo", d).innerHTML = items.length ? `<span class="sub">바로 하기</span>` + items.map(([t, , pri, ghost], i) => `<button class="b sm ${pri ? "pri" : ghost ? "ghost" : ""}" data-go="${i}">${esc(t)}</button>`).join("") : "";
          $$("[data-go]", $("#eGo", d)).forEach((b) => b.onclick = () => { const it = items[+b.dataset.go]; if (ev) saveQuiet(); close(); it[1](); });
        };
        const saveQuiet = () => { const v = { title: X.value.trim() || ev.title, type, ctx, place: $("#eL", d).value.trim(), date: $("#eD", d).value || ev.date, time: $("#eH", d).value, pids, memo: $("#eM", d).value.trim() }; Object.assign(ev, v); save(); };
        goDraw(); mdDraw(); $("#eD", d).addEventListener("change", () => { mdSel = null; goDraw(); mdDraw(); });
        $$("#eT button, #eP button", d).forEach((b) => b.addEventListener("click", () => setTimeout(goDraw)));
        $("#eOk", d).onclick = () => {
          const v = { title: X.value.trim(), type, ctx, place: $("#eL", d).value.trim(), date: $("#eD", d).value, time: $("#eH", d).value, pids, memo: $("#eM", d).value.trim() };
          if (type === "train") { v.theme = th; if (!v.title) v.title = th ? `${TH(th).ko} 훈련` : "훈련"; }
          if (!v.title || !v.date) return toast("제목과 날짜를 넣어 주세요");
          if (mdSel && isM() && type === "train") { D.mdPlan ||= {}; D.mdPlan[v.date] = { type: mdSel.type, int: mdSel.int, focus: mdSel.focus }; }
          if (ev) Object.assign(ev, v);
          else {
            const rep = $("#rep", d), until = $("#eU", d) && $("#eU", d).value;
            if (rep && rep.open && until && days.length) {
              const sid = uid(); let n = 0; const cur = new Date(v.date + "T00:00"), end = new Date(until + "T00:00");
              while (cur <= end && n < 200) { if (days.includes(cur.getDay())) { D.events.push({ id: uid(), ...v, date: ymd(cur), series: sid }); n++; } cur.setDate(cur.getDate() + 1); }
              toast(`매주 일정 ${n}개를 넣었어요`);
            } else D.events.push({ id: uid(), ...v });
          }
          save(); close(); V.cal();
        };
        X.focus();
      });
  }

  /* =========================================================
     영상 분석 메모: 어느 장면(시간) · 무엇 · 안 좋은 점 · 고칠 점
     ========================================================= */
  const SEGC = { "세이빙": "#ff6a3d", "크로스 · 공중볼": "#3fd0e0", "1대1": "#b49cff", "슈팅 순간": "#ffd23f", "근거리 반응": "#ff9f43", "포지셔닝": "#6fdc8c", "빌드업 · 발": "#4ea1ff" };
  const VTAGS = ["실점", "선방", "1대1", "공중볼 · 크로스", "포지셔닝", "셋 · 스텝", "빌드업 · 발", "소통", "기타"];
  const vnCard = (v) => { const p = PL(v.pid), bad = (v.scenes || []).filter((s) => s.bad); return `<div class="vnc" data-vn="${v.id}"><div class="h"><span class="pill"><i style="--c:${v.kind === "경기" ? "var(--or)" : "var(--acc)"}"></i>${esc(v.kind || "영상")}</span><b class="num">${fmtD(v.date)}</b><b>${esc(v.title || "")}</b><span style="flex:1"></span><span class="sub">${p ? esc(p.n) + " · " : ""}${v.tele ? `그림 ${(v.tele.items || []).length} · ` : ""}장면 ${(v.scenes || []).length} · 안 좋음 ${bad.length}</span></div>${v.thumb ? `<img class="vnth" src="${esc(v.thumb)}" alt="" loading="lazy" />` : ""}
    ${(v.scenes || []).slice(0, 3).map((s) => `<div class="scn ${s.bad ? "bad" : "ok"}"><b class="num">${esc(s.t || "--:--")}</b><span class="tg">${esc(s.tag || "")}</span><span>${esc(s.what || "")}${s.bad ? ` — <em>${esc(s.bad)}</em>` : ""}${s.fix ? ` → ${esc(s.fix)}` : ""}</span></div>`).join("")}${v.sum ? `<p class="sub" style="margin:8px 0 0">${esc(v.sum)}</p>` : ""}</div>`; };
  let VN = null, vurl = "", vfile = null;
  const tfmt = (s) => `${pad2(Math.floor(s / 60))}:${pad2(Math.floor(s % 60))}`;
  const tsec = (t) => { const m = String(t || "").match(/(\d+):(\d+)/); return m ? +m[1] * 60 + +m[2] : null; };
  V.video = (arg) => {
    if (arg && arg.startsWith("new")) { const pid = arg.split("/")[1] || ""; VN = { id: uid(), pid, date: today(), kind: "경기", title: "", matchId: "", scenes: [], sum: "" }; history.replaceState(null, "", "#video/" + VN.id); return vnEdit(); }
    if (arg) {
      const v = (D.vnotes || []).find((x) => x.id === arg), dr = PD.take("vn", arg);
      if (!VN || VN.id !== arg) { if (dr) { VN = dr; setTimeout(() => toast(v ? "저장 안 한 고친 내용을 불러왔어요" : "쓰던 영상 분석을 불러왔어요"), 50); } else if (v) VN = JSON.parse(JSON.stringify(v)); else { location.hash = "#video"; return; } }
      return vnEdit();
    }
    const list = (D.vnotes || []).slice().sort((a, b) => b.date.localeCompare(a.date)), dr = PD.get("vn"), drSaved = dr && (D.vnotes || []).find((x) => x.id === dr.id);
    main().innerHTML = hd("Video Analysis", "분석영상", "영상을 보며 장면마다 시간 · 무엇을 봤는지 · 안 좋은 점 · 고칠 점 · 선수 화면과 리포트에 같이 들어가요", `<a class="b pri" href="#video/new">${ic("plus")}새 영상 분석</a>`) +
      (dr ? `<a class="resume" href="#video/${dr.id}"><span class="k">이어 쓰기 · ${agoTxt(dr._at || Date.now())} 임시 저장</span><b>${esc(dr.title || "제목 없는 영상 분석")}</b><span class="sub">${drSaved ? "저장한 뒤 고친 내용이 있어요" : "아직 저장 안 함"} · 장면 ${(dr.scenes || []).length}</span><span class="sp"></span><button class="b ghost sm" id="drX">버리기</button></a>` : "") +
      (list.length ? `<div class="vnl">${list.map(vnCard).join("")}</div>` : `<div class="empty"><b>아직 영상 분석이 없어요</b><span>[새 영상 분석] → 영상 열기 → 선수 표시 · 화살표 · 스포트라이트로 그리고 → 장면마다 안 좋은 점 · 고칠 점</span></div>`);
    $$("[data-vn]").forEach((c) => c.onclick = () => { location.hash = "#video/" + c.dataset.vn; });
    const dx = $("#drX"); if (dx) dx.onclick = (e) => { e.preventDefault(); e.stopPropagation(); PD.clear("vn"); persist(); V.video(); };
  };
  // 영상 분석 = 들어가면 바로 편집기(그림 · AI 추적 · 효과)가 이 화면 안에 · 아래는 장면별 안 좋은 점 · 고칠 점 · 총평
  const stVid = () => { const fr = $("#stHost iframe"); try { const vs = [...fr.contentDocument.querySelectorAll("video")]; return vs.sort((a, b) => b.clientWidth - a.clientWidth)[0] || null; } catch { return null; } };
  function vnEdit() {
    const v = VN, host = $("#stHost");
    if (host && host.dataset.id === v.id) return vnLow();
    main().innerHTML = `<div class="vnhead"><a href="#video" class="b ghost sm">${ic("back")}분석영상</a><h1 id="vnTitle">${esc(v.title || "새 영상 분석")}</h1><span class="sp"></span><span class="sub" id="vnState"></span><span id="vnActs"></span></div>
      <div class="sthost" id="stHost" data-id="${esc(v.id)}"><iframe src="studio.html?v=20261225h&inline=1#/analysis/${encodeURIComponent(v.id)}/edit" title="영상 분석 도구" allow="fullscreen; clipboard-write"></iframe></div>
      <div id="vnLow"></div>`;
    vnLow();
  }
  function vnLow() {
    const v = VN, savedV = (D.vnotes || []).find((x) => x.id === v.id), saved = !!savedV, rows = v.pid ? gkRows(v.pid) : [];
    PD.queue("vn", v, savedV);
    const t = $("#vnTitle"); if (t) t.textContent = v.title || "새 영상 분석";
    $("#vnState").textContent = v.tele ? `그림 ${(v.tele.items || []).length} · 추적 선수 ${(v.tele.trackers || []).length}${v.video && v.video.name ? " · " + v.video.name : ""}` : v.video && v.video.name ? v.video.name : "";
    $("#vnActs").innerHTML = `${saved ? `<button class="b ghost danger sm" id="vDel">지우기</button>` : ""}<button class="b pri" id="vSave">저장</button>`;
    $("#vnLow").innerHTML = `<div class="vninfo panel"><div class="pb">
        <div class="fld"><span>선수</span><div class="chips" id="vP">${D.players.map((p) => `<button data-p="${p.id}" class="${v.pid === p.id ? "on" : ""}">${avaHtml(p)}${esc(p.n)}</button>`).join("")}</div></div>
        <div class="form3"><label class="fld"><span>제목</span><input class="inp" data-v="title" value="${esc(v.title)}" placeholder="예) vs 인천 현대제철 후반 · 크로스 상황" /></label>
          <label class="fld"><span>날짜</span><input class="inp mono" type="date" data-v="date" value="${v.date}" /></label>
          <div class="fld"><span>영상 종류</span><div class="seg" id="vK">${["경기", "훈련", "측정"].map((k) => `<button data-k="${k}" class="${v.kind === k ? "on" : ""}">${k}</button>`).join("")}</div></div>
          ${v.kind === "경기" ? `<label class="fld"><span>어느 경기</span><select class="inp" data-v="matchId"><option value="">고르기</option>${rows.map((r) => `<option value="${r.m.id}" ${v.matchId === r.m.id ? "selected" : ""}>${fmtD(r.m.date)} vs ${esc(r.m.opp)} ${r.m.gf}:${r.m.ga}</option>`).join("")}</select></label>` : ""}</div>
      </div></div>
      <div class="sech2"><h2 class="sech">Scenes <b>장면별 피드백 ${v.scenes.length}</b></h2><span class="sub">위 도구에서 그리고 저장하면 그린 시간이 장면으로 들어와요 · [보기]를 누르면 그 장면으로 가요</span><span class="sp"></span><button class="b pri sm" id="vNow">${ic("plus")}지금 장면 추가</button></div>
      <div class="scenes">${v.scenes.map((s, i) => `<div class="scrow ${s.bad ? "bad" : ""}">
          <div class="t"><input class="inp mono" data-s="${i}" data-f="t" value="${esc(s.t || "")}" placeholder="12:40" ${s.tools ? `title="그림: ${esc(s.tools)}"` : ""} /><button class="b sm ghost" data-seek="${i}">보기</button></div>
          <select class="inp" data-s="${i}" data-f="tag">${VTAGS.map((t) => `<option ${s.tag === t ? "selected" : ""}>${t}</option>`).join("")}</select>
          <input class="inp" data-s="${i}" data-f="what" value="${esc(s.what || "")}" placeholder="어떤 장면 (예: 오른쪽 크로스 · 니어 쇄도)" />
          <input class="inp bad" data-s="${i}" data-f="bad" value="${esc(s.bad || "")}" placeholder="안 좋은 점 (비우면 좋은 장면)" />
          <input class="inp" data-s="${i}" data-f="fix" value="${esc(s.fix || "")}" placeholder="고칠 점 · 다음 훈련" />
          <button class="b sm ghost" data-rm="${i}" aria-label="장면 빼기">${ic("x")}</button></div>`).join("") || `<div class="sub">영상을 보다가 [지금 장면 추가] · 또는 위 도구에서 그림을 그리고 저장</div>`}</div>
      <label class="fld" style="margin-top:16px"><span>총평 · 선수에게 줄 말</span><textarea class="inp" data-v="sum" rows="3">${esc(v.sum || "")}</textarea></label>`;
    const q = () => PD.queue("vn", v, (D.vnotes || []).find((x) => x.id === v.id));
    $$("#vP button").forEach((b) => b.onclick = () => { v.pid = b.dataset.p; vnLow(); });
    $$("#vK button").forEach((b) => b.onclick = () => { v.kind = b.dataset.k; vnLow(); });
    $$("#vnLow [data-v]").forEach((i) => { const up = () => { v[i.dataset.v] = i.value; if (i.dataset.v === "title") $("#vnTitle").textContent = i.value || "새 영상 분석"; q(); }; i.addEventListener("input", up); i.addEventListener("change", up); });
    $$("[data-s]").forEach((i) => { const up = () => { v.scenes[+i.dataset.s][i.dataset.f] = i.value; if (i.dataset.f === "bad") i.closest(".scrow").classList.toggle("bad", !!i.value); q(); }; i.addEventListener("input", up); i.addEventListener("change", up); });
    $("#vNow").onclick = () => { const vd = stVid(); if (vd) vd.pause(); v.scenes.push({ t: tfmt(vd ? vd.currentTime : 0), tag: "기타", what: "", bad: "", fix: "" }); v.scenes.sort((a, b) => (tsec(a.t) ?? 0) - (tsec(b.t) ?? 0)); vnLow(); };
    $$("[data-seek]").forEach((b) => b.onclick = () => { const sec = tsec(v.scenes[+b.dataset.seek].t), vd = stVid(); if (vd && sec != null) { vd.currentTime = sec; $("#stHost").scrollIntoView({ behavior: "smooth", block: "start" }); } else toast("위 도구에서 영상을 먼저 열어 주세요"); });
    $$("[data-rm]").forEach((b) => b.onclick = () => { v.scenes.splice(+b.dataset.rm, 1); vnLow(); });
    $("#vSave").onclick = () => { if (!v.pid) return toast("선수를 골라 주세요"); D.vnotes ||= []; const i = D.vnotes.findIndex((x) => x.id === v.id); const c = JSON.parse(JSON.stringify(v)); if (i >= 0) D.vnotes[i] = c; else D.vnotes.push(c); PD.clear("vn"); save(); toast("영상 분석을 저장했어요 · 선수 화면에도 붙었어요"); vnLow(); };
    const del = $("#vDel"); if (del) armDel(del, () => { D.vnotes = D.vnotes.filter((x) => x.id !== v.id); VN = null; PD.clear("vn"); save(); location.hash = "#video"; });
  }

  /* ---------- 영상 편집기 (싸카매니저 영상룸 편집기를 그대로 · studio.html 을 큰 창으로) ----------
     편집기는 Firestore 대신 KLStudioHost 로 읽고 저장 → 이 영상 분석(D.vnotes)의 tele · thumb 에 */
  const vnById = (id) => (VN && VN.id === id ? VN : null) || (D.vnotes || []).find((x) => x.id === id) || null;
  const idOfPath = (p) => String(p || "").split("/").pop();
  window.KLStudioHost = {
    me: () => (me ? { uid: me.id, name: coachName() } : null),
    file: (id) => (VN && VN.id === id ? vfile : null),
    setFile(id, f) {
      if (!f) return; if (VN && VN.id === id) vfile = f;
      const meta = { local: true, name: f.name, size: f.size, type: f.type };
      [VN && VN.id === id ? VN : null, (D.vnotes || []).find((x) => x.id === id)].filter(Boolean).forEach((v) => { v.video = meta; if (!v.title) v.title = f.name.replace(/\.[^.]+$/, ""); });
      if (VN && VN.id === id && $("#vnLow")) vnLow();
    },
    get(path) {
      if (!/\/posts\//.test(path)) return null;
      const v = vnById(idOfPath(path)); if (!v) return null;
      return { type: "analysis", mode: "clip", title: v.title || "영상 분석", opponent: v.opp || "", date: v.date, tele: v.tele || undefined, thumb: v.thumb || "", shareUrl: v.shareUrl || "",
        video: v.video || { local: true, name: (vfile && vfile.name) || "", size: vfile ? vfile.size : 0, type: vfile ? vfile.type : "video/mp4" }, authorUid: me.id, authorName: coachName(), createdAt: { toMillis: () => Date.now(), toDate: () => new Date() } };
    },
    list(path) { if (/members$/.test(path)) return D.players.map((p) => ({ id: p.id, name: p.n, number: p.no || "", role: "player", approved: true })); return []; },
    add() { return { id: uid() }; },
    update(path, data) {
      const id = idOfPath(path);
      if (VN && VN.id === id && !(D.vnotes || []).some((x) => x.id === id)) { D.vnotes ||= []; D.vnotes.push(JSON.parse(JSON.stringify(VN))); } // 그림을 저장하면 영상 분석도 같이 생김
      const targets = [VN && VN.id === id ? VN : null, (D.vnotes || []).find((x) => x.id === id)].filter(Boolean);
      if (!targets.length) return;
      for (const v of targets) {
        if (data.tele) v.tele = data.tele; if (data.thumb) v.thumb = data.thumb; if ("shareUrl" in data) v.shareUrl = data.shareUrl || ""; if (data.title) v.title = data.title;
        if (data.tele) { // 그림 시간 → 장면 칸 (없는 시간만 더함, 내가 쓴 칸은 그대로)
          const have = new Set((v.scenes || []).map((x) => x.t)); v.scenes ||= [];
          ssScenes(data.tele).forEach((x) => { if (!have.has(x.t)) v.scenes.push(x); });
          v.scenes.sort((a, b) => (tsec(a.t) ?? 0) - (tsec(b.t) ?? 0));
        }
      }
      PD.clear("vn"); save(); toast("그림을 저장했어요 · 그린 시간은 아래 장면 칸에"); if (VN && VN.id === id && $("#vnLow")) vnLow();
    },
    del(path) { const id = idOfPath(path); D.vnotes = (D.vnotes || []).filter((x) => x.id !== id); if (VN && VN.id === id) VN = null; save(); this.close(true); },
    close() { location.hash = "#video"; },
  };
  /* ---------- 싸카매니저 영상룸 → 영상 분석 (내 싸카매니저 계정으로 읽기만) ---------- */
  const SSAKA = { apiKey: "AIzaSyCgfjnUtcy6iicv9rFaYuVzjlm0BOFWBxs", authDomain: "ssaka-manager.firebaseapp.com", projectId: "ssaka-manager" }, SSAKA_URL = "https://www.ssakamanager.co.kr";
  const SS_TOOL = { track: "선수 표시", arrow: "화살표", link: "선수 연결", shape: "영역", measure: "거리", speed: "스프린트", xg: "xG", vision: "시야", move: "선수 옮기기", zoom: "돋보기", light: "스포트라이트", beam: "스포트라이트", spot: "스포트라이트", offside: "오프사이드", timer: "스톱워치", freeze: "멈춤", slow: "천천히", disc: "선수 표시" };
  const ssTag = (t) => /실점|먹|골 ?허용/.test(t) ? "실점" : /선방|세이브|막/.test(t) ? "선방" : /1 ?대 ?1|일대일|1v1/i.test(t) ? "1대1" : /크로스|공중|하이볼|코너|헤더|펀칭/.test(t) ? "공중볼 · 크로스" : /위치|포지션|각도|각 좁|라인|뒷공간|스위퍼/.test(t) ? "포지셔닝" : /스텝|셋|준비|자세/.test(t) ? "셋 · 스텝" : /패스|빌드업|킥|발|롱볼|전개/.test(t) ? "빌드업 · 발" : /콜|소통|말|지시|외치/.test(t) ? "소통" : "기타";
  async function ssApp() {
    await fbAuth(); const nm = "ssaka-" + (me ? me.id : "x");
    const app = firebase.apps.find((a) => a.name === nm) || firebase.initializeApp(SSAKA, nm);
    await new Promise((r) => { const off = app.auth().onAuthStateChanged(() => { off(); r(); }); }); return app;
  }
  async function ssPosts(app) {
    const u = app.auth().currentUser, fs = app.firestore(), pr = await fs.collection("users").doc(u.uid).get(), tid = pr.exists && pr.data().teamId;
    if (!tid) { const e = new Error("팀이 없는 계정이에요"); e.code = "noteam"; throw e; }
    const [tm, q] = await Promise.all([fs.collection("teams").doc(tid).get().catch(() => null), fs.collection("teams").doc(tid).collection("posts").where("type", "==", "analysis").orderBy("createdAt", "desc").limit(60).get()]);
    return { team: { id: tid, name: tm && tm.exists ? tm.data().name || "" : "" }, posts: q.docs.map((d) => ({ id: d.id, ...d.data() })) };
  }
  // 그림을 시간으로 묶어 장면으로 (0.8초 안 = 한 장면) · 글자 그림은 '어떤 장면' 칸에
  function ssScenes(tele) {
    const all = [...((tele && tele.items) || [])].filter((x) => typeof x.t0 === "number" && isFinite(x.t0)).sort((a, b) => a.t0 - b.t0), g = [];
    for (const it of all) { const last = g[g.length - 1]; if (last && it.t0 - last.t0 <= 0.8) last.items.push(it); else g.push({ t0: it.t0, items: [it] }); }
    return g.map((sc) => {
      const texts = sc.items.filter((x) => x.k === "text" && x.t).map((x) => String(x.t).replace(/\s+/g, " ").trim()), cnt = {};
      sc.items.filter((x) => x.k !== "text" && x.k !== "freeze").forEach((x) => { const n = SS_TOOL[x.k] || x.k; cnt[n] = (cnt[n] || 0) + 1; });
      const hold = Math.max(0, ...sc.items.map((x) => +x.hold || 0)), tools = [...Object.entries(cnt).map(([n, c]) => (c > 1 ? `${n} ${c}` : n)), ...(hold ? [`멈춤 ${hold}초`] : [])].join(" · "), txt = texts.join(" / ");
      return { t: tfmt(sc.t0), tag: ssTag(txt), what: (txt || tools).slice(0, 200), bad: "", fix: "", tools, ss: +sc.t0.toFixed(2) };
    });
  }
  function ssToVn(post, team, pid, old) {
    const scenes = ssScenes(post.tele), prev = old ? old.scenes || [] : [];
    // 다시 가져오기: 같은 시간 장면에 내가 쓴 안 좋은 점 · 고칠 점은 그대로
    scenes.forEach((x) => { const o = prev.find((y) => y.t === x.t); if (o) { x.bad = o.bad || ""; x.fix = o.fix || ""; if (o.tag && o.tag !== "기타") x.tag = o.tag; if (o.what && o.what !== x.what && !o.tools) x.what = o.what; } });
    const kept = prev.filter((y) => !y.tools && !scenes.some((x) => x.t === y.t));
    return { ...(old || {}), id: old ? old.id : uid(), pid: pid || (old && old.pid) || "", date: (old && old.date) || post.date || today(), kind: (old && old.kind) || (post.mode === "match" ? "경기" : "훈련"), title: (old && old.title) || post.title || "싸카매니저 영상",
      matchId: (old && old.matchId) || "", scenes: [...scenes, ...kept].sort((a, b) => (tsec(a.t) ?? 0) - (tsec(b.t) ?? 0)), sum: (old && old.sum) || "",
      tele: post.tele ? JSON.parse(JSON.stringify(post.tele)) : (old && old.tele) || undefined, thumb: post.thumb || (old && old.thumb) || "", video: post.video && post.video.local ? { local: true, name: post.video.name || "", size: post.video.size || 0, type: post.video.type || "" } : (old && old.video) || undefined,
      src: { app: "ssaka", id: post.id, team: team.id, teamName: team.name, at: Date.now(), items: ((post.tele && post.tele.items) || []).length, scenes: scenes.length, video: (post.video && post.video.name) || "", link: (post.video && post.video.link && post.video.link.url) || post.videoUrl || "", thumb: post.thumb || "", opp: post.opponent || "" } };
  }
  async function ssImport(reVn) {
    let app = null, data = null, tab = "clip", pick = null, pid = reVn ? reVn.pid : "";
    const close = drawer("싸카매니저 영상룸에서 가져오기", `<div id="ssB"><div class="sync-load"><i></i><b>싸카매니저 연결 중…</b></div></div>`, `<span class="sub" id="ssF"></span><span class="sp"></span><button class="b ghost" data-close>닫기</button>`, (d, c) => { $("[data-close]", $("footer", d)).onclick = c; });
    const B = () => $("#ssB");
    const loginView = (msg = "") => {
      B().innerHTML = `<p class="sub" style="margin-top:0">싸카매니저 <b>코치 계정</b>으로 한 번 로그인하면, 영상룸에서 만든 선수 영상 분석(그림 · 글자 · 장면 시간)을 가져와요. 싸카매니저 기록은 <b>읽기만</b> 하고 바꾸지 않아요.</p>
        <form id="ssL" class="ssl"><label class="fld"><span>싸카매니저 이메일</span><input class="inp" type="email" id="ssE" autocomplete="username" required /></label>
        <label class="fld"><span>비밀번호</span><input class="inp" type="password" id="ssP" autocomplete="current-password" required /></label>
        <button class="b pri" type="submit">로그인하고 영상 목록 보기</button><button class="b ghost" type="button" id="ssG">구글 계정으로</button>
        <p class="login-msg" id="ssM">${esc(msg)}</p><p class="sub small">카카오로만 로그인하는 계정은 아직 여기서 연결이 안 돼요 · 이메일 계정이나 구글 계정으로 해 주세요</p></form>`;
      $("#ssL").onsubmit = async (e) => { e.preventDefault(); $("#ssM").textContent = "로그인 중…"; try { await app.auth().signInWithEmailAndPassword($("#ssE").value.trim(), $("#ssP").value); await load(); } catch (er) { $("#ssM").textContent = fbErr(er); } };
      $("#ssG").onclick = async () => { $("#ssM").textContent = "구글 창에서 로그인해 주세요…"; try { await app.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()); await load(); } catch (er) { $("#ssM").textContent = /unauthorized-domain/.test(er && er.code) ? "구글 로그인은 아직 이 사이트에서 막혀 있어요 · 이메일로 해 주세요" : /popup-closed|cancelled/.test(er && er.code) ? "" : fbErr(er); } };
    };
    const card = (p) => { const done = (D.vnotes || []).find((v) => v.src && v.src.id === p.id), n = ((p.tele && p.tele.items) || []).length;
      return `<button class="ssrow ${pick && pick.id === p.id ? "on" : ""}" data-ss="${p.id}">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" />` : `<span class="noimg">영상</span>`}<span class="tx"><b>${esc(p.title || "제목 없음")}</b><span class="sub">${esc(p.date || "")}${p.opponent ? " · vs " + esc(p.opponent) : ""} · 그림 ${n} · 장면 ${ssScenes(p.tele).length}${p.authorName ? " · " + esc(p.authorName) : ""}</span></span>${done ? `<em>가져옴</em>` : ""}</button>`; };
    const listView = () => {
      const ps = data.posts.filter((p) => (tab === "match" ? p.mode === "match" : p.mode !== "match"));
      const guess = (p) => { const names = [p.title || "", ...(((p.tele && p.tele.trackers) || []).map((t) => t.name || ""))].join(" "); const f = D.players.find((x) => x.n && names.includes(x.n)) || D.players.find((x) => x.n && x.n.length >= 2 && names.includes(x.n.slice(1))); return f ? f.id : ""; };
      if (pick && !pid) pid = guess(pick);
      B().innerHTML = `<div class="sshead"><span class="sub">${esc(app.auth().currentUser.email || "")} · ${esc(data.team.name || "내 팀")}</span><button class="b ghost sm" id="ssOut">다른 계정</button></div>
        <div class="seg" id="ssT"><button data-t="clip" class="${tab === "clip" ? "on" : ""}">선수 영상 ${data.posts.filter((p) => p.mode !== "match").length}</button><button data-t="match" class="${tab === "match" ? "on" : ""}">경기 영상 ${data.posts.filter((p) => p.mode === "match").length}</button></div>
        <div class="sslist">${ps.map(card).join("") || `<div class="sub">${tab === "match" ? "경기 영상" : "선수 영상"} 분석이 없어요</div>`}</div>
        ${pick ? `<div class="sspick"><p class="k">가져올 선수</p><div class="chips" id="ssPl">${D.players.map((p) => `<button data-p="${p.id}" class="${pid === p.id ? "on" : ""}">${avaHtml(p)}${esc(p.n)}</button>`).join("")}</div>
          <p class="sub">장면 ${ssScenes(pick.tele).length}개가 들어가요 · 글자 그림은 [어떤 장면] 칸으로 · 안 좋은 점 · 고칠 점은 가져온 뒤 적어요</p>
          <button class="b pri" id="ssDo">${ic("export")}${esc(pick.title || "이 영상")} 가져오기</button></div>` : ""}`;
      $("#ssOut").onclick = async () => { await app.auth().signOut(); data = null; pick = null; loginView(); };
      $$("#ssT button").forEach((b) => b.onclick = () => { tab = b.dataset.t; pick = null; listView(); });
      $$("[data-ss]").forEach((b) => b.onclick = () => { pick = data.posts.find((p) => p.id === b.dataset.ss); pid = reVn ? reVn.pid : ""; listView(); const sp = $(".sspick"); if (sp) sp.scrollIntoView({ block: "nearest", behavior: "smooth" }); });
      $$("#ssPl button").forEach((b) => b.onclick = () => { pid = b.dataset.p; listView(); });
      const go = $("#ssDo"); if (go) go.onclick = () => {
        if (!pid) return toast("선수를 골라 주세요");
        const old = reVn || (D.vnotes || []).find((v) => v.src && v.src.id === pick.id) || null, vn = ssToVn(pick, data.team, pid, old && old.src && old.src.id === pick.id ? old : reVn ? { ...reVn, title: "" } : null);
        D.vnotes ||= []; const i = D.vnotes.findIndex((x) => x.id === vn.id); if (i >= 0) D.vnotes[i] = vn; else D.vnotes.push(vn); PD.clear("vn"); save();
        VN = JSON.parse(JSON.stringify(vn)); close(); toast(`가져왔어요 · 장면 ${vn.scenes.length}개 · 안 좋은 점 · 고칠 점을 적어 주세요`);
        if (location.hash === "#video/" + vn.id) vnEdit(); else location.hash = "#video/" + vn.id;
      };
    };
    const load = async () => { B().innerHTML = `<div class="sync-load"><i></i><b>영상룸 목록 불러오는 중…</b></div>`;
      try { data = await ssPosts(app); if (reVn && reVn.src) { pick = data.posts.find((p) => p.id === reVn.src.id) || null; tab = pick && pick.mode === "match" ? "match" : "clip"; } listView(); }
      catch (er) { console.warn(er); if (er && er.code === "noteam") loginView("이 계정엔 싸카매니저 팀이 없어요 · 코치 계정으로 로그인해 주세요"); else if (/permission/.test(er && er.code)) loginView("이 계정으로는 영상룸을 볼 수 없어요 (권한)"); else B().innerHTML = `<div class="empty"><b>불러오지 못했어요</b><span>${esc(er && er.message || er)}</span></div>`; } };
    try { app = await ssApp(); } catch (er) { B().innerHTML = `<div class="empty"><b>싸카매니저에 연결하지 못했어요</b><span>인터넷 연결을 확인해 주세요</span></div>`; return; }
    if (app.auth().currentUser) load(); else loginView();
  }

  /* =========================================================
     선수 리포트 · 카톡: 이미지(PNG) · PDF · 글 복사
     ========================================================= */
  let H2C = null;
  // 이미지로 바꾸는 도구가 글자를 몇 px 아래로 그려서, 그 복사본에서만 글자를 위로 맞춤
  const H2C_FIX = ".kc-sk div{padding-top:3px!important;padding-bottom:13px!important}.kc-sk div b{top:3px!important}.kc-fb em,.kp,.kc-fb p{line-height:14px!important;padding-bottom:10px!important;box-sizing:border-box!important}.kc-id .no{line-height:62px!important;padding-bottom:10px!important;box-sizing:border-box}.kc-k div{padding:9px 0 19px!important}.kc-top{padding:9px 28px 19px!important}.rcard section h3 i{margin-top:9px}";
  const loadH2C = () => (H2C ||= new Promise((ok, no) => { if (window.html2canvas) return ok(window.html2canvas); const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"; s.onload = () => ok(window.html2canvas); s.onerror = () => { H2C = null; no(new Error("load")); }; document.head.append(s); }));
  function shareCard(p) {
    const o = { per: "1", ev: true, mt: true, lab: true, vid: true, msg: "" };
    let LW = null, MW = null;
    const build = () => {
      const since = o.per === "all" ? "0000" : ymd(new Date(Date.now() - (+o.per) * 31 * 864e5));
      const re = ratedEvals(p.id), e0 = evalsOf(p.id).find((e) => e.date >= since && hasFb(e)), rows = gkRows(p.id).filter((r) => r.m.date >= since), st = mstats(rows);
      const labs = D.metrics.filter((m) => m.cat === "측정").map((m) => cmpMetric(p.id, m)).filter((c) => c && c.last.d >= since);
      const vns = (D.vnotes || []).filter((v) => v.pid === p.id && v.date >= since).sort((a, b) => b.date.localeCompare(a.date));
      const scn = vns.flatMap((v) => (v.scenes || []).filter((s) => s.bad).map((s) => ({ ...s, d: v.date, ti: v.title }))).slice(0, 4);
      const per = o.per === "all" ? "전체 기간" : o.per === "1" ? "최근 한 달" : "최근 3개월";
      const pill = (c) => !c.m.b || !c.prev ? `<span class="kp n">—</span>` : c.st === "up" ? `<span class="kp up">▲ 좋아짐</span>` : c.st === "same" ? `<span class="kp n">비슷</span>` : `<span class="kp dn">▼ ${c.st === "low" ? "평균 아래" : "나빠짐"}</span>`;
      return `<div class="rcard" id="rcard">
        <div class="kc-top">${LW ? `<img src="${LW.data}" alt="KEEPER LAB" style="height:15px;display:block">` : "<span>KEEPER LAB</span>"}<span>GK REPORT</span></div>
        <div class="kc-id"><div class="no">${p.no !== "" && p.no != null ? esc(p.no) : "GK"}</div><div><h2>${esc(p.n)}</h2><p>${esc(p.team || "")}</p></div></div>
        <div class="kc-date">${per} · ${kd(today())}</div>
        ${o.mt && rows.length ? `<div class="kc-k">${[["경기", st.n, ""], ["평균 평점", st.rating ? st.rating.toFixed(1) : "—", ""], ["세이브율", st.svp != null ? st.svp.toFixed(0) : "—", "%"], ["실점", st.ga, ""]].map(([a, b, u]) => `<div><b>${b}<u>${u}</u></b><small>${a}</small></div>`).join("")}</div>` : ""}
        ${o.ev && re[0] ? `<section><h3><i></i>능력 평가<span>${EKIND[re[0].kind][0]} · ${re[0].kind === "month" ? kym(re[0].ym) : kd(re[0].date)}</span></h3>
          <div class="kc-avg"><b>${avgR(re[0].ratings).toFixed(1)}</b><span>/ 10 평균</span></div>
          <canvas id="rcRad"></canvas>
          <div class="kc-sk">${SKILLS.filter(([k]) => re[0].ratings[k]).map(([k, n]) => `<div><span>${n}</span><b>${re[0].ratings[k]}</b></div>`).join("")}</div></section>` : ""}
        ${o.ev && e0 && e0.fb ? `<section><h3><i></i>피드백<span>${EKIND[e0.kind][0]} · ${e0.kind === "month" ? kym(e0.ym) : kd(e0.date)}</span></h3>
          ${Object.keys(FB).filter((k) => e0.fb[k]).map((k) => `<div class="kc-fb ${k}"><em>${fbLabel(k, e0.kind)}</em><p>${esc(e0.fb[k])}</p></div>`).join("")}</section>` : ""}
        ${o.lab && labs.length ? `<section><h3><i></i>측정 기록<span>지난번과 비교</span></h3>
          ${labs.map((c) => `<div class="kc-m"><span class="n">${esc(c.m.n)}</span><b>${fmtV(c.last.v)}<u>${esc(c.m.u)}</u></b><span class="p">${c.prev ? "지난 " + fmtV(c.prev.v) : ""}</span>${pill(c)}</div>`).join("")}</section>` : ""}
        ${o.vid && scn.length ? `<section><h3><i></i>영상에서 고칠 장면</h3>${scn.map((s) => `<div class="kc-v"><div class="t"><b>${esc(s.t || "--:--")}</b><small>${kd(s.d)}</small></div><div><p class="w">${esc(s.tag || "")}${s.what ? " · " + esc(s.what) : ""}</p><p class="kb">${esc(s.bad)}</p>${s.fix ? `<p class="f">→ ${esc(s.fix)}</p>` : ""}</div></div>`).join("")}</section>` : ""}
        ${o.msg ? `<section class="kc-msg"><h3><i></i>코치 한마디</h3><p>${esc(o.msg)}</p></section>` : ""}
        <div class="kc-foot"><span class="kc-co">${MW ? `<img src="${MW.data}" alt="" style="height:26px;display:block">` : ""}<b>${esc(coachName())}</b></span><span>KEEPER LAB</span></div></div>`;
    };
    const text = () => {
      const re = ratedEvals(p.id)[0], e0 = evalsOf(p.id).find(hasFb), rows = gkRows(p.id).slice(0, 3);
      const L = [`[KEEPER LAB] ${p.n} 선수 피드백 (${today().replace(/-/g, ".")})`, ""];
      if (re) L.push(`■ 능력 평가 ${avgR(re.ratings).toFixed(1)}/10`, SKILLS.filter(([k]) => re.ratings[k]).map(([k, n]) => `${n} ${re.ratings[k]}`).join(" · "), "");
      if (e0 && e0.fb) Object.keys(FB).filter((k) => e0.fb[k]).forEach((k) => L.push(`■ ${fbLabel(k, e0.kind)}: ${e0.fb[k]}`));
      if (rows.length) L.push("", "■ 최근 경기", ...rows.map(({ m, g }) => `${fmtD(m.date)} vs ${m.opp} ${m.gf}:${m.ga} · 평점 ${g.rating || "-"}`));
      const labs = D.metrics.filter((m) => m.cat === "측정").map((m) => cmpMetric(p.id, m)).filter(Boolean);
      if (labs.length) L.push("", "■ 측정", ...labs.map((c) => `${c.m.n} ${fmtV(c.last.v)}${c.m.u}${c.prev ? ` (지난 ${fmtV(c.prev.v)} · ${c.m.b ? ST[c.st][0] : ""})` : ""}`));
      if (o.msg) L.push("", o.msg);
      return L.join("\n");
    };
    modal(`<div class="share"><div class="share-opt"><h3>리포트 · 카톡으로 보내기</h3>
        <div class="fld"><span>기간</span><div class="seg" id="sPer">${[["1", "한 달"], ["3", "3개월"], ["all", "전체"]].map(([k, n]) => `<button data-k="${k}" class="${o.per === k ? "on" : ""}">${n}</button>`).join("")}</div></div>
        <div class="fld"><span>넣을 것</span>${[["ev", "평가 · 피드백"], ["mt", "경기"], ["lab", "측정 비교"], ["vid", "영상 피드백"]].map(([k, n]) => `<label class="opt"><input type="checkbox" data-o="${k}" ${o[k] ? "checked" : ""}> ${n}</label>`).join("")}<p class="sub" style="margin:4px 0 0">상담 기록은 넣지 않아요</p></div>
        <label class="fld"><span>코치 한마디</span><textarea class="inp" id="sMsg" rows="3" placeholder="선수에게 하고 싶은 말"></textarea></label>
        <div class="share-btn"><button class="b pri" id="sPng">이미지 저장 (카톡에 보내기)</button><button class="b" id="sTxt">카톡 글 복사</button><button class="b" id="sPdf">PDF</button><button class="b ghost" data-x>닫기</button></div></div>
      <div class="share-pv" id="sPv"></div></div>`, (c, close) => {
      Promise.all([logoData("logo-word.png", "000000"), logoData("logo-mark.png", "E8EBEE")]).then(([a, b]) => { LW = a; MW = b; draw(); });
      const draw = () => { $("#sPv", c).innerHTML = build(); const re = ratedEvals(p.id); const cv = $("#rcRad", c); if (cv) { cv.style.width = "100%"; cv.style.height = "290px"; radar(cv, re[0].ratings, prevOf(re) && prevOf(re).ratings); } };
      draw();
      $$("#sPer button", c).forEach((b) => b.onclick = () => { o.per = b.dataset.k; $$("#sPer button", c).forEach((x) => x.classList.toggle("on", x === b)); draw(); });
      $$("[data-o]", c).forEach((i) => i.onchange = () => { o[i.dataset.o] = i.checked; draw(); });
      $("#sMsg", c).oninput = (e) => { o.msg = e.target.value; draw(); };
      $("[data-x]", c).onclick = close;
      $("#sTxt", c).onclick = async () => { try { await navigator.clipboard.writeText(text()); toast("복사했어요 · 카톡 대화창에 붙여 넣으세요"); } catch { toast("복사하지 못했어요"); } };
      $("#sPdf", c).onclick = () => { const a = $("#printArea") || Object.assign(document.createElement("div"), { id: "printArea", className: "print-area" }); if (!a.parentNode) document.body.append(a); a.innerHTML = $("#sPv", c).innerHTML; const src = $("#rcRad", c), dst = $("#rcRad", a); if (src && dst) dst.replaceWith(Object.assign(new Image(), { src: src.toDataURL(), style: "width:100%;height:290px" })); a.hidden = false; setTimeout(() => { window.print(); a.hidden = true; }, 80); };
      $("#sPng", c).onclick = async () => {
        const b = $("#sPng", c); b.disabled = true; b.textContent = "만드는 중…";
        try { const h2c = await loadH2C(); const cv = await h2c($("#rcard", c), { backgroundColor: null, scale: 2, useCORS: true, logging: false, onclone: (doc) => { const st = doc.createElement("style"); st.textContent = H2C_FIX; doc.head.appendChild(st); } }); const blob = await new Promise((r) => cv.toBlob(r, "image/png")); await saveBlob(blob, `KEEPERLAB-${p.n}-${today()}.png`); }
        catch { toast("이미지를 만들지 못했어요 · 인터넷 연결 확인"); }
        b.disabled = false; b.textContent = "이미지 저장 (카톡에 보내기)";
      };
    });
  }

  /* =========================================================
     훈련 만들기: 작전판으로 훈련을 만들어 저장 → 골라서 일지
     ========================================================= */
  let DR = null, dpick = [];
  const drCard = (d) => `<div class="drc ${dpick.includes(d.id) ? "on" : ""}" data-dr="${d.id}" style="--c:${TH(d.theme).c}"><div class="th">${d.img ? `<img src="${d.img}" alt="" />` : `<span>작전판 그림</span>`}<button class="pk" data-pk="${d.id}" aria-label="고르기">${dpick.includes(d.id) ? "✓" : "+"}</button></div><div class="bd">${tchip(d.theme)}<b>${esc(d.t || "(제목 없음)")}</b><span class="sub">${d.m || 0}분 · ${(d.steps || []).length}단계${d.used ? " · " + d.used + "번 씀" : ""}</span></div></div>`;
  function drillsView() {
    const list = (D.drills || []).slice().sort((a, b) => (b.upd || 0) - (a.upd || 0));
    $("#jbody").innerHTML = `<div class="ptools"><div class="seg" id="dth"><button data-t="" class="${!jth ? "on" : ""}">전체</button>${THEMES.map((t) => `<button data-t="${t.k}" class="${jth === t.k ? "on" : ""}">${t.ko}</button>`).join("")}</div><span style="flex:1"></span>${dpick.length ? `<span class="sub">${dpick.length}개 고름</span><button class="b ghost sm" id="dClr">고르기 취소</button><button class="b pri" id="dLog">고른 훈련으로 일지 쓰기</button>` : `<span class="sub">카드의 [+]로 골라 일지를 바로 써요</span>`}<a class="b" href="#log/drill/new">${ic("plus")}새 훈련 (작전판)</a></div>
      ${PD.get("dr") ? `<a class="resume" href="#log/drill/${PD.get("dr").id}"><span class="k">이어 만들기 · ${agoTxt(PD.get("dr")._at || Date.now())} 임시 저장</span><b>${esc(PD.get("dr").t || "제목 없는 훈련")}</b><span class="sub">${(D.drills || []).some((x) => x.id === PD.get("dr").id) ? "저장한 뒤 고친 내용이 있어요" : "아직 저장 안 함"}</span></a>` : ""}
      ${list.length ? `<div class="drills">${list.filter((d) => !jth || d.theme === jth).map(drCard).join("")}</div>` : `<div class="empty"><b>아직 만든 훈련이 없어요</b><span>[새 훈련]에서 작전판으로 그리고 순서를 적어 저장 → 일지 쓸 때 골라 넣어요</span></div>`}`;
    $$("#dth button").forEach((b) => b.onclick = () => { jth = b.dataset.t; drillsView(); });
    fillThumbs();
    $$("[data-pk]").forEach((b) => b.onclick = (e) => { e.stopPropagation(); const id = b.dataset.pk; dpick = dpick.includes(id) ? dpick.filter((x) => x !== id) : [...dpick, id]; drillsView(); });
    $$("[data-dr]").forEach((c) => c.onclick = () => { location.hash = "#log/drill/" + c.dataset.dr; });
    const clr = $("#dClr"); if (clr) clr.onclick = () => { dpick = []; drillsView(); };
    const lg = $("#dLog"); if (lg) lg.onclick = () => {
      const ds = dpick.map((id) => D.drills.find((d) => d.id === id)).filter(Boolean), th = ds[0] ? ds[0].theme : "G";
      L = newSession(th); L.no = nextNo(th);
      L.drills = ds.map((d) => ({ t: d.t, m: d.m, steps: [...(d.steps || [])], warn: d.warn || "", state: d.state ? JSON.parse(JSON.stringify(d.state)) : null, img: d.img || "", from: d.id }));
      L.items = [["Warm-up", 15], ...ds.map((d) => [d.t, +d.m || 0]), ["Cool-Down", 10]]; L.total = L.items.reduce((a, b) => a + (+b[1] || 0), 0);
      ds.forEach((d) => { d.used = (d.used || 0) + 1; }); dpick = []; dsel = 0; save();
      location.hash = "#log/edit/" + L.id;
    };
  }
  // 그림이 없는 훈련: 보이지 않는 곳에서 작전판으로 한 번 그려 그림 저장
  let thumbing = false;
  async function fillThumbs() {
    const need = (D.drills || []).filter((d) => d.state && !d.img); if (!need.length || thumbing || !window.Tactics3D) return;
    thumbing = true; const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-3000px;top:0;width:960px;height:600px"; document.body.append(host);
    try { mountPad(host, null); await Promise.race([window.Tactics3D.ready || Promise.resolve(), new Promise((r) => setTimeout(r, 3000))]); await new Promise((r) => setTimeout(r, 400));
      for (const d of need) { PAD.pad.load(JSON.parse(JSON.stringify(d.state))); await new Promise((r) => setTimeout(r, 250)); d.img = await padThumb(640); const th = $(`[data-dr="${d.id}"] .th`); if (th && d.img) th.firstElementChild.outerHTML = `<img src="${d.img}" alt="" />`; }
      save();
    } catch (e) { console.warn(e); } finally { if (PAD && PAD.el.parentNode === host) host.removeChild(PAD.el); host.parentNode && host.parentNode.removeChild(host); thumbing = false; }
  }
  function drillEdit(id) {
    if (id === "new") { DR = { id: uid(), t: "", theme: jth || "G", m: 20, steps: [], warn: "", state: null, img: "" }; history.replaceState(null, "", "#log/drill/" + DR.id); }
    else if (!DR || DR.id !== id) { const d = (D.drills || []).find((x) => x.id === id), dr = PD.take("dr", id); if (dr) { DR = dr; setTimeout(() => toast(d ? "저장 안 한 고친 내용을 불러왔어요" : "만들던 훈련을 불러왔어요"), 50); } else if (!d) { location.hash = "#log/drills"; return; } else DR = JSON.parse(JSON.stringify(d)); }
    const d = DR, savedD = (D.drills || []).find((x) => x.id === d.id), saved = !!savedD, qd = () => PD.queue("dr", d, (D.drills || []).find((x) => x.id === d.id));
    qd();
    main().innerHTML = `<div class="hd"><div><a href="#log/drills" class="b ghost sm" style="margin-bottom:10px">${ic("back")}훈련 만들기</a><p class="k">${saved ? "Edit Drill" : "New Drill"}</p><h1>${esc(d.t || "새 훈련")}</h1><p>작전판에 그리고 · 순서를 적고 · 저장하면 일지에서 골라 써요</p></div>
      <div class="acts">${saved ? `<button class="b ghost danger" id="drDel">지우기</button><button class="b" id="drCopy">복사본</button><button class="b" id="drShare">${ic("msg")}코치 공유</button>` : ""}<button class="b pri" id="drSave">저장</button></div></div>
      <div class="panel" style="margin-bottom:14px"><div class="pb"><div class="pad-host" id="padHost"></div></div></div>
      <div class="panel"><div class="pb"><div class="form2">
        <label class="fld w2" style="grid-column:1/-1"><span>제목</span><input class="inp" data-dk="t" value="${esc(d.t)}" placeholder="예) Catching from Various Angles" /></label>
        <div class="fld"><span>주제</span><div class="themes" id="drTh">${THEMES.map((t) => `<button data-t="${t.k}" class="${t.k === d.theme ? "on" : ""}" style="--c:${t.c}"><b>${t.n}</b><span>${t.ko}</span></button>`).join("")}</div></div>
        <label class="fld"><span>시간 (분)</span><input class="inp mono" data-dk="m" value="${esc(d.m)}" /></label>
        <label class="fld" style="grid-column:1/-1"><span>순서 (한 줄에 하나)</span><textarea class="inp" data-dk="steps" rows="5">${esc((d.steps || []).join("\n"))}</textarea></label>
        <label class="fld" style="grid-column:1/-1"><span>주의 (빨간 글씨)</span><input class="inp" data-dk="warn" value="${esc(d.warn || "")}" /></label></div></div></div>`;
    let tmr; mountPad($("#padHost"), d.state, () => { clearTimeout(tmr); tmr = setTimeout(() => { d.state = PAD.pad.getState(); d.img = ""; qd(); }, 300); });
    $$("[data-dk]").forEach((i) => i.addEventListener("input", () => { const k = i.dataset.dk; d[k] = k === "steps" ? i.value.split("\n").map((x) => x.trim()).filter(Boolean) : k === "m" ? +i.value || 0 : i.value; qd(); }));
    $$("#drTh button").forEach((b) => b.onclick = () => { d.theme = b.dataset.t; $$("#drTh button").forEach((x) => x.classList.toggle("on", x === b)); qd(); });
    $("#drSave").onclick = async () => { if (PAD) { d.state = PAD.pad.getState(); d.img = await padThumb(); } if (!d.t) return toast("제목을 적어 주세요"); d.upd = Date.now(); D.drills ||= []; const i = D.drills.findIndex((x) => x.id === d.id), c = JSON.parse(JSON.stringify(d)); if (i >= 0) D.drills[i] = c; else D.drills.push(c); PD.clear("dr"); save(); toast("훈련을 저장했어요 · 일지에서 골라 쓸 수 있어요"); drillEdit(d.id); };
    const dsh = $("#drShare"); if (dsh) dsh.onclick = () => shareOut("drill", d.t || "훈련", { drill: savedD || d });
    const cp = $("#drCopy"); if (cp) cp.onclick = () => { DR = { ...JSON.parse(JSON.stringify(d)), id: uid(), t: d.t + " (복사)" }; history.replaceState(null, "", "#log/drill/" + DR.id); drillEdit(DR.id); };
    const del = $("#drDel"); if (del) armDel(del, () => { D.drills = D.drills.filter((x) => x.id !== d.id); DR = null; PD.clear("dr"); save(); location.hash = "#log/drills"; });
  }

  /* ---------- 측정 (GK 모션 체크 · lab.js) ---------- */
  V.lab = (arg) => {
    const [pd, pp] = (arg || "").split("/");
    main().innerHTML = hd("Motion Lab", "측정", "GK 모션 체크 · 영상으로 반응 · 밀기 · 체공 · 손 도달 · 자세 각도 · 기록은 선수 화면에 바로") + `<div id="labRoot"></div>`;
    if (!window.KLLab) { $("#labRoot").innerHTML = `<div class="empty"><b>측정 도구를 불러오지 못했어요</b></div>`; return; }
    window.KLLab.mount($("#labRoot"), {
      players: () => D.players, avatar: (p) => avaHtml(p), preset: pd ? { date: pd, pid: pp || "" } : null,
      reps: () => D.labReps,
      // 어디서 측정했는지: 그 날 일정 · 전에 쓴 장소
      placeFor: (date) => { const e = D.events.filter((x) => x.date === date && x.type !== "due").sort((a, b) => (a.time || "").localeCompare(b.time || ""))[0]; return e ? [e.title, e.place].filter(Boolean).join(" · ") : ""; },
      places: (date) => [...new Set([...D.events.filter((x) => x.date === date).map((e) => [e.title, e.place].filter(Boolean).join(" · ")), ...D.labReps.map((r) => r.place), ...D.events.map((e) => e.place)].filter(Boolean))].slice(0, 30),
      onSave: (rep) => {
        rep.id = uid(); D.labReps.push(rep);
        const add = (k, v) => { if (v != null && isFinite(v)) D.records.push({ id: uid(), pid: rep.pid, date: rep.date, k, v, place: rep.place || "", note: `${rep.place ? rep.place + " · " : ""}${rep.type}${rep.side && rep.side !== "미정" ? " · " + rep.side : ""}${rep.note ? " · " + rep.note : ""}`, src: "lab" }); };
        add("react", rep.react); add("push", rep.push != null ? Math.round(rep.push * 1000) : null); add("flight", rep.flight); add("reach", rep.reach); add("peak", rep.peak);
        save();
        const bits = ["react", "push", "reach"].map((k) => { const c = cmpMetric(rep.pid, MT(k)); return c && c.prev ? `${MT(k).n} ${fmtV(c.last.v)}${MT(k).u} (${ST[c.st][0]})` : null; }).filter(Boolean);
        toast(bits.length ? "저장 · " + bits.join(" · ") : "측정을 저장했어요 · 선수 화면 측정 칸에서 지난번과 비교돼요");
      },
      onDelete: (id) => { D.labReps = D.labReps.filter((r) => r.id !== id); save(); },
      toast,
    });
  };

  /* =========================================================
     내보내기 · 컴퓨터에 저장 (백업 · 불러오기)
     ========================================================= */
  const LIBS = {};
  const loadJs = (url, name) => (LIBS[url] ||= new Promise((ok, no) => { if (window[name]) return ok(window[name]); const sc = document.createElement("script"); sc.src = url; sc.onload = () => ok(window[name]); sc.onerror = () => { delete LIBS[url]; no(new Error("load")); }; document.head.append(sc); }));
  const XLSX_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", PPTX_URL = "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";
  async function saveXlsx(sheets, name) {
    const X = await loadJs(XLSX_URL, "XLSX"), wb = X.utils.book_new();
    sheets.forEach(([title, rows, cols]) => { const ws = X.utils.aoa_to_sheet(rows); if (cols) ws["!cols"] = cols.map((w) => ({ wch: w })); X.utils.book_append_sheet(wb, ws, title.slice(0, 31)); });
    const buf = X.write(wb, { bookType: "xlsx", type: "array" });
    await saveBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name);
  }
  // 일지 → 키노트에서 열리는 .pptx 한 파일 (표지 · 세션 표 · 훈련 그림 = 장마다 한 장)
  async function saveJournalPptx(l, slidesEl, btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = "만드는 중…";
    try {
      const [P, h2c] = await Promise.all([loadJs(PPTX_URL, "PptxGenJS"), loadH2C()]);
      const pptx = new P(); pptx.layout = "LAYOUT_16x9"; pptx.title = `${l.no} ${l.ko || l.en || ""}`;
      for (const el of $$(".slide", slidesEl)) {
        const cv = await h2c(el, { scale: 1920 / el.offsetWidth, backgroundColor: "#ffffff", useCORS: true, logging: false });
        pptx.addSlide().addImage({ data: cv.toDataURL("image/png"), x: 0, y: 0, w: 10, h: 5.625 });
      }
      const blob = await pptx.write({ outputType: "blob" });
      await saveBlob(blob, `${(l.no || "일지").replace("#", "")} ${l.ko || ""} ${l.date}.pptx`.replace(/[\\/:*?"<>|]/g, " ").trim());
    } catch (e) { toast("파일을 만들지 못했어요 · 인터넷 연결 확인"); }
    btn.disabled = false; btn.textContent = old;
  }
  /* =========================================================
     키노트 파일 (.pptx · 키노트에서 그대로 열림) — 글자 · 표가 진짜 글자라 화질이 깨지지 않음
     일지 = 코치님 키노트 양식 그대로 (표지 → 세션 표 → 훈련 2개씩)
     ========================================================= */
  const KN = { navy: "0B3A5C", org: "E06B00", red: "E8200F", grey: "D9D9D9", ink: "111111", font: "Helvetica Neue" };
  const hx = (c) => String(c || "#999999").replace("#", "").toUpperCase();
  const LOGO = {};
  const logoData = (file, color) => (LOGO[file + color] ||= new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext("2d"); g.drawImage(im, 0, 0); const dt = g.getImageData(0, 0, c.width, c.height), px = dt.data, n = parseInt(color, 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255; for (let i = 0; i < px.length; i += 4) { const a = Math.max(px[i], px[i + 1], px[i + 2]); px[i] = R; px[i + 1] = G; px[i + 2] = B; px[i + 3] = a < 40 ? 0 : a; } g.putImageData(dt, 0, 0); ok({ data: c.toDataURL("image/png"), r: c.width / c.height }); }; im.onerror = () => ok(null); im.src = "assets/" + file; }));
  // 모든 장 아래 오른쪽: 마크 + "○○ 코치 · KEEPER LAB"
  async function kFoot(sl, color = KN.navy, y = 5.3) { const m = await logoData("logo-mark.png", color), mw = m ? 0.24 * m.r : 0; if (m) sl.addImage({ data: m.data, x: 9.72 - mw, y, w: mw, h: 0.24 }); sl.addText(`${coachName()}  ·  KEEPER LAB`, { x: 4.6, y, w: 5.04 - mw, h: 0.24, fontFace: KN.font, fontSize: 8, bold: true, color, align: "right", valign: "middle", margin: 0 }); }
  const mix = (c, k = 0.82) => { const n = parseInt(hx(c), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = (v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0"); return (f(r) + f(g) + f(b)).toUpperCase(); };
  async function newDeck(title) { const P = await loadJs(PPTX_URL, "PptxGenJS"); const d = new P(); d.layout = "LAYOUT_16x9"; d.title = title; d.author = me ? me.name : "KEEPER LAB"; return d; }
  async function saveDeck(d, name) { const blob = await d.write({ outputType: "blob" }); await saveBlob(blob, name.replace(/[\\/:*?"<>|#]/g, " ").replace(/\s+/g, " ").trim()); }
  const kLine = (s, d, x, y, w, h = 0, o = {}) => s.addShape(d.ShapeType.line, { x, y, w, h, line: { color: o.color || KN.navy, width: o.width || 1, dashType: o.dash || "solid" } });
  const kHead = (s, d) => { s.addText("KEEPER LAB", { x: 0.28, y: 0.06, w: 4, h: 0.36, fontFace: KN.font, fontSize: 17, bold: true, color: KN.navy, margin: 0 }); kLine(s, d, 0.28, 0.44, 9.44); kLine(s, d, 0.28, 5.25, 9.44); };
  // 작전판 그림을 크게 다시 그려서 (저장된 작은 그림 대신) 화질 올리기
  async function hiResDrills(drills) {
    const out = drills.map((x) => x.img || ""); if (!window.Tactics3D || !drills.some((x) => x.state)) return out;
    const host = document.createElement("div"); host.style.cssText = "position:fixed;left:-4000px;top:0;width:1600px;height:1060px"; document.body.append(host);
    try {
      mountPad(host, null); await Promise.race([window.Tactics3D.ready || Promise.resolve(), new Promise((r) => setTimeout(r, 3000))]); await new Promise((r) => setTimeout(r, 400));
      for (let i = 0; i < drills.length; i++) { if (!drills[i].state) continue; PAD.pad.load(JSON.parse(JSON.stringify(drills[i].state))); PAD.pad.refresh(); await new Promise((r) => setTimeout(r, 300)); const im = await padThumb(1800); if (im) out[i] = im; }
    } catch (e) {} finally { if (PAD && PAD.el.parentNode === host) host.removeChild(PAD.el); host.parentNode && host.parentNode.removeChild(host); }
    return out;
  }
  async function keyJournal(l) {
    const d = await newDeck(`${l.no} ${l.ko || l.en || ""}`), T = TH(l.theme), made = [], add = () => { const x = d.addSlide(); made.push(x); return x; };
    // 1) 표지
    let s = add(); s.background = { color: "FFFFFF" }; kHead(s, d);
    s.addText(T.n, { x: 1.9, y: 2.12, w: 6.2, h: 0.95, fill: { color: hx(T.c) }, fontFace: KN.font, fontSize: 54, bold: true, color: "000000", align: "center", valign: "middle", margin: 0 });
    T.items.forEach((it, i) => { s.addText("-", { x: 0.72, y: 3.3 + i * 0.4, w: 0.3, h: 0.32, fontFace: KN.font, fontSize: 14, bold: true, color: "000000", margin: 0 }); s.addText(it, { x: 1.0, y: 3.3 + i * 0.4, w: 8.2, h: 0.32, fontFace: KN.font, fontSize: 13.5, bold: true, color: "000000", align: "center", margin: 0 }); });
    // 2) 세션 표
    s = add(); s.background = { color: "FFFFFF" };
    const H = (t, o = {}) => ({ text: t, options: { fill: { color: KN.grey }, bold: true, color: o.org ? KN.org : KN.navy, fontSize: o.fs || 11, align: "center", valign: "middle", ...o.x } });
    const C = (t, o = {}) => ({ text: t, options: { bold: true, color: o.org ? KN.org : KN.navy, fontSize: o.fs || 11, align: o.al || "center", valign: "middle", ...o.x } });
    const theme = THEMES.map((t, i) => [{ text: "- ", options: { color: "000000", bold: true } }, { text: t.n, options: { highlight: hx(t.c), color: "000000", bold: true, fontFace: "Georgia" } }, { text: t.k === l.theme ? " ☑" : "", options: { color: "000000", breakLine: i < THEMES.length - 1 } }]).flat();
    const items = (l.items || []).filter((it) => it[0] || it[1]);
    const rows = [
      [H("No."), H((l.date || "").replace(/-/g, ".")), H("Theme"), H("Number", { org: 1 }), H("Total Time\n(min)", { org: 1, fs: 10 }), H("Intensity\n강도\n(0-10)", { org: 1, fs: 9 }), H("Receptive-\nness\n수용성 (0-10)", { org: 1, fs: 7.5 }), H("Self-\nReflection\n자기성찰 (0-10)", { org: 1, fs: 7.5 })],
      [C(l.no || ""), { text: "", options: {} }, C(`${l.en || ""}${l.ko ? `\n(${l.ko})` : ""}`, { fs: 9, x: { color: "000000" } }), C(l.num || "", { org: 1 }), C(String(l.total ?? ""), { org: 1 }), C(String(l.inten ?? ""), { org: 1 }), C(String(l.recep ?? ""), { org: 1 }), C(String(l.self ?? ""), { org: 1 })],
      [H("No."), H("세션", { x: { colspan: 5 } }), H("Time", { org: 1, x: { colspan: 2 } })],
      ...items.map((it, i) => [C(String(i + 1)), C(it[0] || "", { fs: items.length > 7 ? 13 : 16, x: { colspan: 5 } }), C(String(it[1] ?? ""), { org: 1, fs: 13, x: { colspan: 2 } })]),
    ];
    const ih = Math.min(0.52, (4.55 - 0.55 - 0.6 - 0.3) / Math.max(1, items.length));
    // 3주제: 형광펜처럼 색 박스 (선택한 주제는 맨 아래 + ☑) — 원래 양식 그대로
    [...THEMES.filter((t) => t.k !== l.theme), TH(l.theme)].forEach((t, i) => { const Y = 1.02 + i * 0.165; s.addText("-", { x: 1.1, y: Y, w: 0.1, h: 0.16, fontFace: KN.font, fontSize: 8, bold: true, color: "000000", margin: 0 }); s.addText(t.n, { x: 1.22, y: Y, w: t.n.length * 0.083 + 0.06, h: 0.16, fontFace: "Georgia", fontSize: 8, bold: true, color: "000000", fill: { color: hx(t.c) }, margin: 0.01, valign: "middle" }); if (t.k === l.theme) s.addText("✓", { x: 1.3 + t.n.length * 0.083 + 0.06, y: Y - 0.005, w: 0.17, h: 0.17, fontFace: KN.font, fontSize: 10, bold: true, color: "FFFFFF", fill: { color: "1D7A3A" }, align: "center", valign: "middle", rectRadius: 0.03, margin: 0 }); });
    s.addTable(rows, { x: 0.25, y: 0.4, w: 9.5, colW: [0.8, 1.7, 2.75, 1.05, 0.85, 0.75, 0.8, 0.8], rowH: [0.55, 0.6, 0.3, ...items.map(() => ih)], fontFace: KN.font, border: { type: "dash", pt: 0.75, color: KN.navy }, margin: 0.03 });
    // 3) 훈련 2개씩
    const imgs = await hiResDrills(l.drills || []);
    chunk(l.drills || [], 2).forEach((pair, k) => {
      if (!pair.length) return; s = add(); s.background = { color: "FFFFFF" };
      kLine(s, d, 0.28, 0.46, 9.44); kLine(s, d, 0.28, 5.25, 9.44); kLine(s, d, 5.0, 0.0, 0, 0.46); kLine(s, d, 5.0, 3.55, 0, 1.7, { dash: "sysDot" }); kLine(s, d, 0.28, 3.55, 9.44, 0, { dash: "sysDot" });
      pair.forEach((x, j) => {
        const n = k * 2 + j, X = j ? 5.08 : 0.28;
        s.addText(`훈련${n + 1} - ${x.t || ""}`, { x: X, y: 0.08, w: 3.85, h: 0.34, fontFace: KN.font, fontSize: 14, bold: true, color: KN.navy, margin: 0, fit: "shrink" });
        s.addText(`${x.m || 0}min`, { x: X + 3.85, y: 0.08, w: 0.78, h: 0.34, fontFace: KN.font, fontSize: 12, color: KN.org, align: "right", margin: 0 });
        if (imgs[n]) s.addImage({ data: imgs[n], x: X, y: 0.5, w: 4.64, h: 3.0, sizing: { type: "cover", w: 4.64, h: 3.0 } });
        else s.addText("작전판 그림", { x: X, y: 0.5, w: 4.64, h: 3.0, fill: { color: "5C9E4E" }, color: "FFFFFF", fontSize: 12, align: "center", valign: "middle" });
        const st = (x.steps || []).map((t, i, a) => ({ text: t, options: { bullet: { type: "number", indent: 15 }, breakLine: i < a.length - 1 || !!x.warn } }));
        if (x.warn) st.push({ text: x.warn, options: { color: "E8200F", fontSize: 10, bullet: false } });
        if (st.length) s.addText(st, { x: X, y: 3.62, w: 4.64, h: 1.55, fontFace: KN.font, fontSize: 12, color: KN.navy, valign: "top", margin: 0.04, paraSpaceAfter: 1 });
      });
    });
    const mk = await logoData("logo-mark.png", KN.navy); if (mk) made[0].addImage({ data: mk.data, x: 9.72 - 0.36 * mk.r, y: 0.04, w: 0.36 * mk.r, h: 0.36 });
    for (const sl of made) await kFoot(sl);
    await saveDeck(d, `훈련일지 ${l.no || ""} ${l.ko || ""} ${l.date}.pptx`);
  }
  // 한달 일정표: 키노트 한 장 (+ 선수 피드백 한 장)
  async function keyMonth(team, ym) {
    const [y, m] = ym.split("-").map(Number), days = new Date(y, m, 0).getDate(), dow = (dd) => new Date(y, m - 1, dd).getDay(), ds = (dd) => `${ym}-${pad2(dd)}`;
    const d = await newDeck(`${y}년 ${m}월 GK 일정표`); let s = d.addSlide(); s.background = { color: "FFFFFF" };
    s.addShape(d.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.62, fill: { color: KN.navy }, line: { color: KN.navy } });
    const [mkW, wdY] = await Promise.all([logoData("logo-mark.png", "FFFFFF"), logoData("logo-word.png", "FFD23F")]);
    const band = (sl, title) => { let X = 0.3; if (mkW) { sl.addImage({ data: mkW.data, x: X, y: 0.11, w: 0.4 * mkW.r, h: 0.4 }); X += 0.4 * mkW.r + 0.12; } if (wdY) { sl.addImage({ data: wdY.data, x: X, y: 0.24, w: 0.14 * wdY.r, h: 0.14 }); X += 0.14 * wdY.r + 0.22; } sl.addText(title, { x: X, y: 0.08, w: 5.2, h: 0.46, fontFace: KN.font, fontSize: 20, bold: true, color: "FFFFFF", margin: 0, valign: "middle" }); sl.addText(coachName(), { x: 5.0, y: 0.15, w: 2.2, h: 0.32, fontFace: KN.font, fontSize: 10, bold: true, color: "FFFFFF", align: "right", valign: "middle", margin: 0 }); };
    band(s, `${y}년 ${m}월 GK 일정표`);
    s.addText(team || cfil || "내 일정 전체", { x: 7.3, y: 0.15, w: 2.4, h: 0.32, fontFace: KN.font, fontSize: 10, bold: true, color: KN.navy, fill: { color: "E3EBF1" }, align: "center", valign: "middle", rectRadius: 0.1, margin: 0 });
    const evs = (dd) => D.events.filter((e) => e.date === ds(dd) && e.type !== "game" && e.type !== "due" && (!cfil || e.ctx === cfil)).sort((a, c) => (a.time || "").localeCompare(c.time || ""));
    const lg = (dd) => D.logs.filter((l) => (!team || l.team === team) && l.date === ds(dd));
    const cell = (txt, fill, o = {}) => ({ text: txt || "", options: { fontSize: o.fs || 6.5, color: o.c || "111111", bold: !!o.b, align: o.al || "left", valign: o.v || "top", fill: fill ? { color: fill } : undefined, margin: 0.02 } });
    const ROWS = [
      ["내 일정", (dd) => { const e = evs(dd); return cell(e.map((x) => `${x.time ? x.time + " " : ""}${x.title.split(" · ")[0]}`).join("\n"), e[0] && e[0].ctx ? mix(ctxColor(e[0].ctx), 0.8) : null); }],
      ["팀 경기", (dd) => { const g = D.events.filter((e) => e.date === ds(dd) && e.type === "game"); return cell(g.map((x) => `${x.time ? x.time + " " : ""}${x.title.split(" · ")[0]}`).join("\n"), g.length ? mix("#ff9f43", 0.75) : null, { b: true }); }],
      ["GK 강도", (dd) => cell(lg(dd).map((l) => l.inten * 10 + "%").join(" "), null, { fs: 9, b: true, al: "center", v: "middle", c: KN.navy })],
      ["GK 훈련", (dd) => { const L = lg(dd); return cell(L.map((l) => `${l.no}\n${l.ko || l.en}`).join("\n"), L[0] ? hx(TH(L[0].theme).c) : null, { b: true }); }],
      ["마감 · 기타", (dd) => cell(D.events.filter((e) => e.date === ds(dd) && e.type === "due").map((e) => e.title).join("\n"), null)],
    ];
    const block = (a, b, Y) => {
      const arr = []; for (let i = a; i <= b; i++) arr.push(i); while (arr.length < 16) arr.push(null);
      const head = [cell("", "EEF1F4"), ...arr.map((dd) => dd ? cell(`${dd}\n${WD[dow(dd)]}`, ds(dd) === today() ? "FFD23F" : dow(dd) === 0 ? "A33A3A" : dow(dd) === 6 ? "1F5A8A" : KN.navy, { fs: 8, b: true, c: ds(dd) === today() ? "000000" : "FFFFFF", al: "center", v: "middle" }) : cell("", "ECECEA"))];
      const body = ROWS.map(([lab, f]) => [cell(lab, "EEF1F4", { fs: 8, b: true, c: KN.navy, v: "middle" }), ...arr.map((dd) => dd ? f(dd) : cell("", "ECECEA"))]);
      s.addTable([head, ...body], { x: 0.25, y: Y, w: 9.5, colW: [0.78, ...arr.map(() => (9.5 - 0.78) / 16)], rowH: [0.3, 0.5, 0.3, 0.26, 0.38, 0.22], fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "C9C9C4" } });
    };
    block(1, 16, 0.72); block(17, days, 2.82);
    const leg = [...THEMES.map((t) => [t.n, t.c]), ...ctxList().map((c) => [c, ctxColor(c)])];
    leg.forEach(([n, c], i) => { const X = 0.3 + i * 1.33; s.addShape(d.ShapeType.rect, { x: X, y: 5.36, w: 0.11, h: 0.11, fill: { color: hx(c) }, line: { color: hx(c) } }); s.addText(n, { x: X + 0.15, y: 5.31, w: 1.15, h: 0.2, fontFace: KN.font, fontSize: 6.5, bold: true, color: "333333", margin: 0, fit: "shrink" }); });
    const ps = D.players.filter((p) => (!team || p.team === team) && monthEvalOf(p.id, ym));
    if (ps.length) {
      s = d.addSlide(); s.background = { color: "FFFFFF" };
      s.addShape(d.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.62, fill: { color: KN.navy }, line: { color: KN.navy } });
      band(s, `${m}월 선수 피드백`); await kFoot(s);
      const TAG = { good: ["잘한 점", "1D7A3A", "E3F4E8"], fix: ["고칠 점", "B42828", "FBE6E6"], next: ["다음 달 목표", "7A5A00", "FFF3C4"] };
      const rows2 = [[cell("선수", KN.navy, { fs: 10, b: true, c: "FFFFFF", v: "middle" }), ...Object.values(TAG).map(([n, c, f]) => cell(n, f, { fs: 10, b: true, c, v: "middle", al: "center" })), cell("점수", KN.navy, { fs: 10, b: true, c: "FFFFFF", al: "center", v: "middle" })],
        ...ps.map((p) => { const e = monthEvalOf(p.id, ym), f = e.fb || {}; return [cell(`${p.n}${p.no !== "" ? "  " + p.no : ""}\n${p.team || ""}`, "F4F6F8", { fs: 10, b: true, c: KN.navy, v: "middle" }), cell(f.good || (e.fb ? "" : e.text || ""), null, { fs: 10, v: "middle" }), cell(f.fix || "", null, { fs: 10, v: "middle" }), cell(f.next || "", null, { fs: 10, v: "middle" }), cell(avgR(e.ratings) ? avgR(e.ratings).toFixed(1) : "—", null, { fs: 16, b: true, c: KN.navy, al: "center", v: "middle" })]; })];
      s.addTable(rows2, { x: 0.3, y: 0.85, w: 9.4, colW: [1.5, 2.55, 2.55, 2.0, 0.8], rowH: [0.36, ...ps.map(() => Math.min(0.8, 4.2 / ps.length))], fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "D5D9DE" } });
    }
    await saveDeck(d, `GK 일정표 ${y}-${pad2(m)}.pptx`);
  }
  // 선수 리포트: 키노트 2~3장 (요약 · 평가 · 영상)
  async function keyReport(p) {
    const d = await newDeck(`선수 리포트 ${p.n}`), rows = gkRows(p.id), st = mstats(rows), re = ratedEvals(p.id), pv = prevOf(re), evs = evalsOf(p.id);
    const keys = [...new Set(D.records.filter((r) => r.pid === p.id && r.src !== "profile").map((r) => r.k))];
    const [wdB, mkW2] = await Promise.all([logoData("logo-word.png", "000000"), logoData("logo-mark.png", "FFFFFF")]);
    const side = (s, title) => {
      s.background = { color: "FFFFFF" };
      s.addShape(d.ShapeType.rect, { x: 0, y: 0, w: 2.7, h: 5.625, fill: { color: "0B0C0F" }, line: { color: "0B0C0F" } }); s.addShape(d.ShapeType.line, { x: 0.2, y: 4.92, w: 2.3, h: 0, line: { color: "2A2F36", width: 0.75 } });
      s.addShape(d.ShapeType.rect, { x: 0, y: 0, w: 2.7, h: 0.34, fill: { color: "FFD23F" }, line: { color: "FFD23F" } });
      if (wdB) s.addImage({ data: wdB.data, x: 0.2, y: 0.1, w: 0.14 * wdB.r, h: 0.14 }); s.addText("GK REPORT", { x: 1.4, y: 0.04, w: 1.15, h: 0.26, fontFace: KN.font, fontSize: 8, bold: true, color: "000000", charSpacing: 2, align: "right", margin: 0 });
      s.addText(p.no !== "" && p.no != null ? String(p.no) : "GK", { x: 0.2, y: 0.6, w: 0.8, h: 0.8, fontFace: KN.font, fontSize: 30, bold: true, color: "FFD23F", align: "center", valign: "middle", line: { color: "FFD23F", width: 1.5 }, rectRadius: 0.08, margin: 0 });
      s.addText([{ text: p.n, options: { fontSize: 24, bold: true, color: "FFFFFF", breakLine: true } }, { text: p.team || "", options: { fontSize: 10, color: "9AA3AD" } }], { x: 0.2, y: 1.5, w: 2.3, h: 0.8, fontFace: KN.font, margin: 0, valign: "top" });
      s.addText(`${ageOf(p.birth) || "—"}세  ·  ${p.h || "—"}cm  ·  ${p.w || "—"}kg`, { x: 0.2, y: 2.3, w: 2.3, h: 0.28, fontFace: KN.font, fontSize: 9.5, color: "C4CAD1", margin: 0 });
      if (mkW2) s.addImage({ data: mkW2.data, x: 0.2, y: 5.06, w: 0.32 * mkW2.r, h: 0.32 });
      s.addText([{ text: coachName(), options: { bold: true, color: "FFFFFF", fontSize: 9.5, breakLine: true } }, { text: `KEEPER LAB · 뽑은 날 ${kd(today())}`, options: { color: "6F7883", fontSize: 7.5 } }], { x: 0.68, y: 5.02, w: 1.95, h: 0.4, fontFace: KN.font, margin: 0, valign: "middle" });
      s.addText(title, { x: 2.95, y: 0.18, w: 6.8, h: 0.42, fontFace: KN.font, fontSize: 20, bold: true, color: KN.navy, margin: 0 });
      s.addShape(d.ShapeType.rect, { x: 2.95, y: 0.63, w: 0.5, h: 0.05, fill: { color: "FFD23F" }, line: { color: "FFD23F" } });
    };
    // 1장: 경기 숫자 + 기록 변화
    let s = d.addSlide(); side(s, "기록 요약");
    const K = [["경기", st.n], ["평균 평점", st.rating ? st.rating.toFixed(1) : "—"], ["세이브율", st.svp != null ? st.svp.toFixed(0) + "%" : "—"], ["실점", st.ga], ["클린시트", st.cs]];
    K.forEach(([a, b], i) => { const Y = 2.7 + i * 0.42; s.addText(a, { x: 0.2, y: Y, w: 1.3, h: 0.4, fontFace: KN.font, fontSize: 9, color: "8A929C", valign: "middle", margin: 0 }); s.addText(String(b), { x: 1.4, y: Y, w: 1.1, h: 0.4, fontFace: KN.font, fontSize: 18, bold: true, color: "FFFFFF", align: "right", valign: "middle", margin: 0 }); });
    const hd2 = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: KN.navy }, fontSize: 9, align: "center", valign: "middle" } });
    const td = (t, o = {}) => ({ text: String(t ?? ""), options: { fontSize: o.fs || 9.5, bold: !!o.b, color: o.c || "222222", align: o.al || "center", valign: "middle", fill: o.f ? { color: o.f } : undefined } });
    const recRows = keys.map((k) => { const rs = recsOf(p.id, k), m = MT(k), f = rs[0], l = rs[rs.length - 1], dv = l.v - f.v, good = m.b ? dv * m.b > 0 : null; return [td(`${m.n} ${m.u}`, { al: "left", b: true, c: KN.navy }), td(fmtV(f.v), { b: true }), td(kd(f.date), { c: "666666", fs: 8.5, f: "F6F7F9" }), td(fmtV(l.v), { b: true }), td(kd(l.date), { c: "666666", fs: 8.5, f: "F6F7F9" }), td(rs.length > 1 && dv ? (dv > 0 ? "▲ +" : "▼ ") + fmtV(dv) : "—", { b: true, c: good === true ? "1D7A3A" : good === false ? "B42828" : "444444" })]; });
    s.addTable([[hd2("항목"), hd2("처음"), hd2("처음 잰 날"), hd2("최근"), hd2("최근 잰 날"), hd2("변화")], ...recRows], { x: 2.95, y: 0.85, w: 6.8, colW: [1.55, 0.85, 1.15, 0.85, 1.15, 1.25], rowH: 0.3, fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "D5D9DE" } });
    if (rows.length) { const mr = rows.slice(0, 5); s.addTable([[hd2("날짜"), hd2("상대"), hd2("결과"), hd2("출전"), hd2("실점"), hd2("세이브"), hd2("평점")], ...mr.map(({ m, g }) => [td(kd(m.date), { fs: 8.5, c: "666666" }), td(`vs ${m.opp}`, { al: "left", b: true }), td(`${resOf(m)[0]} ${m.gf}:${m.ga}`), td(`${g.mins ?? "—"}'`), td(g.ga ?? "—"), td(g.saves ?? "—"), td(g.rating ?? "—", { b: true, c: +g.rating >= 7 ? "1D7A3A" : +g.rating < 5.5 ? "B42828" : KN.navy })])], { x: 2.95, y: Math.min(4.1, 1.35 + recRows.length * 0.3 + 0.25), w: 6.8, colW: [1.1, 1.9, 0.9, 0.7, 0.6, 0.7, 0.9], rowH: 0.27, fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "D5D9DE" } }); }
    // 2장: 능력 평가 + 피드백
    if (re[0] || evs.some(hasFb)) {
      s = d.addSlide(); side(s, "능력 평가 · 피드백");
      if (re[0]) {
        const c = document.createElement("canvas"); c.style.cssText = "position:fixed;left:-3000px;width:640px;height:520px"; document.body.append(c); radar(c, re[0].ratings, pv && pv.ratings, { fs: 19, pad: 78 }); const img = c.toDataURL("image/png"); c.remove();
        s.addText(`${avgR(re[0].ratings).toFixed(1)}`, { x: 0.2, y: 2.75, w: 2.3, h: 0.6, fontFace: KN.font, fontSize: 36, bold: true, color: "FFD23F", margin: 0 });
        s.addText(`/10 · ${EKIND[re[0].kind][0]} ${re[0].kind === "month" ? kym(re[0].ym) : kd(re[0].date)}`, { x: 0.2, y: 3.35, w: 2.3, h: 0.25, fontFace: KN.font, fontSize: 8.5, color: "9AA3AD", margin: 0 });
        s.addShape(d.ShapeType.rect, { x: 2.95, y: 0.85, w: 3.3, h: 2.8, fill: { color: "0B0C0F" }, line: { color: "0B0C0F" }, rectRadius: 0.08 });
        s.addImage({ data: img, x: 3.0, y: 0.9, w: 3.2, h: 2.7 });
        const sk = SKILLS.filter(([k]) => re[0].ratings[k]);
        s.addTable(sk.map(([k, n]) => { const a = +re[0].ratings[k], b = pv ? +pv.ratings[k] || 0 : 0, dd = a && b ? a - b : 0; return [td(n, { al: "left", c: KN.navy, b: true }), td(a, { b: true, fs: 12 }), td(dd ? (dd > 0 ? "▲ +" : "▼ ") + dd : "", { b: true, c: dd > 0 ? "1D7A3A" : "B42828" })]; }), { x: 6.45, y: 0.85, w: 3.3, colW: [1.8, 0.7, 0.8], rowH: 0.3, fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "E2E5E9" } });
      }
      const e0 = evs.find(hasFb);
      if (e0) {
        const TAG = { good: ["잘한 점", "1D7A3A", "E3F4E8"], fix: ["고칠 점", "B42828", "FBE6E6"], cause: ["실점 원인", "B4600A", "FDEEDD"], next: [nextLabel(e0.kind), "7A5A00", "FFF3C4"] };
        const ks = e0.fb ? Object.keys(TAG).filter((k) => e0.fb[k]) : [];
        s.addText(`피드백 · ${EKIND[e0.kind][0]} ${e0.kind === "month" ? kym(e0.ym) : kd(e0.date)}`, { x: 2.95, y: 3.78, w: 6.8, h: 0.26, fontFace: KN.font, fontSize: 10, bold: true, color: KN.navy, margin: 0 });
        if (ks.length) s.addTable(ks.map((k) => [td(TAG[k][0], { b: true, c: TAG[k][1], f: TAG[k][2], fs: 9 }), td(e0.fb[k], { al: "left", fs: 10 })]), { x: 2.95, y: 4.08, w: 6.8, colW: [1.25, 5.55], rowH: Math.min(0.32, 1.25 / ks.length), fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "E2E5E9" } });
        else s.addText(e0.text || "", { x: 2.95, y: 4.08, w: 6.8, h: 1.1, fontFace: KN.font, fontSize: 10, color: "222222", valign: "top" });
      }
    }
    // 3장: 영상에서 고칠 장면
    const scn = (D.vnotes || []).filter((v) => v.pid === p.id).flatMap((v) => (v.scenes || []).filter((x) => x.bad).map((x) => ({ ...x, d: v.date, ti: v.title }))).slice(0, 8);
    if (scn.length) {
      s = d.addSlide(); side(s, "영상에서 고칠 장면");
      s.addTable([[hd2("날짜"), hd2("시간"), hd2("장면"), hd2("안 좋은 점"), hd2("고칠 점")], ...scn.map((x) => [td(kd(x.d), { fs: 8.5, c: "666666" }), td(x.t || "", { b: true }), td(`${x.tag || ""}${x.what ? " · " + x.what : ""}`, { al: "left" }), td(x.bad, { al: "left", c: "B42828", b: true }), td(x.fix || "", { al: "left", c: "7A5A00" })])], { x: 2.95, y: 0.85, w: 6.8, colW: [1.0, 0.6, 1.8, 1.8, 1.6], rowH: 0.42, fontFace: KN.font, border: { type: "solid", pt: 0.5, color: "D5D9DE" } });
    }
    await saveDeck(d, `선수 리포트 ${p.n} ${today()}.pptx`);
  }
  const keyBtn = (btn, fn) => async () => { const old = btn.textContent; btn.disabled = true; btn.textContent = "만드는 중…"; try { await fn(); } catch (e) { console.warn(e); toast("파일을 만들지 못했어요 · 인터넷 연결 확인"); } btn.disabled = false; btn.textContent = old; };
  let exportLog = null, efmt = "journal", erep = null, ehide = true, emask = false;
  const mask = (n) => (emask ? n.slice(0, 1) + "○".repeat(Math.max(1, n.length - 1)) : n);
  V.export = (arg) => {
    if (arg) { const [f, x] = arg.split("/"); if (f) efmt = f; if (f === "report" && x) erep = x; }
    main().innerHTML = hd("Export", "내보내기", "코치님 양식 그대로 PDF로 · 모든 기록은 컴퓨터에 백업 파일로") + `
      <div class="fmt">${[["journal", "훈련 일지", "키노트 양식 · 표지 + 세션 표 + 훈련 그림"], ["month", "한달 일정표", "내 일정 · 엑셀 양식 모양"], ["counsel", "상담일지", "요약만"], ["report", "선수 리포트", "표 모양 PDF · 카톡 이미지는 선수 화면에서"], ["backup", "컴퓨터에 백업", "모든 기록을 파일 하나로 · 불러오기"]].map(([k, t, s]) => `<button data-k="${k}" class="${k === efmt ? "on" : ""}"><b>${t}</b><span>${s}</span></button>`).join("")}</div>
      <div class="exgrid"><div class="panel"><div class="pb" id="exOpt"></div></div><div id="exPv"></div></div><div class="print-area" id="printArea" hidden></div>`;
    $$(".fmt button").forEach((b) => b.onclick = () => { efmt = b.dataset.k; V.export(); });
    exDraw();
  };
  function exDraw() {
    const opt = $("#exOpt"), pv = $("#exPv");
    if (efmt === "journal") {
      const logs = D.logs.slice().sort((a, b) => b.date.localeCompare(a.date)), cur = exportLog || logs[0];
      opt.innerHTML = `<label class="fld"><span>일지</span><select class="inp" id="xL">${exportLog && !D.logs.some((l) => l.id === exportLog.id) ? `<option value="__cur">(쓰는 중) ${esc(exportLog.no)}</option>` : ""}${logs.map((l) => `<option value="${l.id}" ${cur && cur.id === l.id ? "selected" : ""}>${esc(l.no)} · ${fmtD(l.date)} · ${esc(l.ko)}</option>`).join("")}</select></label><p class="sub" style="margin:12px 0">표지 · 세션 표 · 훈련 그림이 <b style="color:var(--tx)">한 파일</b>에 다 들어가요</p><div class="share-btn"><button class="b pri" id="xPptx">키노트 파일</button><button class="b" id="xPrint">PDF</button></div><p class="sub" style="margin:10px 0 0">키노트에서 바로 열려요 · 글자와 표가 진짜 글자라 고칠 수 있고 화질이 깨지지 않아요</p>`;
      pv.innerHTML = cur ? `<div class="slides">${slideCover(cur.theme)}${slideTable(cur)}${chunk(cur.drills || [], 2).map((ds, k) => slideDrills(ds, k * 2)).join("")}</div>` : `<div class="empty"><b>일지가 없어요</b></div>`;
      $("#xL").onchange = (e) => { exportLog = e.target.value === "__cur" ? exportLog : D.logs.find((l) => l.id === e.target.value); exDraw(); };
      if (cur) $("#xPptx").onclick = (e) => keyBtn(e.currentTarget, () => keyJournal(cur))();
    } else if (efmt === "month") {
      const ts = teams(); if (mteam === null || (mteam && !ts.includes(mteam))) mteam = "";
      opt.innerHTML = `<label class="fld"><span>소속</span><select class="inp" id="xG"><option value="">전체 (내 일정)</option>${ts.map((t) => `<option ${t === mteam ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label><label class="fld" style="margin-top:10px"><span>달</span><input class="inp mono" type="month" id="xM" value="${mm}" /></label><p class="sub" style="margin:12px 0">PDF는 A4 가로 <b style="color:var(--tx)">한 장</b>에 맞춰져요</p><div class="share-btn"><button class="b pri" id="xKey">키노트 파일 (한 장)</button><button class="b" id="xPrint">PDF (한 장)</button><button class="b ghost" id="xXlsx">엑셀 (표만)</button></div>`;
      pv.innerHTML = `<div class="paper">${monthSheet(mteam, mm)}</div>`;
      $("#xKey").onclick = (e) => keyBtn(e.currentTarget, () => keyMonth(mteam, mm))();
      $("#xXlsx").onclick = () => {
        const [y, m] = mm.split("-").map(Number), days = new Date(y, m, 0).getDate(), dsx = (d) => `${mm}-${pad2(d)}`, dl = [...Array(days)].map((_, i) => i + 1);
        const evT = (e) => `${e.time ? e.time + " " : ""}${e.title}${e.place ? " (" + e.place + ")" : ""}`;
        const row = (label, f) => [label, ...dl.map((d) => f(dsx(d)))];
        const lg = (d) => D.logs.filter((l) => (!mteam || l.team === mteam) && l.date === d);
        const rows = [[`${y}년 ${m}월 GK 일정표 · ${mteam || cfil || "내 일정 전체"}`], [`${coachName()} · KEEPER LAB`], [], ["", ...dl.map((d) => `${d}일 (${WD[new Date(y, m - 1, d).getDay()]})`)],
          row("내 일정", (d) => D.events.filter((e) => e.date === d && e.type !== "game" && e.type !== "due" && (!cfil || e.ctx === cfil)).sort((a, c) => (a.time || "").localeCompare(c.time || "")).map(evT).join("\n")),
          row("팀 경기", (d) => D.events.filter((e) => e.date === d && e.type === "game").map(evT).join("\n")),
          row("GK 강도 (%)", (d) => lg(d).map((l) => l.inten * 10).join(", ")),
          row("GK 훈련", (d) => lg(d).map((l) => `${l.no} ${l.ko || l.en}`).join("\n")),
          row("마감 · 기타", (d) => D.events.filter((e) => e.date === d && e.type === "due").map((e) => e.title).join("\n"))];
        const fb = [["선수", "번호", "잘한 점", "고칠 점", "다음 달 목표", "점수 평균"], ...D.players.filter((p) => !mteam || p.team === mteam).map((p) => { const e = monthEvalOf(p.id, mm) || {}; const f = e.fb || {}; return [p.n, p.no, f.good || "", f.fix || "", f.next || (e.fb ? "" : e.text || ""), avgR(e.ratings) ? +avgR(e.ratings).toFixed(1) : ""]; })];
        saveXlsx([[`${m}월 일정표`, rows, [12, ...dl.map(() => 16)]], [`${m}월 선수 피드백`, fb, [10, 6, 36, 36, 36, 10]]], `GK 일정표 ${y}-${pad2(m)}.xlsx`);
      };
      $("#xG").onchange = (e) => { mteam = e.target.value; exDraw(); }; $("#xM").onchange = (e) => { mm = e.target.value || mm; exDraw(); };
    } else if (efmt === "counsel") {
      opt.innerHTML = `<label class="opt"><input type="checkbox" id="xMask" ${emask ? "checked" : ""}> 이름 가리기 (정○○)</label><button class="b pri" id="xPrint" style="margin-top:10px">PDF로 뽑기</button>`;
      pv.innerHTML = `<div class="paper"><h4>골키퍼 상담일지</h4><table class="ms leg"><tr><th>선수</th><th>상담일</th><th>주제</th><th>요약 · 다음 조치</th></tr>${D.minds.slice().sort((a, b) => a.date.localeCompare(b.date)).map((m) => `<tr><td>${esc(mask((PL(m.pid) || {}).n || ""))}</td><td>${fmtD(m.date)}</td><td>${esc(m.topic)}</td><td>${esc(m.sum)}</td></tr>`).join("")}</table></div>`;
      $("#xMask").onchange = (e) => { emask = e.target.checked; exDraw(); };
    } else if (efmt === "report") {
      if (!erep || !PL(erep)) erep = D.players[0] && D.players[0].id;
      const p = PL(erep), keys = p ? [...new Set(D.records.filter((r) => r.pid === erep).map((r) => r.k))] : [];
      opt.innerHTML = `<label class="fld"><span>선수</span><select class="inp" id="xP">${D.players.map((x) => `<option value="${x.id}" ${x.id === erep ? "selected" : ""}>${esc(x.n)}</option>`).join("")}</select></label><label class="opt"><input type="checkbox" id="xHide" ${ehide ? "checked" : ""}> 상담(심리) 빼기</label><label class="opt"><input type="checkbox" id="xMask" ${emask ? "checked" : ""}> 이름 가리기</label><div class="share-btn" style="margin-top:10px"><button class="b pri" id="xKey">키노트 파일</button><button class="b" id="xPrint">PDF (한 장)</button><button class="b" id="xShare">카톡 이미지 · 글</button><button class="b ghost" id="xXlsx">엑셀 (표만)</button></div>`;
      pv.innerHTML = p ? `<div class="paper"><div class="pbrand"><img src="assets/logo-mark.png" alt="" class="pmk" /><b>KEEPER LAB</b><span>${esc(coachName())}</span></div><h4>선수 리포트 · ${esc(mask(p.n))}</h4><div style="text-align:center;color:#555;margin-bottom:10px">${esc(p.team || "")} · ${ageOf(p.birth) || "—"}세 · ${p.h || "—"}cm · ${p.w || "—"}kg · 뽑은 날 ${kd(today())}</div>
        <h5 class="rh">기록 변화 <small>처음 잰 날 → 최근 잰 날</small></h5>
        <table class="ms rp"><colgroup><col style="width:22%"><col><col><col><col><col style="width:12%"><col style="width:9%"></colgroup><tr><th rowspan="2">항목</th><th colspan="2">처음</th><th colspan="2">최근</th><th rowspan="2">변화</th><th rowspan="2">횟수</th></tr><tr><th class="s">값</th><th class="s">날짜</th><th class="s">값</th><th class="s">날짜</th></tr>${keys.map((k) => { const rs = recsOf(erep, k), m = MT(k), f = rs[0], l = rs[rs.length - 1], dv = l.v - f.v, good = m.b ? dv * m.b > 0 : null; return `<tr><td class="l">${esc(m.n)} <span>${esc(m.u)}</span></td><td><b>${fmtV(f.v)}</b></td><td class="rd">${kd(f.date)}</td><td><b>${fmtV(l.v)}</b></td><td class="rd">${kd(l.date)}</td><td class="${rs.length > 1 && dv ? (good === true ? "rp-up" : good === false ? "rp-dn" : "") : ""}">${rs.length > 1 && dv ? (dv > 0 ? "▲ +" : "▼ ") + fmtV(dv) : "—"}</td><td>${rs.length}</td></tr>`; }).join("") || "<tr><td colspan=7>기록 없음</td></tr>"}</table>
        ${(() => { const rs = gkRows(erep), st = mstats(rs); return rs.length ? `<table class="ms leg"><tr><th>경기</th><th>출전</th><th>실점</th><th>세이브율</th><th>클린시트</th><th>평균 평점</th></tr><tr><td>${st.n}</td><td>${st.mins}분</td><td>${st.ga} (90분당 ${st.gaP90 != null ? st.gaP90.toFixed(2) : "—"})</td><td>${st.svp != null ? st.svp.toFixed(0) + "%" : "—"}</td><td>${st.cs}</td><td>${st.rating ? st.rating.toFixed(1) : "—"}</td></tr></table>` : ""; })()}
        ${(() => { const re = ratedEvals(erep)[0]; return re ? `<table class="ms leg"><tr>${SKILLS.map(([, n]) => `<th>${n}</th>`).join("")}<th>평균</th></tr><tr>${SKILLS.map(([k]) => `<td>${re.ratings[k] || "—"}</td>`).join("")}<td><b>${avgR(re.ratings).toFixed(1)}</b></td></tr></table>` : ""; })()}
        <h5 class="rh">평가 · 피드백</h5>
        <table class="ms rp rpev">${evalsOf(erep).filter((e) => e.text).map((e) => { const mt = e.matchId && D.matches.find((x) => x.id === e.matchId); return `<tr><td class="l"><b>${e.kind === "month" ? kym(e.ym) : kd(e.date)}</b><span>${EKIND[e.kind][0]}${mt ? ` · vs ${esc(mt.opp)}` : ""}</span></td><td class="t">${e.fb && Object.values(e.fb).some(Boolean) ? Object.keys(FB).filter((k) => e.fb[k]).map((k) => `<div><em class="fb-${k}">${fbLabel(k, e.kind)}</em>${esc(e.fb[k])}</div>`).join("") : esc(e.text)}</td></tr>`; }).join("")}</table>
        ${!ehide ? `<table class="ms leg">${D.minds.filter((m) => m.pid === erep).map((m) => `<tr><td class="lab">${kd(m.date)} 상담</td><td>${esc(m.topic)} · ${esc(m.sum)}</td></tr>`).join("")}</table>` : ""}</div>` : `<div class="empty"><b>선수가 없어요</b></div>`;
      $("#xP").onchange = (e) => { erep = e.target.value; exDraw(); }; if (p) $("#xShare").onclick = () => shareCard(p);
      if (p) $("#xKey").onclick = (e) => keyBtn(e.currentTarget, () => keyReport(p))();
      if (p) $("#xXlsx").onclick = () => {
        const rec = [[`선수 리포트 · ${p.n} · ${p.team || ""}`], [`${coachName()} · KEEPER LAB · 뽑은 날 ${kd(today())}`], [], ["항목", "단위", "처음 값", "처음 잰 날", "최근 값", "최근 잰 날", "변화", "횟수"], ...keys.map((k) => { const rs = recsOf(erep, k), m = MT(k), f = rs[0], l = rs[rs.length - 1]; return [m.n, m.u, +f.v, kd(f.date), +l.v, kd(l.date), rs.length > 1 ? +(l.v - f.v).toFixed(3) : "", rs.length]; })];
        const all = [["날짜", "항목", "값", "단위", "어디서 · 메모"], ...D.records.filter((r) => r.pid === erep && r.src !== "profile").sort((a, b) => a.date.localeCompare(b.date)).map((r) => [kd(r.date), MT(r.k).n, +r.v, MT(r.k).u, r.note || ""])];
        const mt = [["날짜", "대회", "상대", "결과", "출전(분)", "실점", "세이브", "평점", "한 줄 평가"], ...gkRows(erep).slice().reverse().map(({ m, g }) => [kd(m.date), m.comp || "", m.opp, `${resOf(m)[0]} ${m.gf}:${m.ga}`, g.mins ?? "", g.ga ?? "", g.saves ?? "", g.rating ?? "", g.eval || ""])];
        const ev = [["날짜", "종류", ...SKILLS.map(([, n]) => n), "평균", "잘한 점", "고칠 점", "실점 장면 · 원인", "다음 목표"], ...evalsOf(erep).slice().reverse().map((e) => [e.kind === "month" ? kym(e.ym) : kd(e.date), EKIND[e.kind][0], ...SKILLS.map(([k]) => e.ratings[k] ?? ""), avgR(e.ratings) ? +avgR(e.ratings).toFixed(1) : "", ...(e.fb ? [e.fb.good || "", e.fb.fix || "", e.fb.cause || "", e.fb.next || ""] : [e.text || "", "", "", ""])])];
        saveXlsx([["기록 변화", rec, [14, 6, 10, 14, 10, 14, 8, 6]], ["모든 기록", all, [14, 14, 10, 6, 40]], ["경기", mt, [14, 12, 16, 10, 8, 6, 8, 6, 40]], ["평가 · 피드백", ev, [14, 10, ...SKILLS.map(() => 8), 6, 30, 30, 30, 30]]], `선수 리포트 ${p.n} ${today()}.xlsx`);
      }; $("#xHide").onchange = (e) => { ehide = e.target.checked; exDraw(); }; $("#xMask").onchange = (e) => { emask = e.target.checked; exDraw(); };
    } else {
      opt.innerHTML = `<p class="sub" style="margin:0 0 12px">선수 · 사진 · 기록 · 일지 · 작전판 그림 · 일정 · 상담 · 측정을 파일 하나로 컴퓨터에 저장해요. 다른 컴퓨터나 브라우저에서 [불러오기]로 그대로 되살려요.${D.lastBackup ? `<br>마지막 백업 ${new Date(D.lastBackup).toLocaleString("ko-KR")}` : "<br>아직 백업한 적이 없어요"}</p>
        <div class="acts"><button class="b pri" id="xBk">컴퓨터에 백업 저장</button><label class="b">백업 불러오기<input type="file" accept=".json,application/json" id="xIn" hidden /></label></div><p class="sub" style="margin:12px 0 0">자료실 파일(PDF · 이미지)은 각 파일의 [컴퓨터에 저장]으로</p>`;
      pv.innerHTML = `<div class="kpis">${[["PLAYERS", D.players.length], ["RECORDS", D.records.length], ["SESSIONS", D.logs.length], ["EVENTS", D.events.length], ["LAB", D.labReps.length]].map(([k, v]) => `<div class="kpi"><small>${k}</small><b>${v}</b></div>`).join("")}</div>`;
      $("#xBk").onclick = () => { D.lastBackup = Date.now(); save(); saveBlob(new Blob([JSON.stringify({ app: "KEEPER LAB COACH ROOM", v: 2, profile: me.name, savedAt: new Date().toISOString(), data: D })], { type: "application/json" }), `KEEPERLAB-코치룸-${me.name}-${today()}.json`); exDraw(); };
      $("#xIn").onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { const o = JSON.parse(await f.text()); if (!o.data || !Array.isArray(o.data.players)) throw 0;
          modal(`<h3>백업 불러오기</h3><p>${esc(o.profile || "")} · ${esc((o.savedAt || "").slice(0, 10))} 백업으로 지금 프로필의 기록을 바꿔요. 지금 기록은 사라져요.</p><div class="acts" style="justify-content:flex-end"><button class="b ghost" data-x>취소</button><button class="b pri" id="ok">바꾸기</button></div>`, (c, close) => { $("[data-x]", c).onclick = close; $("#ok", c).onclick = () => { D = Object.assign(emptyData(), o.data); save(); close(); toast("백업을 불러왔어요"); location.hash = "#players"; route(); }; });
        } catch { toast("코치룸 백업 파일이 아니에요"); }
      };
    }
    const pr = $("#xPrint");
    if (pr) pr.onclick = () => {
      const a = $("#printArea"), land = efmt !== "report" && efmt !== "counsel", pw = land ? 1063 : 718, ph = land ? 718 : 1063;
      let pg = $("#printPage"); if (!pg) { pg = document.createElement("style"); pg.id = "printPage"; document.head.append(pg); }
      pg.textContent = `@media print { @page { size: A4 ${land ? "landscape" : "portrait"}; margin: 8mm; } }`;
      a.innerHTML = pv.innerHTML; a.hidden = false;
      const paper = efmt === "journal" ? null : a.firstElementChild;
      if (paper) { a.classList.add("measure"); a.style.width = pw + "px"; paper.style.zoom = 1; const w = Math.max(paper.scrollWidth, pw), h = paper.scrollHeight; paper.style.zoom = Math.min(1, pw / w, ph / h); a.style.width = ""; a.classList.remove("measure"); }
      setTimeout(() => { window.print(); a.hidden = true; }, 80);
    };
  }

  /* ---------- 설정 (프로필 · 초대 코드) ---------- */
  V.room = () => {
    const inv = LS.get(IKEY, []), isOwner = !!me.owner;
    main().innerHTML = hd("Room", "설정", "내 계정 · 파일 내보내기 · 백업", `<a class="b pri" href="#export">${ic("export")}파일 내보내기 · 백업</a>`) + `
      <div class="grid g2"><div class="panel"><div class="ph"><h3>내 프로필</h3></div><div class="pb"><div class="row"><span class="cell-p"><span class="ava" style="background:${me.color};color:#08090b">${esc(me.name.slice(0, 1))}</span><b>${esc(me.name)}</b></span><span class="sub mono">${me.demo ? "EXAMPLE" : me.owner ? "OWNER" : "COACH"}</span></div>
        <div class="acts" style="margin-top:12px"><button class="b pri" id="sPw">비밀번호 바꾸기</button><button class="b ghost" id="sSwitch">다른 코치로</button><button class="b ghost" id="sLock">로그아웃</button></div></div></div>
        <div class="panel"><div class="ph"><h3>코치룸 코치</h3></div><div class="pb">${COACHES.map((c) => `<div class="row"><span class="cell-p"><span class="ava" style="background:${c.color};color:#08090b">${esc(c.name.slice(0, 1))}</span><b>${esc(c.name)}</b></span><span class="sub">${esc(c.role)}</span></div>`).join("")}<p class="note" style="margin-top:10px">이 세 명만 들어올 수 있어요. 코치를 더할 땐 관리자에게 말해 주세요.</p></div></div>
        <div class="panel span2"><div class="ph"><h3>저장 위치 <small>STORAGE</small></h3></div><div class="pb"><p class="note">지금은 이 브라우저에 저장돼요 (프로필마다 따로 · 파일은 브라우저 저장소). 다른 기기에서도 보려면 [내보내기 → 컴퓨터에 백업]으로 저장해서 불러오세요. 다음 단계에서 키퍼랩 계정으로 옮기면 어디서나 자동으로 같아져요.</p></div></div></div>`;
    $("#sPw").onclick = () => pwChange();
    $("#sLock").onclick = async () => { try { const a = await fbAuth(); await a.signOut(); } catch (e) {} AUTH_USER = null; toast("로그아웃했어요"); history.replaceState(null, "", location.pathname); gate(); };
    $("#sSwitch").onclick = () => $("#me").click();
    if (false) {
      $("#iNew").onclick = () => { const code = "KL-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + String(Math.floor(Math.random() * 90 + 10)); inv.push({ code, memo: $("#iMemo").value.trim(), made: today() }); LS.set(IKEY, inv); V.room(); toast("코드를 만들었어요 · " + code); };
      $$("[data-off]").forEach((b) => b.onclick = () => { inv[+b.dataset.off].off = true; LS.set(IKEY, inv); V.room(); });
    }
  };

  /* =========================================================
     코치 공유방 (12/29 대표 지시): YOO(대표) · BANG(방하승) · PARK(박석민) 세 코치만
     - 대화: 짧은 메시지 · 실시간
     - 공유함: 선수(기록 · 평가 · 상담 포함) · 일지 · 훈련을 보내면 다른 코치가 [내 코치룸으로 가져오기] (복사본 · 원본은 그대로)
     저장: Firestore roomShared (규칙: 코치룸 코치 · 관리자만 읽기 · 보낸 사람만 지우기) · 예시 코치는 이 브라우저에만
     ========================================================= */
  let shUnsub = null, shTab = "all", SH = [];
  const SH_KIND = { player: "선수", log: "일지", drill: "훈련" };
  const Shared = (() => {
    const local = () => !me || me.demo || !signedIn();
    const LK = "kl_room_shared";
    const col = () => firebase.app("kl-room").firestore().collection("roomShared");
    const fix = (d) => ({ id: d.id, ...d.data() });
    return {
      local,
      async list() { if (local()) return LS.get(LK, []).slice().sort((a, b) => b.at - a.at); await fbAuth(); return (await col().orderBy("at", "desc").limit(150).get()).docs.map(fix); },
      async add(o) {
        const by = local() ? me.id : (await fbAuth()).currentUser.uid;
        const x = { kind: o.kind, title: String(o.title || "").slice(0, 80), text: String(o.text || "").slice(0, 1000), data: o.data || {}, by, from: me.id, fromName: me.name, at: Date.now() };
        if (JSON.stringify(x).length > 900000) throw new Error("너무 커요 · 사진 · 작전판 그림을 줄여 주세요 (900KB 안)");
        if (local()) { const a = LS.get(LK, []); a.push({ id: uid(), ...x }); LS.set(LK, a); return; }
        await col().add(x);
      },
      async del(id) { if (local()) { LS.set(LK, LS.get(LK, []).filter((x) => x.id !== id)); return; } await col().doc(id).delete(); },
      watch(cb) { if (local()) return null; return col().orderBy("at", "desc").limit(150).onSnapshot((q) => cb(q.docs.map(fix)), () => {}); },
    };
  })();
  const coachOf = (id) => COACHES.find((c) => c.id === id || "pv-" + c.id === id) || { name: "?", color: "#888", role: "" };
  const fullName = (id) => { const c = coachOf(id); const n = c.owner ? "대표" : (c.role.split("·")[1] || "").trim(); return n ? `${c.name} · ${n}` : c.name; };
  const agoShort = (t) => { const d = Date.now() - t; return d < 60e3 ? "방금" : d < 3600e3 ? `${Math.floor(d / 60e3)}분 전` : d < 86400e3 ? `${Math.floor(d / 3600e3)}시간 전` : new Date(t).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" }); };
  function shareOut(kind, title, data) {
    modal(`<h3>${SH_KIND[kind]} 공유 · 코치 공유방</h3><p class="note">${esc(title)}의 <b>복사본</b>을 보내요. 다른 코치가 [내 코치룸으로 가져오기]를 누르면 그 코치 코치룸에 복사돼요. 내 원본은 그대로예요.</p>
      <label class="fld"><span>한 줄 메모 (선택)</span><input class="inp" id="shMemo" maxlength="200" placeholder="예) 다음 주 크로스 훈련에 같이 써 봐요" /></label>
      <div class="acts" style="justify-content:flex-end;margin-top:12px"><button class="b ghost" data-x>취소</button><button class="b pri" id="shGo">${ic("msg")}보내기</button></div>`, (c, close) => {
      $("[data-x]", c).onclick = close;
      $("#shGo", c).onclick = async (e) => { e.target.disabled = true; try { await Shared.add({ kind, title, text: $("#shMemo", c).value.trim(), data: JSON.parse(JSON.stringify(data)) }); close(); toast("코치 공유방에 보냈어요"); } catch (er) { console.error(er); toast(er.message || "보내지 못했어요"); e.target.disabled = false; } };
    });
  }
  function importShared(x) {
    const d = x.data || {};
    if (x.kind === "player" && d.player) {
      const nid = uid(); D.players.push({ ...d.player, id: nid, memo: [d.player.memo, `${fullName(x.from)} 코치에게 받음`].filter(Boolean).join(" · ") });
      (d.records || []).forEach((r) => D.records.push({ ...r, id: uid(), pid: nid }));
      (d.evals || []).forEach((e) => D.evals.push({ ...e, id: uid(), pid: nid }));
      (d.minds || []).forEach((m) => (D.minds ||= []).push({ ...m, id: uid(), pid: nid }));
      save(); toast("선수를 내 코치룸에 가져왔어요"); location.hash = "#p/" + nid; return;
    }
    if (x.kind === "log" && d.log) {
      const l = JSON.parse(JSON.stringify(d.log)); l.id = uid(); l.no = nextNo(l.theme || "G"); l.attend = []; l.notes = {};
      l.memo = [l.memo, d.attendNames && d.attendNames.length ? `참여(받은 일지): ${d.attendNames.join(", ")}` : "", `${fullName(x.from)} 코치에게 받음`].filter(Boolean).join("\n");
      D.logs.push(l); save(); toast("일지를 내 훈련노트에 가져왔어요"); location.hash = "#log/edit/" + l.id; return;
    }
    if (x.kind === "drill" && d.drill) {
      D.drills ||= []; const dr = { ...JSON.parse(JSON.stringify(d.drill)), id: uid(), used: 0, upd: Date.now() }; D.drills.push(dr);
      save(); toast("훈련을 내 훈련 만들기에 가져왔어요"); location.hash = "#log/drill/" + dr.id; return;
    }
    toast("가져올 수 없는 내용이에요");
  }
  V.share = () => {
    main().innerHTML = hd("Coach Share", "코치 공유방", `${COACHES.map((c) => fullName(c.id)).join(" · ")} 세 코치만 봐요${Shared.local() ? " · 지금은 예시라 이 브라우저에만 저장돼요" : ""}`) + `
      <div class="grid g2 shr">
        <div class="panel"><div class="ph"><h3>대화 <small>CHAT</small></h3></div><div class="pb"><div class="chat" id="chat"></div>
          <form class="chatf" id="chatF"><input class="inp" id="chatIn" maxlength="1000" placeholder="메시지 (Enter로 보내기)" autocomplete="off" /><button class="b pri">보내기</button></form></div></div>
        <div class="panel"><div class="ph"><h3>공유함 <small>SHARED</small></h3><div class="seg" id="shTabs">${[["all", "전체"], ["player", "선수"], ["log", "일지"], ["drill", "훈련"]].map(([k, n]) => `<button data-k="${k}" class="${shTab === k ? "on" : ""}">${n}</button>`).join("")}</div></div>
          <div class="pb"><div id="shList"></div><p class="note" style="margin-top:10px">보내는 곳: 선수 화면 · 일지 · 훈련 만들기의 [코치 공유] 버튼</p></div></div>
      </div>`;
    const draw = () => {
      const msgs = SH.filter((x) => x.kind === "msg").slice(0, 80).reverse(), items = SH.filter((x) => x.kind !== "msg" && (shTab === "all" || x.kind === shTab));
      const chat = $("#chat"); if (!chat) return;
      chat.innerHTML = msgs.map((m) => { const c = coachOf(m.from), mineM = m.from === me.id; return `<div class="cm ${mineM ? "me" : ""}"><span class="ava" style="background:${c.color};color:#08090b">${esc(c.name.slice(0, 1))}</span><div><small>${esc(fullName(m.from))} · ${agoShort(m.at)}${mineM ? ` · <button class="cm-x" data-del="${m.id}">지우기</button>` : ""}</small><p>${esc(m.text).replace(/\n/g, "<br>")}</p></div></div>`; }).join("") || `<div class="sub">아직 대화가 없어요 · 첫 메시지를 보내 보세요</div>`;
      chat.scrollTop = chat.scrollHeight;
      $("#shList").innerHTML = items.map((x) => { const c = coachOf(x.from), d = x.data || {}, img = x.kind === "drill" ? (d.drill || {}).img : x.kind === "log" ? ((d.log || {}).drills || []).map((y) => y.img).find(Boolean) : (d.player || {}).photo;
        const sub = x.kind === "player" ? `기록 ${(d.records || []).length} · 평가 ${(d.evals || []).length}` : x.kind === "log" ? `${(d.log || {}).date || ""} · ${((d.log || {}).drills || []).length}개 훈련` : `${(d.drill || {}).m || ""}분`;
        return `<div class="shi">${img ? `<img src="${img}" alt="" />` : `<span class="shi-k">${SH_KIND[x.kind]}</span>`}<div class="shi-b"><b>${esc(x.title)}</b><small><i class="cx" style="background:${c.color}"></i>${esc(fullName(x.from))} · ${SH_KIND[x.kind]} · ${sub} · ${agoShort(x.at)}</small>${x.text ? `<p>${esc(x.text)}</p>` : ""}
          <div class="acts">${x.from !== me.id ? `<button class="b pri sm" data-imp="${x.id}">내 코치룸으로 가져오기</button>` : `<span class="sub">내가 보낸 것</span><button class="b ghost sm danger" data-del="${x.id}">지우기</button>`}</div></div></div>`; }).join("") || `<div class="sub">아직 공유한 것이 없어요</div>`;
      $$("[data-imp]").forEach((b) => b.onclick = () => { const x = SH.find((y) => y.id === b.dataset.imp); if (x) importShared(x); });
      $$("[data-del]").forEach((b) => armDel(b, async () => { try { await Shared.del(b.dataset.del); SH = SH.filter((y) => y.id !== b.dataset.del); draw(); } catch { toast("지우지 못했어요"); } }, "지울까요?"));
    };
    $$("#shTabs button").forEach((b) => b.onclick = () => { shTab = b.dataset.k; $$("#shTabs button").forEach((x) => x.classList.toggle("on", x === b)); draw(); });
    $("#chatF").onsubmit = async (e) => { e.preventDefault(); const t = $("#chatIn").value.trim(); if (!t) return; $("#chatIn").value = ""; try { await Shared.add({ kind: "msg", text: t }); if (Shared.local()) { SH = await Shared.list(); draw(); } } catch (er) { toast("보내지 못했어요 · 인터넷을 확인해 주세요"); $("#chatIn").value = t; } };
    Shared.list().then((a) => { SH = a; draw(); }).catch(() => { $("#shList").innerHTML = `<div class="sub">불러오지 못했어요 · 코치 계정으로 로그인했는지 확인해 주세요</div>`; });
    shUnsub = Shared.watch((a) => { SH = a; draw(); });
  };

  // 예전 키퍼랩 공유 보드 (#b=…) → 새 일지의 훈련 그림으로 열기
  const b64dec = (str) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(str.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
  function openShared(code) {
    try { const o = b64dec(code); L = newSession(); L.ko = o.t || ""; L.drills = [{ t: o.t || "공유받은 보드", m: 20, steps: [], warn: "", state: o.s }]; dsel = 0; D.draft = L; save(); history.replaceState(null, "", "#log/edit/" + L.id); route(); toast("공유받은 보드를 새 일지로 열었어요"); }
    catch { location.hash = "#log"; }
  }
  window.addEventListener("resize", () => { if (!me) return; $$("canvas[data-sp]").forEach((c) => { const p = location.hash.match(/#p\/(\w+)/); if (p) spark(c, recsOf(p[1], c.dataset.sp).map((r) => +r.v)); }); });

  if (location.hash.startsWith("#b=") || location.hash === "#board") sessionStorage.setItem("kl_room_legacy", location.hash);
  // 이 컴퓨터 미리보기 전용 (localhost · ?preview=yoo|bang|park): 로그인 없이 예시 데이터로 들어가 봄 · 서버 안 씀 · 실제 사이트에선 동작 안 함
  const PV = new URLSearchParams(location.search).get("preview");
  if (PV && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const c = COACHES.find((x) => x.id === "c-" + PV) || COACHES[0]; enter({ ...c, id: "pv-" + c.id, demo: true }); } // 따로 저장 (진짜 코치 기록과 안 섞임)
  else gate();
})();
