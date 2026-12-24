/* =========================================================
   KEEPER LAB 코치룸 — 측정 (GK 모션 체크)
   GK 모션 체크(MOTION LAB v2)를 그대로 옮겨 옴 · 화면이 코치룸 디자인과 섞이지 않게 Shadow DOM 안에
   바뀐 곳: AI 파일은 인터넷(jsdelivr · Google)에서 · 선수는 코치룸 선수 목록에서 · 기록은 코치룸에 저장
   이 파일은 만들어진 파일이에요 (원본: GK 모션 체크 index.html)
   ========================================================= */
(function () {
  const CSS = `/* 레이아웃: 계측 장비 화면. 왼쪽 = 영상·단계 막대·3채널 그래프, 오른쪽 = 계측값 판 (휴대폰은 위아래 한 줄)
   한 가지 어두운 화면으로 고정 (연구실 모니터 느낌) */
:host{display:block;
  --bg:#090b0e; --panel:#101318; --card:#151920; --line:#232933; --grid:#1a1f27;
  --txt:#e8ecf1; --sub:#7f8a98; --dim:#56606d;
  --acc:#ff6a3d;      /* 이벤트 · 강조 */
  --com:#3fd0e0;      /* 몸 중심 */
  --ang:#ffb020;      /* 각도 */
  --bone:#b6e35a;     /* 뼈대 */
  --vec:#b49cff;      /* 속도 벡터 */
  --ok:#8fdc5a; --warn:#ffb020;
  --mono:"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,monospace;
  --sans:"IBM Plex Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif;
  color-scheme:dark;
}
.lab-root{font-family:var(--sans);font-size:14.5px;color:var(--txt);background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:14px 16px 28px}
*{box-sizing:border-box}
[hidden]{display:none!important}
button,input{font:inherit;color:inherit}
button:focus-visible,input:focus-visible,label:focus-within{outline:2px solid var(--acc);outline-offset:2px}
.top{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--line)}
.brand{font-family:var(--mono);font-weight:600;letter-spacing:.16em;font-size:13px}
.brand b{color:var(--acc);font-weight:600}
.brand small{color:var(--dim);letter-spacing:.08em;margin-left:8px;font-weight:400}
.fld{display:flex;align-items:center;gap:6px;color:var(--sub);font-size:12px;font-family:var(--mono);letter-spacing:.04em}
.fld input{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:5px 8px;font-family:var(--mono);font-size:13px}
.fld input[type=number]{width:62px;text-align:right}
.fld input[type=text]{width:110px;font-family:var(--sans)}
.top .fld:first-of-type{margin-left:auto}
#st{color:var(--sub);font-size:12.5px;margin:8px 0 0;min-height:16px}
.wrap{display:grid;gap:14px;margin-top:10px}
@media (min-width:960px){.wrap{grid-template-columns:minmax(0,1fr) 380px;align-items:start}}
.pick{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pick label,.pick button{font:inherit;color:inherit;display:flex;align-items:center;justify-content:center;gap:10px;padding:14px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);cursor:pointer}
.pick .main{background:var(--acc);border-color:var(--acc);color:#fff}
.pick b{font-size:16px;font-weight:700}
.pick small{font-size:12px;opacity:.8}
/* 촬영 전 안내 */
.cg{position:fixed;inset:0;z-index:2000;background:rgba(4,6,8,.82);display:grid;place-items:center;padding:16px;overflow:auto}
.cg-card{width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px 18px 16px;display:grid;gap:14px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.cg-card .k{font-family:var(--mono);font-size:11px;letter-spacing:.14em;color:var(--acc)}
.cg-card h2{margin:2px 0 0;font-size:19px}
.cg-fig{display:grid;grid-template-columns:1.25fr 1fr;gap:10px}
.cg-fig svg{width:100%;height:auto;display:block;background:#0c1013;border:1px solid var(--line);border-radius:10px}
.cg-list{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.cg-list li{display:grid;grid-template-columns:26px 1fr;gap:10px;align-items:start;font-size:14px;line-height:1.5}
.cg-list li i{font-style:normal;width:26px;height:26px;border-radius:50%;background:var(--acc);color:#fff;font:700 13px/26px var(--mono);text-align:center}
.cg-list li b{color:#fff}
.cg-list li small{display:block;color:var(--sub);font-size:12px}
.cg-acts{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.cg-acts label{display:flex;gap:6px;align-items:center;color:var(--sub);font-size:12.5px;margin-right:auto;cursor:pointer}
.cg-acts button{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:10px 14px;font-size:14px;cursor:pointer}
.cg-acts button.go{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:700;padding:10px 18px}
@media (max-width:520px){.cg-fig{grid-template-columns:1fr}}
.pick input{position:absolute;width:1px;height:1px;opacity:0}
.stage{position:relative;background:#000;border-radius:10px;overflow:hidden;border:1px solid var(--line);touch-action:none}
.stage video{display:block;width:100%;max-height:62vh;object-fit:contain}
.stage canvas{position:absolute;inset:0;width:100%;height:100%}
.empty{aspect-ratio:16/10;max-width:100%;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:22px;color:var(--sub);font-size:13.5px;line-height:1.7;
  background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:32px 32px}
.empty h2{color:var(--txt);font-size:16px;margin:0;font-weight:600}
.empty ol{margin:0;padding-left:18px}
.empty .k{font-family:var(--mono);color:var(--com);font-size:11.5px;letter-spacing:.12em}
#phase{display:block;width:100%;height:44px}
.ctrl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.ctrl button{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:9px 11px;font-size:13.5px;cursor:pointer;min-width:42px}
.ctrl button.acc{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}
.ctrl button.rec{border-color:var(--com);color:var(--com)}
.ctrl button:disabled{opacity:.35}
.ctrl .sep{width:1px;align-self:stretch;background:var(--line);margin:0 2px}
.ctrl .t{margin-left:auto;color:var(--sub);font-family:var(--mono);font-size:12.5px}
#graph{display:block;width:100%;height:170px;background:var(--panel);border:1px solid var(--line);border-radius:10px}
.legend{display:flex;gap:14px;flex-wrap:wrap;color:var(--sub);font-size:11px;margin-top:6px;font-family:var(--mono)}
.legend i{display:inline-block;width:12px;height:2px;vertical-align:middle;margin-right:6px}
aside{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;display:grid;gap:14px;min-width:0}
.kpi{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.kpi div{background:var(--card);padding:10px 12px;min-width:0}
.kpi small{display:block;color:var(--sub);font-size:10.5px;font-family:var(--mono);letter-spacing:.1em;text-transform:uppercase}
.kpi small span{font-family:var(--sans);letter-spacing:0;text-transform:none;margin-left:4px}
.kpi b{display:block;font-family:var(--mono);font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;margin-top:2px;white-space:nowrap}
.kpi b u{text-decoration:none;font-size:12px;color:var(--sub);margin-left:3px;font-weight:400}
.kpi .hl b{color:var(--acc)}
.kpi .word b{font-family:var(--sans);font-size:17px;padding-top:6px}
.tip{border-left:3px solid var(--acc);background:#1b1410;padding:9px 12px;font-size:13.5px;line-height:1.5;border-radius:0 6px 6px 0}
.sec h3{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 2px;font-size:10.5px;color:var(--com);letter-spacing:.14em;font-weight:500;font-family:var(--mono);text-transform:uppercase}
.sec h3 span:last-child{color:var(--dim);letter-spacing:.04em;text-transform:none}
.row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--grid);font-size:13.5px}
.row:last-child{border:0}
.row > span{color:#c9d0d8}
.row em{font-style:normal;font-family:var(--mono);font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;font-size:13.5px}
.n{display:inline-flex;width:17px;height:17px;border-radius:50%;border:1.5px solid var(--ang);color:var(--ang);font-size:10px;font-weight:600;align-items:center;justify-content:center;margin-right:7px;font-family:var(--mono)}
em.ok{color:var(--ok)} em.no{color:var(--warn)} em.na{color:var(--dim)}
/* 정확도 등급 표시: A 신뢰 · B 참고 · C 숨김 */
[data-g]::after{display:inline-block;margin-left:7px;padding:0 4px;border-radius:3px;font:600 9.5px/15px var(--mono);vertical-align:2px}
[data-g="A"]::after{content:"A";background:#1d3a17;color:var(--ok)}
[data-g="B"]::after{content:"B";background:#3a2d10;color:var(--warn)}
[data-g="C"]::after{content:"C";background:#3a1a12;color:var(--acc)}
em.hid{color:var(--dim);font-family:var(--sans);font-weight:400;font-size:12px}
.kpi b[data-g]::after{vertical-align:6px}
.qual .row em{font-size:12.5px}
.showc{margin-top:6px;font-family:var(--sans);font-size:12px}
.showc input{accent-color:var(--com)}
.qtip{color:var(--dim);font-size:11.5px;display:block}
.logbox{display:grid;gap:7px}
.lrow{display:grid;grid-template-columns:150px 1fr;gap:7px}
.lrow input{color:var(--txt);font-family:var(--sans)}
.chips{display:flex;flex-wrap:wrap;gap:5px}
.chips button{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:5px 10px;font-size:12.5px;cursor:pointer;color:#c9d0d8}
.chips button.on{border-color:var(--com);color:var(--com);background:#0f2328}
.logbox input{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:7px 9px;font-size:13px;min-width:0}
.savebtn{background:var(--com);color:#06191c;border:0;border-radius:8px;padding:10px;font-weight:700;cursor:pointer}
.savebtn:disabled{opacity:.35}
.stats{margin-top:22px;border-top:1px solid var(--line);padding-top:16px;display:grid;gap:12px}
.shead{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.shead h2{margin:0;font-family:var(--mono);font-size:15px;letter-spacing:.16em;font-weight:600}
.shead h2 span{font-family:var(--sans);letter-spacing:0;font-size:14px;color:var(--sub);margin-left:10px;font-weight:500}
.filters{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.filters select{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:5px 6px;color:var(--txt);font-family:var(--sans);font-size:13px}
.ghost{background:transparent;border:1px solid var(--line);border-radius:6px;padding:6px 10px;cursor:pointer;font-size:12.5px}
.snote{margin:0;color:var(--sub);font-size:12.5px}
.kpi5{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.kpi5 div{background:var(--card);padding:10px 12px;min-width:0}
.kpi5 small{display:block;color:var(--sub);font-size:10.5px;font-family:var(--mono);letter-spacing:.08em}
.kpi5 b{display:block;font-family:var(--mono);font-size:22px;font-weight:600;margin-top:2px;white-space:nowrap}
.kpi5 b u{text-decoration:none;font-size:11px;color:var(--sub);margin-left:3px;font-weight:400}
.kpi5 i{display:block;font-style:normal;font-family:var(--mono);font-size:11px;color:var(--dim);margin-top:1px}
.sgrid{display:grid;gap:12px}
@media (min-width:860px){.sgrid{grid-template-columns:1fr 1fr}}
.box{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px;min-width:0}
.box h3{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 8px;font-size:10.5px;color:var(--com);letter-spacing:.12em;font-weight:500;font-family:var(--mono);text-transform:uppercase}
.box h3 span:last-child{color:var(--dim);letter-spacing:.02em;text-transform:none}
#sPhase,#sBand{display:block;width:100%;height:190px}
#sTrend{display:block;width:100%;height:170px}
.tblwrap{overflow-x:auto}
.box table{border-collapse:collapse;width:100%;font-size:12.5px;white-space:nowrap}
.box th{color:var(--sub);font-weight:500;text-align:right;padding:6px 8px;border-bottom:1px solid var(--line);font-family:var(--mono);font-size:10.5px;letter-spacing:.06em}
.box th:first-child,.box td:first-child{text-align:left}
.box td{padding:6px 8px;border-bottom:1px solid var(--grid);text-align:right;font-family:var(--mono);font-variant-numeric:tabular-nums}
.box td.t{font-family:var(--sans);text-align:left}
.box td button{background:transparent;border:1px solid var(--line);border-radius:5px;padding:2px 7px;cursor:pointer;font-size:11.5px;color:var(--sub)}
.box td button.arm{border-color:var(--acc);color:var(--acc)}
.help{color:var(--sub);font-size:12px;line-height:1.7;margin:0}
.help b{color:var(--txt);font-weight:500}
.fld select{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:5px 8px;font-family:var(--sans);font-size:13px;color:var(--txt);max-width:180px}
.brand small{display:none}
/* 원하는 시간으로 · 상황 구간 */
.seek{display:grid;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.seekbar{position:relative;height:30px}
.seekbar .segs{position:absolute;left:8px;right:8px;top:4px;height:22px;pointer-events:none}
.seekbar .segs i{position:absolute;top:0;bottom:0;border-radius:4px;opacity:.55;background:var(--c)}
.seekbar .segs i.on{opacity:.95;outline:2px solid #fff}
.seekbar .segs i.pend{background:repeating-linear-gradient(45deg,var(--acc) 0 6px,transparent 6px 12px);opacity:.8}
.seekbar input{position:absolute;inset:0;width:100%;margin:0;background:transparent;-webkit-appearance:none;appearance:none;height:30px;cursor:pointer}
.seekbar input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:#2a313c}
.seekbar input::-moz-range-track{height:6px;border-radius:3px;background:#2a313c}
.seekbar input::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:26px;border-radius:4px;background:#fff;margin-top:-10px;box-shadow:0 0 0 2px #090b0e}
.seekbar input::-moz-range-thumb{width:14px;height:26px;border-radius:4px;background:#fff;border:0}
.seekrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.seekrow button{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 11px;font-size:13px;cursor:pointer}
.seekrow button.rec{border-color:var(--com);color:var(--com)}
.seekrow.main{padding-top:6px;border-top:1px solid var(--line)}
.seekrow button.acc{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}
.seekrow button.sm2{padding:6px 9px;font-size:12px;color:var(--sub)}
.seekrow button.pick{color:var(--com);border-color:#1f4b52}
.seekrow button.pick.on{background:var(--com);color:#06191c;border-color:var(--com);font-weight:700}
.seekrow button.go{border-color:var(--acc);color:#fff;background:var(--acc);font-weight:600}
.seekrow button:disabled{opacity:.35}
.seekrow input{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:7px 8px;width:86px;font-family:var(--mono);font-size:13px}
.seekrow .t{font-family:var(--mono);font-size:12.5px;color:var(--sub);margin-right:auto;min-width:120px}
.seekrow .sep{width:1px;align-self:stretch;background:var(--line);margin:0 2px}
.sitlab{font-size:11px;color:var(--sub);font-family:var(--mono);letter-spacing:.08em;margin-right:4px}
.sits{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.sits button{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:5px 10px;font-size:12.5px;cursor:pointer;color:#c9d0d8}
.sits button i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:6px}
.sits button.on{border-color:var(--c);color:#fff;background:#1a2029}
.seghelp{margin:0;color:var(--dim);font-size:11.5px;line-height:1.6}
.seglist{display:grid;gap:8px}
.segc{border:1px solid var(--line);border-left:4px solid var(--c);border-radius:8px;background:var(--card);padding:10px 12px;display:grid;gap:6px}
.segc.on{border-color:var(--c)}
.segc .sh{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.segc .sh b{font-size:14px}
.segc .sh span{font-family:var(--mono);font-size:11.5px;color:var(--sub)}
.segc .sh select{margin-left:auto;background:#0f1217;border:1px solid var(--line);border-radius:6px;color:var(--txt);font-size:12px;padding:3px 5px}
.segc .ai{font-size:12px;color:var(--com);font-family:var(--mono)}
.segc .vals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line);border-radius:6px;overflow:hidden}
.segc .vals div{background:#11151b;padding:6px 8px;min-width:0}
.segc .vals small{display:block;font-size:10px;color:var(--sub)}
.segc .vals b{font-family:var(--mono);font-size:14px;font-weight:600;white-space:nowrap}
.segc .vals b u{text-decoration:none;font-size:10.5px;color:var(--sub);margin-left:2px;font-weight:400}
.segc .sum{margin:0;font-size:13px;line-height:1.6;color:#dfe4ea;border-left:2px solid var(--c);padding-left:9px}
.segc .sum b{color:#fff}
.segc .sum em{font-style:normal;color:var(--warn)}
.segc .sum strong{color:var(--ok);font-weight:600}
.segc .sa{display:flex;gap:6px;flex-wrap:wrap}
.segc .sa button{background:transparent;border:1px solid var(--line);border-radius:6px;padding:4px 9px;font-size:12px;cursor:pointer;color:#c9d0d8}
.segc .sa button.x{margin-left:auto;color:var(--sub)}
.segc .busy{font-size:12px;color:var(--warn)}
@media (max-width:640px){.seekrow .sep{display:none}.seekrow .t{width:100%}}
`;
  const HTML = `<div class="top">
  <div class="brand">GK <b>MOTION</b> LAB<small>v2 · 2D 동작 분석</small></div>
  <label class="fld" for="lpick">선수 <select id="lpick"></select><input id="pname" type="hidden"></label>
  <label class="fld" for="height">키 <input id="height" type="number" inputmode="numeric" value="178" min="120" max="210"> cm</label>
  <label class="fld" for="coneM">콘 간격 <input id="coneM" type="number" inputmode="decimal" step="0.1" value="2.0" min="0.3" max="20"> m</label>
</div>
<p id="st">AI 준비 중… (처음 한 번 약 20MB 받음)</p>

<div class="wrap">
  <section style="display:grid;gap:8px;min-width:0">
    <div class="pick">
      <button type="button" class="main" id="bCam"><b>촬영</b><small>슬로모션으로 찍기</small></button><input id="cam" type="file" accept="video/*" capture="environment" hidden>
      <label for="lib"><b>앨범</b><small>찍어 둔 영상 열기</small><input id="lib" type="file" accept="video/*"></label>
    </div>
    <div class="stage" id="stage">
      <div class="empty" id="empty">
        <span class="k">CAPTURE PROTOCOL · 촬영 방법</span>
        <h2>이렇게 찍으면 숫자가 정확해요</h2>
        <ol>
          <li>휴대폰은 <b>다이빙 방향과 직각</b>(골라인 정면, 페널티 지점 쪽)에 <b>고정</b> · 키퍼 키가 화면 높이의 1/3 이상</li>
          <li>키퍼가 서는 선 위에 <b>콘 2개를 2m 간격</b>으로 (다이빙 하는 그 선 위)</li>
          <li>슬로모션 <b>240fps</b> (안 되면 60fps) · 공이 발을 떠나는 순간이 보이게</li>
        </ol>
        <span>찍은 뒤: <b>[콘 보정]</b> → 키퍼 <b>탭</b>(멀면 <b>드래그</b>) → 공이 떠나는 프레임에서 <b>[슈팅 순간]</b> → <b>[분석]</b> · 오차 큰 값(C)은 자동으로 숨겨요</span>
      </div>
      <video id="vid" playsinline muted hidden></video>
      <canvas id="ov" hidden></canvas>
    </div>
    <div class="seek" id="seekBox" hidden>
      <div class="seekbar"><div class="segs" id="segLayer"></div><input id="seekR" type="range" min="0" max="10000" value="0" step="1" aria-label="영상 시간 — 끌어서 원하는 곳으로"></div>
      <div class="seekrow">
        <span class="t" id="seekT">0:00.0 / 0:00.0</span>
        <button id="bPlay" disabled>재생</button><button id="bPrev" disabled aria-label="1프레임 뒤로">◀</button><button id="bNext" disabled aria-label="1프레임 앞으로">▶</button><button id="bRate" disabled>0.25x</button>
        <span class="sep"></span>
        <input id="goT" type="text" inputmode="decimal" placeholder="1:23.5" aria-label="이 시간으로 가기 (분:초)"><button id="bGo">이 시간으로</button>
      </div>
      <div class="seekrow main">
        <button id="bSegA" class="rec">[ 구간 시작</button><button id="bSegB" class="go" disabled>구간 끝 ]</button>
        <button id="bShot" class="acc" disabled>슈팅 순간</button>
        <span class="sep"></span>
        <button id="bTake" class="sm2" disabled title="자동 판단이 틀릴 때 · 이 프레임을 도약으로">도약 고정</button><button id="bLand" class="sm2" disabled title="자동 판단이 틀릴 때 · 이 프레임을 착지로">착지 고정</button>
        <button id="bPick" class="sm2 pick" disabled>키퍼 다시 잡기</button>
        <button id="bCone" class="sm2" disabled>콘 보정</button>
        <button id="bRec" class="sm2" disabled hidden>분석 영상 저장</button>
        <button id="bAll" hidden>분석</button>
        <span class="t" id="time" hidden>F —  ·  0.000 s</span>
      </div>
      <div class="sits" id="cSit" role="group" aria-label="상황"><span class="sitlab">상황</span></div>
      <p class="seghelp"><b>[ 구간 시작</b> → 상황이 끝나는 곳에서 <b>구간 끝 ]</b> 을 누르면 그 구간만 AI가 훑어서 값과 정리를 만들어요 · 공이 발을 떠나는 프레임에서 <b>[슈팅 순간]</b>을 누르면 그 앞뒤가 바로 한 구간이 돼요(반응 시간까지) · 단축키 <b>[</b> <b>]</b> <b>K</b></p>
    </div>
    <canvas id="phase" aria-label="단계 막대: 준비, 반응, 밀기, 체공, 착지"></canvas>
    <div>
      <canvas id="graph"></canvas>
      <div class="legend"><span><i style="background:var(--acc)"></i>몸 중심 속도 m/s</span><span><i style="background:var(--com)"></i>몸 중심 높이 m</span><span><i style="background:var(--ang)"></i>무릎 각도 °</span><span>그래프 누르면 그 순간으로</span></div>
    </div>
  </section>

  <aside>
    <div class="sec logbox" id="segSec">
      <h3><span>Record · 기록하기</span><span id="segCount">구간을 찍으면 여기 쌓여요</span></h3>
      <div class="seglist" id="segList"></div>
      <div class="lrow"><input id="lDate" type="date" aria-label="측정 날짜"><input id="lPlace" type="text" list="lPlaces" placeholder="어디서 (예: 팀 훈련장 · 비시즌 트레이닝 · 레슨)" aria-label="측정 장소"><datalist id="lPlaces"></datalist></div>
      <input id="note" type="text" placeholder="메모 (예: 낮은 공 · 2세트 · 피곤함)">
      <button id="bSegSave" class="savebtn" disabled>기록하기</button>
      <span id="saveState" hidden></span><button id="bSave" hidden></button>
      <div id="cType" hidden><button data-v="기타" class="on"></button></div><div id="cSide" hidden></div>
    </div>
    <div class="kpi">
      <div class="hl"><small id="lReact">Reaction<span>반응</span></small><b id="mReact">—<u>s</u></b></div>
      <div><small>Peak COM<span>최고 속도</span></small><b id="mPeak">—<u>m/s</u></b></div>
      <div class="hl"><small>Flight<span>체공</span></small><b id="mFlight">—<u>s</u></b></div>
      <div><small>Reach<span>손 도달</span></small><b id="mReach">—<u>m</u></b></div>
    </div>
    <div class="sec qual">
      <h3><span>Quality · 촬영 품질</span><span id="qScore">—</span></h3>
      <div id="qList"><div class="row"><span>영상을 분석하면 정확도를 점검해요</span><em class="na">—</em></div></div>
      <label class="fld showc" for="showC"><input id="showC" type="checkbox"> 정확도 낮은(C) 값도 보기</label>
    </div>
    <div class="tip" id="tip">영상을 찍거나 열어 주세요</div>
    <div class="sec">
      <h3><span>Temporal · 시간</span><span>슈팅 = 0</span></h3>
      <div class="row"><span>슈팅 → 첫 움직임</span><em id="tReact">—</em></div>
      <div class="row"><span>첫 움직임 → 도약 (밀기)</span><em id="tPush">—</em></div>
      <div class="row"><span>도약 → 착지 (체공)</span><em id="tFlight">—</em></div>
      <div class="row"><span>슈팅 → 착지 (전체)</span><em id="tTotal">—</em></div>
      <div class="row"><span>슈팅 순간 상태</span><em id="tSet">—</em></div>
    </div>
    <div class="sec">
      <h3><span>Kinematics · 운동</span><span>추정값</span></h3>
      <div class="row"><span>몸 중심 최고 속도</span><em id="kPeak">—</em></div>
      <div class="row"><span>도약 순간 속도 (가로 / 세로)</span><em id="kTake">—</em></div>
      <div class="row"><span>도약 각도 (0° 옆 · 90° 위)</span><em id="kAngle">—</em></div>
      <div class="row"><span>밀기 전 가장 깊은 무릎</span><em id="kLoad">—</em></div>
      <div class="row"><span>몸 중심 가로 이동 (도약→착지)</span><em id="kDist">—</em></div>
    </div>
    <div class="sec">
      <h3><span>Flight · 체공</span><span>추정값</span></h3>
      <div class="row"><span>발이 뜬 높이</span><em id="fFoot">—</em></div>
      <div class="row"><span>몸 중심 상승 (도약 직전 대비)</span><em id="fCom">—</em></div>
      <div class="row"><span>손 최고 높이 (땅에서)</span><em id="fHand">—</em></div>
      <div class="row"><span>손 가로 도달 (땅 민 발에서)</span><em id="fReach">—</em></div>
    </div>
    <div class="sec">
      <h3><span>Posture @ Shot · 준비 자세</span><span>예시 기준</span></h3>
      <div id="checks"><div class="row"><span>슈팅 순간을 표시하면 채점해요</span><em class="na">—</em></div></div>
    </div>
    <div class="sec">
      <h3><span>Live Frame · 지금 프레임</span><span id="liveT"></span></h3>
      <div class="row"><span><span class="n">1</span>무릎 (왼 / 오)</span><em id="vKnee">—</em></div>
      <div class="row"><span><span class="n">2</span>엉덩이 (왼 / 오)</span><em id="vHip">—</em></div>
      <div class="row"><span><span class="n">3</span>팔꿈치 (왼 / 오)</span><em id="vElb">—</em></div>
      <div class="row"><span><span class="n">4</span>상체 앞 기울기</span><em id="vTorso">—</em></div>
      <div class="row"><span>몸 중심 속도 · 높이</span><em id="vSpd">—</em></div>
    </div>
    <p class="help">
      화면 <b>탭</b> = 키퍼 고르기 · <b>드래그</b> = 키퍼 주변 확대 · <b>두 번 탭</b> = 확대 풀기 · 자동 판단이 틀리면 그 프레임에서 <b>[도약]·[착지]</b><br>
      거리·속도는 선수 키로 환산한 2D 추정값이에요 (카메라와 나란한 움직임만 정확). 영상은 이 기기 안에서만 분석돼요.
    </p>
  </aside>
</div>

<div class="cg" id="camGuide" hidden role="dialog" aria-label="촬영 안내">
  <div class="cg-card">
    <div><span class="k">BEFORE YOU SHOOT · 찍기 전에</span><h2>이렇게 찍으면 숫자가 정확해요</h2></div>
    <div class="cg-fig">
      <svg viewBox="0 0 300 200" aria-label="위에서 본 촬영 자리">
        <text x="12" y="20" fill="#7f8a98" font-size="11" font-family="monospace">위에서 본 모습</text>
        <rect x="80" y="34" width="140" height="10" fill="none" stroke="#e8ecf1" stroke-width="2"/>
        <text x="150" y="30" fill="#7f8a98" font-size="10" text-anchor="middle">골대</text>
        <line x1="40" y1="70" x2="260" y2="70" stroke="#3fd0e0" stroke-width="1.5" stroke-dasharray="5 4"/>
        <path d="M96 78 l7 -14 l7 14 z" fill="#ff9f43"/><path d="M190 78 l7 -14 l7 14 z" fill="#ff9f43"/>
        <line x1="103" y1="86" x2="197" y2="86" stroke="#ff9f43" stroke-width="1.2"/><text x="150" y="98" fill="#ff9f43" font-size="11" text-anchor="middle">콘 2m</text>
        <circle cx="150" cy="70" r="9" fill="#ff6a3d"/><text x="150" y="58" fill="#ff6a3d" font-size="10" text-anchor="middle">키퍼</text>
        <path d="M128 70 h-28 m6 -5 l-6 5 l6 5 M172 70 h28 m-6 -5 l6 5 l-6 5" stroke="#ff6a3d" stroke-width="1.6" fill="none"/>
        <rect x="138" y="160" width="24" height="34" rx="4" fill="#151920" stroke="#e8ecf1" stroke-width="2"/>
        <line x1="150" y1="156" x2="150" y2="106" stroke="#e8ecf1" stroke-width="1.5" stroke-dasharray="3 4"/>
        <text x="172" y="176" fill="#e8ecf1" font-size="10">휴대폰 고정</text><text x="172" y="189" fill="#7f8a98" font-size="9.5">다이빙 방향과 직각</text>
      </svg>
      <svg viewBox="0 0 160 200" aria-label="휴대폰 화면 속 키퍼 크기">
        <rect x="20" y="8" width="120" height="184" rx="14" fill="#151920" stroke="#e8ecf1" stroke-width="2"/>
        <rect x="28" y="22" width="104" height="156" rx="4" fill="#123018"/>
        <line x1="28" y1="150" x2="132" y2="150" stroke="#e8ecf1" stroke-width="1" opacity=".5"/>
        <circle cx="80" cy="92" r="6" fill="#ff6a3d"/><path d="M80 98 v26 m0 0 l-9 24 m9 -24 l9 24 M80 104 l-12 10 m12 -10 l12 10" stroke="#ff6a3d" stroke-width="3" fill="none" stroke-linecap="round"/>
        <line x1="120" y1="86" x2="120" y2="148" stroke="#3fd0e0" stroke-width="1.5"/><path d="M116 90 l4 -4 l4 4 M116 144 l4 4 l4 -4" stroke="#3fd0e0" fill="none"/>
        <text x="122" y="40" fill="#3fd0e0" font-size="10" text-anchor="end">키퍼 키</text><text x="122" y="52" fill="#3fd0e0" font-size="10" text-anchor="end">화면 1/3 이상</text>
        <path d="M56 152 l4 -7 l4 7 z M96 152 l4 -7 l4 7 z" fill="#ff9f43"/>
      </svg>
    </div>
    <ol class="cg-list">
      <li><i>1</i><div><b>슬로모션</b>으로 찍기<small>카메라 앱에서 '슬로모션' (240fps · 안 되면 120fps) — 반응 시간이 0.004초 단위로 정확해져요</small></div></li>
      <li><i>2</i><div>휴대폰을 <b>고정</b> · 다이빙 방향과 <b>직각</b>(정면)<small>삼각대나 가방 위에 · 찍는 동안 움직이지 않게</small></div></li>
      <li><i>3</i><div>키퍼 키가 화면의 <b>1/3 이상</b> · 머리부터 발까지 다 보이게<small>작게 찍혀도 열면 AI가 키퍼 주변을 확대해 맞춰요</small></div></li>
      <li><i>4</i><div>키퍼가 서는 선 위에 <b>콘 2개를 2m 간격</b>으로<small>찍은 뒤 [콘 보정]을 하면 거리 · 속도가 정확해져요</small></div></li>
      <li><i>5</i><div>공이 발을 떠나는 순간이 보이게<small>슈팅하는 사람도 화면 안에 · 그래야 [슈팅 순간]을 찍을 수 있어요</small></div></li>
    </ol>
    <div class="cg-acts"><label><input type="checkbox" id="cgSkip"> 다음부터 안 보기</label><button type="button" id="cgClose">닫기</button><button type="button" class="go" id="cgGo">카메라 열기</button></div>
  </div>
</div>

<section class="stats" id="stats">
  <div class="shead">
    <h2>SESSION<span>기록과 평균</span></h2>
    <div class="filters">
      <label class="fld" for="fPlayer">선수 <select id="fPlayer"><option value="">전체</option></select></label>
      <label class="fld" for="fPeriod">기간 <select id="fPeriod"><option value="0">전체</option><option value="1">오늘</option><option value="7">최근 7일</option><option value="30">최근 30일</option></select></label>
      <label class="fld" for="fType">종류 <select id="fType"><option value="">전체</option><option>다이빙</option><option>하이볼 점프</option><option>근거리 반응</option><option>1대1</option><option>기타</option><option>세이빙</option><option>크로스 · 공중볼</option><option>슈팅 순간</option><option>포지셔닝</option><option>빌드업 · 발</option></select></label>
      <button id="bCsv" class="ghost">CSV 저장</button>
    </div>
  </div>
  <p id="sNote" class="snote">기록 불러오는 중…</p>
  <div class="kpi5" id="sKpi"></div>
  <div class="sgrid">
    <div class="box"><h3><span>Phase · 구간별 평균</span><span>ms · 슈팅 = 0</span></h3><canvas id="sPhase"></canvas></div>
    <div class="box"><h3><span>Reaction bands · 반응 시간 분포</span><span>셋 된 동작만</span></h3><canvas id="sBand"></canvas></div>
  </div>
  <div class="box"><h3><span>Side · 왼쪽 vs 오른쪽</span><span>평균 ± 표준편차 (횟수)</span></h3><div class="tblwrap"><table id="sSide"></table></div></div>
  <div class="box"><h3><span>Trend · 회차별</span><span>반응 · 체공 (s) · 손 도달 (m)</span></h3><canvas id="sTrend"></canvas></div>
  <div class="box"><h3><span>Reps · 전체 기록</span><span id="sCount"></span></h3><div class="tblwrap"><table id="sList"></table></div></div>
</section>
`;
  let host = null, SR = null, OPTS = null, started = false;
  const API = {};
  async function start() {
const $ = id => SR.getElementById(id);
const vid = $('vid'), ov = $('ov'), g = $('graph'), ph = $('phase');
const ctx = ov.getContext('2d'), gx = g.getContext('2d'), px = ph.getContext('2d');
const status = s => $('st').textContent = s;
const C = {acc: '#ff6a3d', com: '#3fd0e0', ang: '#ffb020', bone: '#b6e35a', vec: '#b49cff', txt: '#e8ecf1', sub: '#7f8a98', dim: '#56606d', line: '#232933', grid: '#1a1f27', panel: '#101318', ok: '#8fdc5a'};
const MONO = '"IBM Plex Mono",ui-monospace,Menlo,monospace', SANS = '"IBM Plex Sans KR",-apple-system,sans-serif';

const frames = new Map();
let fps = 30, lastMT = null, dts = [], target = null, shotT = null, moveT = null, analyzing = false, pose = null, tsLast = 0;
const RATES = [.25, .5, 1]; let rateI = 0;
let crop = null, zoomView = true, lastSeen = null, takeOv = null, landOv = null;
let calib = null, coneMode = 0, coneA = null;   // 콘 보정: 영상 속 두 콘 위치 (영상 픽셀)
const cc = document.createElement('canvas'), cctx = cc.getContext('2d');

// ---------- AI 모델 (페이지와 함께 올린 파일) ----------
(async () => {
  try {
    const {PoseLandmarker, FilesetResolver} = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
    const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
    const vision = await FilesetResolver.forVisionTasks(base);
    const mk = delegate => PoseLandmarker.createFromOptions(vision, {baseOptions: {modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task', delegate}, runningMode: 'VIDEO', numPoses: 3, minPoseDetectionConfidence: .4, minTrackingConfidence: .4});
    try { pose = await mk('GPU'); } catch { pose = await mk('CPU'); }
    status(vid.src ? '준비됨' : '준비됨 · 촬영하거나 앨범에서 영상을 여세요');
    if (vid.videoWidth) autoFit();
  } catch (e) { status('AI를 불러오지 못했어요: ' + (e && e.message || e)); }
})();

// ---------- 분석 영상 저장 (downloads 권한 · 이 기기 브라우저면 바로 내려받기) ----------
let dl = null;
(async () => { try { dl = window.claude?.use ? await window.claude.use('downloads') : null; } catch { dl = null; }
  if (dl || !window.claude) $('bRec').hidden = false; })();

// ---------- 영상 열기 ----------
for (const id of ['cam', 'lib']) $(id).onchange = e => { const f = e.target.files[0]; if (f) load(f); e.target.value = ''; };
// 촬영: 먼저 안내 한 장 → [카메라 열기] 로 휴대폰 기본 카메라 (슬로모션 쓰려고 기본 카메라 그대로)
const CG_K = 'kl_lab_camguide_off';
const cgOff = () => { try { return localStorage.getItem(CG_K) === '1'; } catch { return false; } };
$('bCam').onclick = () => { if (cgOff()) { $('cam').click(); return; } $('cgSkip').checked = false; $('camGuide').hidden = false; };
$('cgClose').onclick = () => { $('camGuide').hidden = true; };
$('camGuide').addEventListener('click', e => { if (e.target === $('camGuide')) $('camGuide').hidden = true; });
$('cgGo').onclick = () => { try { if ($('cgSkip').checked) localStorage.setItem(CG_K, '1'); } catch { /* */ } $('camGuide').hidden = true; $('cam').click(); };
function load(f) {
  frames.clear(); shotT = moveT = null; target = null; crop = null; dts = []; lastMT = null; lastSeen = null; takeOv = landOv = null; calib = null; coneMode = 0; coneA = null; $('bCone').textContent = '콘 보정';
  if (vid.src) URL.revokeObjectURL(vid.src);
  if (typeof resetSegs === 'function') resetSegs();
  vid.src = URL.createObjectURL(f); vid.playbackRate = RATES[rateI];
  $('empty').hidden = true; vid.hidden = false; ov.hidden = false;
  status('영상 여는 중…');
  vid.onloadeddata = () => {
    for (const b of SR.querySelectorAll('.seek button')) b.disabled = b.id === 'bSegB';
    resize();
    if (pose) setTimeout(() => autoFit(), 120); else { status('AI 준비되면 키퍼를 자동으로 찾아 맞춰요'); detectNow(); }
  };
}

// ---------- 키퍼 자동 맞춤: 화면 전체에서 사람을 찾고 → 키퍼(가장 크고 가운데 가까운 사람, 또는 누른 사람)를 골라 → 작으면 주변을 확대 ----------
let pickMode = false;
function autoFit(pt = null) {
  if (!pose || !vid.videoWidth) return false;
  const W = vid.videoWidth, H = vid.videoHeight, ts = Math.max(tsLast + 1, performance.now()); tsLast = ts;
  let res; try { res = pose.detectForVideo(vid, ts); } catch { return false; }
  const list = (res.landmarks || []).map(l => l.map(p => ({x: p.x * W, y: p.y * H, v: p.visibility ?? 1})));
  const box = l => { const ps = l.filter(p => p.v > .3); const xs = (ps.length ? ps : l).map(p => p.x), ys = (ps.length ? ps : l).map(p => p.y); return {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)}; };
  const hipOf = l => ({x: (l[23].x + l[24].x) / 2, y: (l[23].y + l[24].y) / 2});
  let best = null;
  if (pt) {  // 누른 곳: 그 사람의 몸 네모 안이거나 가장 가까운 사람
    const inside = list.filter(l => { const b = box(l), m = (b.y1 - b.y0) * .15; return pt.x >= b.x0 - m && pt.x <= b.x1 + m && pt.y >= b.y0 - m && pt.y <= b.y1 + m; });
    const pool = inside.length ? inside : list;
    best = pool.length ? pool.reduce((a, b) => (Math.hypot(hipOf(a).x - pt.x, hipOf(a).y - pt.y) <= Math.hypot(hipOf(b).x - pt.x, hipOf(b).y - pt.y) ? a : b)) : null;
    if (best && !inside.length && Math.hypot(hipOf(best).x - pt.x, hipOf(best).y - pt.y) > H * .25) best = null;
  } else if (list.length) {
    const score = l => { const b = box(l); return (b.x1 - b.x0) * (b.y1 - b.y0) * (1 - .6 * Math.abs((b.x0 + b.x1) / 2 - W / 2) / W); };
    best = list.reduce((a, b) => score(a) >= score(b) ? a : b);
  }
  if (!best) {
    if (pt) { target = {x: pt.x, y: pt.y}; lastSeen = null; frames.clear(); const sz = Math.min(W, H) * .45; crop = {w: sz, h: sz, x: Math.max(0, Math.min(W - sz, pt.x - sz / 2)), y: Math.max(0, Math.min(H - sz, pt.y - sz / 2))}; zoomView = true; detectNow(); status('누른 곳 주변을 확대했어요 · 키퍼가 안 잡히면 키퍼 둘레를 끌어서 네모로'); return true; }
    status('키퍼를 자동으로 못 찾았어요 · 화면에서 키퍼를 누르거나, 멀면 키퍼 둘레를 끌어서 네모로'); detectNow(); return false;
  }
  const b = box(best), bh = b.y1 - b.y0, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  target = hipOf(best); lastSeen = null; frames.clear(); pickMode = false; $('bPick').classList.remove('on'); zoomView = true;
  const pct = Math.round(bh / H * 100);
  if (bh < H * .45) { const sz = Math.min(Math.max(bh * 2.4, Math.min(W, H) * .25), Math.min(W, H)); crop = {w: sz, h: sz, x: Math.max(0, Math.min(W - sz, cx - sz / 2)), y: Math.max(0, Math.min(H - sz, cy - sz / 2))}; }
  else crop = null;
  detectNow();
  status(`${pt ? '이 선수를 키퍼로 잡았어요' : 'AI가 키퍼를 찾아 맞췄어요'} · 키퍼 키 화면의 ${pct}%${crop ? ' → 주변을 확대해서 봐요' : ''}${pct < 20 ? ' (작아요 · 다음엔 더 가까이서 찍으면 정확해요)' : ''} · 아니면 [키퍼 다시 잡기]`);
  return true;
}

// ---------- 좌표 ----------
function viewRect() {
  if (!crop || !zoomView) return null;
  const r = ov.getBoundingClientRect(), W = vid.videoWidth, H = vid.videoHeight, asp = r.width / r.height;
  let h = crop.h * .85, w = h * asp; if (w > W) { w = W; h = w / asp; } if (h > H) { h = H; w = h * asp; }
  const cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2;
  return {x: Math.max(0, Math.min(W - w, cx - w / 2)), y: Math.max(0, Math.min(H - h, cy - h / 2)), w, h};
}
function fit() {
  const r = ov.getBoundingClientRect(), vw = vid.videoWidth, vh = vid.videoHeight, v = viewRect();
  if (v) { const s = Math.min(r.width / v.w, r.height / v.h); return {s, ox: (r.width - v.w * s) / 2 - v.x * s, oy: (r.height - v.h * s) / 2 - v.y * s, v}; }
  const s = Math.min(r.width / vw, r.height / vh); return {s, ox: (r.width - vw * s) / 2, oy: (r.height - vh * s) / 2};
}
function sizeCanvas(cv, c2) { const d = devicePixelRatio || 1, r = cv.getBoundingClientRect(); cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d); c2.setTransform(d, 0, 0, d, 0, 0); }
function resize() { sizeCanvas(ov, ctx); sizeCanvas(g, gx); sizeCanvas(ph, px); render(); }
addEventListener('resize', resize);

// ---------- 감지 ----------
const mid = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function detect(t) {
  if (!pose || !vid.videoWidth) return;
  const ts = Math.max(tsLast + 1, performance.now()); tsLast = ts;
  const W = vid.videoWidth, H = vid.videoHeight;
  let res, map;
  try {
    if (crop) {
      const k = Math.min(1, 960 / Math.max(crop.w, crop.h));
      cc.width = Math.round(crop.w * k); cc.height = Math.round(crop.h * k);
      cctx.drawImage(vid, crop.x, crop.y, crop.w, crop.h, 0, 0, cc.width, cc.height);
      res = pose.detectForVideo(cc, ts); map = p => ({x: crop.x + p.x * crop.w, y: crop.y + p.y * crop.h, v: p.visibility ?? 1});
    } else { res = pose.detectForVideo(vid, ts); map = p => ({x: p.x * W, y: p.y * H, v: p.visibility ?? 1}); }
  } catch { return; }
  const list = (res.landmarks || []).map(l => l.map(map));
  let lm = null;
  if (list.length) {
    const cen = l => mid(l[23], l[24]);
    const area = l => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of l) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return (x1 - x0) * (y1 - y0); };
    lm = target ? list.reduce((a, b) => dist(cen(a), target) <= dist(cen(b), target) ? a : b) : list.reduce((a, b) => area(a) >= area(b) ? a : b);
    // 키퍼를 놓친 프레임에 옆 사람(코치·슈터)으로 갈아타지 않게: 한 번에 몸통 2개 넘게 튀면 버림
    const body = dist(mid(lm[11], lm[12]), cen(lm)) || 1;
    if (target && lastSeen !== null && Math.abs(t - lastSeen) < .3 && dist(cen(lm), target) > body * 2) lm = null;
    else { target = cen(lm); lastSeen = t; }
  }
  if (lm && crop) { crop.x = Math.max(0, Math.min(W - crop.w, target.x - crop.w / 2)); crop.y = Math.max(0, Math.min(H - crop.h, target.y - crop.h / 2)); }
  frames.set(Math.round(t * 1000), {t, lm});
}
// 이미 분석한 프레임은 다시 돌리지 않음 (넘겨 보거나 다시 재생해도 숫자가 그대로)
const known = t => [...frames.values()].some(f => Math.abs(f.t - t) < Math.max(.6 / fps, .035));
function detectNow() { if (!known(vid.currentTime)) detect(vid.currentTime); analyse(); render(); }
function onFrame(now, meta) {
  if (lastMT !== null && !vid.paused) {
    const d = meta.mediaTime - lastMT;
    if (d > .003 && d < .1) { dts.push(d); if (dts.length > 40) dts.shift(); fps = Math.round(1 / [...dts].sort((a, b) => a - b)[dts.length >> 1]); }
  }
  lastMT = meta.mediaTime;
  if (analyzing || !known(meta.mediaTime)) detect(meta.mediaTime);
  if (!vid.paused || analyzing) { analyse(); render(); }
  vid.requestVideoFrameCallback(onFrame);
}
if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) vid.requestVideoFrameCallback(onFrame);
else { const loop = () => { if (!vid.paused) { if (!known(vid.currentTime)) detect(vid.currentTime); analyse(); render(); } requestAnimationFrame(loop); }; loop(); }
vid.addEventListener('seeked', () => { if (vid.paused) setTimeout(detectNow, 40); });
vid.addEventListener('ended', () => { analyzing = false; $('bPlay').textContent = '재생'; analyse(); render(); });

// ---------- 계산 ----------
function ang(a, b, c) { const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
  const d = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1); return Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI; }
