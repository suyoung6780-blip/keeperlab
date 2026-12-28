/* KEEPER LAB 도구 — 세션 계획표
   data = { title, date, gks, coaches, space, goal, blocks: [{ name, min, org, points, img(jpeg dataURL 720px), board(택티컬 상태) }] }
   window.KLTools.plan = { open(host, data, onSave), print(data), thumb(data), blank() } */
(function () {
  const KT = window.KLTools, { $, $$, esc, today, fmtD, clone, toast, printHtml, prHead, prFoot, bar, padEditor } = KT._u;
  const BLK = (name = "", min = 15) => ({ name, min, org: "", points: "", img: "", board: null });
  const blank = () => ({ title: "", date: today(), gks: "", coaches: "", space: "", goal: "", blocks: [BLK("워밍업", 15), BLK("주 훈련", 30), BLK("게임형", 20), BLK("정리", 10)] });
  const total = (p) => (p.blocks || []).reduce((s, b) => s + (+b.min || 0), 0);

  function open(host, data, onSave) {
    const p = data && data.blocks ? clone(data) : blank();
    host.classList.add("kt-tool");
    let B = null;
    const draw = () => {
      host.innerHTML = `<div class="mn-card mn-grid">
          <label class="mn-fld span2"><span>세션 제목</span><input data-k="title" maxlength="60" value="${esc(p.title)}" placeholder="예) 하이볼 캐치 · 크로스 처리" /></label>
          <label class="mn-fld"><span>날짜</span><input type="date" data-k="date" value="${esc(p.date)}" /></label>
          <label class="mn-fld"><span>골키퍼 인원</span><input data-k="gks" inputmode="numeric" maxlength="3" value="${esc(p.gks)}" placeholder="예) 4" /></label>
          <label class="mn-fld"><span>코치 · 도우미</span><input data-k="coaches" maxlength="30" value="${esc(p.coaches)}" placeholder="예) GK 코치 1 · 키커 1" /></label>
          <label class="mn-fld"><span>공간</span><input data-k="space" maxlength="40" value="${esc(p.space)}" placeholder="예) 페널티 박스 · 골대 1개" /></label>
          <label class="mn-fld span2"><span>오늘 목표</span><textarea data-k="goal" rows="2" maxlength="300" placeholder="예) 크로스 때 첫 위치 · 나갈지 말지 판단">${esc(p.goal)}</textarea></label>
          <p class="mn-total span2">총 <b>${total(p)}분</b> · 훈련 ${p.blocks.length}개</p>
        </div>
        ${p.blocks.map((b, i) => `<section class="mn-card mn-block" data-i="${i}">
          <div class="mn-bhead"><span class="mn-num">${String(i + 1).padStart(2, "0")}</span><input class="mn-bname" data-b="name" maxlength="40" value="${esc(b.name)}" placeholder="훈련 이름" /><label class="mn-min"><input data-b="min" inputmode="numeric" maxlength="3" value="${esc(b.min)}" />분</label>
            <button type="button" class="mn-ic" data-act="up" ${i ? "" : "disabled"} aria-label="위로">↑</button><button type="button" class="mn-ic" data-act="down" ${i < p.blocks.length - 1 ? "" : "disabled"} aria-label="아래로">↓</button><button type="button" class="mn-ic" data-act="rm" aria-label="빼기">✕</button></div>
          <div class="mn-bbody"><div class="mn-bimg">${b.img ? `<img src="${b.img}" alt="" />` : "<span>택티컬 장면 없음</span>"}<button type="button" class="mn-btn ghost sm" data-act="pad">${b.img ? "장면 고치기" : "+ 택티컬 장면"}</button></div>
            <div class="mn-btxt"><label class="mn-fld"><span>진행 방법 · 조직</span><textarea data-b="org" rows="3" maxlength="600" placeholder="인원 배치 · 순서 · 거리 · 반복 수">${esc(b.org)}</textarea></label>
            <label class="mn-fld"><span>코칭 포인트</span><textarea data-b="points" rows="3" maxlength="600" placeholder="한 줄에 하나씩">${esc(b.points)}</textarea></label></div></div>
        </section>`).join("")}
        <button type="button" class="mn-btn ghost full" data-add>+ 훈련 추가</button>`;
      B = bar(host, () => p, onSave, print, (d) => (d.title.trim() ? "" : "세션 제목을 넣어 주세요"));
      $$("[data-k]", host).forEach((el) => (el.oninput = () => { p[el.dataset.k] = el.value; B.upd(); }));
      $$("[data-b]", host).forEach((el) => (el.oninput = () => {
        const i = +el.closest("[data-i]").dataset.i; p.blocks[i][el.dataset.b] = el.dataset.b === "min" ? el.value.replace(/\D/g, "") : el.value;
        if (el.dataset.b === "min") $(".mn-total", host).innerHTML = `총 <b>${total(p)}분</b> · 훈련 ${p.blocks.length}개`; B.upd();
      }));
      $$("[data-act]", host).forEach((el) => (el.onclick = () => {
        const i = +el.closest("[data-i]").dataset.i, a = el.dataset.act;
        if (a === "up") [p.blocks[i - 1], p.blocks[i]] = [p.blocks[i], p.blocks[i - 1]];
        else if (a === "down") [p.blocks[i + 1], p.blocks[i]] = [p.blocks[i], p.blocks[i + 1]];
        else if (a === "rm") { if (!confirm(`'${p.blocks[i].name || "훈련"}'을 뺄까요?`)) return; p.blocks.splice(i, 1); }
        else if (a === "pad") return padEditor(p.blocks[i], draw);
        draw();
      }));
      $("[data-add]", host).onclick = () => { p.blocks.push(BLK()); draw(); };
    };
    draw();
    return { get: () => clone(p) };
  }

  function print(p) {
    printHtml(`${prHead("GK SESSION PLAN", p.title || "세션 계획", fmtD(p.date))}
      <table class="pr-info"><tr><th>총 시간</th><td>${total(p)}분</td><th>골키퍼</th><td>${esc(p.gks || "-")}명</td></tr><tr><th>코치 · 도우미</th><td>${esc(p.coaches || "-")}</td><th>공간</th><td>${esc(p.space || "-")}</td></tr><tr><th>목표</th><td colspan="3">${esc(p.goal || "-").replace(/\n/g, "<br>")}</td></tr></table>
      ${(p.blocks || []).map((b, i) => `<section class="pr-block"><h2><span>${String(i + 1).padStart(2, "0")}</span>${esc(b.name || "훈련")}<em>${esc(b.min || 0)}분</em></h2><div class="pr-bb">${b.img ? `<img src="${b.img}" alt="" />` : ""}<div><h3>진행 방법</h3><p>${esc(b.org || "-").replace(/\n/g, "<br>")}</p><h3>코칭 포인트</h3><ul>${(b.points || "").split("\n").filter((x) => x.trim()).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>-</li>"}</ul></div></div></section>`).join("")}
      ${prFoot}`);
  }
  // 카드 미리보기: [큰 글자, 줄1, 줄2] (+ img: 첫 장면 그림이 있으면)
  function thumb(p) {
    const img = ((p.blocks || []).find((b) => b.img) || {}).img || "";
    const t = [`${total(p)}분`, p.title || "세션 계획", `${fmtD(p.date)} · 훈련 ${(p.blocks || []).length}개${p.gks ? ` · GK ${p.gks}명` : ""}`];
    t.img = img; return t;
  }
  KT.plan = { open, print, thumb, blank };
})();
