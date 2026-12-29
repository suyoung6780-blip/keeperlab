/* KEEPER LAB 도구 — 부하 기록 (sRPE · 다이빙 · 점프 · 계획 vs 실제 · 12/29)
   설계서 ③: 회사/리서치/GK도구_설계서_2026-12-29.md
   data = { label, wellOn, adv, rows: [{ id, date, type, md, ses, min, rpe, dive, diveL, diveR, jump, src, pain, painAt[], well:{ sleep, stress, fatigue, sore }, pMin, pDive, pSrpe, note }] }
   - sRPE = RPE(CR-10) × 분 (Foster 외 2001) · GK는 RPE만으로 부족 → 다이빙 · 점프를 늘 옆에 (Wright 2024)
   - 단조로움 · 스트레인 (Foster 1998)은 고급 보기에서 숫자만 · ACWR은 쓰지 않음 (Impellizzeri 2020 · Lolli 2019 · Zouhal 2021)
   window.KLTools.load = { open(host, data, onSave), print(data), thumb(data), blank() } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, toast, modal, printHtml, prHead, prFoot, bar } = KT._u, U = KT.ui;
  const TYPES = [["GKT", "GK 훈련"], ["TR", "팀 훈련"], ["IND", "개인"], ["MATCH", "경기"], ["REHAB", "재활"], ["OFF", "쉼"]];
  const TCOL = { GKT: "#ffd23f", TR: "#4fc3f7", IND: "#b49cff", MATCH: "#ff7a45", REHAB: "#6fdc8c", OFF: "#7d8691" };
  const MDS = ["MD+1", "MD+2", "MD+3", "MD-5", "MD-4", "MD-3", "MD-2", "MD-1", "MD"];
  const TN = (k) => (TYPES.find((x) => x[0] === k) || ["", k])[1];
  const RPE = ["쉼", "아주 아주 쉬움", "쉬움", "보통", "조금 힘듦", "힘듦", "", "아주 힘듦", "", "", "최대"];
  const SRC = [["COACH", "코치가 셈"], ["VIDEO", "영상 보고 셈"], ["IMU", "장비 (GPS · 관성 센서)"], ["EST", "계획값 그대로"]];
  const PAIN = ["어깨", "팔꿈치", "손목 · 손가락", "허리", "엉덩이", "사타구니", "무릎", "발목", "기타"];
  const WELL = [["sleep", "잠", "1 아주 나쁨 · 5 아주 좋음"], ["stress", "스트레스", "1 아주 큼 · 5 없음"], ["fatigue", "피로", "1 아주 지침 · 5 쌩쌩"], ["sore", "근육통", "1 아주 아픔 · 5 없음"]];
  const NOTE = {
    srpe: "sRPE = 느낀 힘듦(0~10) × 분. Foster 외(2001)가 만들고 축구에서도 쓰인 방법이에요 (리뷰: 연구 36편, Haddad 외 2017). 질문: \"오늘 운동 전체가 얼마나 힘들었나요?\" — 끝난 뒤 전체를 돌아보고 한 숫자.",
    gk: "연구 예시: 스코틀랜드 클럽 GK 10명 연구(Wright 2024)에선 RPE만으로 다이빙 부담이 다 안 잡혔어요. 그래서 다이빙 · 점프를 같이 적어요.",
    adv: "단조로움 = 한 주 하루 sRPE 평균 ÷ 표준편차 (쉰 날 0 포함) · 스트레인 = 주간 sRPE 합 × 단조로움. Foster(1998, 선수 25명 · 축구 GK 아님)의 지표예요. GK용 기준선이 없어서 숫자만 보여 줘요.",
    acwr: "ACWR(최근 1주 ÷ 최근 4주)은 넣지 않았어요. ① 비율로 부상 위험을 정한다는 가정 자체가 비판받고 있어요 (Impellizzeri 외 2020). ② 1주가 4주 안에 들어 있어 둘이 저절로 비슷해져요 (Lolli 외 2019). ③ 0.8~1.3 '좋은 구간'의 근거가 약하다는 보고가 있어요 (Zouhal 외 2021). ④ GK 대상 ACWR 연구는 찾지 못했어요.",
    plan: "계획과 느낀 힘듦은 원래 차이가 나는 경우가 많아요 (Haddad 외 2017). 차이는 다음 계획을 고칠 때 참고로 봐 주세요.",
    well: "컨디션 4문항(1~5점)은 키퍼랩 제안이에요. Hooper(1995) 문항을 참고했지만 원래 점수 범위는 확인하지 못했어요.",
  };
  const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const D = (s) => new Date(s + "T00:00");
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
  const monday = (s) => { const d = D(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
  const blank = () => ({ label: "", wellOn: false, adv: false, rows: [] });
  const norm = (d) => { const p = Object.assign(blank(), clone(d || {})); p.rows = (p.rows || []).map((r) => ({ id: uid(), painAt: [], well: {}, ...r })); return p; };
  const srpe = (r) => (r.type === "OFF" ? 0 : num(r.rpe) != null && num(r.min) != null ? num(r.rpe) * num(r.min) : null);
  const diveOf = (r) => (num(r.dive) != null ? num(r.dive) : num(r.diveL) != null || num(r.diveR) != null ? (num(r.diveL) || 0) + (num(r.diveR) || 0) : null);
  // 주마다 묶기 (월~일)
  function weeks(p) {
    const W = {}; p.rows.forEach((r) => { if (!r.date) return; const k = monday(r.date); (W[k] ||= []).push(r); });
    return Object.keys(W).sort().map((k) => {
      const rs = W[k], daily = [...Array(7)].map((_, i) => rs.filter((r) => r.date === add(k, i)).reduce((s, r) => s + (srpe(r) || 0), 0));
      const sum = daily.reduce((a, b) => a + b, 0), mean = sum / 7, sd = Math.sqrt(daily.reduce((a, b) => a + (b - mean) ** 2, 0) / 7);
      const pl = rs.filter((r) => num(r.pSrpe) != null);
      return { k, rows: rs, srpe: sum, dive: rs.reduce((s, r) => s + (diveOf(r) || 0), 0), jump: rs.reduce((s, r) => s + (num(r.jump) || 0), 0),
        pSrpe: pl.length ? pl.reduce((s, r) => s + num(r.pSrpe), 0) : null, pDive: rs.some((r) => num(r.pDive) != null) ? rs.reduce((s, r) => s + (num(r.pDive) || 0), 0) : null,
        mono: sd > 0 ? mean / sd : null, strain: sd > 0 ? sum * (mean / sd) : null, pain: rs.filter((r) => r.pain === "Y").length };
    });
  }
  const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);

  function chart(W, print) {
    const L = W.slice(-10); if (!L.length) return "";
    const mx = (k) => Math.max(1, ...L.map((w) => Math.max(w[k] || 0, k === "srpe" ? w.pSrpe || 0 : k === "dive" ? w.pDive || 0 : 0)));
    const box = (k, ttl, unit) => { const m = mx(k), bw = 100 / L.length;
      return `<div class="ld-ch"><p>${ttl}</p><svg viewBox="0 0 100 50" preserveAspectRatio="none" class="ld-svg">${L.map((w, i) => { const pv = k === "srpe" ? w.pSrpe : k === "dive" ? w.pDive : null, v = w[k];
        return `${pv != null ? `<rect x="${i * bw + bw * 0.12}" y="${50 - (pv / m) * 46}" width="${bw * 0.36}" height="${(pv / m) * 46}" fill="${print ? "#bbb" : "#555"}"><title>계획 ${Math.round(pv)}${unit}</title></rect>` : ""}<rect x="${i * bw + (pv != null ? bw * 0.5 : bw * 0.25)}" y="${50 - (v / m) * 46}" width="${bw * (pv != null ? 0.36 : 0.5)}" height="${(v / m) * 46}" fill="#ff7a45"><title>${fmtD(w.k)} 주 ${Math.round(v)}${unit}</title></rect>`; }).join("")}</svg>
        <div class="ld-x">${L.map((w) => `<span>${+w.k.slice(5, 7)}/${+w.k.slice(8)}</span>`).join("")}</div></div>`; };
    return `<div class="ld-charts">${box("srpe", "주간 sRPE (AU)", " AU")}${box("dive", "주간 다이빙 (회)", "회")}${box("jump", "주간 점프 (회)", "회")}</div><p class="pl-legend"><span><i style="background:#555"></i>계획</span><span><i style="background:#ff7a45"></i>실제</span></p>`;
  }
  // MD별 평균 RPE (4주 이상 쌓였을 때만)
  function mdChart(p, W) {
    if (W.length < 4) return `<p class="mn-small">MD별 평균 RPE는 4주 이상 기록이 쌓이면 보여 줘요.</p>`;
    const MD = ["MD+1", "MD+2", "MD+3", "MD-5", "MD-4", "MD-3", "MD-2", "MD-1", "MD"], agg = MD.map((m) => { const rs = p.rows.filter((r) => r.md === m && num(r.rpe) != null); return rs.length ? rs.reduce((s, r) => s + +r.rpe, 0) / rs.length : null; });
    return `<div class="ld-md">${MD.map((m, i) => `<div><span style="height:${agg[i] != null ? agg[i] * 10 : 0}%"></span><b>${agg[i] != null ? agg[i].toFixed(1) : "-"}</b><small>${m}</small></div>`).join("")}</div>`;
  }

  function open(host, data, onSave) {
    let p = norm(data && data.rows ? data : null);
    host.classList.add("kt-tool");
    let f = { date: today(), type: "GKT", rpe: "", min: "", dive: "", diveL: "", diveR: "", jump: "", src: "COACH", pain: "", painAt: [], well: {}, ses: "", md: "", note: "", pMin: "", pDive: "", pSrpe: "" }, edit = null, B = null;
    const info = (k) => `<button type="button" class="pl-i" data-info="${k}" aria-label="근거 보기">i</button>`;
    const draw = () => {
      const W = weeks(p), last = W[W.length - 1], prev = W[W.length - 2];
      host.innerHTML = `<div class="mn-card"><div class="mn-grid">
          <label class="mn-fld"><span>선수 이름표 *</span><input data-k="label" maxlength="20" value="${esc(p.label)}" placeholder="예) U15 GK-1 (실명 X)" /></label>
          <div class="mn-fld"><span>보기</span><div class="ld-tg"><label><input type="checkbox" data-tg="wellOn" ${p.wellOn ? "checked" : ""} /> 컨디션 4문항 ${info("well")}</label><label><input type="checkbox" data-tg="adv" ${p.adv ? "checked" : ""} /> 고급 보기 (단조로움 · 스트레인)</label></div></div>
        </div></div>
        <div class="mn-card ld-form"><h4>${edit ? "기록 고치기" : "기록 입력"} <small>세션 후 · 전체 기준 ${info("srpe")}</small></h4>
          <div class="ld-types ld-tc">${TYPES.map(([k, n]) => `<button type="button" data-type="${k}" class="${f.type === k ? "on" : ""}" style="--c:${TCOL[k]}">${n}</button>`).join("")}</div>
          <div class="ld-g"><label><span>날짜 *</span><input type="date" data-f="date" value="${esc(f.date)}" /></label>
            <label><span>세션 #번호</span><div class="ld-ses"><input data-f="ses" inputmode="numeric" maxlength="6" value="${esc(f.ses)}" placeholder="선택" />${KT.hooks && KT.hooks.getPlan ? `<button type="button" class="wk-fill" data-pull>계획 불러오기</button>` : ""}</div></label></div>
          <div class="ld-mds"><span>MD</span>${MDS.map((m) => `<button type="button" data-mdb="${m}" class="${f.md === m ? "on" : ""}">${m === "MD" ? "⚽ MD" : m}</button>`).join("")}</div>
          ${f.type === "OFF" ? "" : `<div class="ld-steps">${U.step("min", f.min, { label: "실제 시간", unit: "분", min: 0, max: 240, inc: 5, big: true })}<div class="ld-mq">${[30, 45, 60, 75, 90, 120].map((x) => `<button type="button" data-mq="${x}">${x}분</button>`).join("")}</div></div>`}
          ${f.type === "OFF" ? "" : `<p class="ld-q">오늘 운동 전체가 얼마나 힘들었나요? (RPE · CR-10) *</p><div class="ld-rpe">${RPE.map((t, i) => `<button type="button" data-rpe="${i}" class="${String(f.rpe) === String(i) ? "on" : ""}" style="--h:${120 - i * 12}"><b>${i}</b><small>${t}</small></button>`).join("")}</div>`}
          <p class="ld-q">다이빙 · 점프 ${info("gk")} <small>왼 · 오른을 누르면 합이 저절로</small></p>
          <div class="ld-steps">${U.step("diveL", f.diveL, { label: "다이빙 왼", unit: "회", min: 0, max: 150 })}${U.step("diveR", f.diveR, { label: "다이빙 오른", unit: "회", min: 0, max: 150 })}${U.step("dive", f.dive, { label: "다이빙 합", unit: "회", min: 0, max: 300 })}${U.step("jump", f.jump, { label: "점프", unit: "회", min: 0, max: 200 })}</div>
          <div class="ld-row2"><div><span>센 방법</span><div class="ld-pick">${SRC.map(([k, n]) => `<button type="button" data-src="${k}" class="${f.src === k ? "on" : ""}">${n}</button>`).join("")}</div></div>
            <div><span>아픈 곳</span><div class="ld-pick"><button type="button" data-painb="" class="${f.pain !== "Y" ? "on" : ""}">없음</button><button type="button" data-painb="Y" class="${f.pain === "Y" ? "on warn" : ""}">있음</button></div></div></div>
          ${f.pain === "Y" ? `<div class="pl-equip">${PAIN.map((x) => `<button type="button" data-pain="${x}" class="${f.painAt.includes(x) ? "on" : ""}">${x}</button>`).join("")}</div>` : ""}
          ${p.wellOn ? `<div class="ld-well">${WELL.map(([k, n, h]) => `<div><span>${n} <small>${h}</small></span><div>${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-well="${k}" data-v="${v}" class="${String((f.well || {})[k]) === String(v) ? "on" : ""}">${v}</button>`).join("")}</div></div>`).join("")}</div>` : ""}
          ${num(f.pSrpe) != null || num(f.pDive) != null ? `<p class="mn-small">불러온 계획: ${num(f.pMin) != null ? f.pMin + "분 · " : ""}sRPE ${f.pSrpe || "-"} · 다이빙 ${f.pDive || "-"} ${info("plan")}</p>` : ""}
          <label class="mn-fld"><span>메모</span><input data-f="note" maxlength="300" value="${esc(f.note)}" placeholder="선수 이름은 적지 말아 주세요" /></label>
          <div class="mn-row end">${edit ? `<button type="button" class="mn-btn ghost" data-cancel>취소</button>` : ""}<button type="button" class="mn-btn" data-addrow>${edit ? "고친 기록 넣기" : "기록 더하기"}</button></div></div>

        <div class="mn-card"><h4>이번 주 <small>${last ? `${fmtD(last.k)} 주` : "기록 없음"}</small></h4>
          ${last ? `<div class="pl-sum ld-sum"><div><small>sRPE</small><b>${Math.round(last.srpe)}<i>AU</i></b>${prev ? `<em>지난주 대비 ${pct(last.srpe, prev.srpe) == null ? "-" : (pct(last.srpe, prev.srpe) > 0 ? "+" : "") + pct(last.srpe, prev.srpe) + "%"}</em>` : ""}</div>
            <div><small>다이빙</small><b>${last.dive}<i>회</i></b>${prev ? `<em>지난주 ${prev.dive}</em>` : ""}</div><div><small>점프</small><b>${last.jump}<i>회</i></b>${prev ? `<em>지난주 ${prev.jump}</em>` : ""}</div>
            <div><small>계획 vs 실제 sRPE ${info("plan")}</small><b>${last.pSrpe != null ? `${Math.round(last.srpe - last.pSrpe) > 0 ? "+" : ""}${Math.round(last.srpe - last.pSrpe)}` : "—"}<i>AU</i></b></div>
            <div><small>아픈 곳 기록</small><b>${last.pain}<i>번</i></b></div></div>` : `<p class="mn-small">기록 없음</p>`}
          ${chart(W)}
          ${p.adv ? `<div class="ld-adv"><p class="mn-small">${esc(NOTE.adv)}</p><table class="ld-tbl"><tr><th>주</th><th>sRPE 합</th><th>단조로움</th><th>스트레인</th></tr>${W.slice(-8).map((w) => `<tr><td>${fmtD(w.k)}</td><td>${Math.round(w.srpe)}</td><td>${w.mono == null ? "계산 안 됨" : w.mono.toFixed(2)}</td><td>${w.strain == null ? "-" : Math.round(w.strain)}</td></tr>`).join("")}</table></div>` : ""}
          <details class="ld-why"><summary>왜 ACWR(급성:만성 비율)은 없나요?</summary><p>${esc(NOTE.acwr)}</p></details>
          <h4 style="margin-top:16px">MD별 평균 RPE <small>내 기록만</small></h4>${mdChart(p, W)}</div>

        <div class="mn-card"><h4>기록 <small>${p.rows.length}개</small></h4><div class="ld-rows">${p.rows.slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((r) => `<div class="ld-r" data-rid="${r.id}"><b>${fmtD(r.date)}</b><span class="ld-t">${TN(r.type)}${r.md ? " · " + r.md : ""}</span><span>${r.type === "OFF" ? "쉼" : `${r.min || "-"}분 · RPE ${r.rpe ?? "-"} · <b>${srpe(r) ?? "-"}</b> AU`}</span><span>다이빙 ${diveOf(r) ?? "-"}${r.diveL || r.diveR ? ` (좌${r.diveL || 0}/우${r.diveR || 0})` : ""} · 점프 ${r.jump || "-"}</span>${r.pain === "Y" ? `<span class="ld-pain">아픔: ${esc((r.painAt || []).join(", ") || "있음")}</span>` : ""}${r.ses ? `<a href="#/tactics/t/${esc(r.ses)}">#${esc(r.ses)}</a>` : ""}<button type="button" class="mn-ic" data-ed aria-label="고치기">✎</button><button type="button" class="mn-ic" data-rm aria-label="지우기">✕</button></div>`).join("") || `<p class="mn-small">아직 기록이 없어요</p>`}</div></div>
        <p class="mn-small pl-src">출처: sRPE Foster 외(2001) · 리뷰 Haddad 외(2017) · GK 다이빙 Wright(2024) · 단조로움 · 스트레인 Foster(1998) · ⓘ 근거 보기</p>`;
      B = bar(host, () => p, onSave, print, (d) => (!d.label.trim() ? "선수 이름표를 넣어 주세요 (예: U15 GK-1)" : !d.rows.length ? "기록을 하나 이상 더해 주세요" : ""));
      bind();
    };
    function bind() {
      const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
      $$("[data-k]", host).forEach((el) => (el.oninput = () => { p[el.dataset.k] = el.value; B.upd(); }));
      $$("[data-tg]", host).forEach((el) => (el.onchange = () => { p[el.dataset.tg] = el.checked; re(); }));
      $$("[data-info]", host).forEach((el) => (el.onclick = (e) => { e.preventDefault(); modal(`<h3>근거</h3><p class="mn-small" style="font-size:14px">${esc(NOTE[el.dataset.info] || "")}</p>`); }));
      $$("[data-type]", host).forEach((el) => (el.onclick = () => { f.type = el.dataset.type; if (f.type === "OFF") { f.min = "0"; f.rpe = "0"; } re(); }));
      $$("[data-rpe]", host).forEach((el) => (el.onclick = () => { f.rpe = el.dataset.rpe; $$("[data-rpe]", host).forEach((b) => b.classList.toggle("on", b === el)); }));
      $$("[data-f]", host).forEach((el) => (el.oninput = el.onchange = (e) => { const k = el.dataset.f; f[k] = ["min", "dive", "diveL", "diveR", "jump", "ses"].includes(k) ? el.value.replace(/\D/g, "") : el.value; if (k === "pain" && e.type === "change") re(); }));
      const fm = $(".ld-form", host); if (fm && U) U.bind(fm, (k, v) => { f[k] = v; if (k === "diveL" || k === "diveR") { f.dive = String((num(f.diveL) || 0) + (num(f.diveR) || 0)); const b = $('[data-step="dive"] b', fm); if (b) b.textContent = f.dive; } });
      $$("[data-mq]", host).forEach((el) => (el.onclick = () => { f.min = el.dataset.mq; const b = $('[data-step="min"] b', host); if (b) b.textContent = f.min; }));
      $$("[data-mdb]", host).forEach((el) => (el.onclick = () => { f.md = f.md === el.dataset.mdb ? "" : el.dataset.mdb; $$("[data-mdb]", host).forEach((b) => b.classList.toggle("on", b.dataset.mdb === f.md)); }));
      $$("[data-src]", host).forEach((el) => (el.onclick = () => { f.src = el.dataset.src; $$("[data-src]", host).forEach((b) => b.classList.toggle("on", b === el)); }));
      $$("[data-painb]", host).forEach((el) => (el.onclick = () => { f.pain = el.dataset.painb; if (!f.pain) f.painAt = []; re(); }));
      $$("[data-pain]", host).forEach((el) => (el.onclick = () => { const x = el.dataset.pain; f.painAt = f.painAt.includes(x) ? f.painAt.filter((y) => y !== x) : [...f.painAt, x]; el.classList.toggle("on"); }));
      $$("[data-well]", host).forEach((el) => (el.onclick = () => { f.well = { ...(f.well || {}), [el.dataset.well]: +el.dataset.v }; re(); }));
      const pull = $("[data-pull]", host); if (pull) pull.onclick = async () => { const n = +f.ses; if (!n) return toast("세션 #번호를 넣어 주세요"); try { const pl = await KT.hooks.getPlan(n); if (!pl || !KT.plan) return toast("그 세션을 열 수 없어요 · 이 기기에서 만든 세션인지 확인해 주세요"); const c = KT.plan.calc(KT.plan.norm(pl)); f.pMin = String(c.min); f.pDive = String(c.dive); f.pSrpe = c.srpe == null ? "" : String(c.srpe); if (!f.min) f.min = String(c.min); if (pl.md && !f.md) f.md = pl.md; if (!f.dive && c.dive) { f.dive = String(c.dive); f.src = "EST"; } re(); toast("계획 값을 불러왔어요 · 실제와 다르면 고쳐 주세요"); } catch (e) { toast("그 세션을 열 수 없어요"); } };
      const cancel = $("[data-cancel]", host); if (cancel) cancel.onclick = () => { edit = null; f = { ...f, rpe: "", min: "", dive: "", diveL: "", diveR: "", jump: "", note: "", ses: "", pain: "", painAt: [], well: {}, pMin: "", pDive: "", pSrpe: "" }; re(); };
      $("[data-addrow]", host).onclick = () => {
        if (!f.date) return toast("날짜를 넣어 주세요");
        if (f.type !== "OFF" && (num(f.min) == null || num(f.rpe) == null)) return toast("실제 시간과 RPE를 넣어 주세요");
        const r = { ...clone(f), id: edit || uid() }; if (r.type === "OFF") { r.min = "0"; r.rpe = "0"; }
        if (edit) p.rows = p.rows.map((x) => (x.id === edit ? r : x)); else p.rows.push(r);
        edit = null; f = { date: f.date, type: f.type, rpe: "", min: "", dive: "", diveL: "", diveR: "", jump: "", src: f.src, pain: "", painAt: [], well: {}, ses: "", md: "", note: "", pMin: "", pDive: "", pSrpe: "" };
        re(); toast("기록을 더했어요 · [저장]을 눌러 주세요");
      };
      $$("[data-rid]", host).forEach((row) => { const id = row.dataset.rid;
        row.querySelector("[data-ed]").onclick = () => { edit = id; f = { ...clone(p.rows.find((x) => x.id === id)) }; window.scrollTo(0, $(".ld-form", host).getBoundingClientRect().top + window.scrollY - 90); draw(); };
        row.querySelector("[data-rm]").onclick = () => { if (!confirm("이 기록을 지울까요?")) return; p.rows = p.rows.filter((x) => x.id !== id); re(); }; });
    }
    draw();
    return { get: () => clone(p) };
  }

  function print(d) {
    const p = norm(d), W = weeks(p);
    printHtml(`${prHead("GK LOAD LOG", `${p.label || "선수"} · 부하 기록`, `${p.rows.length}개 기록`)}
      <div class="pr-chart">${chart(W, true)}</div>
      <table class="pr-tbl"><tr><th>주</th><th>sRPE</th><th>계획 sRPE</th><th>다이빙</th><th>점프</th><th>아픈 곳</th>${p.adv ? "<th>단조로움</th><th>스트레인</th>" : ""}</tr>${W.map((w) => `<tr><td>${fmtD(w.k)}</td><td>${Math.round(w.srpe)}</td><td>${w.pSrpe == null ? "-" : Math.round(w.pSrpe)}</td><td>${w.dive}</td><td>${w.jump}</td><td>${w.pain}</td>${p.adv ? `<td>${w.mono == null ? "-" : w.mono.toFixed(2)}</td><td>${w.strain == null ? "-" : Math.round(w.strain)}</td>` : ""}</tr>`).join("")}</table>
      <table class="pr-tbl"><tr><th>날짜</th><th>종류</th><th>MD</th><th>분</th><th>RPE</th><th>sRPE</th><th>다이빙</th><th>점프</th><th>메모</th></tr>${p.rows.slice().sort((a, b) => (a.date || "").localeCompare(b.date || "")).map((r) => `<tr><td>${fmtD(r.date)}</td><td>${TN(r.type)}</td><td>${esc(r.md || "")}</td><td>${esc(r.min)}</td><td>${esc(r.rpe)}</td><td>${srpe(r) ?? "-"}</td><td>${diveOf(r) ?? "-"}</td><td>${esc(r.jump || "-")}</td><td>${esc(r.note || "")}</td></tr>`).join("")}</table>
      <p class="pr-note">${esc(NOTE.srpe)} ${esc(NOTE.gk)}</p>${prFoot}`);
  }
  function thumb(d) { const p = norm(d), W = weeks(p), l = W[W.length - 1]; return [l ? `${Math.round(l.srpe)}` : "0", `${p.label || "선수"} · 부하 기록`, l ? `${fmtD(l.k)} 주 sRPE · 다이빙 ${l.dive} · 기록 ${p.rows.length}` : "기록 없음"]; }
  KT.load = { open, print, thumb, blank };
})();