function sorted() {  // 앞뒤 프레임 평균으로 흔들림 줄이기
  const raw = [...frames.values()].filter(f => f.lm).sort((a, b) => a.t - b.t), K = Math.max(1, Math.round(fps / 20));
  return raw.map((f, i) => { const win = [];
    for (let j = i - K; j <= i + K; j++) if (raw[j] && Math.abs(raw[j].t - f.t) <= Math.abs(j - i) * 1.6 / fps + 1e-4) win.push(raw[j]);
    return {t: f.t, lm: f.lm.map((p, k) => { let x = 0, y = 0, v = 0; for (const w of win) { x += w.lm[k].x; y += w.lm[k].y; v += w.lm[k].v; } return {x: x / win.length, y: y / win.length, v: v / win.length}; })}; });
}
// 거리 재기용: 콘 보정이 있으면 실제 거리, 없으면 몸 크기 기준
function pxPerM(arr) { return calib ? dist(calib.a, calib.b) / Math.max(.1, +$('coneM').value || 2) : bodyPpm(arr); }
// 판단용(도약·착지·첫 움직임 문턱): 늘 몸 크기 기준 → 콘 보정을 해도 시간 값이 흔들리지 않음
function bodyPpm(arr) {  // 어깨-엉덩이-무릎-발목 길이 합 ≈ 키의 79%
  const hs = (+$('height').value || 178) / 100;
  const v = arr.map(f => { const l = f.lm, s = (a, b, c, d) => dist(l[a], l[b]) + dist(l[b], l[c]) + dist(l[c], l[d]); return Math.max(s(11, 23, 25, 27), s(12, 24, 26, 28)); }).sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length * .9)] / (.79 * hs) : null;
}
function metrics(l) {
  const hipM = mid(l[23], l[24]), shM = mid(l[11], l[12]);
  return {kneeL: ang(l[23], l[25], l[27]), kneeR: ang(l[24], l[26], l[28]), hipL: ang(l[11], l[23], l[25]), hipR: ang(l[12], l[24], l[26]),
    elbL: ang(l[11], l[13], l[15]), elbR: ang(l[12], l[14], l[16]), torso: Math.atan2(Math.abs(shM.x - hipM.x), hipM.y - shM.y) * 180 / Math.PI,
    stance: dist(l[27], l[28]) / (dist(l[11], l[12]) || 1), handsUp: (l[15].y < hipM.y) + (l[16].y < hipM.y)};
}
const FEET = [27, 28, 29, 30, 31, 32], BODY = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26];
const footLow = l => Math.max(...FEET.map(i => l[i].y));
let cache = {arr: [], spd: [], knee: [], comH: [], vel: [], ppm: null, J: null, R: {}, Q: null, G: {g: {}, why: {}}};
function nearest(t) { let b = null; for (const f of cache.arr) if (!b || Math.abs(f.t - t) < Math.abs(b.t - t)) b = f; return b && Math.abs(b.t - t) < .2 ? b : null; }

