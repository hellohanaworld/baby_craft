// 원격 여럿이 하기 통신 (Firebase Realtime Database)
// 👥 를 눌렀을 때만 game.js 가 이 파일을 불러온다. 혼자 할 때는 Firebase 에 접속하지 않는다.
//
// 아래 설정값은 브라우저에 공개되도록 만들어진 값이라 비밀이 아니다.
// 데이터 보호는 Firebase 콘솔의 보안 규칙(README 참고)과 무료 플랜 한도로 한다.
//
// rooms/{방 번호}/
//   host   방 정보 (시드). 서버(또는 방장)가 꺼지면 지워진다 (👥 방 만들기 방은 방 전체가 지워진다)
//   p/{id} 사람마다 자기 캐릭터 (각자 쓴다)
//   w      몬스터 (방장이 쓴다)
//   items  아이템 (방장이 쓴다)
//   t/{칸} 캐거나 놓아서 바뀐 맵 칸 (누구나 쓴다. 같은 칸을 동시에 바꾸면 한 사람만 된다)
//   town   🏚️ 마을 되살리기 (건물마다 넣은 재료 수. 누구나 쓴다)
//   pen/{동물 id}  🐾 채널 공동 우리 { t, c, at, in, b?, grown?, p?, bt?, m?, k?, sz? } (누구나 맡기고 데려간다. 아기 · 자람은 서버가 쓴다)
//   fam/{가족 id}  🐾 마을에 나온 동물 가족 { m: { 동물 id: { t, c, sz, r } } } (서버가 쓴다. 혼자 남은 동물을 길들이면 지운다)
//   world  이 채널의 세상 { gen, seed, w, s: 보스 진행 } (서버가 쓴다. 서버가 꺼져도 t 와 같이 남아서, 다시 켜면 이어서)
//   chars/{캐릭터 이름}  이 채널의 캐릭터 가방 (채널마다 따로: 새 채널은 Lv 1, 빈 가방부터)
// rooms/0000/  🖥️ 메인 서버
//   base   기본 맵 { gen, v, w, h, hash, data } (메인 서버만 쓴다. 채널 서버는 이걸 받아 세상을 띄운다)
//   want/{채널}  이 번호를 열어 달라는 부탁 (첫 화면에서 다른 번호를 넣은 기기가 쓴다. 메인 서버가 열고 지운다)
//   ch/{채널}  켜져 있는 채널 서버 { v, n: 사람 수, t } (채널 서버가 30초마다 쓴다. 꺼지면 지워진다)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getDatabase, ref, get, set, update, onValue, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, remove,
  runTransaction, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

const firebaseConfig = {
  apiKey: 'AIzaSyD8MOgA8c9fP8BK8pSI9n3OzqQ4-o3L60k',
  authDomain: 'baby-craft.firebaseapp.com',
  databaseURL: 'https://baby-craft-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'baby-craft',
  storageBucket: 'baby-craft.firebasestorage.app',
  messagingSenderId: '612100382650',
  appId: '1:612100382650:web:1353137dcc6e4a6a608783',
};

let db = null, app = null;

// 한 번 실패해도 다시 시도할 수 있게 (앱은 한 번만 만든다: 두 번 만들면 그 뒤로 계속 실패했다)
async function connect() {
  if (db) return;
  app = app || initializeApp(firebaseConfig);
  await signInAnonymously(getAuth(app));
  db = getDatabase(app);
}

// 📴 기기에서 연결/게임 오류: 서버 기록에서 볼 수 있게 rooms/{채널}/err/{접속 id} 에 남긴다
export async function reportErr(code, sid, info) {
  await connect();
  await set(path(code, `err/${sid}`), { ...info, t: serverTimestamp() });
}
export async function onErr(code, cb) {
  await connect();
  onChildAdded(path(code, 'err'), s => cb(s.key, s.val()));
  onChildChanged(path(code, 'err'), s => cb(s.key, s.val()));
}

const path = (code, key) => ref(db, `rooms/${code}/${key}`);

// 방 만들기: 빈 번호를 골라 방을 만든다 (want: 지난번 번호. 비어 있으면 그 번호로). 방장 창이 닫히면 방 전체를 지운다.
// key: 이 기기 표시. 새로고침 직후 옛 방이 아직 안 지워졌으면 (내 방이면) 지워질 때까지 잠깐 기다렸다가 같은 번호를 다시 쓴다
export async function host(seed, sid, want, key) {
  await connect();
  let code = null;
  if (/^[0-9]{4}$/.test(want || '')) {
    for (let i = 0; i < 6 && !code; i++) {
      const h = (await get(path(want, 'host'))).val();
      if (!h || i === 5) code = want; // 3초가 지나도 남아 있으면 (갑자기 꺼진 옛 연결) 그냥 다시 쓴다
      else if (h.key !== key) break; // 다른 사람 방
      else await new Promise(res => setTimeout(res, 500));
    }
  }
  for (let i = 0; !code && i < 10; i++) {
    const c = String(1000 + Math.floor(Math.random() * 9000));
    if (!(await get(path(c, 'host'))).exists() || i === 9) code = c;
  }
  const open = async () => {
    await set(path(code, 'host'), { seed, key, t: serverTimestamp() });
    onDisconnect(ref(db, `rooms/${code}`)).remove();
  };
  await open();
  return { ...room(code, seed, sid), reopen: open };
}

