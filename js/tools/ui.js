/* KEEPER LAB 도구 — 누르는 입력 부품 (12/29 회의: 글보다 그림 · 클릭)
   step(key, val, opt)  : [−] 숫자 [+] (키보드 없이) · data-step="key"
   rpe(key, val)        : RPE 0~10 색 막대 (초록 → 빨강) + 얼굴 3개 · data-rpe="key"
   kinds(key, val, list): 색 카드 고르기 · data-kc="key"
   bind(root, onSet)    : 위 부품을 눌렀을 때 onSet(key, value, el) 호출
   window.KLTools.ui */
(function () {
  const KT = (window.KLTools = window.KLTools || {});
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RPE_TXT = ["쉼", "아주 아주 쉬움", "쉬움", "보통", "조금 힘듦", "힘듦", "", "아주 힘듦", "", "", "최대"];
  const step = (key, val, o = {}) => `<span class="ui-step ${o.big ? "big" : ""}" data-step="${esc(key)}" data-min="${o.min ?? 0}" data-max="${o.max ?? 999}" data-inc="${o.inc ?? 1}">${o.label ? `<em>${esc(o.label)}</em>` : ""}<button type="button" data-d="-1" aria-label="${esc(o.label || "")} 빼기">−</button><b>${val === "" || val == null ? "—" : esc(val)}</b>${o.unit ? `<i>${esc(o.unit)}</i>` : ""}<button type="button" data-d="1" aria-label="${esc(o.label || "")} 더하기">+</button></span>`;
  const rpe = (key, val, o = {}) => `<div class="ui-rpe ${o.sm ? "sm" : ""}" data-rpe="${esc(key)}" role="radiogroup" aria-label="RPE 0~10">${[...Array(11)].map((_, i) => `<button type="button" data-v="${i}" class="${String(val) === String(i) ? "on" : ""}" style="--h:${120 - i * 12}" title="${i} ${RPE_TXT[i]}"><b>${i}</b></button>`).join("")}<span class="ui-faces"><i>😌 쉬움</i><i>😐 보통</i><i>😫 최대</i></span></div>`;
  const kinds = (key, val, list) => `<div class="ui-kinds" data-kc="${esc(key)}">${list.map(([k, n, c]) => `<button type="button" data-v="${k}" class="${val === k ? "on" : ""}" style="--c:${c}">${esc(n)}</button>`).join("")}</div>`;
  function bind(root, onSet) {
    root.querySelectorAll("[data-step]").forEach((s) => s.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
      const cur = s.querySelector("b").textContent, n = cur === "—" ? (+b.dataset.d > 0 ? Math.max(+s.dataset.min, +s.dataset.min > 0 ? +s.dataset.min : +s.dataset.inc) : null) : Math.min(+s.dataset.max, Math.max(+s.dataset.min, +cur + +b.dataset.d * +s.dataset.inc));
      if (n == null) return; s.querySelector("b").textContent = n; onSet(s.dataset.step, String(n), s);
    })));
    root.querySelectorAll("[data-rpe]").forEach((g) => g.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { const on = !b.classList.contains("on"); g.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("on", on && x === b)); onSet(g.dataset.rpe, on ? b.dataset.v : "", g); })));
    root.querySelectorAll("[data-kc]").forEach((g) => g.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { g.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("on", x === b)); onSet(g.dataset.kc, b.dataset.v, g); })));
  }
  KT.ui = { step, rpe, kinds, bind, RPE_TXT };
})();