function analyse() {
  const arr = sorted(), ppm = pxPerM(arr), ppmB = bodyPpm(arr);
  // 몸 중심(엉덩이 가운데) 속도 벡터 · 속력
  const vel = arr.map((_, i) => { const a = arr[Math.max(0, i - 2)], b = arr[Math.min(arr.length - 1, i + 2)];
    if (a === b || !ppm) return {x: 0, y: 0}; const ha = mid(a.lm[23], a.lm[24]), hb = mid(b.lm[23], b.lm[24]), dt = b.t - a.t;
    return {x: (hb.x - ha.x) / ppm / dt, y: (ha.y - hb.y) / ppm / dt}; });
  const spd = vel.map(v => Math.hypot(v.x, v.y));
  const knee = arr.map(f => { const m = metrics(f.lm); return (m.kneeL + m.kneeR) / 2; });
  const fl = arr.map(f => footLow(f.lm)).sort((a, b) => a - b), ground = fl.length ? fl[Math.floor(fl.length * .9)] : 0;
  cache = {arr, spd, knee, vel, ppm, ground, comH: arr.map(f => ppm ? (ground - mid(f.lm[23], f.lm[24]).y) / ppm : 0), J: null, R: {}, Q: null, G: {g: {}, why: {}}};
  cache.J = ppm ? jumpDive(arr, ppm, ppmB) : null;
  const spdB = ppmB ? spd.map(v => v * ppm / ppmB) : spd;   // 판단용 속도 (몸 크기 기준)
  moveT = null;
  const R = {react: null, peak: null, first: null, pre: 0};
  if (shotT !== null && ppm) {
    const pre = arr.filter(f => f.t <= shotT + 1e-4 && f.t >= shotT - .25);
    const post = arr.map((f, i) => ({f, i})).filter(o => o.f.t > shotT + 1e-4);
    if (pre.length && post.length) {
      const parts = {'몸 중심': l => mid(l[23], l[24]), '왼발': l => l[27], '오른발': l => l[28]}, thr = {'몸 중심': .05, '왼발': .08, '오른발': .08}, base = {};
      for (const k in parts) { const ps = pre.map(f => parts[k](f.lm)); base[k] = {x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length}; }
      outer: for (let j = 0; j < post.length - 1; j++) for (const k in parts) {
        if (dist(parts[k](post[j].f.lm), base[k]) / ppmB > thr[k] && dist(parts[k](post[j + 1].f.lm), base[k]) / ppmB > thr[k]) {
          let s = j; while (s > 0 && dist(parts[k](post[s - 1].f.lm), base[k]) / ppmB > thr[k] * .35) s--;
          moveT = post[s].f.t; R.first = k; break outer; } }
      const si = arr.indexOf(nearest(shotT)); R.pre = si >= 0 ? spdB[si] : 0;
      const burst = post.find(o => spdB[o.i] >= 1.5);
      if (R.pre > .4) { moveT = burst ? burst.f.t : moveT; R.first = '셋 안 됨'; }
      if (moveT !== null) { R.react = moveT - shotT; R.peak = Math.max(...post.filter(o => o.f.t <= moveT + 1.2).map(o => spd[o.i])); }
    }
  }
  cache.R = R;
  cache.Q = quality(arr, ppm, R, cache.J);
  cache.G = grades(R, cache.J, cache.Q);
  show(R, cache.J);
  checks();
}

// ---------- 점프 · 다이빙: 체공 · 높이 · 거리 ----------
function jumpDive(arr, ppm, ppmB = ppm) {
  if (arr.length < 8) return null;
  const t0 = shotT !== null ? shotT : arr[0].t;
  const pre = arr.filter(f => f.t <= t0 + 1e-4 && f.t >= t0 - .3);
  const base = pre.length ? pre : arr.slice(0, 5);
  const ys = base.map(f => footLow(f.lm)).sort((a, b) => a - b), groundY = ys[ys.length >> 1];
  const setF = base[base.length - 1].lm, setFoot = mid(setF[27], setF[28]);
  const win = arr.filter(f => f.t > t0 && f.t <= t0 + 2.2);
  if (win.length < 4) return null;
  // 땅에 닿은 발 = 거의 멈춰 있는 발 (비스듬히 찍혀 화면 속 바닥 높이가 달라져도 맞음)
  const footPt = (l, side) => { const ids = side ? [28, 30, 32] : [27, 29, 31]; return {x: ids.reduce((s, i) => s + l[i].x, 0) / 3, y: Math.max(...ids.map(i => l[i].y))}; };
  const fSpd = (i, side) => { const a = win[Math.max(0, i - 1)], b = win[Math.min(win.length - 1, i + 1)]; return a === b ? 0 : dist(footPt(a.lm, side), footPt(b.lm, side)) / ppmB / (b.t - a.t); };
  const planted = i => fSpd(i, 0) < .6 || fSpd(i, 1) < .6;
  // 도약 후보 = 두 발이 3프레임 넘게 모두 움직이는 구간. 잔발 스텝은 짧고 다이빙은 오래·멀리 뜨므로 (뜬 시간 + 몸 중심 이동)이 가장 큰 구간
  const idxAt = t => win.reduce((b, f, i) => Math.abs(f.t - t) < Math.abs(win[b].t - t) ? i : b, 0);
  const hipAt = i => mid(win[i].lm[23], win[i].lm[24]);
  const landFrom = (s, gy) => { for (let i = s + 3; i < win.length; i++) if (planted(i) || BODY.some(k => (gy - win[i].lm[k].y) / ppmB < .14)) return i; return -1; };
  let ti = -1, li = -1, best = -1;
  for (let i = 1; i < win.length - 2; i++) {
    if (!planted(i - 1) || planted(i) || planted(i + 1) || planted(i + 2)) continue;
    const e = landFrom(i, footLow(win[i - 1].lm)), end = e >= 0 ? e : win.length - 1;
    const score = (win[end].t - win[i].t) * 2 + dist(hipAt(i - 1), hipAt(end)) / ppmB;
    if (score > best) { best = score; ti = i; li = e; }
  }
  if (takeOv !== null) { ti = Math.max(1, idxAt(takeOv)); li = landFrom(ti, footLow(win[ti - 1].lm)); }
  if (landOv !== null) li = idxAt(landOv);
  if (ti >= 0 && li <= ti) li = -1;
  const gRef = ti > 0 ? footLow(win[ti - 1].lm) : groundY;
  const lift = l => Math.max(0, (gRef - footLow(l)) / ppm);
  const pre0 = ti > 0 ? win[ti - 1].lm : setF, hip0 = mid(pre0[23], pre0[24]);
  const pushFoot = ti > 0 ? footPt(pre0, fSpd(ti - 1, 0) <= fSpd(ti - 1, 1) ? 0 : 1) : setFoot;
  const J = {groundY: gRef, hip0, pushFoot, takeoff: ti >= 0 ? win[ti].t : null, land: li >= 0 ? win[li].t : null, manual: takeOv !== null || landOv !== null};
  J.flight = J.takeoff !== null && J.land !== null ? J.land - J.takeoff : null;
  const span = ti >= 0 ? win.slice(ti, li >= 0 ? li + 1 : undefined) : win;
  const spanR = ti >= 0 ? win.slice(ti, li >= 0 ? Math.min(win.length, li + Math.round(.25 * fps)) : undefined) : win;
  J.footH = 0; J.footAt = null;
  if (ti >= 0) for (const f of span) { const h = lift(f.lm); if (h > J.footH) { J.footH = h; J.footAt = f; } }
  J.comRise = 0; J.handTop = 0; J.reach = 0; J.reachAt = null;
  for (const f of span) J.comRise = Math.max(J.comRise, (hip0.y - mid(f.lm[23], f.lm[24]).y) / ppm);
  for (const f of spanR) for (const i of [15, 16, 19, 20]) {
    J.handTop = Math.max(J.handTop, (gRef - f.lm[i].y) / ppm);
    const r = Math.abs(f.lm[i].x - pushFoot.x) / ppm; if (r > J.reach) { J.reach = r; J.reachAt = {f, i}; }
  }
  const endF = li >= 0 ? win[li] : span.reduce((a, b) => Math.abs(mid(b.lm[23], b.lm[24]).x - hip0.x) > Math.abs(mid(a.lm[23], a.lm[24]).x - hip0.x) ? b : a);
  J.comDist = Math.abs(mid(endF.lm[23], endF.lm[24]).x - hip0.x) / ppm;
  if (ti >= 0) {
    const a = win[Math.max(0, ti - 2)], b = win[Math.min(win.length - 1, ti + 3)], ha = mid(a.lm[23], a.lm[24]), hb = mid(b.lm[23], b.lm[24]), dt = b.t - a.t;
    J.angle = Math.atan2(ha.y - hb.y, Math.abs(hb.x - ha.x)) * 180 / Math.PI;
    J.vx = Math.abs(hb.x - ha.x) / ppm / dt; J.vy = (ha.y - hb.y) / ppm / dt;
    // 밀기 전 가장 깊은 무릎 (슈팅 ~ 도약 사이 무릎 평균 최소)
    let mk = 999; for (const f of arr) if (f.t >= t0 && f.t <= win[ti].t) { const m = metrics(f.lm); mk = Math.min(mk, (m.kneeL + m.kneeR) / 2); }
    J.load = mk < 999 ? mk : null;
  }
  return J;
}