// 채널마다 캐릭터 이름별 가방: 없으면 null
export async function loadBag(code, name) {
  await connect();
  return (await get(path(code, `chars/${name}`))).val();
}

export async function saveBag(code, name, bag) {
  await connect();
  await set(path(code, `chars/${name}`), bag);
}

// 🖥️ 메인 서버
const MAIN = '0000';
// 📒 단어장 (이름마다, 채널과 상관없이 늘 남는다)
export async function loadBook(name) {
  await connect();
  return (await get(path(MAIN, `book/${name}`))).val();
}
export async function saveBook(name, book) {
  await connect();
  await set(path(MAIN, `book/${name}`), book);
}
export async function loadBase() {
  await connect();
  return (await get(path(MAIN, 'base'))).val();
}
export async function saveBase(base) {
  await connect();
  await set(path(MAIN, 'base'), base);
}
// 채널 서버 켜짐 알리기 (꺼지면 저절로 지워진다)
export async function channelBeat(code, info) {
  await connect();
  const r = path(MAIN, `ch/${code}`);
  onDisconnect(r).remove();
  await set(r, { ...info, t: serverTimestamp() });
}
// 🌱 1111 말고 다른 번호: 메인 서버에게 열어 달라고 적는다. 자리가 없다는 답이 와 있으면 true
export async function wantChannel(code) {
  await connect();
  const r = path(MAIN, `want/${code}`), old = (await get(r)).val();
  await set(r, { t: serverTimestamp() });
  return !!(old && old.full);
}
// 메인 서버: 부탁이 오면 fn(번호). 자리가 없으면 (true) 답을 적고, 아니면 지운다
export async function onWant(fn) {
  await connect();
  const each = async s => {
    if ((s.val() || {}).full) return;
    try { if (await fn(s.key)) await set(s.ref, { full: true }); else await remove(s.ref); } catch (err) { console.warn('[Main] 부탁', s.key, err); }
  };
  onChildAdded(path(MAIN, 'want'), each);
  onChildChanged(path(MAIN, 'want'), each);
}
// 채널 서버 닫기 (세상 · 캐릭터는 남긴다)
export async function closeChannel(code) {
  await connect();
  await Promise.all([...['host', 'w', 'items'].map(k => remove(path(code, k))), remove(path(MAIN, `ch/${code}`))]);
}
export async function onChannels(cb) {
  await connect();
  onValue(path(MAIN, 'ch'), s => cb(s.val() || {}));
}
// 새 기본 맵으로 바뀐 채널: 바뀐 칸 / 마을 / 캐릭터를 처음부터
export async function resetWorld(code) {
  await connect();
  await Promise.all(['t', 'town', 'chars', 'world', 'pen', 'fam'].map(k => remove(path(code, k))));
}

// 방이 열려 있는지 (열려 있으면 { seed, key, t }, 없으면 null)
export async function peek(code) {
  await connect();
  return (await get(path(code, 'host'))).val();
}

// 서버: 채널 주인 자리를 (누가 있든) 차지한다. srv: 서버 표시 (key 와 같다. 예전 버전 기기가 자리를 베껴 가면 key 만 달라진다). 서버가 꺼지면 방 정보 / 몬스터 / 아이템만 지우고 세상(world, t)은 남긴다
// v: 서버의 게임 버전 (더 옛 버전 기기는 새로고침한다)
export async function serve(code, seed, sid, key, v, bh) {
  await connect();
  const open = async () => {
    await set(path(code, 'host'), { seed, key, srv: key, v, bh: bh || 0, t: serverTimestamp() });
    for (const k of ['host', 'w', 'items']) onDisconnect(path(code, k)).remove();
  };
  await open();
  // 다른 서버가 이 채널을 맡았다: 내가 꺼질 때 그 서버의 자리를 지우지 않게
  const release = () => Promise.all(['host', 'w', 'items'].map(k => onDisconnect(path(code, k)).cancel()));
  return { ...room(code, seed, sid), reopen: open, release };
}

// 방에 남아 있는 세상: { world: { seed, w, s }, tiles: { 칸: 값 } } (없으면 world 가 null)
export async function loadWorld(code) {
  await connect();
  const [w, t] = await Promise.all([get(path(code, 'world')), get(path(code, 't'))]);
  return { world: w.val(), tiles: t.val() || {} };
}

// 방 번호로 들어가기
export async function join(code, sid) {
  await connect();
  const snap = await get(path(code, 'host'));
  if (!snap.exists()) throw new Error('no-room');
  return { ...room(code, snap.val().seed, sid), bh: snap.val().bh || 0 };
}

