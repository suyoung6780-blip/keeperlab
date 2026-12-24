// KEEPER LAB 코치룸용 연결 — 싸카매니저 편집기가 쓰던 Firestore 대신, 코치룸 기록(부모 창)에 저장
// 길(path) 그대로 받아서 부모 창의 KLStudioHost 로 넘김 · 서버에 영상을 올리지 않음
const host = () => { try { return window.parent && window.parent !== window && window.parent.KLStudioHost; } catch { return null; } };
const H = () => host() || { get: () => null, list: () => [], add: () => ({ id: Math.random().toString(36).slice(2, 9) }), update: () => {}, del: () => {} };
const clean = (o) => JSON.parse(JSON.stringify(o, (k, v) => (v && v.__ts ? Date.now() : v)));
export const db = {}, storage = {}, auth = { currentUser: null };
export const collection = (_db, ...p) => ({ path: p.join('/') });
export const doc = (c, id) => ({ path: `${c.path}/${id}`, id });
export const query = (c) => c;
export const where = () => null, orderBy = () => null, limit = () => null;
export const serverTimestamp = () => ({ __ts: 1 });
const snap = (id, d) => ({ id, exists: () => !!d, data: () => (d ? JSON.parse(JSON.stringify(d)) : undefined) });
export async function getDoc(ref) { return snap(ref.id, await H().get(ref.path)); }
export async function getDocs(q) { const rows = (await H().list(q.path)) || []; const docs = rows.map((r) => snap(r.id, r)); return { docs, size: docs.length, empty: !docs.length, forEach: (f) => docs.forEach(f) }; }
export async function addDoc(c, data) { const r = await H().add(c.path, clean(data)); return { id: r.id, path: `${c.path}/${r.id}` }; }
export async function updateDoc(ref, data) { await H().update(ref.path, clean(data)); }
export async function deleteDoc(ref) { await H().del(ref.path); }
export const storageRef = () => { throw new Error('파일 저장소는 쓰지 않아요'); };
export const uploadBytesResumable = storageRef, getDownloadURL = storageRef;