// ---------- 표시 ----------
const fx = (v, d = 2) => v === null || v === undefined || !isFinite(v) ? '—' : v.toFixed(d);
const ms = v => v === null || v === undefined ? '—' : Math.round(v * 1000) + ' ms';
function setKpi(id, v, u) { const el = $(id); el.textContent = v; const x = document.createElement('u'); x.textContent = u; el.append(x); }
// ---------- 정확도 등급: 촬영 조건으로 값마다 A(신뢰) · B(참고) · C(오차 큼 → 숨기고 평균에서 뺌) ----------
const GR = {A: 0, B: 1, C: 2}, worst = (...g) => g.reduce((a, b) => GR[b] > GR[a] ? b : a, 'A');
const torsoLen = l => dist(mid(l[11], l[12]), mid(l[23], l[24]));
const median = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
function quality(arr, ppm, R, J) {
  const Q = {sig: []};
  if (!arr.length || !ppm) return null;
  const t0 = shotT !== null ? shotT : arr[0].t;
  const win = arr.filter(f => f.t >= t0 - .3 && f.t <= t0 + 2.2), pre = arr.filter(f => f.t <= t0 + 1e-4 && f.t >= t0 - .3);
  // 1 프레임 속도
  Q.fpsG = fps >= 100 ? 'A' : fps >= 50 ? 'B' : 'C';
  Q.sig.push(['프레임', fps + ' fps', Q.fpsG, Q.fpsG === 'A' ? '' : '슬로모션 120/240fps 로 찍으면 시간 값이 A']);
  // 2 거리 기준
  Q.scaleG = calib ? 'A' : 'B';
  Q.sig.push(['거리 기준', calib ? '콘 보정 ' + (+$('coneM').value).toFixed(1) + ' m' : '선수 키로 짐작', Q.scaleG, calib ? '' : '[콘 보정]을 하면 거리·속도가 A 까지']);
  // 3 키퍼 크기 (원본 영상에서 키퍼 키가 몇 픽셀인지)
  const bodyPx = ppm * (+$('height').value || 178) / 100;
  Q.sizeG = bodyPx >= 350 ? 'A' : bodyPx >= 180 ? 'B' : 'C';
  Q.sig.push(['키퍼 크기', Math.round(bodyPx) + ' px', Q.sizeG, Q.sizeG === 'A' ? '' : '더 가까이 서거나 줌 (키 350px 이상)']);
  // 4 관절 인식률
  const keys = [11, 12, 23, 24, 25, 26, 27, 28];
  const vis = win.length ? win.reduce((s, f) => s + keys.reduce((a, k) => a + f.lm[k].v, 0) / keys.length, 0) / win.length : 0;
  Q.visG = vis >= .8 ? 'A' : vis >= .6 ? 'B' : 'C';
  Q.sig.push(['관절 인식', Math.round(vis * 100) + '%', Q.visG, Q.visG === 'A' ? '' : '몸이 가리지 않게 · 밝은 곳 · 몸과 배경 색 대비']);
  // 5 카메라 방향: 몸 길이(어깨-엉덩이-무릎-발목)의 '가장 펴진 길이'가 다이빙 전후로 크게 변하면 키퍼가 카메라 쪽(깊이)으로 움직인 것
  //   (몸이 비틀리거나 굽혀도 한 번은 펴지므로 상위 90% 값으로 비교) → 가로 거리·속도를 믿기 어려움
  const segLen = l => Math.max(dist(l[11], l[23]) + dist(l[23], l[25]) + dist(l[25], l[27]), dist(l[12], l[24]) + dist(l[24], l[26]) + dist(l[26], l[28]));
  const p90 = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * .9)] : null; };
  const before = arr.filter(f => f.t >= t0 - .6 && f.t <= t0 + 1e-4), after = J && J.takeoff !== null ? arr.filter(f => f.t >= J.takeoff && f.t <= (J.land ?? J.takeoff + .4) + .3) : arr.filter(f => f.t > t0 + .2 && f.t <= t0 + 1);
  const lb = p90(before.map(f => segLen(f.lm))), la = p90(after.map(f => segLen(f.lm)));
  Q.depth = lb && la ? Math.abs(1 - la / lb) : 0;
  Q.depthG = Q.depth < .12 ? 'A' : Q.depth < .25 ? 'B' : 'C';
  Q.sig.push(['카메라 방향', '몸 크기 변화 ' + Math.round(Q.depth * 100) + '%', Q.depthG, Q.depthG === 'A' ? '' : '키퍼가 카메라 쪽/반대쪽으로 움직임 → 다이빙 방향과 직각에서 찍기']);
  // 6 AI 떨림: 실제 움직임은 빼고(앞뒤 프레임 직선에서 벗어난 만큼) 슈팅 전 원본 프레임의 엉덩이 위치 잡음만 잼
  const raw = [...frames.values()].filter(f => f.lm && f.t >= t0 - .5 && f.t <= t0 + 1e-4).sort((a, b) => a.t - b.t).map(f => mid(f.lm[23], f.lm[24]));
  if (raw.length >= 6) { let s2 = 0; for (let k = 1; k < raw.length - 1; k++) { const ex = (raw[k - 1].x + raw[k + 1].x) / 2, ey = (raw[k - 1].y + raw[k + 1].y) / 2; s2 += (raw[k].x - ex) ** 2 + (raw[k].y - ey) ** 2; }
    Q.jit = Math.sqrt(s2 / (raw.length - 2)) / ppm;
    Q.jitG = Q.jit < .008 ? 'A' : Q.jit < .02 ? 'B' : 'C';
    Q.sig.push(['AI 떨림 (슈팅 전)', (Q.jit * 100).toFixed(1) + ' cm', Q.jitG, Q.jitG === 'A' ? '' : '키퍼를 더 크게 (가까이·확대 드래그) · 밝은 곳']); }
  else Q.jitG = 'B';
  // 종합
  Q.timeG = worst(Q.fpsG, Q.visG);
  Q.spaceG = worst(Q.scaleG, Q.sizeG, Q.visG, Q.depthG, Q.jitG);
  Q.vertG = worst(Q.spaceG, 'B');               // 높이는 원근 영향이 커서 최고 B
  Q.angleG = worst(Q.sizeG, Q.visG, 'B');        // 2D 관절 각도는 최고 B
  const all = Q.sig.map(s => s[2]);
  Q.overall = all.includes('C') ? 'C' : all.filter(g => g === 'A').length >= all.length - 1 ? 'A' : 'B';
  return Q;
}
// 값마다 등급 매기기
function grades(R, J, Q) {
  const g = {}, why = {};
  if (!Q) return {g, why};
  const set = (k, grade, reason) => { g[k] = grade; if (grade === 'C') why[k] = reason; };
  const setOff = R.pre > .4;
  // 반응: 사람 손으로 슈팅 순간을 찍으므로 최고 B. 0.1초 미만은 예측 출발이거나 슈팅 표시가 늦은 것
  if (R.react !== null) set('react', R.react < .1 && !setOff ? 'C' : worst(Q.timeG, 'B'), R.react < .1 && !setOff ? '0.1초 미만 — 슈팅 순간 표시가 늦었거나 미리 출발' : 'fps 낮음');
  if (J) {
    const tG = worst(Q.timeG, J.manual ? 'A' : 'B');
    if (J.flight !== null) set('flight', J.flight < .06 ? 'C' : tG, '체공 0.06초 미만 — 뜬 게 아닐 수 있음');
    if (J.takeoff !== null && moveT !== null) set('push', tG, '');
    if (J.land !== null) set('total', tG, '');
    set('comDist', Q.spaceG, '카메라 방향·크기 때문에 거리 오차 큼');
    set('reach', Q.spaceG, '카메라 방향·크기 때문에 거리 오차 큼');
    if (J.vx !== undefined) { set('take', Q.spaceG, '거리 오차 큼'); set('angle', worst(Q.spaceG, 'B'), '거리 오차 큼'); }
    if (J.load) set('load', Q.angleG, '관절이 잘 안 보임');
    if (J.takeoff !== null) set('footH', J.footH < .06 ? 'C' : Q.vertG, J.footH < .06 ? '6cm 미만 — AI 잡음 수준' : '높이 오차 큼');
    set('comRise', J.comRise < .05 ? 'C' : Q.vertG, J.comRise < .05 ? '5cm 미만 — AI 잡음 수준' : '높이 오차 큼');
    set('handTop', Q.vertG, '높이 오차 큼');
  }
  if (R.peak !== null) set('peak', Q.spaceG, '거리 오차 큼 → 속도도 믿기 어려움');
  set('posture', Q.angleG, '키퍼가 작거나 관절이 안 보임');
  return {g, why};
}
const showC = () => $('showC').checked;
// 숨길 값이면 '숨김', 아니면 값 + 등급 표시
function putG(id, text, grade, reason) {
  const el = $(id);
  if (!grade || text === '—') { el.textContent = text; delete el.dataset.g; el.classList.remove('hid'); el.title = ''; return; }
  if (grade === 'C' && !showC()) { el.textContent = '숨김'; el.classList.add('hid'); el.title = reason || '정확도 낮음'; el.dataset.g = 'C'; return; }
  el.textContent = text; el.classList.remove('hid'); el.dataset.g = grade; el.title = grade === 'C' ? (reason || '') : '';
}
function setKpiG(id, v, u, grade) {
  const el = $(id);
  if (grade === 'C' && !showC() && v !== '—') { setKpi(id, '숨김', ''); el.dataset.g = 'C'; el.style.fontSize = '18px'; return; }
  setKpi(id, v, u); el.style.fontSize = ''; if (grade && v !== '—') el.dataset.g = grade; else delete el.dataset.g;
}
function showQuality(Q) {
  if (!Q) { $('qScore').textContent = '—'; return; }
  $('qScore').textContent = '종합 ' + Q.overall;
  $('qList').replaceChildren(...Q.sig.map(([lab, val, gr, tip]) => { const r = document.createElement('div'); r.className = 'row';
    const a = document.createElement('span'); a.textContent = lab; if (tip) { const t = document.createElement('span'); t.className = 'qtip'; t.textContent = tip; a.append(t); }
    const b = document.createElement('em'); b.textContent = val; b.dataset.g = gr; r.append(a, b); return r; }));
}
function show(R, J) {
  const Q = cache.Q, {g, why} = cache.G;
  const setOff = R.pre > .4;
  const canSave = shotT !== null && (moveT !== null || (J && J.takeoff !== null));
  $('bSave').disabled = !canSave; if (canSave && $('saveState').dataset.done !== '1') $('saveState').textContent = '저장 준비됨 · C 값은 빼고 저장';
  $('lReact').firstChild.textContent = setOff ? 'Accel' : 'Reaction';
  $('lReact').lastChild.textContent = setOff ? '가속 시작' : '반응';
  setKpiG('mReact', fx(R.react), 's', g.react); setKpiG('mPeak', fx(R.peak, 1), 'm/s', g.peak);
  setKpiG('mFlight', J && J.flight !== null ? fx(J.flight) : '—', 's', g.flight); setKpiG('mReach', J ? fx(J.reach) : '—', 'm', g.reach);
  putG('tReact', R.react !== null ? '+' + ms(R.react) + (R.first && !setOff ? ' · ' + R.first : '') : '—', g.react, why.react);
  putG('tPush', J && J.takeoff !== null && moveT !== null ? ms(J.takeoff - moveT) : '—', g.push);
  putG('tFlight', J && J.flight !== null ? ms(J.flight) + (J.manual ? ' (직접)' : '') + '  ' + J.takeoff.toFixed(2) + '→' + J.land.toFixed(2) : !J || shotT === null ? '—' : J.takeoff !== null ? '착지 못 찾음' : '뜨지 않음', J && J.flight !== null ? g.flight : null, why.flight);
  putG('tTotal', J && J.land !== null && shotT !== null ? ms(J.land - shotT) : '—', g.total);
  putG('tSet', shotT === null ? '—' : setOff ? '이동 중 ' + fx(R.pre, 1) + ' m/s' : '멈춤 (셋)', null);
  putG('kPeak', R.peak !== null ? fx(R.peak) + ' m/s' : '—', g.peak, why.peak);
  putG('kTake', J && J.vx !== undefined ? fx(J.vx, 1) + ' / ' + fx(J.vy, 1) + ' m/s' : '—', g.take, why.take);
  putG('kAngle', J && J.angle !== undefined ? fx(J.angle, 0) + '°' : '—', g.angle, why.angle);
  putG('kLoad', J && J.load ? fx(J.load, 0) + '°' : '—', g.load, why.load);
  putG('kDist', J ? fx(J.comDist) + ' m' : '—', g.comDist, why.comDist);
  putG('fFoot', J && J.takeoff !== null ? fx(J.footH) + ' m' : '—', g.footH, why.footH);
  putG('fCom', J ? (J.comRise > 0 ? '+' : '') + fx(J.comRise) + ' m' : '—', g.comRise, why.comRise);
  putG('fHand', J ? fx(J.handTop) + ' m' : '—', g.handTop, why.handTop);
  putG('fReach', J ? fx(J.reach) + ' m' : '—', g.reach, why.reach);
  showQuality(Q);
  const ok = k => g[k] && g[k] !== 'C';
  $('tip').textContent = !vid.src ? '영상을 찍거나 열어 주세요' : shotT === null ? '공이 떠나는 프레임에서 [슈팅 순간]을 누르세요'
    : moveT === null ? '[분석]을 누르면 슈팅 앞뒤를 천천히 훑어요'
    : setOff ? `슈팅 순간 몸 중심이 ${fx(R.pre, 1)} m/s 로 이동 중 — 공이 떠나기 전에 멈춰 서기(셋)`
    : ok('react') && R.react > .35 ? '반응이 늦어요 — 슈팅 순간 무게를 앞꿈치로'
    : ok('angle') && J && J.takeoff !== null && J.angle < -3 ? `옆으로 낮게 던진 다이빙 (도약 ${fx(J.angle, 0)}°) — 높은 공이면 디딤발로 더 위로 밀기`
    : ok('peak') && R.peak < 2 ? '반응은 됐지만 몸 중심 속도가 낮아요 — 밀어내는 발 확인'
    : Q && Q.overall === 'C' ? '촬영 조건 때문에 숨긴 값이 있어요 — 위 촬영 품질의 빨간 항목을 고쳐 다시 찍으면 더 많이 보여요'
    : '반응·이동 모두 좋아요 — 착지 뒤 다음 동작까지 확인';
}
function checks() {
  const f = shotT !== null ? nearest(shotT) : null; if (!f) return;
  if (cache.G.g.posture === 'C' && !showC()) { const r = document.createElement('div'); r.className = 'row'; const a = document.createElement('span'); a.textContent = '키퍼가 작거나 관절이 잘 안 보여 숨겼어요';
    const b = document.createElement('em'); b.className = 'hid'; b.dataset.g = 'C'; b.textContent = '숨김'; r.append(a, b); $('checks').replaceChildren(r); return; }
  const m = metrics(f.lm), k = (m.kneeL + m.kneeR) / 2;
  const items = [['무릎 굽힘 110–150°', k >= 110 && k <= 150, k.toFixed(0) + '°'], ['상체 앞 기울기 10–35°', m.torso >= 10 && m.torso <= 35, m.torso.toFixed(0) + '°'],
    ['발 너비 어깨의 1.0–1.6배', m.stance >= 1 && m.stance <= 1.6, m.stance.toFixed(2) + '배'], ['두 손이 허리 위·앞', m.handsUp === 2, m.handsUp + '/2']];
  $('checks').replaceChildren(...items.map(([n, ok, v]) => { const r = document.createElement('div'); r.className = 'row';
    const a = document.createElement('span'); a.textContent = n; const b = document.createElement('em'); b.className = ok ? 'ok' : 'no'; b.textContent = v + (ok ? ' 통과' : ' 확인'); r.append(a, b); return r; }));
}

// ---------- 단계 ----------
function phases() {
  const J = cache.J, ev = [];
  if (shotT !== null) ev.push(['SHOT', shotT]);
  if (moveT !== null) ev.push(['MOVE', moveT]);
  if (J && J.takeoff !== null) ev.push(['TAKEOFF', J.takeoff]);
  if (J && J.land !== null) ev.push(['LAND', J.land]);
  return ev.sort((a, b) => a[1] - b[1]);
}
function phaseAt(t) {
  const J = cache.J;
  if (shotT === null || t < shotT) return ['SET', '준비'];
  if (moveT === null || t < moveT) return ['REACT', '반응'];
  if (J && J.takeoff !== null && t < J.takeoff) return ['PUSH', '밀기'];
  if (J && J.takeoff !== null && (J.land === null || t < J.land)) return ['FLIGHT', '체공'];
  if (J && J.land !== null) return ['LAND', '착지'];
  return ['MOVE', '이동'];
}
function gRange() { return shotT !== null ? [Math.max(0, shotT - .6), shotT + 2.2] : [0, vid.duration || 1]; }

