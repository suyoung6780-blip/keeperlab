/* KEEPER LAB 도구 — GK 기술 분류표 (세션 블록 · 주간 블록 · 경기 장면이 같이 씀)
   출처: FIFA Training Centre "Football Language – Goalkeeping"(2021~2022) 용어 · 큰 분류는 키퍼랩 코치룸 3파트 + UEFA GK 코칭(2023) 원칙 참고
   (UEFA 문서엔 기술 목록이 없음 → "UEFA 기술 분류"라고 쓰지 않음) · 설계서: 회사/리서치/GK도구_설계서_2026-12-29.md ④
   저장 형식: "L1.L2.L3" (예: GD.SAVE.DIVING) · 한 곳에 최대 6개
   window.KLTools.tags = { TREE, name(code), short(code), chips(codes), picker(codes, onDone, opt), CUES } */
(function () {
  const KT = (window.KLTools = window.KLTools || {});
  const L = (code, ko, def) => ({ code, ko, def });
  // [큰 분류, 한국어, 영어, 색, [ [2단 코드, 2단 이름, [3단…]] ]]
  const TREE = [
    ["GD", "골 디펜스", "Goal defence", "#ff7a45", [
      ["SAVE", "선방 방법", [L("RETAIN", "잡기", "첫 시도에 공을 잡아 지킴"), L("DEFLECT", "쳐내기", "잡지 않고 공 방향을 바꿔 막음"), L("DEFL_RETAIN", "쳐낸 뒤 다시 잡기", "일부러 쳐내고 튄 공을 다시 차지"), L("DEFL_CATCH", "앞에 떨군 뒤 잡기", "공을 바로 앞 바닥에 떨군 뒤 손으로 잡음"), L("XBLOCK", "X 블록", "팔다리를 X자로 펴 몸 어디로든 막음"), L("ATTEMPT", "손 못 댄 시도", "막으려 했지만 공에 닿지 않음"), L("NONE", "시도 없음", "막는 동작을 하지 않음")]],
      ["BODY", "선방 동작", [L("STANDING", "선 채로", "두 발로 몸무게를 버틴 채 막음"), L("DIVING", "다이빙", "옆으로 몸을 날려 뻗으며 막음"), L("OVERHEAD", "머리 위", "머리 위로 넘어가는 공에 손을 뻗음"), L("COLLAPSE", "쓰러지며", "몸 중심 아래 공에 발을 빼며 낮게 쓰러짐"), L("KNEELING", "무릎", "한쪽 · 두 무릎을 꿇어 벽을 만듦")]],
      ["PART", "막은 몸", [L("HEAD", "머리", ""), L("HANDS", "손", ""), L("UPPER", "상체", "손 빼고 팔 포함"), L("LOWER", "하체", "엉덩이~발목"), L("FEET", "발", "")]],
    ]],
    ["SD", "스페이스 디펜스", "Space defence", "#4fc3f7", [
      ["AERIAL", "공중볼", [L("CLAIM", "잡기", "한 손 · 두 손으로 잡아 우리 공으로"), L("PUNCH_L", "펀칭 왼손", ""), L("PUNCH_R", "펀칭 오른손", ""), L("PUNCH2", "펀칭 두 손", ""), L("TIP", "팁", "손바닥 · 손가락으로 살짝 넘김")]],
      ["GROUND", "낮은 위협", [L("CLAIM", "잡기", ""), L("PUNCH2", "펀칭", ""), L("TIP", "팁", ""), L("GATHER", "바닥에서 감싸 잡기", "바닥에 누운 채 공을 품에"), L("PICKUP", "서서 주워 잡기", "선 채로 손에 넣음"), L("BLOCK", "몸으로 막기", "몸으로 상대가 공을 쓰는 순간 막음")]],
      ["ENGAGE", "튀어나가기", [L("GO", "나감", "공 · 공 가진 상대에게 끝까지 좁힘"), L("BACK", "돌아옴", "나가려다 골라인 쪽으로 방향을 바꿈"), L("STOP", "멈춤", "나가려다 멈춰 반응 준비"), L("P_DIRECT", "직접 압박", "공을 직접 다툼"), L("P_INDIRECT", "간접 압박", "상대에게 영향만 줌")]],
      ["TAKEON", "혼자 맞섬", [L("VS1", "GK 대 1명", "공 가진 상대 1명"), L("VS2", "GK 대 2명", "도와주는 상대가 1명 더")]],
    ]],
    ["AT", "어택킹 게임 · 배급", "Attacking game", "#c6f432", [
      ["THROW", "던지기", [L("OVERARM", "오버암", ""), L("SIDEARM", "사이드암", ""), L("UNDERARM", "언더암 (굴리기)", ""), L("CHEST", "가슴 패스", "")]],
      ["HANDKICK", "손에서 차기", [L("VOLLEY", "발리", "떨어뜨린 공이 땅에 닿기 전 참"), L("SIDEKICK", "사이드 발리", "땅에 닿기 전, 옆으로 차기"), L("DROPKICK", "드롭킥", "땅에 닿은 직후 참")]],
      ["TOFEET", "잡고 발로", [L("ALL", "잡고 내려놓고 발로", "손으로 잡은 뒤 내려놓고 발로 배급")]],
      ["FOOT", "발 배급", [L("GOALKICK_S", "골킥 짧게", "32m 미만"), L("GOALKICK_L", "골킥 길게", "32m 이상 (Opta 긴 패스 기준)"), L("BACKPASS_S", "백패스 받아 짧게", ""), L("BACKPASS_L", "백패스 받아 길게", ""), L("CLEAR", "걷어내기", "")]],
      ["STYLE", "배급 의도", [L("AROUND", "돌려서", "상대 블록 바깥으로 공 돌리기"), L("THROUGH", "사이로", "상대 선 사이로 찔러 한 줄 벗기기"), L("INTO", "받기 좋게 띄워", "받는 선수가 잡아 놓을 수 있게"), L("ONTO", "다투게 띄워", "한 번에 처리 · 공중볼 다툼용"), L("BEYOND", "수비 뒤로", "상대 수비 라인 뒤에서 받게"), L("PASS_CLEAR", "급한 걷어내기", "압박 · 부상 처리로 의도가 흐림"), L("MISHIT", "실수 킥", "기술 실수로 의도가 흐림")]],
      ["BUILD", "빌드업 위치", [L("SUPPORT", "받을 자리 잡기", "공 없을 때"), L("RECEIVE", "받기", "받을 때")]],
    ]],
    ["SP", "세트피스", "Set plays", "#b49cff", [
      ["SET", "세트피스", [L("CORNER", "코너킥", ""), L("DFK", "직접 프리킥", ""), L("IFK", "간접 프리킥", ""), L("THROWIN", "롱 스로인", ""), L("PEN", "페널티", ""), L("WALL", "벽 세우기 · 지시", "벽 · 위험한 세트피스 때 수비 정리")]],
    ]],
    ["PO", "위치 · 소통", "Positioning & organisation", "#e8ebee", [
      ["ORG", "참여 · 정리", [L("REGULAR", "늘 참여", "공 처리 가능성이 낮을 때: 보고 · 말하고 · 팀 모양에 맞춰 서기"), L("HIGH", "높은 참여", "공 처리 직전: 백패스 요청 · 벽 지시 · 셋 포지션"), L("BALL", "공 참여", "공이나 공 가진 상대를 직접 처리"), L("LINE", "골-GK-수비 라인 거리", "압박 · 수비 블록 때 셋 사이 거리"), L("TRANS_D", "공 잃은 뒤 전환", "바로 압박 또는 빨리 골문 복귀"), L("TRANS_A", "공 뺏은 뒤 전환", "템포 결정 · 빠른 역습 배급 또는 안전하게"), L("COMM", "말 · 지시", "수비 위치 · 위협 알려 주기")]],
    ]],
  ];
  const INDEX = {};
  TREE.forEach(([c1, n1, en1, col, l2s]) => l2s.forEach(([c2, n2, l3s]) => l3s.forEach((x) => { INDEX[`${c1}.${c2}.${x.code}`] = { c1, n1, en1, col, c2, n2, ...x }; })));
  const name = (code) => { const x = INDEX[code]; return x ? (x.c2 === "TOFEET" || x.c2 === "SET" || x.c2 === "ORG" ? x.ko : `${x.n2} · ${x.ko}`) : code; };
  const short = (code) => { const x = INDEX[code]; return x ? x.ko : code; };
  const colorOf = (code) => (INDEX[code] || {}).col || "#8b8b8b";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const chips = (codes) => (codes || []).map((c) => `<span class="gk-chip" style="--c:${colorOf(c)}" title="${esc((INDEX[c] || {}).def || "")}">${esc(name(c))}</span>`).join("");

  // 상황 꼬리표 (경기 장면 · 영상 장면에서만) — FIFA 정의
  const CUES = {
    stance: ["자세", [["SET", "준비 자세"], ["MOVING", "움직이는 중"], ["PRONE", "바닥에 누움"], ["FLIGHT", "점프 중"]]],
    press: ["압박", [["NONE", "압박 없음"], ["INDIRECT", "상대가 영향"], ["DIRECT", "상대가 공을 직접 다툼"]]],
    origin: ["출발 사건", [["PASS", "패스"], ["CROSS", "크로스"], ["SHOT", "슛"], ["CLEARANCE", "걷어내기"], ["DRIBBLE", "드리블"], ["OTHER", "기타"]]],
    detail: ["상황", [["1V1", "1:1"], ["1V2", "1:2"], ["DUEL", "공 다툼 중 접촉"]]],
    done: ["결과", [["COMPLETE", "의도대로 됨"], ["INCOMPLETE", "안 됨"]]],
  };

  // 고르기 창: 큰 분류 탭 → 2단 묶음 → 3단 버튼 (최대 max개)
  function picker(codes, onDone, opt = {}) {
    const max = opt.max || 6, U = KT._u; let sel = [...(codes || [])]; let tab = (sel[0] && sel[0].split(".")[0]) || "GD";
    const m = U.modal(`<h3>${esc(opt.title || "GK 기술 태그")}</h3><p class="mn-small">FIFA Training Centre 골키핑 용어 · 큰 분류는 UEFA GK 원칙 참고 · 최대 ${max}개</p>
      <div class="gk-tabs" data-r="tabs"></div><div class="gk-body" data-r="body"></div><div class="gk-sel" data-r="sel"></div>
      <div class="mn-row end"><button type="button" class="mn-btn ghost" data-a="clear">모두 빼기</button><button type="button" class="mn-btn" data-a="ok">고르기 끝</button></div>`, true);
    const el = m.el, $ = (s) => el.querySelector(s);
    const draw = () => {
      $("[data-r=tabs]").innerHTML = TREE.map(([c1, n1, , col]) => `<button type="button" data-t="${c1}" class="${tab === c1 ? "on" : ""}" style="--c:${col}"><b>${c1}</b>${esc(n1)}${sel.some((s) => s.startsWith(c1 + ".")) ? " ●" : ""}</button>`).join("");
      const g = TREE.find((x) => x[0] === tab);
      $("[data-r=body]").innerHTML = g[4].map(([c2, n2, l3s]) => `<div class="gk-grp"><p>${esc(n2)}</p><div>${l3s.map((x) => { const code = `${tab}.${c2}.${x.code}`; return `<button type="button" data-c="${code}" class="${sel.includes(code) ? "on" : ""}" style="--c:${g[3]}" title="${esc(x.def)}">${esc(x.ko)}${x.def ? `<small>${esc(x.def)}</small>` : ""}</button>`; }).join("")}</div></div>`).join("");
      $("[data-r=sel]").innerHTML = sel.length ? `<span class="mn-small">고른 것 ${sel.length}/${max}</span> ${chips(sel)}` : `<span class="mn-small">아직 고른 태그가 없어요</span>`;
    };
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-t]"); if (t) { tab = t.dataset.t; draw(); return; }
      const c = e.target.closest("[data-c]"); if (c) { const k = c.dataset.c; if (sel.includes(k)) sel = sel.filter((x) => x !== k); else { if (sel.length >= max) return U.toast(`태그는 ${max}개까지예요`); sel.push(k); } draw(); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "clear") { sel = []; draw(); }
      if (a.dataset.a === "ok") { m.close(); onDone(sel); }
    });
    draw();
  }
  KT.tags = { TREE, INDEX, name, short, chips, colorOf, picker, CUES, SOURCE: "기술 이름은 FIFA Training Centre 골키핑 용어(2021~2022)를 따랐어요. 큰 분류는 UEFA GK 코칭(2023)의 골키퍼 원칙을 참고했어요." };
})();