function room(code, seed, sid) {
  const me = path(code, `p/${sid}`);
  onDisconnect(me).remove();
  let wasOff = false;
  return {
    code,
    seed,
    // 📶 Firebase 연결이 끊겼다/다시 붙었다 (와이파이 등). 다시 붙으면 '창 닫히면 지우기'를 다시 건다 (한 번 끊기면 풀린다)
    onConnected: cb => onValue(ref(db, '.info/connected'), s => {
      const on = !!s.val();
      if (on && wasOff) onDisconnect(me).remove();
      if (!on) wasOff = true;
      cb(on);
    }),
    sendMe: d => set(me, d),
    // 소식이 끊긴 사람 지우기 (방장이 한다. 창이 갑자기 닫혀 남은 캐릭터)
    removePlayer: sid => remove(path(code, `p/${sid}`)),
    onPlayers: cb => onValue(path(code, 'p'), s => cb(s.val() || {})),
    sendWorld: w => set(path(code, 'w'), w),
    onWorld: cb => onValue(path(code, 'w'), s => cb(s.val())),
    sendItems: list => set(path(code, 'items'), list),
    onItems: cb => onValue(path(code, 'items'), s => cb(s.val())),
    putTiles: edits => set(path(code, 't'), edits),
    // 지워진 칸만 다시 적기 (다른 칸은 그대로)
    restoreTiles: edits => update(path(code, 't'), edits),
    saveWorld: world => set(path(code, 'world'), world),
    // 🏚️ 마을 되살리기: 넣은 재료 수 { 건물: { 재료: 수 } } (누구나 넣는다. 방장/서버가 꺼져도 남는다)
    onTown: cb => onValue(path(code, 'town'), s => cb(s.val() || {})),
    setTown: v => update(path(code, 'town'), v),
    // n 개 넣기 (max 를 넘지 않게). { add: 실제로 넣은 수, total: 넣은 뒤 모두 }
    async addTown(id, item, n, max) {
      let add = 0;
      const res = await runTransaction(path(code, `town/${id}/${item}`), cur => {
        cur = cur || 0;
        add = Math.max(0, Math.min(n, max - cur));
        return add ? cur + add : undefined;
      });
      return { add: res.committed ? add : 0, total: res.snapshot.val() || 0 };
    },
    setTown: (id, item, v) => set(path(code, `town/${id}/${item}`), v),
    // 🐠 하나 줄이기 (0 아래로는 안 간다)
    subTown: (id, item) => runTransaction(path(code, `town/${id}/${item}`), cur => (cur === null ? null : cur > 0 ? cur - 1 : undefined)),
    // 🐾 채널 공동 우리: 바뀔 때마다 전체 { id: 동물 }
    onPen: cb => onValue(path(code, 'pen'), s => cb(s.val() || {})),
    penPut: (id, v) => set(path(code, `pen/${id}`), v),
    // 여러 칸 한 번에 { 'id/at': 값, 새id: 동물 }
    penSet: v => update(path(code, 'pen'), v),
    // 데려가기: 한 사람만 데려간다. 데려간 동물 (이미 누가 데려갔으면 null)
    async penTake(id) {
      let got = null;
      const res = await runTransaction(path(code, `pen/${id}`), cur => { got = cur; return null; });
      return res.committed ? got : null;
    },
    // 한 마리 바꾸기 (재료 받기: 두 사람이 같이 눌러도 한 번만). fn(cur) → 바꾼 값 / undefined (그만)
    penTx: (id, fn) => runTransaction(path(code, `pen/${id}`), fn),
    // 🐾 마을 동물 가족
    onFam: cb => onValue(path(code, 'fam'), s => cb(s.val() || {})),
    famSet: v => update(path(code, 'fam'), v),
    // 방 정보가 바뀔 때마다 (방장이 나가면 null, 같은 번호로 다시 열면 다시 온다)
    onRoom: cb => onValue(path(code, 'host'), s => cb(s.val())),
    // 맵 칸: 처음 붙을 때 지금까지 바뀐 칸이 모두 오고, 그 뒤로는 바뀔 때마다 온다. 칸이 지워지면 null
    // (예전 버전 방장 창이 방을 지우거나 자기 맵으로 덮어쓸 때)
    onTiles: cb => {
      const each = s => cb(Number(s.key), s.val());
      onChildAdded(path(code, 't'), each);
      onChildChanged(path(code, 't'), each);
      onChildRemoved(path(code, 't'), s => cb(Number(s.key), null));
    },
    // 칸이 아직 expect 일 때만 next 로 바꾼다 (base: 한 번도 안 바뀐 칸의 원래 값). 됐으면 true
    async editTile(i, base, expect, next) {
      const res = await runTransaction(path(code, `t/${i}`), cur => ((cur ?? base) === expect ? next : undefined));
      return res.committed;
    },
  };
}