// ---------- 그리기: 영상 위 ----------
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30], [29, 31], [30, 32]];
function chip(c2, x, y, txt, bg, fg = '#090b0e', font = `600 11px ${MONO}`, align = 'left') {
  c2.font = font; const w = c2.measureText(txt).width + 12, X = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  c2.fillStyle = bg; c2.beginPath(); c2.roundRect(X, y - 10, w, 20, 4); c2.fill();
  c2.fillStyle = fg; c2.textAlign = 'left'; c2.textBaseline = 'middle'; c2.fillText(txt, X + 6, y + .5); return w;
}
function arrow(c2, a, b, col, w = 2, head = 8, both = false) {
  c2.strokeStyle = col; c2.fillStyle = col; c2.lineWidth = w; c2.beginPath(); c2.moveTo(a.x, a.y); c2.lineTo(b.x, b.y); c2.stroke();
  for (const [p, q] of both ? [[b, a], [a, b]] : [[b, a]]) { const an = Math.atan2(p.y - q.y, p.x - q.x);
    c2.beginPath(); c2.moveTo(p.x, p.y); c2.lineTo(p.x - head * Math.cos(an - .42), p.y - head * Math.sin(an - .42)); c2.lineTo(p.x - head * Math.cos(an + .42), p.y - head * Math.sin(an + .42)); c2.fill(); }
}
function render() {
  const fr = Math.round(vid.currentTime * fps);
  $('time').textContent = `F ${String(fr).padStart(4, '0')}  ·  ${vid.currentTime.toFixed(3)} s`;
  graph(); phaseBar();
  if (!vid.videoWidth) return;
  const r = ov.getBoundingClientRect(); ctx.clearRect(0, 0, r.width, r.height);
  const {s, ox, oy, v} = fit(), X = p => ({x: ox + p.x * s, y: oy + p.y * s});
  if (v) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, r.width, r.height); ctx.drawImage(vid, v.x, v.y, v.w, v.h, ox + v.x * s, oy + v.y * s, v.w * s, v.h * s); }
  // 은은한 측정 격자
  ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
  for (let gx0 = 0; gx0 < r.width; gx0 += 48) { ctx.beginPath(); ctx.moveTo(gx0, 0); ctx.lineTo(gx0, r.height); ctx.stroke(); }
  for (let gy0 = 0; gy0 < r.height; gy0 += 48) { ctx.beginPath(); ctx.moveTo(0, gy0); ctx.lineTo(r.width, gy0); ctx.stroke(); }
  if (drag) { const a = drag.a, b = drag.b; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash([5, 4]); ctx.strokeRect(ox + Math.min(a.x, b.x) * s, oy + Math.min(a.y, b.y) * s, Math.abs(b.x - a.x) * s, Math.abs(b.y - a.y) * s); ctx.setLineDash([]); }
  hud(r, s);
  // 콘 보정 표시
  const cone = (p, n) => { const q = X(p); ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.moveTo(q.x, q.y - 16); ctx.lineTo(q.x - 7, q.y); ctx.lineTo(q.x + 7, q.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(q.x, q.y, 9, 0, 7); ctx.stroke(); chip(ctx, q.x + 12, q.y - 14, 'C' + n, '#ffb020'); return q; };
  if (calib) { const a = cone(calib.a, 1), b = cone(calib.b, 2); ctx.strokeStyle = '#ffb020'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    chip(ctx, (a.x + b.x) / 2, (a.y + b.y) / 2 + 16, (+$('coneM').value).toFixed(2) + ' m 기준', '#ffb020', '#090b0e', `600 11px ${MONO}`, 'center'); }
  else if (coneA) cone(coneA, 1);
  if (coneMode) chip(ctx, r.width / 2, r.height - 22, coneMode === 1 ? '첫 번째 콘 아래쪽을 탭' : '두 번째 콘 아래쪽을 탭', '#ffb020', '#090b0e', `600 13px ${SANS}`, 'center');
  const f = nearest(vid.currentTime); if (!f) { live(null); return; }
  const i = cache.arr.indexOf(f), l = f.lm.map(X), sc = Math.max(.7, Math.min(1.4, dist(l[11], l[27]) / 160));
  drawJump(cache.J, f, X);
  // 몸 중심 궤적: 최근 1초 · 0.05초마다 점
  const tr = cache.arr.filter(q => q.t <= f.t && q.t > f.t - 1);
  ctx.strokeStyle = 'rgba(63,208,224,.75)'; ctx.lineWidth = 1.5; ctx.beginPath();
  tr.forEach((q, k) => { const h = X(mid(q.lm[23], q.lm[24])); k ? ctx.lineTo(h.x, h.y) : ctx.moveTo(h.x, h.y); }); ctx.stroke();
  let lastDot = -1; for (const q of tr) if (q.t - lastDot >= .05) { lastDot = q.t; const h = X(mid(q.lm[23], q.lm[24])); ctx.fillStyle = C.com; ctx.beginPath(); ctx.arc(h.x, h.y, 2.2, 0, 7); ctx.fill(); }
  // 뼈대 · 관절 링
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(182,227,90,.9)'; ctx.lineWidth = 2.6 * sc;
  for (const [a, b] of BONES) { ctx.beginPath(); ctx.moveTo(l[a].x, l[a].y); ctx.lineTo(l[b].x, l[b].y); ctx.stroke(); }
  for (const k of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) { ctx.fillStyle = '#090b0e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(l[k].x, l[k].y, 3.6 * sc, 0, 7); ctx.fill(); ctx.stroke(); }
  // 몸 축선
  const axis = [l[0], mid(l[11], l[12]), mid(l[23], l[24]), mid(l[27], l[28])];
  ctx.strokeStyle = 'rgba(255,176,32,.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); axis.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); ctx.setLineDash([]);
  // 각도: 카메라 쪽 다리·팔만
  const m = metrics(f.lm), vis = ids => ids.reduce((t, k) => t + f.lm[k].v, 0), L = vis([11, 13, 23, 25, 27]) >= vis([12, 14, 24, 26, 28]);
  const [sh, el, hp, kn, an] = L ? [11, 13, 23, 25, 27] : [12, 14, 24, 26, 28];
  arc(l[hp], l[kn], l[an], 22 * sc); arc(l[sh], l[hp], l[kn], 22 * sc); arc(l[sh], l[el], l[L ? 15 : 16], 16 * sc);
  // 관절이 잘 안 보이는 순간(인식률 50% 미만)의 각도는 그리지 않음
  const seen = ids => ids.every(k => f.lm[k].v >= .5) || showC();
  if (seen([hp, kn, an])) angTag(l[kn], 1, (L ? m.kneeL : m.kneeR)); if (seen([sh, hp, kn])) angTag(l[hp], 2, (L ? m.hipL : m.hipR));
  if (seen([sh, el, L ? 15 : 16])) angTag(l[el], 3, (L ? m.elbL : m.elbR)); if (seen([11, 12, 23, 24])) angTag(mid(l[11], l[12]), 4, m.torso);
  // 몸 중심(COM) 십자 + 속도 벡터
  const com = X(mid(f.lm[23], f.lm[24])), vv = cache.vel[i] || {x: 0, y: 0}, sp = Math.hypot(vv.x, vv.y);
  ctx.strokeStyle = C.com; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(com.x, com.y, 9, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(com.x - 14, com.y); ctx.lineTo(com.x + 14, com.y); ctx.moveTo(com.x, com.y - 14); ctx.lineTo(com.x, com.y + 14); ctx.stroke();
  if (cache.ppm && sp > .25) { const k = .18 * cache.ppm * s, tip = {x: com.x + vv.x * k, y: com.y - vv.y * k};
    arrow(ctx, com, tip, C.vec, 2.2, 9); chip(ctx, tip.x + 6, tip.y, sp.toFixed(1) + ' m/s', C.vec); }
  chip(ctx, com.x + 12, com.y + 16, 'COM', C.com);
  // 이벤트 표시
  for (const [n, t] of phases()) if (Math.abs(f.t - t) < .6 / fps + .004) {
    const lab = n === 'SHOT' ? 'SHOT  t = 0' : n + '  +' + Math.round((t - shotT) * 1000) + ' ms';
    chip(ctx, r.width / 2, 22, lab, n === 'SHOT' ? '#ffffff' : C.acc, '#090b0e', `600 13px ${MONO}`, 'center');
  }
  live(f, m, i);
}
function hud(r, s) {
  const [code, ko] = phaseAt(vid.currentTime), fr = Math.round(vid.currentTime * fps);
  ctx.fillStyle = 'rgba(9,11,14,.78)'; ctx.beginPath(); ctx.roundRect(8, 8, 196, 44, 6); ctx.fill();
  ctx.font = `500 11px ${MONO}`; ctx.fillStyle = C.sub; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`F ${String(fr).padStart(4, '0')}   ${fps} fps   ${(vid.playbackRate).toFixed(2)}x`, 16, 25);
  ctx.font = `600 13px ${MONO}`; ctx.fillStyle = C.txt;
  ctx.fillText((shotT !== null ? (vid.currentTime - shotT >= 0 ? '+' : '') + Math.round((vid.currentTime - shotT) * 1000) + ' ms' : vid.currentTime.toFixed(3) + ' s'), 16, 43);
  chip(ctx, r.width - 10, 22, code + ' · ' + ko, code === 'FLIGHT' ? C.acc : code === 'SET' ? '#c9d0d8' : C.com, '#090b0e', `600 12px ${MONO}`, 'right');
  // 1 m 눈금자
  if (cache.ppm) { const L = cache.ppm * s, x0 = 14, y0 = r.height - 16;
    ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + L, y0); ctx.stroke();
    for (let k = 0; k <= 10; k++) { const tx = x0 + L * k / 10, h = k % 5 ? 4 : 8; ctx.beginPath(); ctx.moveTo(tx, y0); ctx.lineTo(tx, y0 - h); ctx.stroke(); }
    ctx.font = `500 10.5px ${MONO}`; ctx.textAlign = 'left'; ctx.fillText('0', x0 - 3, y0 - 12); ctx.fillText('0.5', x0 + L / 2 - 8, y0 - 12); ctx.fillText('1 m', x0 + L - 6, y0 - 12); }
}
function arc(a, b, c, rad) { const a1 = Math.atan2(a.y - b.y, a.x - b.x), a2 = Math.atan2(c.y - b.y, c.x - b.x); let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  ctx.fillStyle = 'rgba(255,176,32,.18)'; ctx.strokeStyle = 'rgba(255,176,32,.9)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.arc(b.x, b.y, rad, a1, a1 + d, d < 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x, b.y, rad, a1, a1 + d, d < 0); ctx.stroke(); }
function angTag(p, n, deg) {
  ctx.strokeStyle = C.ang; ctx.lineWidth = 1.5; ctx.fillStyle = '#090b0e'; ctx.beginPath(); ctx.arc(p.x + 16, p.y, 8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.ang; ctx.font = `600 10px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, p.x + 16, p.y + .5);
  chip(ctx, p.x + 27, p.y, deg.toFixed(0) + '°', 'rgba(9,11,14,.85)', C.txt, `600 11.5px ${MONO}`);
}
function drawJump(J, f, X) {
  if (!J) return;
  const r = ov.getBoundingClientRect(), g0 = X({x: 0, y: J.groundY});
  if (J.takeoff !== null && f.t >= J.takeoff - .3) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(0, g0.y); ctx.lineTo(r.width, g0.y); ctx.stroke(); ctx.setLineDash([]);
    chip(ctx, r.width - 10, g0.y - 12, 'GROUND', 'rgba(255,255,255,.75)', '#090b0e', `600 10px ${MONO}`, 'right'); }
  const sf = X({x: J.pushFoot.x, y: J.groundY});
  if (J.takeoff !== null && f.t >= J.takeoff) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sf.x - 7, sf.y); ctx.lineTo(sf.x + 7, sf.y); ctx.moveTo(sf.x, sf.y - 7); ctx.lineTo(sf.x, sf.y + 7); ctx.stroke();
    if (J.footAt && f.t >= J.footAt.t && J.footH > .03) { const p = X({x: (J.footAt.lm[27].x + J.footAt.lm[28].x) / 2, y: footLow(J.footAt.lm)});
      arrow(ctx, {x: p.x, y: g0.y}, p, C.com, 1.8, 7, true); chip(ctx, p.x + 8, (p.y + g0.y) / 2, 'h ' + J.footH.toFixed(2) + ' m', C.com); }
  }
  if (J.reachAt && f.t >= J.reachAt.f.t) { const h = X({x: J.reachAt.f.lm[J.reachAt.i].x, y: J.groundY}), y = g0.y + 22;
    arrow(ctx, {x: sf.x, y}, {x: h.x, y}, C.ang, 1.8, 7, true); chip(ctx, (sf.x + h.x) / 2, y + 18, 'REACH ' + J.reach.toFixed(2) + ' m', C.ang, '#090b0e', `600 11px ${MONO}`, 'center'); }
}
function live(f, m, i) {
  const ids = ['vKnee', 'vHip', 'vElb', 'vTorso', 'vSpd'];
  if (!f) { for (const id of ids) $(id).textContent = '—'; $('liveT').textContent = ''; return; }
  const d = x => x.toFixed(0) + '°';
  $('liveT').textContent = 'F ' + String(Math.round(f.t * fps)).padStart(4, '0');
  const ok3 = ids => ids.every(k => f.lm[k].v >= .5) || showC(), dd = (v, ids) => ok3(ids) ? d(v) : '–';
  $('vKnee').textContent = dd(m.kneeL, [23, 25, 27]) + ' / ' + dd(m.kneeR, [24, 26, 28]); $('vHip').textContent = dd(m.hipL, [11, 23, 25]) + ' / ' + dd(m.hipR, [12, 24, 26]);
  $('vElb').textContent = dd(m.elbL, [11, 13, 15]) + ' / ' + dd(m.elbR, [12, 14, 16]); $('vTorso').textContent = dd(m.torso, [11, 12, 23, 24]);
  $('vSpd').textContent = i >= 0 && cache.ppm ? cache.spd[i].toFixed(2) + ' m/s · ' + cache.comH[i].toFixed(2) + ' m' : '—';
}

// ---------- 단계 막대 ----------
function phaseBar() {
  const r = ph.getBoundingClientRect(), W = r.width, H = r.height; px.clearRect(0, 0, W, H);
  const [T0, T1] = gRange(), pad = 8, x = t => pad + (t - T0) / (T1 - T0) * (W - 2 * pad);
  const J = cache.J, ev = phases();
  const segs = [['SET 준비', T0, shotT ?? T1, '#2a313c']];
  if (shotT !== null) segs.push(['REACT 반응', shotT, moveT ?? T1, '#1d4a52']);
  if (moveT !== null) segs.push(['PUSH 밀기', moveT, J && J.takeoff !== null ? J.takeoff : T1, '#2b5f6a']);
  if (J && J.takeoff !== null) segs.push(['FLIGHT 체공', J.takeoff, J.land ?? T1, '#7a3420']);
  if (J && J.land !== null) segs.push(['LAND 착지', J.land, T1, '#2a313c']);
  for (const [n, a, b, col] of segs) { if (b <= a) continue; const xa = x(Math.max(a, T0)), xb = x(Math.min(b, T1));
    px.fillStyle = col; px.fillRect(xa, 6, Math.max(1, xb - xa - 1), 20);
    px.font = `500 10px ${MONO}`; px.textBaseline = 'middle'; px.textAlign = 'left'; px.fillStyle = C.txt;
    const lab = n + (n.startsWith('SET') || n.startsWith('LAND') ? '' : '  ' + Math.round((b - a) * 1000) + ' ms');
    if (px.measureText(lab).width < xb - xa - 8) px.fillText(lab, xa + 5, 16.5); else if (px.measureText(n.split(' ')[0]).width < xb - xa - 6) px.fillText(n.split(' ')[0], xa + 3, 16.5); }
  px.font = `500 9.5px ${MONO}`; px.fillStyle = C.sub; px.textAlign = 'center';
  let lastR = -1e9;  // 이벤트 글자가 겹치면 오른쪽으로 비켜 씀
  for (const [n, t] of ev) { px.fillStyle = n === 'SHOT' ? '#fff' : C.acc; px.fillRect(x(t) - .5, 2, 1.5, 28);
    const w = px.measureText(n).width, cx = Math.max(x(t), lastR + w / 2 + 6); px.fillText(n, cx, 38); lastR = cx + w / 2; }
  px.fillStyle = '#fff'; px.beginPath(); px.moveTo(x(vid.currentTime) - 5, 0); px.lineTo(x(vid.currentTime) + 5, 0); px.lineTo(x(vid.currentTime), 6); px.fill();
}

// ---------- 3채널 그래프 ----------
function graph() {
  const r = g.getBoundingClientRect(), W = r.width, H = r.height, [T0, T1] = gRange();
  const L = 40, R = 40, T = 12, B = 22, x = t => L + (t - T0) / (T1 - T0) * (W - L - R);
  gx.clearRect(0, 0, W, H);
  gx.font = `500 9.5px ${MONO}`; gx.lineWidth = 1;
  // 시간 눈금 (슈팅 기준 ms)
  const step = T1 - T0 > 6 ? 1 : .1;
  for (let t = Math.ceil(T0 / step) * step; t <= T1 + 1e-6; t += step) {
    gx.strokeStyle = C.grid; gx.beginPath(); gx.moveTo(x(t), T); gx.lineTo(x(t), H - B); gx.stroke();
    const major = step === 1 || Math.round(t * 10) % 5 === 0;
    if (major) { gx.fillStyle = C.dim; gx.textAlign = 'center'; gx.fillText(shotT !== null ? ((t - shotT >= 0 ? '+' : '') + (t - shotT).toFixed(1)) : t.toFixed(0), x(t), H - 8); }
  }
  for (let k = 0; k <= 4; k++) { const y = T + (H - T - B) * k / 4; gx.strokeStyle = C.grid; gx.beginPath(); gx.moveTo(L, y); gx.lineTo(W - R, y); gx.stroke();
    gx.fillStyle = C.acc; gx.textAlign = 'right'; gx.fillText((6 - k * 1.5).toFixed(1), L - 6, y + 3);
    gx.fillStyle = C.ang; gx.textAlign = 'left'; gx.fillText(String(180 - k * 30), W - R + 6, y + 3); }
  gx.fillStyle = C.dim; gx.textAlign = 'left'; gx.fillText(shotT !== null ? 's (슈팅=0)' : 's', W - R + 4, H - 8);
  const {arr, spd, knee, comH} = cache;
  const Y = (v, lo, hi) => H - B - Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * (H - T - B);
  const line = (vals, lo, hi, col, dash) => { gx.strokeStyle = col; gx.lineWidth = 1.8; gx.setLineDash(dash || []); gx.beginPath(); let prev = null;
    arr.forEach((f, i) => { if (f.t < T0 || f.t > T1) { prev = null; return; } const X0 = x(f.t), Y0 = Y(vals[i], lo, hi);
      prev === null || f.t - prev > .2 ? gx.moveTo(X0, Y0) : gx.lineTo(X0, Y0); prev = f.t; }); gx.stroke(); gx.setLineDash([]); };
  line(knee, 60, 180, C.ang, [4, 3]); line(comH, 0, 1.5, C.com); line(spd, 0, 6, C.acc);
  // 체공 구간 음영 · 이벤트
  const J = cache.J;
  if (J && J.takeoff !== null) { gx.fillStyle = 'rgba(255,106,61,.08)'; gx.fillRect(x(J.takeoff), T, x(J.land ?? T1) - x(J.takeoff), H - T - B); }
  let lastR = -1e9;
  for (const [n, t] of phases()) { gx.strokeStyle = n === 'SHOT' ? '#fff' : C.acc; gx.setLineDash([3, 3]); gx.beginPath(); gx.moveTo(x(t), T); gx.lineTo(x(t), H - B); gx.stroke(); gx.setLineDash([]);
    const lx = Math.max(x(t) + 3, lastR + 6); gx.fillStyle = n === 'SHOT' ? '#fff' : C.acc; gx.textAlign = 'left'; gx.fillText(n, lx, T + 8); lastR = lx + gx.measureText(n).width; }
  gx.strokeStyle = '#fff'; gx.lineWidth = 1; gx.beginPath(); gx.moveTo(x(vid.currentTime), T); gx.lineTo(x(vid.currentTime), H - B); gx.stroke();
  gx.fillStyle = C.sub; gx.textAlign = 'left'; gx.fillText('m/s', 6, T + 2); gx.textAlign = 'right'; gx.fillText('°', W - 6, T + 2);
}

// ---------- 조작 ----------
const step = n => { vid.pause(); $('bPlay').textContent = '재생'; vid.currentTime = Math.max(0, Math.min(vid.duration, vid.currentTime + n / fps)); };
function togglePlay() { if (vid.paused) { vid.play(); $('bPlay').textContent = '멈춤'; } else { vid.pause(); $('bPlay').textContent = '재생'; analyse(); render(); } }
$('bPlay').onclick = togglePlay; $('bPrev').onclick = () => step(-1); $('bNext').onclick = () => step(1);
$('bRate').onclick = () => { rateI = (rateI + 1) % RATES.length; vid.playbackRate = RATES[rateI]; $('bRate').textContent = RATES[rateI] + 'x'; };
$('bShot').onclick = () => { shotT = vid.currentTime; detectNow(); status('슈팅 순간 ' + shotT.toFixed(3) + ' s'); if (typeof shotSeg === 'function') shotSeg(shotT); };
function sweep(from, to, rate = .25) {
  return new Promise(res => {
    vid.playbackRate = rate;
    const go = () => { vid.play(); $('bPlay').textContent = '멈춤'; };
    if (Math.abs(vid.currentTime - from) < 1e-3) go(); else { vid.addEventListener('seeked', go, {once: true}); vid.currentTime = from; }
    const stop = () => { if (vid.currentTime >= to || vid.ended) { vid.pause(); vid.removeEventListener('timeupdate', stop); vid.playbackRate = RATES[rateI]; $('bPlay').textContent = '재생'; res(); } };
    vid.addEventListener('timeupdate', stop);
  });
}
$('bAll').onclick = async () => {
  const from = shotT !== null ? Math.max(0, shotT - .5) : vid.currentTime, to = shotT !== null ? shotT + 2 : from + 3;
  analyzing = true; status('분석 중… (0.25배속으로 훑어요)');
  await sweep(from, to); analyzing = false; analyse(); render(); status('분석 끝 · 그래프·단계 막대를 눌러 장면을 넘겨 보세요');
};
$('height').oninput = () => { analyse(); render(); };
$('coneM').oninput = () => { analyse(); render(); };
$('showC').onchange = () => { analyse(); render(); };
$('bPick').onclick = () => {
  if (pickMode) { pickMode = false; $('bPick').classList.remove('on'); status('키퍼 다시 잡기 취소'); return; }
  vid.pause(); $('bPlay').textContent = '재생'; crop = null; zoomView = true; pickMode = true; $('bPick').classList.add('on'); render();
  status('화면에서 키퍼를 누르세요 · 멀어서 안 잡히면 키퍼 둘레를 끌어서 네모로');
};
$('bCone').onclick = () => {
  if (coneMode) { coneMode = 0; coneA = null; zoomView = true; status('콘 보정 취소'); render(); return; }
  if (calib) { calib = null; status('콘 보정을 지웠어요 · 다시 하려면 한 번 더 누르세요'); $('bCone').textContent = '콘 보정'; analyse(); render(); return; }
  zoomView = false;   // 콘이 다 보이게 잠시 전체 화면 (분석은 그대로)
  vid.pause(); coneMode = 1; coneA = null; status('첫 번째 콘 아래쪽(땅 닿은 곳)을 탭하세요 · 콘 간격 ' + (+$('coneM').value).toFixed(1) + ' m'); render();
};
$('bTake').onclick = () => { const t = vid.currentTime; takeOv = takeOv !== null && Math.abs(takeOv - t) < .01 ? null : t; status(takeOv === null ? '도약: 자동' : '도약 ' + t.toFixed(3) + ' s 로 고정'); analyse(); render(); };
$('bLand').onclick = () => { const t = vid.currentTime; landOv = landOv !== null && Math.abs(landOv - t) < .01 ? null : t; status(landOv === null ? '착지: 자동' : '착지 ' + t.toFixed(3) + ' s 로 고정'); analyse(); render(); };
const seekFrom = (cv, e) => { if (!vid.duration) return; const r = cv.getBoundingClientRect(), [T0, T1] = gRange(), L = cv === g ? 40 : 8, Rr = cv === g ? 40 : 8;
  vid.pause(); $('bPlay').textContent = '재생'; vid.currentTime = Math.max(0, Math.min(vid.duration, T0 + (e.clientX - r.left - L) / (r.width - L - Rr) * (T1 - T0))); };
g.onclick = e => seekFrom(g, e); ph.onclick = e => seekFrom(ph, e);

// ---------- 분석 영상 저장 ----------
const EX = {W: 1280, H: 720};
function compose(x) {
  const {W, H} = EX; x.fillStyle = '#090b0e'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.font = `600 15px ${MONO}`; x.fillStyle = C.txt; x.fillText('GK', 24, 34); x.fillStyle = C.acc; x.fillText('MOTION', 50, 34); x.fillStyle = C.txt; x.fillText('LAB', 112, 34);
  const nm = $('pname').value.trim();
  x.font = `500 13px ${SANS}`; x.fillStyle = C.sub; x.fillText((nm ? nm + ' · ' : '') + '2D 동작 분석 · ' + vid.playbackRate + 'x', 160, 33);
  // 영상 + 오버레이 (무대 비율 그대로)
  const sr = ov.getBoundingClientRect(), area = {x: 24, y: 48, w: 860, h: 484}, k = Math.min(area.w / sr.width, area.h / sr.height);
  const dw = sr.width * k, dh = sr.height * k, dx = area.x + (area.w - dw) / 2, dy = area.y + (area.h - dh) / 2;
  x.save(); x.beginPath(); x.roundRect(dx, dy, dw, dh, 8); x.clip(); x.fillStyle = '#000'; x.fillRect(dx, dy, dw, dh);
  if (!viewRect()) { const vw = vid.videoWidth, vh = vid.videoHeight, s2 = Math.min(dw / vw, dh / vh); x.drawImage(vid, dx + (dw - vw * s2) / 2, dy + (dh - vh * s2) / 2, vw * s2, vh * s2); }
  x.drawImage(ov, dx, dy, dw, dh); x.restore();
  x.drawImage(ph, 24, 538, 860, 44); x.drawImage(g, 24, 586, 860, 118);
  // 오른쪽 판
  const p0 = 900, pw = 356; x.fillStyle = C.panel; x.beginPath(); x.roundRect(p0, 48, pw, 656, 10); x.fill();
  const kv = (cx, cy, lab, id, unit, hl) => { x.fillStyle = '#151920'; x.fillRect(cx, cy, 177, 66);
    x.font = `500 10px ${MONO}`; x.fillStyle = C.sub; x.fillText(lab, cx + 12, cy + 18);
    const v = $(id).firstChild ? $(id).firstChild.textContent : $(id).textContent; x.font = `600 26px ${MONO}`; x.fillStyle = hl ? C.acc : C.txt; x.fillText(v, cx + 12, cy + 52);
    const w = x.measureText(v).width; x.font = `400 12px ${MONO}`; x.fillStyle = C.sub; x.fillText(unit, cx + 16 + w, cy + 52); };
  kv(p0 + 1, 49, 'REACTION 반응', 'mReact', 's', true); kv(p0 + 178, 49, 'PEAK COM 최고 속도', 'mPeak', 'm/s');
  kv(p0 + 1, 116, 'FLIGHT 체공', 'mFlight', 's', true); kv(p0 + 178, 116, 'REACH 손 도달', 'mReach', 'm');
  let y = 206;
  const sec = t => { x.font = `500 10.5px ${MONO}`; x.fillStyle = C.com; x.fillText(t, p0 + 14, y); y += 20; };
  const row = (lab, id) => { x.font = `400 13px ${SANS}`; x.fillStyle = '#c9d0d8'; x.fillText(lab, p0 + 14, y); x.font = `500 13px ${MONO}`; x.fillStyle = C.txt; x.textAlign = 'right';
    x.fillText($(id).textContent, p0 + pw - 14, y); x.textAlign = 'left'; x.strokeStyle = C.grid; x.beginPath(); x.moveTo(p0 + 12, y + 8); x.lineTo(p0 + pw - 12, y + 8); x.stroke(); y += 25; };
  sec('TEMPORAL · 시간'); row('슈팅 → 첫 움직임', 'tReact'); row('밀기', 'tPush'); row('체공', 'tFlight'); row('슈팅 → 착지', 'tTotal');
  y += 6; sec('KINEMATICS · 운동'); row('도약 속도 (가로/세로)', 'kTake'); row('도약 각도', 'kAngle'); row('밀기 전 깊은 무릎', 'kLoad'); row('몸 중심 이동', 'kDist');
  y += 6; sec('FLIGHT · 체공'); row('발이 뜬 높이', 'fFoot'); row('손 최고 높이', 'fHand');
  y += 6; sec('LIVE · ' + $('liveT').textContent); row('무릎 (왼/오)', 'vKnee'); row('몸 중심 속도 · 높이', 'vSpd');
  x.font = `400 10.5px ${SANS}`; x.fillStyle = C.dim; x.fillText('2D 추정값 · 선수 키 ' + $('height').value + ' cm 기준 환산', p0 + 14, 694);
}
$('bRec').onclick = async () => {
  if (!vid.src || shotT === null) { status('먼저 [슈팅 순간]과 [분석]을 해 주세요'); return; }
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  if (!type) { status('이 브라우저는 영상 저장을 지원하지 않아요'); return; }
  const cv = document.createElement('canvas'); cv.width = EX.W; cv.height = EX.H; const x = cv.getContext('2d');
  const rec = new MediaRecorder(cv.captureStream(30), {mimeType: type, videoBitsPerSecond: 6e6}), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data); const done = new Promise(r => rec.onstop = r);
  $('bRec').disabled = true; status('분석 영상 만드는 중… (0.25배속으로 재생하며 녹화)');
  const [T0, T1] = gRange(); vid.pause(); vid.currentTime = T0; await new Promise(r => vid.addEventListener('seeked', r, {once: true})); await new Promise(r => setTimeout(r, 200));
  let run = true; const loop = () => { if (!run) return; compose(x); requestAnimationFrame(loop); };
  rec.start(); loop(); await new Promise(r => setTimeout(r, 700));
  await sweep(T0, T1); await new Promise(r => setTimeout(r, 1500)); run = false; rec.stop(); await done;
  const ext = type.includes('mp4') ? 'mp4' : 'webm', blob = new Blob(chunks, {type}), nm = ($('pname').value.trim() || 'GK') + '_동작분석.' + ext;
  try {
    if (dl) { await dl.save({filename: nm, data: blob}); status('저장했어요: ' + nm); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nm; document.body.append(a); a.click(); a.remove(); status('내려받기: ' + nm); }
  } catch (e) { status(e && e.code === 'declined' ? '저장을 취소했어요' : '저장하지 못했어요: ' + (e && e.message || e)); }
  window.__lastExport = blob; $('bRec').disabled = false;
};

// =====================================================================
// 원하는 시간으로 · 상황 구간 (구간을 찍으면 그 구간만 AI가 훑고 값 + 정리)
// =====================================================================
const SIT = [['auto', 'AI가 고르기', '#e8ecf1'], ['세이빙', '세이빙', '#ff6a3d'], ['크로스 · 공중볼', '크로스 · 공중볼', '#3fd0e0'], ['1대1', '1대1', '#b49cff'], ['슈팅 순간', '슈팅 순간', '#ffd23f'],
  ['근거리 반응', '근거리 반응', '#ff9f43'], ['포지셔닝', '포지셔닝', '#6fdc8c'], ['빌드업 · 발', '빌드업 · 발', '#4ea1ff'], ['기타', '기타', '#9aa4b1']];
const sitC = k => (SIT.find(x => x[0] === k) || SIT[SIT.length - 1])[2];
let segs = [], segA = null, segSel = null, sitPick = 'auto', segBusy = false;
// 슈팅 순간을 누르면: 진행 중인 구간이 없고 이 순간을 품은 구간도 없으면 → 0.5초 앞 ~ 2초 뒤를 한 구간으로 바로 분석
function shotSeg(t) {
  if (segA !== null) { status('슈팅 순간 ' + tfm(t) + ' · 구간 끝 ] 을 누르면 반응 시간까지 같이 재요'); return; }
  const has = segs.find(x => t >= x.a && t <= x.b);
  if (has) { status('슈팅 순간을 넣었어요 · 이 구간을 다시 분석해요'); segSel = has.id; runSeg(has); return; }
  const sg = {id: 's' + Date.now().toString(36), a: Math.max(0, t - .5), b: Math.min(vid.duration || t + 2, t + 2), type: sitPick === 'auto' ? null : sitPick, auto: sitPick === 'auto', v: null, sum: ''};
  segs.push(sg); segs.sort((x, y) => x.a - y.a); segSel = sg.id; drawSegs(); seekUI(); runSeg(sg);
}
function resetSegs() { segs = []; segA = null; segSel = null; $('bSegB').disabled = true; $('bSegA').textContent = '[ 구간 시작'; drawSegs(); }
const tfm = t => { if (!isFinite(t)) return '—'; const m = Math.floor(t / 60), sec = t - m * 60; return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1); };
const tparse = v => { v = String(v || '').trim().replace(/[^\d:.]/g, ''); if (!v) return null; const p = v.split(':').map(Number); if (p.some(x => !isFinite(x))) return null; return p.length === 1 ? p[0] : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 3600 + p[1] * 60 + p[2]; };
$('cSit').insertAdjacentHTML('beforeend', SIT.map(([k, n, c]) => `<button data-sit="${k}" style="--c:${c}" class="${k === sitPick ? 'on' : ''}"><i></i>${n}</button>`).join(''));
$('cSit').addEventListener('click', e => { const b = e.target.closest('[data-sit]'); if (!b) return; sitPick = b.dataset.sit; for (const x of $('cSit').querySelectorAll('button')) x.classList.toggle('on', x === b);
  if (segSel) { const sg = segs.find(x => x.id === segSel); if (sg && sitPick !== 'auto') { sg.type = sitPick; sg.sum = segSummary(sg); drawSegs(); } } });
const seekR = $('seekR');
function seekUI() {
  const D0 = vid.duration || 0; $('seekBox').hidden = !vid.src;
  if (!D0) return; if (document.activeElement !== seekR || !seekR.matches(':active')) seekR.value = Math.round(vid.currentTime / D0 * 10000);
  $('seekT').textContent = tfm(vid.currentTime) + ' / ' + tfm(D0) + (segA !== null ? '  ·  구간 시작 ' + tfm(segA) : '');
  drawSegLayer();
}
function drawSegLayer() {
  const D0 = vid.duration || 0; if (!D0) return; const pc = t => (t / D0 * 100).toFixed(3) + '%';
  $('segLayer').innerHTML = segs.map(sg => `<i style="--c:${sitC(sg.type)};left:${pc(sg.a)};width:calc(${pc(sg.b - sg.a)} + 2px)" class="${sg.id === segSel ? 'on' : ''}"></i>`).join('')
    + (segA !== null ? `<i class="pend" style="left:${pc(Math.min(segA, vid.currentTime))};width:calc(${pc(Math.abs(vid.currentTime - segA))} + 2px)"></i>` : '');
}
seekR.addEventListener('input', () => { if (!vid.duration) return; vid.pause(); $('bPlay').textContent = '재생'; vid.currentTime = seekR.value / 10000 * vid.duration; seekUI(); });
vid.addEventListener('timeupdate', seekUI); vid.addEventListener('seeked', seekUI); vid.addEventListener('loadedmetadata', seekUI);
const goTime = () => { const t = tparse($('goT').value); if (t === null || !vid.duration) { status('시간을 1:23.5 처럼 적어 주세요'); return; } vid.pause(); $('bPlay').textContent = '재생'; vid.currentTime = Math.max(0, Math.min(vid.duration - .01, t)); status(tfm(t) + ' 로 옮겼어요 · 여기서 [ 구간 시작 을 누르거나 재생하세요'); };
$('bGo').onclick = goTime; $('goT').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goTime(); } });
$('bSegA').onclick = () => {
  if (!vid.src) return;
  if (segA !== null && Math.abs(segA - vid.currentTime) < .02) { segA = null; $('bSegB').disabled = true; $('bSegA').textContent = '[ 구간 시작'; status('구간 시작을 취소했어요'); seekUI(); return; }
  segA = vid.currentTime; $('bSegB').disabled = false; $('bSegA').textContent = '[ 다시 시작'; status('구간 시작 ' + tfm(segA) + ' · 상황이 끝나는 곳으로 옮기고(재생 · 끌기) [구간 끝 ] 을 누르세요'); seekUI();
};
$('bSegB').onclick = async () => {
  if (segA === null) return; let a = Math.min(segA, vid.currentTime), b = Math.max(segA, vid.currentTime);
  if (b - a < .3) { status('구간이 너무 짧아요 (0.3초 이상)'); return; }
  if (b - a > 20) { b = a + 20; status('구간은 20초까지만 — 앞 20초로 잘랐어요'); }
  segA = null; $('bSegB').disabled = true; $('bSegA').textContent = '[ 구간 시작';
  const sg = {id: 's' + Date.now().toString(36), a, b, type: sitPick === 'auto' ? null : sitPick, auto: sitPick === 'auto', v: null, sum: ''};
  segs.push(sg); segs.sort((x, y) => x.a - y.a); segSel = sg.id; drawSegs(); seekUI(); await runSeg(sg);
};
async function runSeg(sg) {
  if (segBusy) { status('다른 구간을 분석하는 중이에요 · 끝나면 다시 눌러 주세요'); return; }
  if (!pose) { status('AI 준비가 끝나면 [다시 분석]을 눌러 주세요'); sg.busy = false; drawSegs(); return; }
  segBusy = true; sg.busy = true; drawSegs();
  const len = sg.b - sg.a, rate = len <= 3 ? .25 : len <= 8 ? .5 : 1;
  status(`${tfm(sg.a)} ~ ${tfm(sg.b)} 구간을 AI가 훑는 중… (${rate}배속)`);
  analyzing = true; try { await sweep(Math.max(0, sg.a - .15), Math.min(vid.duration, sg.b + .05), rate); } finally { analyzing = false; }
  sg.v = segCalc(sg.a, sg.b); sg.busy = false; segBusy = false;
  if (!sg.v) { sg.sum = '키퍼를 찾지 못했어요 — 화면에서 키퍼를 <b>탭</b>(멀면 드래그)한 뒤 [다시 분석]'; status('키퍼를 못 찾았어요 · 키퍼를 탭하고 다시 분석'); }
  else { sg.guess = guessSit(sg.v); if (sg.auto || !sg.type) sg.type = sg.guess; sg.sum = segSummary(sg); status('구간 분석 끝 · 오른쪽 [상황 구간]에 값과 정리가 있어요'); }
  analyse(); render(); drawSegs(); seekUI();
}
// 구간 값: 몸 중심 · 손 · 발 · 무릎 (2D 추정 · 선수 키로 환산, 콘 보정하면 더 정확)
function segCalc(a, b) {
  const all = sorted(), arr = all.filter(f => f.t >= a - 1e-3 && f.t <= b + 1e-3);
  if (arr.length < 5) return null;
  const ppm = pxPerM(all), ppmB = bodyPpm(all) || ppm; if (!ppm) return null;
  const hip = f => mid(f.lm[23], f.lm[24]), H = (+$('height').value || 178) / 100;
  const fl = arr.map(f => footLow(f.lm)).sort((x, y) => x - y), ground = fl[Math.floor(fl.length * .9)];
  const sp = arr.map((f, i) => { const p = arr[Math.max(0, i - 2)], q = arr[Math.min(arr.length - 1, i + 2)]; return p === q ? 0 : dist(hip(p), hip(q)) / ppm / (q.t - p.t); });
  const v = {dur: b - a, n: arr.length, fps};
  v.peak = Math.max(...sp); v.avg = sp.reduce((x, y) => x + y, 0) / sp.length;
  const nb = Math.max(2, Math.min(arr.length >> 2, Math.round(.15 * fps))), base = arr.slice(0, nb).reduce((o, f) => { const h = hip(f); o.x += h.x / nb; o.y += h.y / nb; return o; }, {x: 0, y: 0});
  v.move = null; for (let i = nb; i < arr.length - 1; i++) if (dist(hip(arr[i]), base) / ppmB > .06 && dist(hip(arr[i + 1]), base) / ppmB > .06) { v.move = arr[i].t - a; break; }
  let lat = 0, latS = 0; for (const f of arr) { const d = (hip(f).x - base.x) / ppm; if (Math.abs(d) > Math.abs(lat)) lat = d; }
  v.lateral = Math.abs(lat); v.dir = lat > .15 ? '화면 오른쪽' : lat < -.15 ? '화면 왼쪽' : '제자리';
  v.rise = Math.max(0, ...arr.map(f => (base.y - hip(f).y) / ppm)); v.drop = Math.max(0, ...arr.map(f => (hip(f).y - base.y) / ppm));
  v.hipLow = Math.min(...arr.map(f => (ground - hip(f).y) / ppm));
  v.handTop = Math.max(...arr.flatMap(f => [15, 16, 19, 20].map(i => (ground - f.lm[i].y) / ppm)));
  v.reach = Math.max(...arr.flatMap(f => [15, 16, 19, 20].map(i => Math.abs(f.lm[i].x - base.x) / ppm)));
  const peakT = arr[sp.indexOf(v.peak)].t, kn = arr.filter(f => f.t <= peakT).map(f => { const m = metrics(f.lm); return (m.kneeL + m.kneeR) / 2; }).filter(k => k >= 45);
  v.kneeMin = kn.length ? Math.min(...kn) : null;
  // 뜬 시간: 두 발이 땅에서 8cm 넘게 떨어진 가장 긴 구간
  let best = 0, st0 = null; for (const f of arr) { const up = (ground - footLow(f.lm)) / ppm > .08; if (up && st0 === null) st0 = f.t; if (!up && st0 !== null) { best = Math.max(best, f.t - st0); st0 = null; } } if (st0 !== null) best = Math.max(best, arr[arr.length - 1].t - st0);
  v.flight = best >= 2 / fps ? best : 0;
  // 카메라 쪽으로 다가옴(몸이 커짐) = 앞으로 나감
  const segLen = l => Math.max(dist(l[11], l[23]) + dist(l[23], l[25]) + dist(l[25], l[27]), dist(l[12], l[24]) + dist(l[24], l[26]) + dist(l[26], l[28]));
  const p90 = xs => { const s2 = [...xs].sort((x, y) => x - y); return s2[Math.floor(s2.length * .9)]; };
  const k3 = Math.max(2, arr.length / 3 | 0), l0 = p90(arr.slice(0, k3).map(f => segLen(f.lm))), l1 = p90(arr.slice(-k3).map(f => segLen(f.lm)));
  v.grow = l0 ? l1 / l0 - 1 : 0;
  const m0 = metrics(arr[Math.min(arr.length - 1, nb >> 1)].lm); v.knee0 = (m0.kneeL + m0.kneeR) / 2; v.torso0 = m0.torso; v.stance0 = m0.stance; v.hands0 = m0.handsUp;
  v.shot = shotT !== null && shotT >= a && shotT <= b ? shotT - a : null;
  if (v.shot !== null) { v.react = null; const after = arr.filter(f => f.t > shotT), b0 = arr.filter(f => f.t <= shotT && f.t >= shotT - .25); if (b0.length) { const bb = b0.reduce((o, f) => { const h = hip(f); o.x += h.x / b0.length; o.y += h.y / b0.length; return o; }, {x: 0, y: 0}); for (let i = 0; i < after.length - 1; i++) if (dist(hip(after[i]), bb) / ppmB > .05 && dist(hip(after[i + 1]), bb) / ppmB > .05) { v.react = after[i].t - shotT; break; } } }
  v.H = H; v.q = calib ? 'cone' : 'height';
  return v;
}
function guessSit(v) {
  if (v.flight >= .15 && v.lateral >= .5) return '세이빙';
  if (v.hipLow < .45 && v.lateral >= .6) return '세이빙';
  if (v.handTop >= v.H * 1.15 && (v.rise >= .1 || v.flight >= .1)) return '크로스 · 공중볼';
  if (v.grow > .15 && v.peak > 2) return '1대1';
  if (v.shot !== null) return '슈팅 순간';
  if (v.peak < 1.2 && v.lateral < .4) return v.dur > 1.5 ? '포지셔닝' : '슈팅 순간';
  if (v.dur > 2 && v.lateral < 2.5) return '포지셔닝';
  return '근거리 반응';
}
const f2 = (x, d = 2) => x == null || !isFinite(x) ? '—' : x.toFixed(d);
const msf = x => x == null || !isFinite(x) ? '—' : Math.round(x * 1000) + 'ms';
// 지난 같은 상황 평균 (같은 선수)
function pastAvg(type, key) {
  const pid = $('lpick').value; const xs = (OPTS.reps() || []).filter(r => r.pid === pid && r.seg && r.type === type).map(r => r.seg.v && r.seg.v[key]).filter(x => typeof x === 'number' && isFinite(x));
  return xs.length ? {m: xs.reduce((a, b) => a + b, 0) / xs.length, n: xs.length} : null;
}
const cmpTxt = (type, key, cur, unit, d, lowGood) => { const p = pastAvg(type, key); if (!p || cur == null || !isFinite(cur)) return ''; const diff = cur - p.m, good = lowGood ? diff < 0 : diff > 0;
  if (Math.abs(diff) < (unit === 'ms' ? .02 : .05) * (unit === 'ms' ? 1 : Math.max(1, p.m))) return ` (지난 ${p.n}번 평균과 비슷)`;
  const t = unit === 'ms' ? Math.round(Math.abs(diff) * 1000) + 'ms' : Math.abs(diff).toFixed(d) + unit; return good ? ` <strong>지난 평균보다 ${t} ${lowGood ? '빠름' : '더'}</strong>` : ` <em>지난 평균보다 ${t} ${lowGood ? '느림' : '덜'}</em>`; };
// AI 정리 (규칙으로 · 무료) — 무엇이 일어났는지 → 좋은 점 → 고칠 점
function segSummary(sg) {
  const v = sg.v; if (!v) return sg.sum || '';
  const T = sg.type, out = [], good = [], fix = [];
  const setOk = v.knee0 >= 110 && v.knee0 <= 150 && v.torso0 >= 10 && v.torso0 <= 35;
  if (T === '세이빙') {
    out.push(`<b>${v.dir === '제자리' ? '' : v.dir + '으로 '}${f2(v.lateral, 1)}m 다이빙</b> · 체공 ${msf(v.flight)}${cmpTxt(T, 'flight', v.flight, 's', 2)} · 손 도달 ${f2(v.reach, 1)}m${cmpTxt(T, 'reach', v.reach, 'm', 2)}`);
    if (v.react != null) out.push(`슈팅 → 첫 움직임 ${msf(v.react)}${cmpTxt(T, 'react', v.react, 'ms', 0, true)}`); else if (v.move != null) out.push(`구간 시작 → 첫 움직임 ${msf(v.move)}`);
    if (v.flight >= .25) good.push('몸이 충분히 떠서 날아감'); else fix.push('체공이 짧아요 — 디딤발로 옆으로 더 길게 밀어내기');
    if (v.kneeMin == null) {} else if (v.kneeMin < 100) good.push('밀기 전 무릎을 깊게 접어 힘을 모음'); else fix.push('밀기 전 무릎 굽힘이 얕아요 (' + Math.round(v.kneeMin) + '°) — 낮게 앉았다 밀기');
    if (v.react != null && v.react > .35) fix.push('반응이 늦어요 — 슈팅 순간 앞꿈치에 무게');
  } else if (T === '크로스 · 공중볼') {
    out.push(`<b>손 최고 ${f2(v.handTop, 2)}m</b> (키의 ${Math.round(v.handTop / v.H * 100)}%)${cmpTxt(T, 'handTop', v.handTop, 'm', 2)} · 몸 중심 ${f2(v.rise, 2)}m 상승 · 체공 ${msf(v.flight)}`);
    out.push(`옆 이동 ${f2(v.lateral, 1)}m · 최고 속도 ${f2(v.peak, 1)}m/s`);
    if (v.handTop >= v.H * 1.25) good.push('가장 높은 지점에서 잡을 만큼 손이 올라감'); else fix.push('손이 낮아요 — 한 발 도약 · 반대 무릎을 끌어올려 더 높이');
    if (v.rise < .2) fix.push('점프가 낮아요 — 마지막 걸음을 짧게 · 위로 밀기'); else good.push('도약 높이 좋음');
    if (v.lateral > 1.5) good.push('공 쪽으로 적극적으로 나감');
  } else if (T === '1대1') {
    out.push(`<b>앞으로 나감 ${v.grow > .05 ? '(몸 크기 +' + Math.round(v.grow * 100) + '%)' : '거의 없음'}</b> · 최고 속도 ${f2(v.peak, 1)}m/s${cmpTxt(T, 'peak', v.peak, 'm/s', 1)}`);
    out.push(`가장 낮은 엉덩이 높이 ${f2(v.hipLow, 2)}m · 옆 이동 ${f2(v.lateral, 1)}m`);
    if (v.grow > .1) good.push('각을 좁히러 빠르게 전진'); else fix.push('전진이 적어요 — 공이 발에서 멀어질 때 거리 좁히기');
    if (v.hipLow < .55) good.push('마지막에 몸을 낮춰 넓게 막음 (블록)'); else fix.push('마지막 순간 자세가 높아요 — 낮추고 넓게 (K-블록 · 스프레드)');
  } else if (T === '슈팅 순간') {
    out.push(`<b>준비 자세</b> · 무릎 ${Math.round(v.knee0)}° · 상체 숙임 ${Math.round(v.torso0)}° · 발 너비 어깨의 ${f2(v.stance0, 1)}배 · 손 ${v.hands0}/2 앞`);
    if (v.react != null) out.push(`슈팅 → 첫 움직임 ${msf(v.react)}${cmpTxt(T, 'react', v.react, 'ms', 0, true)}`); else if (v.move != null) out.push(`첫 움직임 ${msf(v.move)} (슈팅 순간을 찍으면 반응 시간으로 바뀌어요)`);
    if (setOk) good.push('무릎 · 상체 준비 자세 좋음'); else fix.push('준비 자세 확인 — 무릎 110–150° · 상체 10–35° 앞으로');
    if (v.hands0 < 2) fix.push('두 손을 허리 위 · 앞으로');
    if (v.react != null && v.react > .35) fix.push('반응이 늦어요 — 슈팅 직전 작은 셋 스텝');
  } else if (T === '포지셔닝') {
    out.push(`<b>${f2(v.dur, 1)}초 동안 옆으로 ${f2(v.lateral, 1)}m 이동</b> · 평균 ${f2(v.avg, 1)}m/s · 최고 ${f2(v.peak, 1)}m/s`);
    out.push(`무릎 평균 굽힘 시작 ${Math.round(v.knee0)}° · 이동 중 가장 깊은 무릎 ${v.kneeMin == null ? '—' : Math.round(v.kneeMin)}°`);
    if (v.flight > .12) fix.push('이동 중 몸이 떠요 — 발을 끌듯 짧게 (사이드 스텝)'); else good.push('발이 땅에서 크게 안 떨어지고 이동');
    if (v.peak > 3.5) fix.push('이동이 급해요 — 미리 움직여 슈팅 때 멈춰 있기');
    if (setOk) good.push('이동 뒤 준비 자세 유지');
  } else if (T === '근거리 반응') {
    out.push(`<b>첫 움직임 ${msf(v.react != null ? v.react : v.move)}</b>${v.react != null ? cmpTxt(T, 'react', v.react, 'ms', 0, true) : ''} · 최고 속도 ${f2(v.peak, 1)}m/s · 손 도달 ${f2(v.reach, 1)}m`);
    if ((v.react ?? v.move ?? 1) < .25) good.push('빠른 반응'); else fix.push('반응이 늦어요 — 체중을 앞으로 · 손을 몸 앞에');
    if (v.reach < .8) fix.push('손이 몸에서 멀리 안 나가요 — 손을 먼저 뻗기');
  } else {
    out.push(`<b>${f2(v.dur, 1)}초</b> · 옆 이동 ${f2(v.lateral, 1)}m · 최고 속도 ${f2(v.peak, 1)}m/s · 손 최고 ${f2(v.handTop, 2)}m · 체공 ${msf(v.flight)}`);
  }
  const g = good.length ? `<br>좋은 점 · ${good.join(' · ')}` : '', fx2 = fix.length ? `<br>고칠 점 · ${fix.join(' · ')}` : '';
  return out.join('<br>') + g + fx2 + (sg.guess && sg.guess !== T && sg.auto === false ? `` : '');
}
function segVals(sg) {
  const v = sg.v; if (!v) return '';
  const T = sg.type, cell = (n, x, u) => `<div><small>${n}</small><b>${x}<u>${u}</u></b></div>`;
  const first = v.react != null ? cell('반응', msf(v.react).replace('ms', ''), 'ms') : cell('첫 움직임', msf(v.move).replace('ms', ''), 'ms');
  const L = T === '크로스 · 공중볼' ? [cell('손 최고', f2(v.handTop), 'm'), cell('몸 상승', f2(v.rise), 'm'), cell('체공', msf(v.flight).replace('ms', ''), 'ms'), cell('옆 이동', f2(v.lateral, 1), 'm'), cell('최고 속도', f2(v.peak, 1), 'm/s'), first]
    : T === '1대1' ? [cell('전진', (v.grow > 0 ? '+' : '') + Math.round(v.grow * 100), '%'), cell('최고 속도', f2(v.peak, 1), 'm/s'), cell('낮은 자세', f2(v.hipLow), 'm'), cell('옆 이동', f2(v.lateral, 1), 'm'), cell('손 도달', f2(v.reach, 1), 'm'), first]
    : T === '슈팅 순간' ? [first, cell('무릎', Math.round(v.knee0), '°'), cell('상체', Math.round(v.torso0), '°'), cell('발 너비', f2(v.stance0, 1), '배'), cell('손', v.hands0, '/2'), cell('최고 속도', f2(v.peak, 1), 'm/s')]
    : T === '포지셔닝' ? [cell('이동', f2(v.lateral, 1), 'm'), cell('평균 속도', f2(v.avg, 1), 'm/s'), cell('최고 속도', f2(v.peak, 1), 'm/s'), cell('시간', f2(v.dur, 1), 's'), cell('깊은 무릎', v.kneeMin == null ? '—' : Math.round(v.kneeMin), '°'), cell('체공', msf(v.flight).replace('ms', ''), 'ms')]
    : [first, cell('체공', msf(v.flight).replace('ms', ''), 'ms'), cell('옆 이동', f2(v.lateral, 1), 'm'), cell('손 도달', f2(v.reach, 1), 'm'), cell('최고 속도', f2(v.peak, 1), 'm/s'), cell('깊은 무릎', v.kneeMin == null ? '—' : Math.round(v.kneeMin), '°')];
  return `<div class="vals">${L.join('')}</div>`;
}
function drawSegs() {
  $('segCount').textContent = segs.length ? segs.length + '개 · 누르면 그 장면' : '구간을 찍으면 여기 쌓여요';
  const left = segs.filter(x => x.v && !x.saved).length; $('bSegSave').textContent = left ? `기록하기 · ${left}개` : segs.length ? '모두 기록했어요' : '기록하기';
  $('bSegSave').disabled = !segs.some(x => x.v && !x.saved);
  $('segList').innerHTML = segs.map((sg, i) => `<div class="segc ${sg.id === segSel ? 'on' : ''}" data-sg="${sg.id}" style="--c:${sitC(sg.type)}">
    <div class="sh"><b>${i + 1}. ${sg.type || '분석 중'}</b><span>${tfm(sg.a)} ~ ${tfm(sg.b)} · ${f2(sg.b - sg.a, 1)}s</span>${sg.saved ? '<span>· 기록됨</span>' : ''}
      <select data-sgt="${sg.id}" aria-label="상황 바꾸기">${SIT.slice(1).map(([k]) => `<option ${k === sg.type ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
    ${sg.guess ? `<span class="ai">AI 판단: ${sg.guess}${sg.type !== sg.guess ? ' · 코치가 ' + sg.type + '로 바꿈' : ''}</span>` : ''}
    ${sg.busy ? '<span class="busy">AI가 이 구간을 훑는 중…</span>' : segVals(sg)}
    ${sg.sum && !sg.busy ? `<p class="sum">${sg.sum}</p>` : ''}
    <div class="sa"><button data-sgp="${sg.id}">▶ 구간 보기</button><button data-sgr="${sg.id}">다시 분석</button><button class="x" data-sgx="${sg.id}">지우기</button></div></div>`).join('');
  drawSegLayer();
}
$('segList').addEventListener('click', async e => {
  const t = e.target; const get = k => segs.find(x => x.id === t.dataset[k]);
  if (t.dataset.sgp) { const sg = get('sgp'); segSel = sg.id; drawSegs(); await sweep(sg.a, sg.b, RATES[rateI] >= 1 ? 1 : .5); return; }
  if (t.dataset.sgr) { const sg = get('sgr'); segSel = sg.id; runSeg(sg); return; }
  if (t.dataset.sgx) { segs = segs.filter(x => x.id !== t.dataset.sgx); if (segSel === t.dataset.sgx) segSel = null; drawSegs(); return; }
  if (t.closest('select')) return;
  const c = t.closest('[data-sg]'); if (c) { const sg = segs.find(x => x.id === c.dataset.sg); segSel = sg.id; vid.pause(); $('bPlay').textContent = '재생'; vid.currentTime = sg.a; drawSegs(); }
});
$('segList').addEventListener('change', e => { const s0 = e.target.dataset.sgt; if (!s0) return; const sg = segs.find(x => x.id === s0); sg.type = e.target.value; sg.auto = false; sg.saved = false; sg.sum = segSummary(sg); drawSegs(); });
$('bSegSave').onclick = async () => {
  const todo = segs.filter(x => x.v && !x.saved); if (!todo.length) return;
  if (!$('lpick').value) { status('선수를 먼저 골라 주세요'); return; }
  for (const sg of todo) {
    const v = sg.v, plain = sg.sum.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');
    const rep = {pid: $('lpick').value, player: $('pname').value.trim() || '이름 없음', date: $('lDate').value || today(), place: $('lPlace').value.trim().slice(0, 60), type: sg.type, side: v.dir === '제자리' ? '가운데' : v.dir, note: ($('note').value.trim() + '').slice(0, 120),
      react: num(v.react), accel: null, setOff: false, preSpd: null, peak: num(v.peak), push: null, flight: v.flight ? num(v.flight) : null, total: null,
      vx: null, vy: null, angle: null, load: num(v.kneeMin), comDist: num(v.lateral), comRise: num(v.rise), footH: null, handTop: num(v.handTop), reach: num(v.reach),
      knee: num(v.knee0), torso: num(v.torso0), stance: num(v.stance0), heightCm: +$('height').value || null, fps, createdAt: Date.now(),
      seg: {a: num(sg.a), b: num(sg.b), auto: !!sg.auto, guess: sg.guess || null, sum: plain, v: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'number' ? num(x) : x]))},
      quality: {overall: cache.Q ? cache.Q.overall : null, fps, scale: calib ? 'cone' : 'height'}};
    if (shotT !== null && shotT >= sg.a && shotT <= sg.b && (moveT !== null || (cache.J && cache.J.takeoff !== null))) {
      const base = cleanRep(currentRep());
      for (const k of ['react', 'accel', 'setOff', 'preSpd', 'push', 'flight', 'total', 'vx', 'vy', 'angle', 'load', 'comDist', 'comRise', 'footH', 'handTop', 'reach', 'peak', 'knee', 'torso', 'stance']) if (base[k] != null) rep[k] = base[k];
      rep.grades = base.grades; if (base.quality) rep.quality = base.quality;
    }
    try { await Store.add(rep); sg.saved = true; } catch (e) { status('저장하지 못했어요: ' + (e && e.message || e)); break; }
  }
  $('note').value = ''; drawSegs(); status(todo.filter(x => x.saved).length + '개를 기록했어요 · 선수 화면 [측정]에 정리와 함께 붙어요');
};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || !vid.src) return; if (e.key === '[') $('bSegA').click(); else if (e.key === ']' && !$('bSegB').disabled) $('bSegB').click(); });

