// KEEPER LAB 코치룸용 상태 — 로그인한 코치 한 명 (코치룸에서 받음)
const hostMe = () => { try { return (window.parent && window.parent.KLStudioHost && window.parent.KLStudioHost.me()) || null; } catch { return null; } };
const m = hostMe() || { uid: 'coach', name: '코치' };
export const state = { user: { uid: m.uid, email: '' }, profile: { name: m.name, role: 'coach', teamId: 'kl' }, team: { id: 'kl', name: 'KEEPER LAB', ownerUid: m.uid }, member: { role: 'coach', approved: true }, features: {}, cleanup: [] };
export const isCoach = () => true;
export const hasFeature = (k) => k === 'proto3';
export const hooks = { route: () => {} };
export const go = (path) => { if (location.hash === '#' + path) hooks.route(); else location.hash = '#' + path; };
export const numberAt = (m) => m?.number ?? '';
export const coachName = () => m.name || 'COACH';
