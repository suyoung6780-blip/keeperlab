// KEEPER LAB 코치룸: 경기 영상(장면 기록 리포트)은 아직 안 옮김 — 선수 영상 편집기만
import { esc } from '../ui.js';
export const TARGETS = [['opp', '상대 팀'], ['us', '우리 팀'], ['both', '두 팀 다']];
export const computeReport = () => ({});
export const sampleMatch = () => ({});
export function matchStudio(el) { el.innerHTML = `<div class="empty">${esc('경기 영상 리포트는 싸카매니저 영상룸에서 써 주세요.')}</div>`; }

function ytIdOf(url) {
  const u = String(url || '').trim();
  const m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : /^[A-Za-z0-9_-]{11}$/.test(u) ? u : '';
}
export function linkOf(raw) {
  const u = String(raw || '').trim();
  if (!u) return null;
  const y = ytIdOf(u);
  if (y) return { kind: 'youtube', id: y };
  const v = u.match(/vimeo\.com\/(?:video\/|channels\/[^/]+\/)?(\d+)/i);
  if (v) return { kind: 'vimeo', id: v[1], url: u };
  const vo = u.match(/veo\.co\/matches\/([A-Za-z0-9_-]{6,200})/i);
  if (vo) return { kind: 'veo', slug: vo[1], url: u.split('?')[0] };
  if (/veo\.co|veo\.com/i.test(u)) return { kind: 'veo-bad' };
  if (/^https?:\/\/\S+\.(mp4|webm|mov|m4v)(\?\S*)?$/i.test(u)) return { kind: 'file', url: u };
  return null;
}
export const LINK_HELP = '유튜브 · Veo 경기 링크, 또는 mp4 같은 영상 파일 주소를 붙여 주세요.';
export const VEO_HELP = 'Veo는 경기 페이지 주소(app.veo.co/matches/…)를 붙여 주세요. 경기가 공개(링크 공유)로 되어 있어야 열려요.';
