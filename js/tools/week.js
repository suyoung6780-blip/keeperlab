/* KEEPER LAB 도구 — 주간 MD 달력 (시즌 → 블록 → 주간 · 12/29)
   설계서 ②: 회사/리서치/GK도구_설계서_2026-12-29.md
   data = { name, label, start, end, matches: [{ date, opp, comp, type }], blocks: [{ name, start, weeks, tags[], post, deload, goal }],
            days: { "YYYY-MM-DD": { md, dayType, int, rpeT, minP, diveP, ses: "12, 15", note } } }
   MD 이름은 경기 날짜로 자동 · 날 성격 · 강도 기본값은 키퍼랩 제안(MD-1 = 낮음만 연구 4편이 같음)
   window.KLTools.week = { open(host, data, onSave), print(data), thumb(data), blank() } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, toast, modal, printHtml, prHead, prFoot, bar } = KT._u;
  const TG = KT.tags;
  const POST = [["", "—", "#555"], ["COORD", "협응", "#6fdc8c"], ["MV", "동작 변화", "#4caf50"], ["CX", "복합", "#2e9e5b"], ["TEAM", "팀", "#1f7a47"], ["PERF", "경기력", "#b3261e"]];
  const PC = (k) => (POST.find((x) => x[0] === k) || POST[0]);
  const DTYPE = [["", "—"], ["MATCH", "경기"], ["REC", "회복"], ["LEARN", "배우는 날"], ["PREP", "경기 준비"], ["OFF", "쉼"]];
  const INT = [["", "—"], ["L", "낮음"], ["M", "중간"], ["H", "높음"]];
  const INTC = { L: "#4fc3f7", M: "#ffcf1f", H: "#ff7a45" };
  const MTYPE = [["OFF", "공식"], ["FR", "연습"]];
  const WD = ["월", "화", "수", "목", "금", "토", "일"];
  // 연구 예시 (설계서 2-6) — 회색으로만, 정답 아님
  const RES = [
    { n: "라리가 2022-23 · GK 4명 · 세션 RPE (Sambade Carreira 외 2026)", unit: "RPE", v: { "MD+1": 6.89, "MD+2": 6.54, "MD+3": 7.33, "MD-3": 5.98, "MD-2": 5.35, "MD-1": 3.84 }, max: 10 },
    { n: "크로아티아 1부 2021-22 · GK 3명 · 다이빙 수 (Vladovic 외 2023)", unit: "회", v: { "MD-4": 26.4, "MD-3": 41.6, "MD-2": 30.2, "MD-1": 25.9 }, max: 50 },
    { n: "스페인 1부 2019-20 · GK 3명 · 총 거리 (Casamichana 외 2024)", unit: "m", v: { "MD+1": 3221, "MD-4": 3611, "MD-3": 3296, "MD-2": 2958, "MD-1": 2654 }, max: 4000 },
    { n: "사스캐처원 주 협회 GK 자료 (협회 코칭 자료 · 논문 아님)", unit: "", txt: { "MD+1": "쉼", "MD+2": "회복 훈련", "MD-4": "파워", "MD-3": "유산소", "MD-2": "스피드", "MD-1": "스피드 · 활성화" } },
  ];
  const NOTE = "연구 예시: 경기 전날(MD-1)이 가장 가벼웠다는 점은 스페인 · 크로아티아 · 라리가 · 스코틀랜드 GK 연구(각 3~10명)가 같아요. 가장 무거운 날은 연구마다 달랐어요(MD-4 · MD-3 · MD+3). 블록 길이 · 가벼운 주는 GK 연구 근거가 없어 코치가 정해요.";
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const D = (s) => new Date(s + "T00:00");
  const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
  const monday = (s) => { const d = D(s), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return ymd(d); };
  const diff = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
  const blank = () => { const t = today(); return { name: "", label: "", start: monday(t), end: add(monday(t), 7 * 16 - 1), matches: [], blocks: [{ name: "블록 1", start: monday(t), weeks: 4, tags: [], post: "", deload: "", goal: "" }], days: {} }; };
  function norm(d) { const p = Object.assign(blank(), clone(d || {})); p.matches ||= []; p.blocks ||= []; p.days ||= {}; p.blocks.forEach((b) => { b.tags ||= []; }); return p; }

  // MD 이름 (설계서 2-5): 지난 경기까지 1~3일이고 다음 경기가 그보다 멀면 MD+n, 아니면 MD-n (같으면 MD-n) · 앞뒤 7일 안에 경기 없으면 "경기 없는 주"
  function mdOf(p, date) {
    const ds = p.matches.map((m) => m.date).filter(Boolean).sort();
    if (ds.includes(date)) return "MD";
    const prev = ds.filter((x) => x < date).pop(), next = ds.find((x) => x > date);
    const a = prev ? diff(prev, date) : null, b = next ? diff(date, next) : null;
    if (a != null && a <= 3 && (b == null || b > a)) return `MD+${a}`;
    if (b != null && b <= 5) return `MD-${b}`; // 설계서: MD+1~+3 · MD-5~-1 만
    return "경기 없는 주";
  }
  // 날 성격 · 강도 기본값 (키퍼랩 제안)
  const DEF = { MD: ["MATCH", ""], "MD+1": ["REC", "L"], "MD+2": ["REC", "L"], "MD+3": ["LEARN", "M"], "MD-5": ["LEARN", "M"], "MD-4": ["LEARN", "H"], "MD-3": ["LEARN", "H"], "MD-2": ["PREP", "M"], "MD-1": ["PREP", "L"] };
  const dayOf = (p, date) => { const md = mdOf(p, date), d = p.days[date] || {}, def = DEF[md] || ["", ""]; return { md, dayType: d.dayType ?? def[0], int: d.int ?? def[1], auto: !d.dayType && !d.int, ...d, md }; };
  const blockOf = (p, date) => p.blocks.find((b) => b.start && date >= monday(b.start) && date < add(monday(b.start), 7 * (num(b.weeks) || 1)));
  const weekTotals = (p, mon) => { let min = 0, dive = 0, srpe = 0, any = false; for (let i = 0; i < 7; i++) { const d = dayOf(p, add(mon, i)); const m = num(d.minP), r = num(d.rpeT); if (m != null) { min += m; any = true; } if (num(d.diveP) != null) { dive += num(d.diveP); any = true; } if (m != null && r != null) srpe += m * r; } return { min, dive, srpe, any }; };

  // 시즌 한눈에: 가로 = 날짜, 블록 막대(PoST 색) · 경기 점
  function seasonSvg(p, cur, print) {
    const s = p.start, e = p.end; if (!s || !e || e < s) return "";
    const tot = Math.max(1, diff(s, e) + 1), W = 900, H = 64, X = (d) => (Math.min(tot, Math.max(0, diff(s, d))) / tot) * W;
    const months = []; let m = D(s); m.setDate(1); while (ymd(m) <= e) { const k = ymd(m); if (k >= s) months.push(k); m.setMonth(m.getMonth() + 1); }
    const blocks = p.blocks.filter((b) => b.start).map((b) => { const a = monday(b.start), z = add(a, 7 * (num(b.weeks) || 1)); return `<rect x="${X(a)}" y="14" width="${Math.max(3, X(z) - X(a) - 2)}" height="22" rx="4" fill="${PC(b.post)[2]}" opacity="${print ? 0.6 : 0.85}"><title>${esc(b.name)} · ${b.weeks}주</title></rect>${X(z) - X(a) > 50 ? `<text x="${X(a) + 6}" y="29" font-size="11" fill="${print ? "#111" : "#fff"}">${esc(b.name)}</text>` : ""}${b.deload ? `<rect x="${X(add(z, -7))}" y="14" width="${Math.max(2, X(z) - X(add(z, -7)) - 2)}" height="22" rx="4" fill="url(#dl)" />` : ""}`; }).join("");
    const ms = p.matches.filter((x) => x.date >= s && x.date <= e).map((x) => `<circle cx="${X(x.date)}" cy="46" r="3.5" fill="${x.type === "FR" ? "#8b8b8b" : "#ffcf1f"}"><title>${fmtD(x.date)} ${esc(x.opp || "")}</title></circle>`).join("");
    const curX = cur ? `<rect x="${X(cur)}" y="6" width="${Math.max(2, X(add(cur, 7)) - X(cur))}" height="48" fill="none" stroke="${print ? "#111" : "#fff"}" stroke-width="1.5" rx="3" />` : "";
    return `<svg class="wk-season" viewBox="0 0 ${W} ${H}" role="img" aria-label="시즌 블록 · 경기"><defs><pattern id="dl" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="rgba(0,0,0,.35)" /></pattern></defs>
      ${months.map((k) => `<line x1="${X(k)}" x2="${X(k)}" y1="4" y2="${H - 4}" stroke="${print ? "#ddd" : "#262626"}" /><text x="${X(k) + 3}" y="62" font-size="10" fill="#8b8b8b">${+k.slice(5, 7)}월</text>`).join("")}
      <rect x="0" y="14" width="${W}" height="22" rx="4" fill="${print ? "#f3f3f3" : "#151515"}" />${blocks}${ms}${curX}</svg>`;
  }

  // 12/29 회의: 한 달 달력에서 날짜를 누르면 경기 · 날 성격 · 강도 · RPE · 분 · 다이빙을 버튼으로
  function open(host, data, onSave) {
    let p = norm(data && data.start ? data : null);
    host.classList.add("kt-tool", "wk2");
    const UI = KT.ui; let mon = (today() >= p.start && today() <= p.end ? today() : p.start).slice(0, 7), more = false, B = null;
    const sel = (attr, k, opts, v) => `<select data-${attr}="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(v ?? "") === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const draw = () => {
      const f = D(mon + "-01"), st = monday(mon + "-01"), weeks = [];
      let cells = WD.map((w) => `<div class="wk2-h">${w}</div>`).join("");
      for (let i = 0; i < 42; i++) { const d = add(st, i), x = dayOf(p, d), m = p.matches.find((y) => y.date === d), out = d.slice(0, 7) !== mon, off = d < p.start || d > p.end;
        if (i % 7 === 0) weeks.push(d);
        cells += `<button type="button" class="wk2-c ${out ? "out" : ""} ${off ? "off" : ""} ${x.md === "MD" ? "game" : ""} ${d === today() ? "today" : ""}" data-day="${d}" style="--ic:${INTC[x.int] || "transparent"}"><span class="n">${+d.slice(8)}</span><b>${x.md === "MD" ? "⚽" : esc(x.md === "경기 없는 주" ? "" : x.md)}</b><small>${m ? esc(m.opp || "경기") : x.focus && x.focus.length && KT.md ? esc(x.focus.slice(0, 2).map(KT.md.focusName).join(" · ")) : esc((DTYPE.find((t) => t[0] === x.dayType) || [, ""])[1])}</small>${x.minP || x.diveP ? `<i>${x.minP ? x.minP + "분" : ""}${x.diveP ? ` · 다이빙 ${x.diveP}` : ""}</i>` : ""}${x.ses ? `<em>#${esc(String(x.ses).split(/[ ,]+/)[0])}</em>` : ""}</button>`; }
      host.innerHTML = `<div class="mn-card wk2-top"><input class="pl-title" data-k="name" maxlength="40" value="${esc(p.name)}" placeholder="시즌 이름 (예: 2027 시즌 · U15)" />
          <div class="pl-hrow"><input type="date" data-k="start" value="${esc(p.start)}" /><span class="mn-small">~</span><input type="date" data-k="end" value="${esc(p.end)}" /><span class="mn-small">경기 ${p.matches.length}</span><button type="button" class="tp-btn" data-more>${more ? "접기 ▴" : "블록 · 이름표 ▾"}</button></div>
          ${seasonSvg(p, monday(today()))}
          ${more ? `<div class="wk2-more"><label class="mn-fld"><span>그룹 이름표</span><input data-k="label" maxlength="20" value="${esc(p.label)}" placeholder="U15 GK" /></label>
            <div class="wk-blocks">${p.blocks.map((b, i) => `<div class="wk-blk" data-b="${i}" style="--pc:${PC(b.post)[2]}"><input class="wk-bname" data-bf="name" maxlength="30" value="${esc(b.name)}" /><label><span>시작 주</span><input type="date" data-bf="start" value="${esc(b.start)}" /></label><label><span>주</span><input data-bf="weeks" inputmode="numeric" maxlength="1" value="${esc(b.weeks)}" /></label><label><span>PoST</span>${sel("bf", "post", POST.map(([a, n]) => [a, n]), b.post)}</label><label><span>가벼운 주</span>${sel("bf", "deload", [["", "없음"], ["LAST", "마지막 주"]], b.deload)}</label><button type="button" class="mn-ic" data-rmb aria-label="빼기">✕</button>
              <div class="wk-btags">${TG.chips(b.tags)}<button type="button" class="mn-btn ghost sm" data-btag>${b.tags.length ? "주제" : "+ 주제"}</button></div></div>`).join("")}</div><button type="button" class="mn-btn ghost sm" data-addb>+ 블록</button></div>` : ""}</div>
        <div class="mn-card"><div class="wk2-nav"><button type="button" class="tp-btn" data-mon="-1">‹</button><b>${f.getFullYear()}년 ${f.getMonth() + 1}월</b><button type="button" class="tp-btn" data-mon="1">›</button><span class="wk2-leg"><span><i style="background:${INTC.L}"></i>낮음</span><span><i style="background:${INTC.M}"></i>중간</span><span><i style="background:${INTC.H}"></i>높음</span></span><button type="button" class="tp-btn" data-res>연구 예시</button></div>
          <div class="wk2-cal">${cells}</div>
          <div class="wk2-weeks">${weeks.map((w) => { const T = weekTotals(p, w); return `<div><small>${fmtD(w).slice(5)} 주</small><b>${T.min}<i>분</i></b><b>${T.dive}<i>다이빙</i></b><b>${Math.round(T.srpe)}<i>sRPE</i></b></div>`; }).join("")}</div>
          <p class="mn-small">날짜를 누르면 경기 · 성격 · 강도를 바꿔요 · MD는 경기 날짜로 자동 · 기본값은 키퍼랩 제안</p></div>`;
      B = bar(host, () => p, onSave, print, (d) => (!d.name.trim() ? "시즌 이름을 넣어 주세요" : !d.start || !d.end ? "기간을 넣어 주세요" : d.end < d.start ? "끝이 시작보다 빨라요" : diff(d.start, d.end) > 460 ? "시즌은 15개월까지예요" : ""));
      bind();
    };
    function dayPick(d) {
      const x = dayOf(p, d), m = p.matches.find((y) => y.date === d);
      const mm = modal(`<h3>${fmtD(d)} ${WD[(D(d).getDay() + 6) % 7]} <span class="wk2-md" style="color:${INTC[x.int] || "#ccc"}">${x.md === "경기 없는 주" ? "MD —" : x.md}</span></h3>
        <div class="wk2-pk"><p>경기</p>${m ? `<div class="pl-hrow"><input data-m="opp" maxlength="30" value="${esc(m.opp || "")}" placeholder="상대" /><input data-m="comp" maxlength="30" value="${esc(m.comp || "")}" placeholder="대회" /><button type="button" class="tp-btn danger" data-unmatch>경기 빼기</button></div>` : `<button type="button" class="mn-btn" data-match>⚽ 이날 경기 넣기</button>`}</div>
        ${(() => { const g = KT.md && KT.md.guide(x.md); return g ? `<div class="md-rec" style="--ic:${INTC[g.int]}"><b>키퍼랩 추천 · ${x.md}</b><span>강도 ${KT.md.INT_NAME[g.int]} · ${KT.md.TYPE_NAME[g.type]} · 다이빙 ${g.dive}</span><span>위주: ${g.focus.map(KT.md.focusName).join(" · ")}</span><small>${esc(g.tip)}</small>${x.md !== "MD" ? `<button type="button" class="tp-btn" data-rec>추천대로 채우기</button>` : ""}</div>` : ""; })()}
        ${x.md !== "MD" ? `<div class="wk2-pk"><p>날 성격</p>${UI.kinds("dayType", x.dayType, DTYPE.filter((t) => t[0] && t[0] !== "MATCH").map(([k, n]) => [k, n, "#9aa0a6"]))}</div>
        <div class="wk2-pk"><p>강도</p>${UI.kinds("int", x.int, [["L", "낮음", INTC.L], ["M", "중간", INTC.M], ["H", "높음", INTC.H]])}</div>
        <div class="wk2-pk"><p>목표 RPE</p>${UI.rpe("rpeT", x.rpeT ?? "", { sm: true })}</div>
        <div class="wk2-pk"><p>오늘 위주 (여러 개)</p><div class="md-focus">${(KT.md ? KT.md.FOCUS : []).map(([k, n]) => `<button type="button" data-fo="${k}" class="${(x.focus || []).includes(k) ? "on" : ""}">${esc(n)}</button>`).join("")}</div></div>
        <div class="wk2-pk"><p>메모</p><textarea class="md-note" data-note rows="2" maxlength="200" placeholder="예) 크로스 때 첫 위치 · GK 2명 로테이션">${esc(x.note ?? "")}</textarea></div>
        <div class="wk2-pk pl-hrow">${UI.step("minP", x.minP ?? "", { label: "분", min: 0, max: 240, inc: 10 })}${UI.step("diveP", x.diveP ?? "", { label: "다이빙", min: 0, max: 150, inc: 5 })}<input class="wk2-ses" data-ses maxlength="20" value="${esc(x.ses ?? "")}" placeholder="세션 #번호" />${KT.hooks && KT.hooks.getPlan ? `<button type="button" class="tp-btn" data-fill>세션으로 채우기</button>` : ""}</div>` : ""}
        <div class="mn-row end">${p.days[d] ? `<button type="button" class="mn-btn ghost" data-reset>기본값으로</button>` : ""}<button type="button" class="mn-btn" data-ok>확인</button></div>`);
      const el = mm.el, setD = (k, v) => { p.days[d] = { ...(p.days[d] || {}), [k]: v }; };
      UI.bind(el, (k, v) => setD(k, v));
      const ses = el.querySelector("[data-ses]"); if (ses) ses.oninput = () => setD("ses", ses.value);
      const nt = el.querySelector("[data-note]"); if (nt) nt.oninput = () => setD("note", nt.value);
      el.querySelectorAll("[data-fo]").forEach((b) => (b.onclick = () => { const cur = new Set((p.days[d] || {}).focus || x.focus || []); cur.has(b.dataset.fo) ? cur.delete(b.dataset.fo) : cur.add(b.dataset.fo); setD("focus", [...cur]); b.classList.toggle("on"); }));
      const rc = el.querySelector("[data-rec]"); if (rc) rc.onclick = () => { const g = KT.md.guide(x.md); setD("int", g.int); setD("dayType", g.type); setD("focus", g.focus.slice()); mm.close(); draw(); toast("추천대로 채웠어요 · 키퍼랩 제안 (참고용)"); };
      el.querySelectorAll("[data-m]").forEach((i) => (i.oninput = () => { m[i.dataset.m] = i.value; }));
      const mt = el.querySelector("[data-match]"); if (mt) mt.onclick = () => { p.matches.push({ date: d, opp: "", comp: "", type: "OFF" }); p.matches.sort((a, b) => a.date.localeCompare(b.date)); mm.close(); draw(); dayPick(d); };
      const um = el.querySelector("[data-unmatch]"); if (um) um.onclick = () => { p.matches = p.matches.filter((y) => y.date !== d); mm.close(); draw(); };
      const rs = el.querySelector("[data-reset]"); if (rs) rs.onclick = () => { delete p.days[d]; mm.close(); draw(); };
      const fl = el.querySelector("[data-fill]"); if (fl) fl.onclick = async () => { const ns = String((p.days[d] || {}).ses || "").split(/[ ,]+/).map((y) => +y.replace(/\D/g, "")).filter(Boolean); let min = 0, dive = 0, rs2 = 0, ok = 0;
        for (const n of ns) { try { const pl = await KT.hooks.getPlan(n); if (pl && KT.plan) { const c = KT.plan.calc(KT.plan.norm(pl)); min += c.min; dive += c.dive; rs2 += c.srpe || 0; ok++; } } catch (e) { /* 못 연 세션 */ } }
        if (!ok) return toast("세션을 열 수 없어요 · 이 기기에서 만든 번호인지 확인해 주세요"); setD("minP", String(min)); setD("diveP", String(dive)); if (min && rs2) setD("rpeT", String(Math.round(rs2 / min))); mm.close(); draw(); toast(`세션 ${ok}개로 채웠어요`); };
      el.querySelector("[data-ok]").onclick = () => { mm.close(); draw(); };
    }
    function bind() {
      const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      $$("[data-k]", host).forEach((el) => (el.onchange = el.oninput = (e) => { p[el.dataset.k] = el.value; if (el.type === "date" && e.type === "change") re(); else B.upd(); }));
      $("[data-more]", host).onclick = () => { more = !more; re(); };
      $$("[data-mon]", host).forEach((b) => (b.onclick = () => { const d = D(mon + "-01"); d.setMonth(d.getMonth() + +b.dataset.mon); mon = ymd(d).slice(0, 7); re(); }));
      $$("[data-day]", host).forEach((c) => (c.onclick = () => dayPick(c.dataset.day)));
      $("[data-res]", host).onclick = () => { const wk = monday(today() >= p.start && today() <= p.end ? today() : mon + "-01"), days = [...Array(7)].map((_, i) => add(wk, i)); modal(`<h3>연구 예시 · ${fmtD(wk)} 주</h3>${resHtml(p, days)}`, true); };
      if (more) {
        const ab = $("[data-addb]", host); if (ab) ab.onclick = () => { const last = p.blocks[p.blocks.length - 1]; const st = last && last.start ? add(monday(last.start), 7 * (num(last.weeks) || 1)) : monday(today()); p.blocks.push({ name: `블록 ${p.blocks.length + 1}`, start: st, weeks: 4, tags: [], post: "", deload: "", goal: "" }); re(); };
        $$("[data-b]", host).forEach((row) => { const i = +row.dataset.b;
          row.querySelectorAll("[data-bf]").forEach((el) => (el.onchange = el.oninput = (e) => { let v = el.value; if (el.dataset.bf === "weeks") { v = v.replace(/\D/g, ""); if (+v > 8) v = "8"; } p.blocks[i][el.dataset.bf] = v; if (e.type === "change" && ["start", "weeks", "post", "deload"].includes(el.dataset.bf)) re(); else B.upd(); }));
          row.querySelector("[data-rmb]").onclick = () => { p.blocks.splice(i, 1); re(); };
          row.querySelector("[data-btag]").onclick = () => TG.picker(p.blocks[i].tags, (v) => { p.blocks[i].tags = v.slice(0, 4); re(); }, { title: `${p.blocks[i].name} 주제`, max: 4 }); });
      }
    }
    function resHtml(p, days) {
      const mine = days.map((d) => { const x = dayOf(p, d); return { md: x.md, r: num(x.rpeT), dv: num(x.diveP) }; });
      const chart = (R, val) => `<div class="wk-rc"><p>${esc(R.n)}</p><div class="wk-bars">${mine.map((x) => { const rv = R.v ? R.v[x.md] : null, mv = val(x);
        return `<div><span class="g" style="height:${rv != null ? (rv / R.max) * 100 : 0}%" title="${rv != null ? `연구 ${rv}${R.unit}` : ""}"></span><span class="o" style="height:${mv != null ? (mv / R.max) * 100 : 0}%" title="${mv != null ? `우리 계획 ${mv}` : ""}"></span><small>${esc(x.md.replace("경기 없는 주", "-"))}</small></div>`; }).join("")}</div></div>`;
      return `<div class="wk-res">${chart(RES[0], (x) => x.r)}${chart(RES[1], (x) => x.dv)}<div class="wk-rc"><p>${esc(RES[3].n)}</p><div class="wk-txt">${mine.map((x) => `<div><small>${esc(x.md.replace("경기 없는 주", "-"))}</small><b>${esc(RES[3].txt[x.md] || "")}</b></div>`).join("")}</div></div>
        <p class="pl-legend"><span><i style="background:#555"></i>연구 예시</span><span><i style="background:#ff7a45"></i>우리 계획</span></p><p class="mn-small">${esc(NOTE)}</p></div>`;
    }
    draw();
    return { get: () => clone(p) };
  }

  function print(d) {
    const p = norm(d);
    const weeks = []; for (let w = monday(p.start); w <= p.end && weeks.length < 70; w = add(w, 7)) weeks.push(w);
    const rows = weeks.map((w) => { const b = blockOf(p, w), T = weekTotals(p, w), ms = p.matches.filter((m) => m.date >= w && m.date <= add(w, 6));
      return `<tr><td>${fmtD(w)}</td><td>${b ? esc(b.name) + (b.post ? ` · ${PC(b.post)[1]}` : "") : "-"}</td><td>${ms.map((m) => `${fmtD(m.date).slice(5)} ${esc(m.opp || "")}`).join(", ") || "-"}</td><td>${T.any ? T.min + "분" : "-"}</td><td>${T.any ? T.dive : "-"}</td><td>${T.any ? Math.round(T.srpe) : "-"}</td></tr>`; }).join("");
    printHtml(`${prHead("GK SEASON · MD PLAN", p.name || "시즌 계획", `${fmtD(p.start)} ~ ${fmtD(p.end)}${p.label ? " · " + esc(p.label) : ""}`)}
      <div class="pr-chart">${seasonSvg(p, null, true)}</div>
      <table class="pr-tbl"><tr><th>주 (월요일)</th><th>블록</th><th>경기</th><th>계획 시간</th><th>다이빙</th><th>sRPE</th></tr>${rows}</table>
      <p class="pr-note">${esc(NOTE)}</p>${prFoot}`);
  }
  function thumb(d) { const p = norm(d); return [`${p.blocks.length}블록`, p.name || "시즌 계획", `${fmtD(p.start)} ~ ${fmtD(p.end)} · 경기 ${p.matches.length}`]; }
  KT.week = { open, print, thumb, blank, mdOf: (p, d) => mdOf(norm(p), d) };
})();
