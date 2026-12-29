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
    if (b != null && b <= 7) return `MD-${b}`;
    if (a != null && a <= 7) return `MD+${a}`;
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

  function open(host, data, onSave) {
    let p = norm(data && data.start ? data : null);
    host.classList.add("kt-tool");
    let wk = monday(p.start && today() >= p.start && today() <= p.end ? today() : p.start || today()), showRes = false, B = null;
    const sel = (attr, k, opts, v) => `<select data-${attr}="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(v ?? "") === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    const draw = () => {
      const days = [...Array(7)].map((_, i) => add(wk, i)), bl = blockOf(p, wk), T = weekTotals(p, wk);
      host.innerHTML = `<div class="mn-card"><div class="mn-grid">
          <label class="mn-fld span2"><span>시즌 이름 *</span><input data-k="name" maxlength="40" value="${esc(p.name)}" placeholder="예) 2027 시즌 · U15" /></label>
          <label class="mn-fld"><span>시작 *</span><input type="date" data-k="start" value="${esc(p.start)}" /></label>
          <label class="mn-fld"><span>끝 *</span><input type="date" data-k="end" value="${esc(p.end)}" /></label>
          <label class="mn-fld"><span>그룹 이름표</span><input data-k="label" maxlength="20" value="${esc(p.label)}" placeholder="예) U15 GK (실명 X)" /></label>
        </div>${seasonSvg(p, wk)}<p class="pl-legend">${POST.slice(1).map(([, n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}<span><i style="background:#ffcf1f;border-radius:50%"></i>공식 경기</span><span><i style="background:#8b8b8b;border-radius:50%"></i>연습 경기</span></p></div>

        <div class="mn-card"><div class="wk-h"><h4>경기 날짜 <small>${p.matches.length}경기 · MD 이름이 여기서 자동으로 정해져요</small></h4><button type="button" class="mn-btn ghost sm" data-addm>+ 경기</button></div>
          <div class="wk-list">${p.matches.map((m, i) => `<div class="wk-row" data-m="${i}"><input type="date" data-mf="date" value="${esc(m.date)}" /><input data-mf="opp" maxlength="30" value="${esc(m.opp)}" placeholder="상대" /><input data-mf="comp" maxlength="30" value="${esc(m.comp)}" placeholder="대회" />${sel("mf", "type", MTYPE, m.type || "OFF")}<button type="button" class="mn-ic" data-rmm aria-label="빼기">✕</button></div>`).join("") || `<p class="mn-small">경기를 넣으면 날마다 MD+1 · MD-1 같은 이름이 붙어요</p>`}</div></div>

        <div class="mn-card"><div class="wk-h"><h4>블록 (몇 주 단위 주제) <small>길이 · 가벼운 주는 코치가 정해요 (GK 연구 근거 없음)</small></h4><button type="button" class="mn-btn ghost sm" data-addb>+ 블록</button></div>
          <div class="wk-blocks">${p.blocks.map((b, i) => `<div class="wk-blk" data-b="${i}" style="--pc:${PC(b.post)[2]}"><input class="wk-bname" data-bf="name" maxlength="30" value="${esc(b.name)}" /><label><span>시작 주</span><input type="date" data-bf="start" value="${esc(b.start)}" /></label><label><span>주</span><input data-bf="weeks" inputmode="numeric" maxlength="1" value="${esc(b.weeks)}" /></label><label><span>PoST 중심</span>${sel("bf", "post", POST.map(([a, n]) => [a, n]), b.post)}</label><label><span>가벼운 주</span>${sel("bf", "deload", [["", "없음"], ["LAST", "마지막 주"]], b.deload)}</label><button type="button" class="mn-ic" data-rmb aria-label="빼기">✕</button>
            <div class="wk-btags">${TG.chips(b.tags)}<button type="button" class="mn-btn ghost sm" data-btag>${b.tags.length ? "주제 고치기" : "+ 주제"}</button><input class="wk-goal" data-bf="goal" maxlength="200" value="${esc(b.goal)}" placeholder="블록 목표" /></div></div>`).join("")}</div></div>

        <div class="mn-card"><div class="wk-nav"><button type="button" class="mn-btn ghost sm" data-wk="-1">‹ 지난주</button><div><b>${fmtD(wk)} ~ ${fmtD(add(wk, 6))}</b><small>${bl ? `${esc(bl.name)}${bl.post ? " · " + PC(bl.post)[1] : ""}${bl.deload && add(monday(bl.start), 7 * ((num(bl.weeks) || 1) - 1)) === wk ? " · 가벼운 주" : ""}` : "블록 밖"}</small></div><button type="button" class="mn-btn ghost sm" data-wk="1">다음 주 ›</button></div>
          <div class="wk-days">${days.map((d, i) => { const x = dayOf(p, d), m = p.matches.find((y) => y.date === d), out = d < p.start || d > p.end;
            return `<div class="wk-day ${x.md === "MD" ? "match" : ""} ${out ? "out" : ""}" data-d="${d}" style="--ic:${INTC[x.int] || "#333"}">
              <div class="wk-dh"><b>${WD[i]} ${+d.slice(8)}</b><em>${esc(x.md)}</em></div>${m ? `<p class="wk-m">vs ${esc(m.opp || "상대")}${m.comp ? ` · ${esc(m.comp)}` : ""}</p>` : ""}
              <label><span>날 성격</span>${sel("df", "dayType", DTYPE, x.dayType)}</label>
              <label><span>목표 강도</span>${sel("df", "int", INT, x.int)}</label>
              <div class="wk-3"><label><span>RPE</span><input data-df="rpeT" inputmode="numeric" maxlength="2" value="${esc(x.rpeT ?? "")}" /></label><label><span>분</span><input data-df="minP" inputmode="numeric" maxlength="3" value="${esc(x.minP ?? "")}" /></label><label><span>다이빙</span><input data-df="diveP" inputmode="numeric" maxlength="3" value="${esc(x.diveP ?? "")}" /></label></div>
              <label><span>세션 #번호</span><input data-df="ses" maxlength="20" value="${esc(x.ses ?? "")}" placeholder="예) 12" /></label>
              ${x.ses ? `<div class="wk-ses">${String(x.ses).split(/[ ,]+/).filter(Boolean).map((n) => `<a href="#/tactics/t/${esc(n.replace(/\D/g, ""))}">#${esc(n.replace(/\D/g, ""))}</a>`).join("")}${KT.hooks && KT.hooks.getPlan ? `<button type="button" class="wk-fill" data-fill title="연결한 세션의 시간 · 다이빙 · RPE로 채우기">채우기</button>` : ""}</div>` : ""}
              <input class="wk-note" data-df="note" maxlength="200" value="${esc(x.note ?? "")}" placeholder="메모" /></div>`; }).join("")}</div>
          <div class="wk-tot"><span>이번 주 계획</span><b>${T.min}분</b><b>다이빙 ${T.dive}회</b><b>sRPE ${Math.round(T.srpe)} AU</b><button type="button" class="mn-btn ghost sm" data-res>${showRes ? "연구 예시 닫기" : "연구 예시 보기"}</button></div>
          ${showRes ? resHtml(p, days) : ""}
          <p class="mn-small">날 성격 · 강도 기본값은 키퍼랩 제안이에요 (MD-1 = 낮음만 연구 4편이 같아요). 고치면 그날은 직접 정한 값으로 남아요.</p></div>`;
      B = bar(host, () => p, onSave, print, (d) => (!d.name.trim() ? "시즌 이름을 넣어 주세요" : !d.start || !d.end ? "시작 · 끝 날짜를 넣어 주세요" : d.end < d.start ? "끝이 시작보다 빨라요" : diff(d.start, d.end) > 460 ? "시즌은 15개월까지예요" : ""));
      bind();
    };
    function resHtml(p, days) {
      const mine = days.map((d) => { const x = dayOf(p, d); return { md: x.md, r: num(x.rpeT), dv: num(x.diveP) }; });
      const chart = (R, val) => `<div class="wk-rc"><p>${esc(R.n)}</p><div class="wk-bars">${mine.map((x) => { const rv = R.v ? R.v[x.md] : null, mv = val(x);
        return `<div><span class="g" style="height:${rv != null ? (rv / R.max) * 100 : 0}%" title="${rv != null ? `연구 ${rv}${R.unit}` : ""}"></span><span class="o" style="height:${mv != null ? (mv / R.max) * 100 : 0}%" title="${mv != null ? `우리 계획 ${mv}` : ""}"></span><small>${esc(x.md.replace("경기 없는 주", "-"))}</small></div>`; }).join("")}</div></div>`;
      return `<div class="wk-res"><p class="mn-small">${esc(NOTE)}</p>
        ${chart(RES[0], (x) => x.r)}${chart(RES[1], (x) => x.dv)}
        <div class="wk-rc"><p>${esc(RES[2].n)} — 우리 칸 없음 (참고만)</p><div class="wk-bars">${mine.map((x) => { const rv = RES[2].v[x.md]; return `<div><span class="g" style="height:${rv != null ? (rv / RES[2].max) * 100 : 0}%" title="${rv != null ? rv + "m" : ""}"></span><small>${esc(x.md.replace("경기 없는 주", "-"))}</small></div>`; }).join("")}</div></div>
        <div class="wk-rc"><p>${esc(RES[3].n)}</p><div class="wk-txt">${mine.map((x) => `<div><small>${esc(x.md.replace("경기 없는 주", "-"))}</small><b>${esc(RES[3].txt[x.md] || "")}</b></div>`).join("")}</div></div>
        <p class="pl-legend"><span><i style="background:#555"></i>연구 예시</span><span><i style="background:#ff7a45"></i>우리 계획</span><span class="mn-small">연구는 프로 GK 1~4명 · 한 팀 기록이라 그대로 따라 할 정답이 아니에요. 센 방법(장비 · RPE)도 달라요.</span></p></div>`;
    }
    function bind() {
      const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      $$("[data-k]", host).forEach((el) => (el.onchange = el.oninput = () => { p[el.dataset.k] = el.value; if (el.type === "date") re(); else B.upd(); }));
      $("[data-addm]", host).onclick = () => { p.matches.push({ date: add(wk, 5), opp: "", comp: "", type: "OFF" }); re(); };
      $$("[data-m]", host).forEach((row) => { const i = +row.dataset.m;
        row.querySelectorAll("[data-mf]").forEach((el) => (el.onchange = el.oninput = (e) => { p.matches[i][el.dataset.mf] = el.value; if (el.type === "date" || el.tagName === "SELECT") { if (e.type === "change") { p.matches.sort((a, b) => (a.date || "").localeCompare(b.date || "")); re(); } } else B.upd(); }));
        row.querySelector("[data-rmm]").onclick = () => { p.matches.splice(i, 1); re(); }; });
      $("[data-addb]", host).onclick = () => { const last = p.blocks[p.blocks.length - 1]; const st = last && last.start ? add(monday(last.start), 7 * (num(last.weeks) || 1)) : wk; p.blocks.push({ name: `블록 ${p.blocks.length + 1}`, start: st, weeks: 4, tags: [], post: "", deload: "", goal: "" }); re(); };
      $$("[data-b]", host).forEach((row) => { const i = +row.dataset.b;
        row.querySelectorAll("[data-bf]").forEach((el) => (el.onchange = el.oninput = (e) => { let v = el.value; if (el.dataset.bf === "weeks") { v = v.replace(/\D/g, ""); if (+v > 8) v = "8"; } p.blocks[i][el.dataset.bf] = v; if (e.type === "change" && ["start", "weeks", "post", "deload"].includes(el.dataset.bf)) re(); else B.upd(); }));
        row.querySelector("[data-rmb]").onclick = () => { p.blocks.splice(i, 1); re(); };
        row.querySelector("[data-btag]").onclick = () => TG.picker(p.blocks[i].tags, (v) => { p.blocks[i].tags = v.slice(0, 4); re(); }, { title: `${p.blocks[i].name} 주제`, max: 4 }); });
      $$("[data-wk]", host).forEach((b) => (b.onclick = () => { wk = add(wk, 7 * +b.dataset.wk); re(); }));
      $$("[data-d]", host).forEach((card) => { const d = card.dataset.d;
        card.querySelectorAll("[data-df]").forEach((el) => (el.onchange = el.oninput = (e) => { const k = el.dataset.df; let v = el.value; if (["rpeT", "minP", "diveP"].includes(k)) { v = v.replace(/\D/g, ""); if (k === "rpeT" && +v > 10) v = "10"; }
          p.days[d] = { ...(p.days[d] || {}), [k]: v }; if (el.tagName === "SELECT" || (k === "ses" && e.type === "change")) re(); else { const T = weekTotals(p, wk); const t = $(".wk-tot", host); if (t) t.querySelectorAll("b").forEach((b, j) => (b.textContent = [`${T.min}분`, `다이빙 ${T.dive}회`, `sRPE ${Math.round(T.srpe)} AU`][j])); B.upd(); } }));
        const f = card.querySelector("[data-fill]"); if (f) f.onclick = async () => { const ns = String((p.days[d] || {}).ses || "").split(/[ ,]+/).map((x) => +x.replace(/\D/g, "")).filter(Boolean); let min = 0, dive = 0, rs = 0, ok = 0;
          for (const n of ns) { try { const pl = await KT.hooks.getPlan(n); if (pl && KT.plan) { const c = KT.plan.calc(KT.plan.norm(pl)); min += c.min; dive += c.dive; rs += c.srpe || 0; ok++; } } catch (e) { /* 못 연 세션 */ } }
          if (!ok) return toast("연결한 세션을 열 수 없어요 · 이 기기에서 만든 세션 번호인지 확인해 주세요");
          p.days[d] = { ...(p.days[d] || {}), minP: String(min), diveP: String(dive), rpeT: min && rs ? String(Math.round(rs / min)) : (p.days[d] || {}).rpeT }; re(); toast(`세션 ${ok}개로 채웠어요`); }; });
      $("[data-res]", host).onclick = () => { showRes = !showRes; re(); };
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