// 탭 = 키퍼 고르기 · 드래그 = 확대 영역 · 두 번 탭 = 확대 풀기
let drag = null, lastTap = 0;
const toVid = e => { const r = ov.getBoundingClientRect(), {s, ox, oy} = fit(); return {x: (e.clientX - r.left - ox) / s, y: (e.clientY - r.top - oy) / s}; };
ov.addEventListener('pointerdown', e => { if (!vid.videoWidth) return; ov.setPointerCapture?.(e.pointerId); drag = {a: toVid(e), b: toVid(e)}; });
ov.addEventListener('pointermove', e => { if (drag) { drag.b = toVid(e); render(); } });
ov.addEventListener('pointerup', () => {
  if (!drag) return; const {a, b} = drag; drag = null; const W = vid.videoWidth, H = vid.videoHeight, {s} = fit();
  if (coneMode) {  // 콘 보정: 첫 콘 → 두 번째 콘
    if (coneMode === 1) { coneA = {x: a.x, y: a.y}; coneMode = 2; status('두 번째 콘 아래쪽(땅 닿은 곳)을 탭하세요'); render(); return; }
    calib = {a: coneA, b: {x: a.x, y: a.y}}; coneMode = 0; zoomView = true; $('bCone').textContent = '콘 지우기';
    status('콘 보정 완료 · ' + (+$('coneM').value).toFixed(1) + ' m = ' + Math.round(dist(calib.a, calib.b)) + ' px · 간격이 다르면 위 [콘 간격]을 고치세요');
    analyse(); render(); return;
  }
  if (Math.hypot(b.x - a.x, b.y - a.y) * s < 14) {
    const now = Date.now();
    if (now - lastTap < 320) { crop = null; frames.clear(); status('확대 풀기'); }
    else if (pickMode || !crop) { autoFit({x: a.x, y: a.y}); }
    else { target = {x: a.x, y: a.y}; lastSeen = null; frames.clear(); status('키퍼 선택 · 공이 떠나는 프레임에서 [슈팅 순간]'); }
    lastTap = now;
  } else {
    const sz = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), Math.min(W, H) * .2), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    crop = {w: Math.min(sz, W), h: Math.min(sz, H)};
    crop.x = Math.max(0, Math.min(W - crop.w, cx - crop.w / 2)); crop.y = Math.max(0, Math.min(H - crop.h, cy - crop.h / 2));
    target = {x: cx, y: cy}; lastSeen = null; frames.clear(); pickMode = false; $('bPick').classList.remove('on'); status('이 네모 안의 키퍼를 따라가요 · 공이 떠나는 프레임에서 [슈팅 순간]');
  }
  detectNow();
});
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !vid.src) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); } else if (e.key === ',') step(-1); else if (e.key === '.') step(1); else if (e.key === 'k' || e.key === 'ㅏ') $('bShot').click(); });
// =====================================================================
// 기록 · 평균 (db 권한: 링크 안에 저장 → 새로고침·다른 기기에서도 남음 / 없으면 이 브라우저에만)
// =====================================================================
const today = () => new Date().toLocaleDateString('sv-SE');
for (const id of ['cType', 'cSide']) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  const on = b.classList.contains('on'); for (const x of $(id).querySelectorAll('button')) x.classList.remove('on'); if (!(id === 'cSide' && on)) b.classList.add('on'); });
const chipVal = id => $(id).querySelector('button.on')?.dataset.v || (id === 'cSide' ? '미정' : '기타');
const num = v => v === null || v === undefined || !isFinite(v) ? null : Math.round(v * 1000) / 1000;
function currentRep() {
  const R = cache.R || {}, J = cache.J, f = shotT !== null ? nearest(shotT) : null, m = f ? metrics(f.lm) : null;
  const setOff = R.pre > .4;
  return {
    pid: $('lpick').value || '', player: $('pname').value.trim() || '이름 없음', date: $('lDate').value || today(), place: $('lPlace').value.trim().slice(0, 60), type: chipVal('cType'), side: chipVal('cSide'), note: $('note').value.trim().slice(0, 120),
    react: setOff ? null : num(R.react), accel: setOff ? num(R.react) : null, setOff: !!setOff, preSpd: num(R.pre), peak: num(R.peak),
    push: J && J.takeoff !== null && moveT !== null ? num(J.takeoff - moveT) : null,
    flight: J ? num(J.flight) : null, total: J && J.land !== null && shotT !== null ? num(J.land - shotT) : null,
    vx: J ? num(J.vx) : null, vy: J ? num(J.vy) : null, angle: J ? num(J.angle) : null, load: J ? num(J.load) : null,
    comDist: J ? num(J.comDist) : null, comRise: J ? num(J.comRise) : null, footH: J && J.takeoff !== null ? num(J.footH) : null, handTop: J ? num(J.handTop) : null, reach: J ? num(J.reach) : null,
    knee: m ? num((m.kneeL + m.kneeR) / 2) : null, torso: m ? num(m.torso) : null, stance: m ? num(m.stance) : null,
    heightCm: +$('height').value || null, fps, createdAt: Date.now()
  };
}
// 저장할 때 C 등급 값은 빼고(null) 등급과 촬영 조건을 같이 남김 → 평균이 오차 큰 값에 끌려가지 않게
function cleanRep(rep) {
  const g = cache.G.g || {}, Q = cache.Q, map = {react: 'react', accel: 'react', push: 'push', flight: 'flight', total: 'total', peak: 'peak', vx: 'take', vy: 'take', angle: 'angle', load: 'load',
    comDist: 'comDist', footH: 'footH', comRise: 'comRise', handTop: 'handTop', reach: 'reach', knee: 'posture', torso: 'posture', stance: 'posture'};
  const out = {...rep, grades: {}};
  for (const [k, gk] of Object.entries(map)) { if (g[gk]) out.grades[k] = g[gk]; if (g[gk] === 'C') out[k] = null; }
  if (Q) out.quality = {overall: Q.overall, fps, scale: calib ? 'cone' : 'height', coneM: calib ? +$('coneM').value : null, depth: num(Q.depth), jitterM: Q.jit !== undefined ? num(Q.jit) : null};
  return out;
}
// 저장소: db 가 있으면 db, 없으면 이 브라우저 (localStorage)
// 저장소: 코치룸 (선수 기록으로 저장)
const Store = {
  rows: [], listeners: [],
  emit() { for (const f of this.listeners) f(this.rows); },
  async init() { this.rows = (OPTS.reps() || []).slice().sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0)); this.emit(); },
  async add(rep) { if (!rep.pid) throw { message: '선수를 먼저 골라 주세요' }; OPTS.onSave(rep); await this.init(); },
  async del(id) { OPTS.onDelete(id); await this.init(); },
};
$('bSave').onclick = async () => {
  const rep = cleanRep(currentRep()); $('bSave').disabled = true; $('saveState').textContent = '저장 중…';
  try { await Store.add(rep); $('saveState').textContent = '저장됨 · ' + rep.player + ' · ' + rep.date + (rep.place ? ' · ' + rep.place : '') + ' · ' + rep.type; $('saveState').dataset.done = '1'; $('note').value = '';
    if (!$('fPlayer').value || $('fPlayer').value === rep.player) SR.getElementById('stats').scrollIntoView({behavior: 'smooth', block: 'start'}); }
  catch (e) { $('saveState').textContent = e?.code === 'quota_exceeded' ? '저장 공간이 꽉 찼어요 · 오래된 기록을 지워 주세요' : '저장하지 못했어요 (' + (e?.code || e?.message || '오류') + ')'; $('bSave').disabled = false; }
};
// 새 영상 열면 저장 표시 초기화
for (const id of ['cam', 'lib']) $(id).addEventListener('change', () => { $('saveState').dataset.done = ''; $('saveState').textContent = '분석 뒤에 저장할 수 있어요'; });

