// KEEPER LAB 코치룸 영상 분석 도구 시작 — 주소 #/analysis/<영상 분석 id>(/edit)
// 코치룸 영상 분석 화면 안에 바로 붙어서 열림 (?inline=1)
import { studio, studioEdit, localFiles } from './pages/analysis.js?v=20261225h';
import { state, hooks } from './store.js';
const host = () => { try { return window.parent !== window ? window.parent.KLStudioHost : null; } catch { return null; } };
const view = document.getElementById('view');
const back = document.getElementById('klBack');
if (/[?&]inline=1/.test(location.search)) { back.hidden = true; document.documentElement.classList.add('inline'); }
back.onclick = () => { const h = host(); if (h) h.close(); else history.back(); };
// 영상 파일을 고르면 코치룸 기록에도 (파일 이름 · 크기만 — 영상은 이 컴퓨터에만)
const setOrig = localFiles.set.bind(localFiles);
localFiles.set = (k, f) => { try { host()?.setFile?.(k, f); } catch { /* */ } return setOrig(k, f); };
async function route() {
  state.cleanup.forEach((f) => { try { f(); } catch { /* */ } }); state.cleanup = [];
  const m = location.hash.match(/^#\/analysis\/([\w-]+)(\/edit)?/);
  if (!m) { const h = host(); if (h) h.close(); return; }
  const id = m[1], h = host();
  const f = h && h.file && h.file(id); if (f && !localFiles.has(id)) setOrig(id, f);
  view.innerHTML = '';
  try { await (m[2] ? studioEdit : studio)(view, { id }); } catch (e) { console.error(e); view.innerHTML = `<div class="empty">분석 도구를 열지 못했어요: ${String(e && e.message || e)}</div>`; }
}
hooks.route = route;
addEventListener('hashchange', route);
route();