// ---------- 통계 ----------
function st(list, key) { const v = list.map(r => r[key]).filter(x => typeof x === 'number' && isFinite(x)); if (!v.length) return null;
  const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); return {m, sd, n: v.length, min: Math.min(...v), max: Math.max(...v)}; }
function filtered() {
  const p = $('fPlayer').value, d = +$('fPeriod').value, t = $('fType').value, now = Date.now();
  return Store.rows.filter(r => (!p || r.player === p) && (!t || r.type === t) && (!d || (d === 1 ? r.date === today() : now - r.createdAt <= d * 864e5)));
}
function renderStats() {
  const players = [...new Set(Store.rows.map(r => r.player))].sort(), sel = $('fPlayer'), cur = sel.value;
  sel.replaceChildren(new Option('전체', ''), ...players.map(p => new Option(p, p))); sel.value = players.includes(cur) ? cur : '';
  const L = filtered(), has = L.length > 0;
  $('sNote').textContent = !Store.rows.length ? '아직 기록이 없어요. 영상을 분석한 뒤 오른쪽 [이 동작 기록하기]를 누르면 여기에 쌓여요.'
    : !has ? '이 조건에 맞는 기록이 없어요.' : L.length + '개 기록 기준';
  $('sCount').textContent = L.length + '개';
  // 요약
  const r = st(L, 'react'), fl = st(L, 'flight'), re = st(L, 'reach'), pk = st(L, 'peak'), setN = L.filter(x => x.setOff === false && (x.react !== null || x.preSpd !== null)).length, setAll = L.filter(x => x.preSpd !== null).length;
  const tile = (lab, s, unit, d = 2, hl) => { const dv = document.createElement('div'), sm = document.createElement('small'), b = document.createElement('b'), i = document.createElement('i');
    sm.textContent = lab; b.textContent = s ? s.m.toFixed(d) : '—'; if (hl) b.style.color = 'var(--acc)'; const u = document.createElement('u'); u.textContent = unit; b.append(u);
    i.textContent = s ? '± ' + s.sd.toFixed(d) + ' · 최고 ' + (lab.startsWith('REACTION') ? s.min : s.max).toFixed(d) + ' · n ' + s.n : ''; dv.append(sm, b, i); return dv; };
  const cnt = document.createElement('div'); cnt.innerHTML = '<small>REPS 횟수</small>'; const cb = document.createElement('b'); cb.textContent = L.length; const ci = document.createElement('i'); ci.textContent = [...new Set(L.map(x => x.date))].length + '일'; cnt.append(cb, ci);
  const setT = document.createElement('div'); setT.innerHTML = '<small>SET 셋 성공률</small>'; const sb = document.createElement('b'); sb.textContent = setAll ? Math.round(setN / setAll * 100) : '—'; const su = document.createElement('u'); su.textContent = '%'; sb.append(su); const si = document.createElement('i'); si.textContent = setAll ? setN + ' / ' + setAll : ''; setT.append(sb, si);
  $('sKpi').replaceChildren(cnt, tile('REACTION 평균 반응', r, 's', 2, true), setT, tile('FLIGHT 평균 체공', fl, 's'), tile('REACH 평균 손 도달', re, 'm'), tile('PEAK 평균 최고 속도', pk, 'm/s', 1));
  drawPhase(L); drawBands(L); drawTrend(L); sideTable(L); listTable(L);
}
function cvs(id) { const c = $(id), x = c.getContext('2d'); sizeCanvas(c, x); const r = c.getBoundingClientRect(); x.clearRect(0, 0, r.width, r.height); return {x, W: r.width, H: r.height}; }
function drawPhase(L) {
  const {x, W, H} = cvs('sPhase'), groups = [['전체', L], ['키퍼 왼쪽', L.filter(r => r.side === '왼쪽')], ['가운데', L.filter(r => r.side === '가운데')], ['키퍼 오른쪽', L.filter(r => r.side === '오른쪽')]].filter(g2 => g2[1].length);
  if (!groups.length) { x.fillStyle = C.dim; x.font = `13px ${SANS}`; x.fillText('기록이 쌓이면 반응 · 밀기 · 체공 평균이 여기에 나와요', 8, 24); return; }
  const segs = [['반응', 'react', '#1d6b78'], ['밀기', 'push', '#2b8f9e'], ['체공', 'flight', '#c2532f']];
  const tot = groups.map(([, g2]) => segs.reduce((s, [, k]) => s + (st(g2, k)?.m || 0), 0)), max = Math.max(.4, ...tot) * 1.1;
  const L0 = 84, rowH = Math.min(36, (H - 30) / groups.length), X = v => L0 + v / max * (W - L0 - 12);
  x.font = `500 10px ${MONO}`; x.fillStyle = C.dim; x.textAlign = 'center';
  for (let t = 0; t <= max + 1e-6; t += .2) { x.strokeStyle = C.grid; x.beginPath(); x.moveTo(X(t), 0); x.lineTo(X(t), H - 18); x.stroke(); x.fillText(Math.round(t * 1000), X(t), H - 4); }
  groups.forEach(([n, g2], i) => { const y = 6 + i * rowH; let acc0 = 0;
    x.fillStyle = C.txt; x.font = `500 12px ${SANS}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(n + ' (' + g2.length + ')', 0, y + rowH / 2 - 2);
    for (const [lab, k, col] of segs) { const s = st(g2, k); if (!s) continue; const a = X(acc0), b = X(acc0 + s.m); x.fillStyle = col; x.fillRect(a, y, Math.max(1, b - a - 1), rowH - 10);
      x.fillStyle = '#fff'; x.font = `500 10.5px ${MONO}`; const lb = lab + ' ' + Math.round(s.m * 1000); if (x.measureText(lb).width < b - a - 6) x.fillText(lb, a + 4, y + (rowH - 10) / 2); acc0 += s.m; } });
  x.textBaseline = 'alphabetic';
}
function drawBands(L) {
  const {x, W, H} = cvs('sBand'), v = L.map(r => r.react).filter(a => typeof a === 'number');
  const bands = [['< 0.20 s', 0, .2, C.ok], ['0.20–0.30', .2, .3, '#3fd0e0'], ['0.30–0.40', .3, .4, C.ang], ['≥ 0.40 s', .4, 9, C.acc]];
  const c = bands.map(([, a, b]) => v.filter(t => t >= a && t < b).length), max = Math.max(1, ...c) * 1.15, bw = (W - 20) / 4;
  if (!v.length) { x.fillStyle = C.dim; x.font = `13px ${SANS}`; x.fillText('셋 된 상태에서 잰 반응 시간이 쌓이면 분포가 나와요', 8, 24); return; }
  bands.forEach(([lab, , , col], i) => { const h = c[i] / max * (H - 56), X0 = 10 + i * bw;
    x.fillStyle = col; x.globalAlpha = .85; x.fillRect(X0 + 8, H - 30 - h, bw - 16, h); x.globalAlpha = 1;
    x.fillStyle = C.txt; x.font = `600 13px ${MONO}`; x.textAlign = 'center'; x.fillText(c[i] + '회 · ' + Math.round(c[i] / v.length * 100) + '%', X0 + bw / 2, H - 36 - h);
    x.fillStyle = C.sub; x.font = `500 10.5px ${MONO}`; x.fillText(lab, X0 + bw / 2, H - 12); });
}
function drawTrend(L) {
  const {x, W, H} = cvs('sTrend'), rows = [...L].sort((a, b) => a.createdAt - b.createdAt);
  if (rows.length < 2) { x.fillStyle = C.dim; x.font = `13px ${SANS}`; x.fillText('기록이 2개 넘게 쌓이면 회차별 변화가 나와요', 8, 24); return; }
  const Lp = 34, Rp = 34, T = 10, B = 22, X = i => Lp + i / (rows.length - 1) * (W - Lp - Rp);
  const Y = (v, hi) => H - B - Math.min(1, Math.max(0, v / hi)) * (H - T - B);
  for (let k = 0; k <= 4; k++) { const y = T + (H - T - B) * k / 4; x.strokeStyle = C.grid; x.beginPath(); x.moveTo(Lp, y); x.lineTo(W - Rp, y); x.stroke();
    x.font = `500 9.5px ${MONO}`; x.fillStyle = C.sub; x.textAlign = 'right'; x.fillText((0.6 - k * .15).toFixed(2), Lp - 5, y + 3); x.textAlign = 'left'; x.fillStyle = C.ang; x.fillText((3 - k * .75).toFixed(1), W - Rp + 5, y + 3); }
  const line = (key, hi, col, dash) => { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 1.8; x.setLineDash(dash || []); x.beginPath(); let started = false;
    rows.forEach((r, i) => { if (typeof r[key] !== 'number') return; const p = {x: X(i), y: Y(r[key], hi)}; started ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y); started = true; }); x.stroke(); x.setLineDash([]);
    rows.forEach((r, i) => { if (typeof r[key] === 'number') { x.beginPath(); x.arc(X(i), Y(r[key], hi), 2.5, 0, 7); x.fill(); } });
    const s = st(rows, key); if (s) { x.globalAlpha = .4; x.setLineDash([2, 4]); x.beginPath(); x.moveTo(Lp, Y(s.m, hi)); x.lineTo(W - Rp, Y(s.m, hi)); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; } };
  line('react', .6, C.acc); line('flight', .6, C.com); line('reach', 3, C.ang, [4, 3]);
  x.fillStyle = C.dim; x.font = `500 9.5px ${MONO}`; x.textAlign = 'center';
  rows.forEach((r, i) => { if (rows.length <= 16 || i % Math.ceil(rows.length / 16) === 0) x.fillText(i + 1, X(i), H - 6); });
}
function td(v, cls) { const c = document.createElement('td'); c.textContent = v; if (cls) c.className = cls; return c; }
function sideTable(L) {
  const rowsDef = [['반응', 'react', 's', 2], ['밀기', 'push', 's', 2], ['체공', 'flight', 's', 2], ['슈팅→착지', 'total', 's', 2], ['최고 속도', 'peak', 'm/s', 1], ['도약 각도', 'angle', '°', 0], ['몸 중심 이동', 'comDist', 'm', 2], ['손 도달', 'reach', 'm', 2], ['밀기 전 무릎', 'load', '°', 0]];
  const sides = [['키퍼 왼쪽', L.filter(r => r.side === '왼쪽')], ['가운데', L.filter(r => r.side === '가운데')], ['키퍼 오른쪽', L.filter(r => r.side === '오른쪽')], ['전체', L]];
  const head = document.createElement('tr'); head.append(td('항목'), ...sides.map(([n, g2]) => { const h = document.createElement('th'); h.textContent = n + ' (' + g2.length + ')'; return h; }));
  head.firstChild.replaceWith(Object.assign(document.createElement('th'), {textContent: '항목'}));
  const body = rowsDef.map(([lab, k, u, d]) => { const tr = document.createElement('tr'); tr.append(td(lab + ' ' + u, 't'));
    for (const [, g2] of sides) { const s = st(g2, k); tr.append(td(s ? s.m.toFixed(d) + ' ± ' + s.sd.toFixed(d) + (s.n !== g2.length ? ' (' + s.n + ')' : '') : '—')); }
    // 좌우 차이가 큰 항목 표시
    const a = st(sides[0][1], k), b = st(sides[2][1], k); if (a && b && a.n >= 3 && b.n >= 3 && Math.abs(a.m - b.m) > Math.max(a.sd, b.sd, k === 'angle' || k === 'load' ? 5 : .05)) tr.cells[0].textContent += '  · 좌우 차이';
    return tr; });
  $('sSide').replaceChildren(head, ...body);
}
function listTable(L) {
  const head = document.createElement('tr');
  for (const h of ['날짜', '선수', '종류', '방향', '반응 ms', '셋', '밀기 ms', '체공 ms', '손 도달 m', '최고 m/s', '도약 °', '어디서 · 메모', '']) head.append(Object.assign(document.createElement('th'), {textContent: h}));
  const ms0 = v => typeof v === 'number' ? Math.round(v * 1000) : '—', f2 = (v, d = 2) => typeof v === 'number' ? v.toFixed(d) : '—';
  const body = L.map(r => { const tr = document.createElement('tr');
    tr.append(td(r.date, 't'), td(r.player, 't'), td(r.type, 't'), td(r.side, 't'), td(r.setOff ? '(' + ms0(r.accel) + ')' : ms0(r.react)), td(r.setOff ? '안 됨' : r.preSpd !== null ? '됨' : '—'),
      td(ms0(r.push)), td(ms0(r.flight)), td(f2(r.reach)), td(f2(r.peak, 1)), td(f2(r.angle, 0)), td([r.place, r.note].filter(Boolean).join(' · '), 't'));
    const b = document.createElement('button'); b.textContent = '삭제'; const c = document.createElement('td'); c.append(b); tr.append(c);
    b.onclick = async () => { if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = '정말 삭제'; setTimeout(() => { b.classList.remove('arm'); b.textContent = '삭제'; }, 3000); return; }
      b.disabled = true; try { await Store.del(r.id); } catch { b.disabled = false; b.textContent = '실패'; } };
    return tr; });
  $('sList').replaceChildren(head, ...body);
}
for (const id of ['fPlayer', 'fPeriod', 'fType']) $(id).onchange = renderStats;
$('bCsv').onclick = async () => {
  const L = filtered(); if (!L.length) { $('sNote').textContent = '내보낼 기록이 없어요'; return; }
  const cols = ['date', 'place', 'player', 'type', 'side', 'react', 'setOff', 'accel', 'preSpd', 'push', 'flight', 'total', 'peak', 'vx', 'vy', 'angle', 'load', 'comDist', 'footH', 'handTop', 'reach', 'knee', 'torso', 'stance', 'heightCm', 'fps', 'note'];
  const esc = v => v === null || v === undefined ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
  const csv = '﻿' + cols.join(',') + '\n' + L.map(r => cols.map(c => esc(r[c])).join(',')).join('\n');
  const name = 'GK_기록_' + today() + '.csv';
  try { if (dl) await dl.save({filename: name, data: csv}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'})); a.download = name; a.click(); } $('sNote').textContent = 'CSV 저장: ' + name; }
  catch (e) { $('sNote').textContent = e?.code === 'declined' ? 'CSV 저장을 취소했어요' : 'CSV 저장 실패'; }
};
Store.listeners.push(renderStats);
addEventListener('resize', () => renderStats());
Store.init();

resize(); analyse();
function fillPlayers() {
  const ps = OPTS.players() || [], sel = $('lpick'), cur = sel.value;
  sel.innerHTML = ps.length ? ps.map(p => `<option value="${p.id}">${p.n.replace(/</g, '&lt;')}</option>`).join('') : '<option value="">선수를 먼저 추가</option>';
  if (ps.some(p => p.id === cur)) sel.value = cur;
  const p = ps.find(x => x.id === sel.value); $('pname').value = p ? p.n : ''; if (p && p.h) $('height').value = p.h;
}
$('lpick').onchange = () => { fillPlayers(); analyse(); render(); };
// 어디서 · 언제: 기본은 오늘 · 그 날 일정 이름을 자동으로 (고칠 수 있음)
function fillPlaces() {
  if (!$('lDate').value) $('lDate').value = today();
  const d = $('lDate').value, ps = OPTS.places ? OPTS.places(d) : [];
  $('lPlaces').innerHTML = ps.map(p => `<option value="${String(p).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">`).join('');
  const pl = $('lPlace'); if (!pl.value || pl.dataset.auto === '1') { const v = OPTS.placeFor ? OPTS.placeFor(d) : ''; pl.value = v; pl.dataset.auto = v ? '1' : ''; }
}
$('lDate').onchange = fillPlaces;
$('lPlace').oninput = () => { $('lPlace').dataset.auto = ''; };
function applyPreset() {
  const pr = OPTS.preset; if (!pr) return; OPTS.preset = null;
  if (pr.pid && [...$('lpick').options].some(o => o.value === pr.pid)) { $('lpick').value = pr.pid; fillPlayers(); }
  if (pr.date) { $('lDate').value = pr.date; $('lPlace').dataset.auto = '1'; }
}
fillPlayers(); applyPreset(); fillPlaces();
API.refresh = () => { fillPlayers(); applyPreset(); fillPlaces(); Store.init(); resize(); };
API.pause = () => { try { vid.pause(); } catch (e) {} };

  }
  window.KLLab = {
    mount(el, opts) {
      OPTS = opts;
      if (!host) { host = document.createElement('div'); SR = host.attachShadow({ mode: 'open' }); SR.innerHTML = `<style>${CSS}</style><div class="lab-root">${HTML}</div>`; }
      el.append(host);
      if (!started) { started = true; start().catch((e) => { const s = SR.getElementById('st'); if (s) s.textContent = '측정 도구 오류: ' + (e && e.message || e); }); }
      else if (API.refresh) API.refresh();
    },
    unmount() { if (API.pause) API.pause(); },
  };
})();
