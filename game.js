'use strict';
/*
 * Baby Craft — 6살 아이를 위한 탐험·제작 게임 + 한글/영어 읽기 카드
 *
 * 1단계: 맵, 이동(키보드/조이스틱), 아이템 줍기, 인벤토리, 집,
 *        단어 카드 읽기(음성 인식 판정 + 따라 읽기 + 탭 모드 폴백)
 *
 * 학습 기록은 이 기기의 localStorage 에만 저장한다. 외부로 보내지 않는다.
 */

// ============================================================
// CONFIG — 조절하고 싶은 값은 여기 모아둔다
// ============================================================
const CONFIG = {
  // 맵
  TILE: 32,               // 맵 그림의 타일 크기(px). 화면 배율은 VIEW_TILES 로 정해진다
  STAGE_W: 120,           // 한 탄(스테이지)의 넓이 (칸)
  MAP_W: 240,             // 옆으로 이어 붙인 탄 수 × STAGE_W (1탄 + 2탄)
  STAGE_H: 132,           // 위 줄 (🏘️ 마을 + 🌼🌲🏞️🍄 사냥터 4개) 의 높이 (칸)
  MAP_H: 318,             // STAGE_H + 미로 가운데 줄(60) + 미로 아래 줄(90) + 🏝️ 섬마을 줄(36)
  ISLE_Y: 282,            // 🏝️ 섬마을 줄 시작 (맨 아래에 붙여서 위쪽 칸 번호는 그대로)
  MAZE_Y: 192,            // 🧭 절벽(오른쪽)/🌴 정글(왼쪽) 줄 아래 = 🏔️ 골짜기(왼쪽)/🌊 바다(오른쪽) 줄 시작
  VIEW_TILES: 9,          // 화면 짧은 변에 보이는 타일 수
  PLAYER_SPEED: 4.2,      // 타일/초
  PLAYER_RADIUS: 0.3,     // 타일 단위 충돌 반경
  ITEM_COUNT: 210,  // 맵 8곳에 나눈다 (ITEM_SHARE)
  ITEM_RESPAWN_MS: 6000,
  HEART_COUNT: 42,        // 맵에 떠 있는 ❤️ 하트 수 (탄마다 나눈다: Items.spawnOne)
  HEART_RESPAWN_MS: 10000,
  HEART_HEAL: 40,         // ❤️ 하나로 채우는 HP
  PICKUP_RADIUS: 0.7,     // 타일 단위

  // 전투
  // ❤️ HP (v155~): 하트 칸 대신 숫자 체력. Game.hearts / maxHearts 가 HP 다 (이름만 예전 그대로)
  MAX_HEARTS: 100,        // Lv 1 HP
  HP_PER_LV: 10,          // 레벨마다 늘어나는 최대 HP
  HP_HIT: 20,             // 몹 한 번에 줄어드는 HP (높은 맵은 stageMul 배)
  HEAR_TILES: 8,           // 💬 다른 사람 말을 소리로 듣는 거리 (칸). 글은 같은 서버 모두 보인다
  INVULN_SEC: 1.2,        // 다친 뒤 무적 시간
  HIT_FLASH_SEC: 0.35,    // 맞았을 때 빨갛게 번쩍이며 흔들리는 시간
  STEP_SEC: 0.12,         // 발자국 소리 간격
  STEP_VOL: 0.02,         // 발자국 소리 크기 (다른 효과음은 0.06~0.15)
  KNOCKBACK: 6,           // 맞았을 때 뒤로 밀리는 속도 (타일/초, 0.15초 동안)
  SPAWN_INVULN_SEC: 3,    // 기절 후 집에서 다시 시작할 때 무적 시간
  TORCH_RADIUS: 3,        // 타일. 🔥 횃불 둘레는 몬스터가 못 들어온다
  SAVE_MS: 5000,          // 세상/가방 저장 간격
  TREE_HITS: 3,           // 맨손으로 나무를 캐는 데 필요한 횟수 (🪓 도끼는 한 번)
  ROCK_HITS: 5,           // 맨손으로 바위를 캐는 데 필요한 횟수 (🪓 도끼, 🗡️ 칼은 ROCK_HITS_TOOL 번)
  ROCK_HITS_TOOL: 2,
  MONSTER_RESPAWN_MS: 8000, // 몇 마리씩 사는지는 MONSTERS 의 count
  FLEE_RANGE: 3.5,          // 타일. 초식동물/물고기는 사람이나 육식동물이 이만큼 오면 도망간다
  PET_FOLLOW: 1.3,        // 타일. 먹이를 받은 동물이 주인과 이만큼 떨어져 따라온다
  PET_PLAY: [1.1, 2.4],   // 타일. 따라온 동물이 주인 둘레를 서성이는 거리 (가까이 ~ 멀리)
  PET_HAPPY_SEC: 3,       // 먹이를 또 받으면 이만큼 신나서 콩콩 뛴다
  BITE_SEC: 1,            // 육식동물이 초식동물을 무는 간격
  THROW_RANGE: 5,         // 타일. 먹이 던지는 거리
  AGGRO_RANGE: 4.5,       // 타일. 이 안에 들어오면 몬스터가 다가온다
  BOSS_AGGRO_RANGE: 7,    // 용은 더 멀리서 알아챈다
  SAFE_RADIUS: 4,         // 타일. 집 주변은 몬스터가 못 들어오는 안전지대
  ATTACK_RANGE: 0.9,      // 타일. 근접 무기 사거리
  CRIT_CHANCE: 0.12,      // ⚔️ 치명타 확률 (피해 두 배, 노란 큰 숫자)
  LOOT_CHANCE: 0.12,      // 💎 동물을 잡으면 장비가 떨어질 확률 (보스는 꼭)
  HP_SHOW: 10,            // 피해 숫자는 체력의 10배로 보인다 (체력 4 = 40)
  ARROW_SPEED: 10,        // 타일/초
  ARROW_RANGE: 6,         // 타일
  BOSS_AFTER_KILLS: 3,    // 몬스터를 이만큼 잡으면 보스 등장
  LUCK_FOR_BOSS: 4,       // 2탄: 🍀 네잎클로버를 모두 합쳐 이만큼 찾으면 🦅 독수리 등장
  LUCKY_COUNT: 16,        // 2탄 들판에 숨어 있는 네잎클로버 수 (토끼가 먹으면 다른 곳에 다시 난다)

  // 원격 여럿이 하기
  NET_SEND_MS: 100,       // 상태를 보내는 간격
  NET_EVENT_KEEP_MS: 3000, // 줍기/때리기 같은 이벤트를 이 시간 동안 계속 실어 보낸다
  NET_TIMEOUT_MS: 8000,   // 이 시간 동안 소식이 없으면 그 사람이 나간 것으로 본다
  NAME_MAX: 8,

  // 읽기 판정
  JUDGE_THRESHOLDS: { loose: 0.5, normal: 0.65, strict: 0.8 },
  CONTAINS_SCORE: 0.95,   // 인식 결과 문장 안에 정답이 들어있을 때 점수
  MAX_ALTERNATIVES: 5,
  HINT_DELAY_MS: 5000,    // 이 시간 동안 시도가 없으면 🔊 반짝임
  MAX_TRIES: 3,           // 이만큼 틀리면 "따라 읽어봐!" 모드
  SENTENCE_EVERY_SEC: 15 * 60, // 📝 이만큼 (놀고 있는 시간) 몬스터를 하나도 안 잡으면 퀴즈 하나 (문장 → 산수 → 알파벳 차례로)
  IDLE_QUIZ_SEC: 5 * 60,      // 이만큼 아무 조작 없이 있다가 돌아오면 퀴즈부터
  LISTEN_START_DELAY_MS: 100,  // 카드가 뜨자마자 바로 듣기
  TTS_TAIL_MS: 300,       // TTS 가 끝난 뒤 마이크를 다시 켜기까지 여유
  QUICK_END_MS: 400,      // 인식이 이보다 빨리 끝나면 "고장" 의심
  QUICK_END_LIMIT: 4,     // 연속으로 이만큼 빨리 끝나면 탭 모드로 전환
  SUCCESS_SHOW_MS: 1600,  // 칭찬 화면 최소 표시 시간 (칭찬 음성이 끝나면 바로 다음으로)

  LOG_LIMIT: 300,
  DEFAULT_SETTINGS: { lang: 'ko', maxLevel: 2, stt: true, strictness: 'normal' },
};

const LANG_CODE = { ko: 'ko-KR', en: 'en-US' };
const PRAISE = { ko: '잘했어요!', en: 'Great job!' };
const FOLLOW_TEXT = { ko: '따라 읽어봐!', en: 'Say it with me!' };
const FATAL_SPEECH_ERRORS = ['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported', 'network'];

const FONT_UI = '"BC Emoji","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif,"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"';
// 옛 사파리(iOS 15 이하)에는 roundRect 가 없다: 둥근 네모를 직접 그린다
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r = 0) {
    const [tl, tr, br, bl] = Array.isArray(r) ? (r.length === 4 ? r : [r[0], r[1] ?? r[0], r[0], r[1] ?? r[0]]) : [r, r, r, r];
    this.moveTo(x + tl, y);
    this.arcTo(x + w, y, x + w, y + h, tr);
    this.arcTo(x + w, y + h, x, y + h, br);
    this.arcTo(x, y + h, x, y, bl);
    this.arcTo(x, y, x + w, y, tl);
    this.closePath();
  };
}
// 🎨 이모지는 어느 기기에서나 똑같이: style.css 의 BC Emoji (Noto Color Emoji 웹 글꼴) 먼저, 못 받으면 기기 글꼴
const FONT_EMOJI = '"BC Emoji","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
// 게임에 나오는 이모지 모두 (캔버스는 글꼴을 저절로 받지 않아서 미리 받아 둔다. 쓰는 조각만 받는다)
const EMOJI_FALLBACK = '←↑→↓↔≠⌒⏳▶☀♣⚒⚔⚗⚠⚡⛺✅✋✏✕✖✨❄❌❓❔❗❤➕➖➜⬆⬇⭐🌀🌅🌉🌊🌙🌞🌟🌧🌱🌲🌳🌴🌵🌷🌸🌼🌾🍀🍄🍎🍖🍢🍯🍲🍳🎁🎂🎉🎒🎤🎨🎯🎵🏃🏆🏔🏘🏚🏛🏞🏠🏰🏹🐀🐄🐆🐇🐉🐌🐍🐏🐐🐑🐒🐔🐖🐙🐜🐝🐟🐡🐢🐥🐯🐰🐺🐻🐾👀👂👆👉👋👍👏👑👕👟👢👥👦👧👨👩👴👵👹👻👾💍💎💔💕💖💚💡💢💤💥💦💧💨💪💫💬📍📖📜📝📴📶📿🔁🔇🔈🔉🔊🔒🔓🔔🔢🔤🔥🔨🔮🕷🕸🖥🗡🗣🗺😄😆😊😋😍😎😝😠😢😮😱😵🙅🙈🙌🚪🚶🛡🟫🤍🤐🤝🤠🤫🥕🥗🥧🥩🥰🦀🦂🦅🦇🦈🦊🦌🦎🦔🦘🦛🦜🦺🧑🧒🧔🧪🧭🧱🧵🧺🪄🪓🪤🪨🪵';
try { document.fonts.load(`20px "BC Emoji"`, EMOJI_FALLBACK).catch(() => {}); } catch { /* 미지원 */ }

// 게임 아이템. 종류(kind)는 다섯 가지 + 맵의 하트:
//   material 재료 (제작대에서만 쓴다) / block 블록 (tile: 땅에 놓으면 되는 맵 칸) / food 음식 (먹으면 ❤️ heal, 던지면 좋아하는 동물이 따라온다)
//   potion 물약 (마시면 특별한 힘: heal / speed / light 초) / wear 옷 (slot: 입는 곳. 꾸미기) / gear 방패 (slot 에 들면 다 막아 주고 10번 막으면 부서진다)
// 그림은 모두 픽셀 그림 (icon: PIXEL_ICONS, 블록은 맵 칸 그림). emoji 는 말풍선/알림 글자에만 쓴다
// weight: 맵에 저절로 떨어져 있는 비율 (0 이면 안 생긴다)
const ITEMS = {
  // 🪵 재료
  wood:    { emoji: '🪵', ko: '통나무', en: 'log',     kind: 'material', weight: 4, icon: 'LOG' },
  stone:   { emoji: '🪨', ko: '돌',     en: 'stone',   kind: 'material', weight: 3, icon: 'STONE' },
  string:  { emoji: '🧵', ko: '실',     en: 'string',  kind: 'material', weight: 1, icon: 'SPOOL' },
  leather: { emoji: '🟫', ko: '가죽',   en: 'leather', kind: 'material', weight: 0, icon: 'LEATHER' },
  thorn:   { emoji: '📍', ko: '가시',   en: 'spike',   kind: 'material', weight: 0, icon: 'THORN' },
  clover:  { emoji: '🍀', ko: '네잎클로버', en: 'four-leaf clover', kind: 'material', weight: 0, icon: 'LUCKY' }, // 2탄 들판에서 뽑는다
  gem:     { emoji: '💎', ko: '보석',   en: 'jewel',   kind: 'material', weight: 0, icon: 'GEM' }, // 3탄 미로 끝 보물 상자
  shell:   { emoji: '🐚', ko: '조개',   en: 'shell',   kind: 'material', weight: 0, icon: 'SHELL' }, // 🏝️ 섬마을 낚시
  // 💠 소중한돌: 대장간에서 장비를 분해하면 나온다 (쓰임은 아직 없다. 모아 둔다)
  pstone1: { emoji: '🔵', ko: '파란 소중한돌', en: 'blue precious stone',   kind: 'material', weight: 0, icon: 'PSTONE_B' },
  pstone2: { emoji: '🟡', ko: '노란 소중한돌', en: 'yellow precious stone', kind: 'material', weight: 0, icon: 'PSTONE_Y' },
  pstone3: { emoji: '🟠', ko: '주황 소중한돌', en: 'orange precious stone', kind: 'material', weight: 0, icon: 'PSTONE_O' },
  // 🍎 음식 (likes: MONSTERS 의 좋아하는 음식)
  apple:   { emoji: '🍎', ko: '사과',   en: 'apple',   kind: 'food', weight: 2, heal: 20, icon: 'APPLE' },
  carrot:  { emoji: '🥕', ko: '당근',   en: 'carrot',  kind: 'food', weight: 2, heal: 20, icon: 'CARROT' },
  meat:    { emoji: '🍖', ko: '고기',   en: 'meat',    kind: 'food', weight: 0, heal: 40, icon: 'MEAT' },
  fish:    { emoji: '🐟', ko: '생선',   en: 'fish',    kind: 'food', weight: 0, heal: 40, icon: 'FISH' },
  honey:   { emoji: '🍯', ko: '꿀',     en: 'honey',   kind: 'food', weight: 0, heal: 20, icon: 'HONEY' }, // 2탄 벌. 물약 재료
  cake:    { emoji: '🍬', ko: '사탕',   en: 'candy',   kind: 'food', weight: 0, heal: 20, icon: 'CANDY' }, // 모든 동물이 좋아한다 (v194 까지 케이크)
  // ⚗️ 물약
  redpot:  { emoji: '⚗️', ko: 'HP 물약', en: 'HP potion', kind: 'potion', weight: 0, heal: 60, icon: 'POTION_R' },
  mppot:   { emoji: '⚗️', ko: 'MP 물약', en: 'MP potion', kind: 'potion', weight: 0, mp: 40, icon: 'POTION_B' },
  bigred:  { emoji: '⚗️', ko: '큰 HP 물약', en: 'big HP potion', kind: 'potion', weight: 0, heal: 150, icon: 'POTION_HP2' },
  bigmp:   { emoji: '⚗️', ko: '큰 MP 물약', en: 'big MP potion', kind: 'potion', weight: 0, mp: 100, icon: 'POTION_MP2' },
  bluepot: { emoji: '🐰', ko: '달리기 물약', en: 'running potion', kind: 'potion', weight: 0, speed: 30, icon: 'POTION_RUN' }, // 30초 빨리 달리기 (토끼 병)
  lionpot: { emoji: '🦁', ko: '용맹 물약', en: 'brave potion', kind: 'potion', weight: 0, brave: 60, icon: 'POTION_LION' }, // 60초 공격력 +30% (사자 병)
  yellowpot: { emoji: '👁️', ko: '눈알 물약', en: 'eyeball potion', kind: 'potion', weight: 0, light: 60, icon: 'POTION_EYE' }, // 60초 어두운 곳이 밝다
  // 👕 옷 / 🛡️ 방패 / 💍 장신구. stats: 입으면 붙는 능력치 (STATS 참고)
  hat:     { emoji: '🤠', ko: '가죽 모자', en: 'leather hat',    kind: 'wear', slot: 'head', weight: 0, icon: 'HAT', stats: { block: 8 } },
  crown:   { emoji: '👑', ko: '왕관',      en: 'crown',          kind: 'wear', slot: 'head', weight: 0, icon: 'CROWN', stats: { atk: 20, crit: 5 } },
  vest:    { emoji: '🦺', ko: '가죽 갑옷', en: 'leather armor',  kind: 'wear', slot: 'body', weight: 0, icon: 'VEST', stats: { block: 15 } },
  boots:   { emoji: '👢', ko: '장화',      en: 'boots',          kind: 'wear', slot: 'feet', weight: 0, icon: 'BOOTS', stats: { spd: 12 } },
  ring:    { emoji: '💍', ko: '행운 반지', en: 'lucky ring',     kind: 'wear', slot: 'acc', weight: 0, icon: 'RING', stats: { crit: 10 } },
  amulet:  { emoji: '📿', ko: '힘 목걸이', en: 'power necklace', kind: 'wear', slot: 'acc', weight: 0, icon: 'AMULET', stats: { atk: 15 } },
  shellneck: { emoji: '🐚', ko: '조개 목걸이', en: 'shell necklace', kind: 'wear', slot: 'acc', weight: 0, icon: 'SHELLNECK', stats: { spd: 8, block: 8 } },
  shield:  { emoji: '🛡️', ko: '방패',      en: 'shield',         kind: 'wear', slot: 'arm', weight: 0, icon: 'SHIELD', stats: { block: 20 } },
  // 🧱 블록: 꽃은 캐서, 묘목은 나무를 캐면 같이 나온다 (심으면 자라서 나무), 나머지는 제작대에서
  flower:  { emoji: '🌷', ko: '꽃',     en: 'flower',  kind: 'block', tile: 'FLOWER',  weight: 0 },
  sapling: { emoji: '🌱', ko: '묘목',   en: 'sapling', kind: 'block', tile: 'SAPLING', weight: 0 },
  brick:   { emoji: '🧱', ko: '벽돌',   en: 'brick',   kind: 'block', tile: 'BRICK',   weight: 0 },
  gate:    { emoji: '🚪', ko: '문',     en: 'door',    kind: 'block', tile: 'GATE',    weight: 0 }, // 사람은 지나가고 몬스터는 못 지나간다
  bridge:  { emoji: '🌉', ko: '다리',   en: 'bridge',  kind: 'block', tile: 'BRIDGE',  weight: 0 }, // 물/낭떠러지/바다 위에만 놓는다
  torch:   { emoji: '🔥', ko: '횃불',   en: 'torch',   kind: 'block', tile: 'TORCH',   weight: 0 }, // 둘레에 몬스터가 못 온다
  fence:   { emoji: '🌵', ko: '가시 울타리', en: 'spike fence', kind: 'block', tile: 'THORN', weight: 0 },
  tower:   { emoji: '🏹', ko: '망루', en: 'watchtower', kind: 'block', tile: 'TOWER', icon: 'TOWER', weight: 0 }, // 저절로 화살 (v198 부터 못 만든다. 마을 문 앞 것과 이미 가진 것만)
  snare:   { emoji: '🪤', ko: '덫',   en: 'snare',      kind: 'block', tile: 'SNARE', icon: 'SNARE', weight: 0 }, // 밟으면 다치고 느려진다 (v198 부터 못 만든다) // 막고, 부딪친 사나운 동물은 따끔
  // 맵에 떠 있는 ❤️ (HEART_COUNT 개). 다쳤을 때만 주워서 바로 먹는다 (가방에 넣지 않는다)
  heart:   { emoji: '❤️', ko: '하트',   en: 'heart',   kind: 'heart', weight: 0, icon: 'HEART' },
};
// 가방 판: 바꾸면 모든 가방을 비우고 새로 시작한다 (아이템 체계가 바뀌었을 때)
const BAG_V = 2;

// 무기 (power 가 클수록 강하다)
const WEAPONS = {
  hand:  { emoji: '✋', ko: '손',   en: 'hand',  power: 1, ui: 'hand' },
  axe:   { emoji: '🪓', ko: '도끼', en: 'axe',   power: 2, icon: 'AXE',   kind: 'weapon', slot: 'weapon', stats: { atk: 5 } },
  bow:   { emoji: '🏹', ko: '활',   en: 'bow',   power: 3, icon: 'BOW',   kind: 'weapon', slot: 'weapon', stats: { crit: 5 } },
  sword: { emoji: '🗡️', ko: '칼',   en: 'sword', power: 4, icon: 'SWORD', kind: 'weapon', slot: 'weapon', stats: { atk: 10 } },
  staff: { emoji: '🪄', ko: '지팡이', en: 'staff', power: 3, icon: 'STAFF', kind: 'weapon', slot: 'weapon', stats: { atk: 8 } }, // 🔮 마법사: 앞으로 곧게 날아가는 마법 구슬
};

// 제작대 레시피 (1탄 집 안, 2탄 ⛺ 텐트, 3탄 ⚒️ 대장간). 처음부터 모두 열려 있다 (재료만 있으면 된다).
// 무기/방패/옷은 하나씩 (이미 있어도 또 만들 수 있다: 보통 등급), 블록/음식/물약은 count 개씩.
// 줄(무기 → 옷 → 블록 → 음식 → 물약) 순서대로 적는다 (키보드로 고르는 번호가 화면 순서와 같게)
const RECIPES = [
  { result: 'axe',    needs: { wood: 2, stone: 1 } },
  { result: 'bow',    needs: { wood: 1, string: 2 } },
  { result: 'staff',  needs: { wood: 2, flower: 2 } },
  { result: 'sword',  needs: { stone: 2, wood: 1, leather: 1 } }, // 돌 칼날 + 가죽 손잡이
  { result: 'shield', needs: { wood: 2, leather: 2 } },
  { result: 'hat',    needs: { leather: 2 } },
  { result: 'vest',   needs: { leather: 3, string: 1 } },
  { result: 'boots',  needs: { leather: 2, string: 1 } },
  { result: 'crown',  needs: { gem: 3 } },
  { result: 'ring',   needs: { gem: 1, clover: 2 } },
  { result: 'amulet', needs: { string: 2, gem: 1, stone: 1 } },
  { result: 'shellneck', needs: { shell: 5, string: 1 } },
  { result: 'brick',  needs: { stone: 2 }, count: 2 },
  { result: 'gate',   needs: { wood: 2 }, count: 1 },
  { result: 'bridge', needs: { wood: 1 }, count: 2 },
  { result: 'torch',  needs: { wood: 1, stone: 1 }, count: 2 },
  { result: 'fence',  needs: { thorn: 2, wood: 1 }, count: 2 },
  // 🍲 화덕 (이 차례대로 4칸씩 두 줄): HP · MP · 큰 HP · 큰 MP / 눈알 · 사탕 · 토끼 · 사자
  { result: 'redpot',    needs: { apple: 1, honey: 1 }, count: 1 },
  { result: 'mppot',     needs: { flower: 2, honey: 1 }, count: 1 },
  { result: 'bigred',    needs: { apple: 3, honey: 2 }, count: 1 },
  { result: 'bigmp',     needs: { flower: 4, honey: 2 }, count: 1 },
  { result: 'yellowpot', needs: { gem: 1, honey: 1 }, count: 1 },
  { result: 'cake',      needs: { apple: 2, honey: 1 }, count: 1 },
  { result: 'bluepot',   needs: { clover: 1, honey: 1 }, count: 1 },
  { result: 'lionpot',   needs: { meat: 2, honey: 1 }, count: 1 },
];
// 🏘️ 곳마다 만드는 것 (집은 잠만 잔다): ⚒️ 대장간 무기 · 옷, 🍲 화덕 사탕 · 물약, 🧱 블럭공방 블록,
// ⛺ 사냥터 텐트 · 미로 대장간은 급할 때 필요한 다리 · 횃불 · 물약만
const CRAFT_AT = {
  forge: r => ['weapon', 'wear'].includes(recipeGroup(r)),
  kitchen: r => ['food', 'potion'].includes(recipeGroup(r)),
  workshop: r => recipeGroup(r) === 'block',
  station: r => ['bridge', 'torch', 'redpot', 'mppot', 'yellowpot', 'bluepot', 'lionpot'].includes(r.result),
};
const INN_BEDS = 4, SLEEP_SEC = 6; // 🏨 집 = 방 4개 여관: 한 방에 한 명씩 자고 간다 (넷이 다 자고 있으면 못 들어간다)
const RAIDS_ON = false; // 🌙 마을 밤 습격을 쓰나 (v193: 끔. 마을에는 몬스터가 오지 않는다. true 로 바꾸면 예전처럼)
const RAID_AT = 0.56; // 🌙 밤 습격이 오는 때 (하루 중)
// 제작대 줄: 무기(+방패) / 옷 / 블록(+재료) / 음식 / 물약
const recipeGroup = r => {
  if (WEAPONS[r.result] || r.result === 'shield') return 'weapon';
  return { wear: 'wear', food: 'food', potion: 'potion' }[ITEMS[r.result].kind] || 'block';
};

// 지도 네 구역 (집은 가운데, 경계는 구불구불하게 이어진다). 구역마다 땅 색과 사는 동물이 다르다
const REGION = { FOREST: 0, LAKE: 1, SWAMP: 2, MEADOW: 3, CLOVER: 4, MAZE: 5, JUNGLE: 6, CANYON: 7, SEA: 8, VILLAGE: 9, ISLE: 10, CINE: 11 };
// 미로 탄 구역 (3탄 ~ 6탄)
const MAZE_REGIONS = new Set([REGION.MAZE, REGION.JUNGLE, REGION.CANYON, REGION.SEA]);
// 어두운 구역: 🍄 늪, 🧭 절벽 미로 (내 둘레와 🔥 횃불 둘레만 밝다)
const DARK_REGIONS = new Set([REGION.SWAMP, REGION.MAZE, REGION.JUNGLE, REGION.CANYON, REGION.SEA]);
const REGIONS = [
  { emoji: '🌲', ko: '무서운 숲', en: 'Dark Forest' }, // 왼쪽 위: 나무가 빽빽, 육식동물
  { emoji: '🏞️', ko: '호수',     en: 'Lakes' },       // 오른쪽 위: 큰 호수, 물고기
  { emoji: '🍄', ko: '어두운 늪', en: 'Dark Swamp' },  // 왼쪽 아래: 어둡고 축축, 벌레
  { emoji: '🌼', ko: '초원',     en: 'Meadow' },      // 오른쪽 아래: 꽃밭, 초식동물
  { emoji: '🍀', ko: '클로버 들판', en: 'Clover Field' }, // 2탄: 클로버밭 사이에 네잎클로버가 숨어 있다
  { emoji: '🧭', ko: '절벽 미로', en: 'Cliff Maze' },   // 3탄: 절벽 사이 길을 따라가면 끝에 보물 상자
  { emoji: '🌴', ko: '정글 미로', en: 'Jungle Maze' },  // 4탄: 동글동글 덤불 사이 길 (3탄보다 길이 길고 구불구불)
  { emoji: '🏔️', ko: '골짜기 미로', en: 'Canyon Maze' }, // 5탄: 낭떠러지 사이 좁은 길 (더 크고 구불구불)
  { emoji: '🌊', ko: '바다 미로', en: 'Sea Maze' },     // 6탄: 섬과 다리. 끊어진 다리는 🌉 다리를 놓아서 건넌다
  { emoji: '🏘️', ko: '마을',     en: 'Village' },     // 가운데: 건물과 마을 사람. 사냥 몬스터도 밤도 습격도 없다
  { emoji: '🏝️', ko: '섬마을',   en: 'Island Village' }, // 바다 미로 끝에서 ⛵ 배로. 쉬는 곳 (몬스터 · 밤 · 습격 없음)
  { emoji: '🎬', ko: '영화관',   en: 'Cinema' }, // 마을 서문 밖. 가운데에 영화관 (몬스터 · 밤 · 습격 없음)
];
// 구역 색감 (soft-light 로 얹는 색 r, g, b, 세기): 숲은 깊은 초록, 호수는 맑은 파랑, 늪은 보라, 초원은 따뜻한 햇살,
// 절벽은 흙빛, 정글은 눅눅한 초록, 골짜기는 노을, 바다는 청록
const REGION_GRADE = {
  DEFAULT: [255, 236, 190, 0.18],
  [REGION.FOREST]: [40, 110, 70, 0.32], [REGION.LAKE]: [130, 200, 255, 0.28], [REGION.SWAMP]: [110, 70, 150, 0.38],
  [REGION.MEADOW]: [255, 220, 120, 0.3], [REGION.CLOVER]: [210, 255, 150, 0.24], [REGION.MAZE]: [230, 170, 110, 0.26],
  [REGION.JUNGLE]: [60, 170, 100, 0.32], [REGION.CANYON]: [255, 140, 70, 0.34], [REGION.SEA]: [60, 210, 220, 0.3],
  [REGION.VILLAGE]: [255, 226, 160, 0.24], [REGION.ISLE]: [255, 230, 150, 0.26], [REGION.CINE]: [255, 226, 160, 0.24],
};
// 땅 색 (풀 + 점, 물, 모래, 나뭇잎). DEFAULT 는 블록 그림 같은 구역 없는 그림
const GROUND = {
  DEFAULT: { grass: ['#5cb85c', '#4fa64f', '#6fcb6a'], water: ['#3b8de0', '#74b9f0'], sand: ['#e9d68f', '#d8c27a', '#f3e3a6'], leaf: ['#2e7d32', '#43a047', '#66bb6a'] },
  [REGION.FOREST]: { grass: ['#4a9a48', '#3f8a3e', '#56a854'], water: ['#3b8de0', '#74b9f0'], sand: ['#e0cc85', '#cfb972', '#ead99c'], leaf: ['#1b5e20', '#2e7d32', '#43a047'] },
  [REGION.LAKE]:   { grass: ['#5cb87a', '#4fa66c', '#6fcb8a'], water: ['#3b8de0', '#74b9f0'], sand: ['#e9d68f', '#d8c27a', '#f3e3a6'], leaf: ['#2e7d32', '#43a047', '#66bb6a'] },
  [REGION.SWAMP]:  { grass: ['#4e6b48', '#435d3e', '#6b5a7a'], water: ['#4d7468', '#6b9488'], sand: ['#7d6b4c', '#6d5c40', '#8c7a58'], leaf: ['#33502f', '#3f6339', '#55744a'] },
  [REGION.MEADOW]: { grass: ['#7ccc5c', '#6dbd4e', '#8fd96b'], water: ['#3b8de0', '#74b9f0'], sand: ['#f0df9a', '#e0cd85', '#f8ebb5'], leaf: ['#2e7d32', '#43a047', '#66bb6a'] },
  [REGION.CLOVER]: { grass: ['#86d36a', '#78c55c', '#9be07f'], water: ['#42a5f5', '#90caf9'], sand: ['#f3e5ab', '#e6d592', '#faf0c4'], leaf: ['#388e3c', '#4caf50', '#81c784'] },
  // 미로 바닥은 밝은 흙길 (작은 지도에서 어두운 절벽과 잘 구별되게)
  [REGION.MAZE]:   { grass: ['#d9c49a', '#cbb489', '#e6d4ae'], water: ['#42a5f5', '#90caf9'], sand: ['#efe0b8', '#e2d1a3', '#f7ecd0'], leaf: ['#388e3c', '#4caf50', '#81c784'] },
  // 4탄 정글: 이끼 낀 흙길 + 짙은 덤불 / 5탄 골짜기: 붉은 흙길 / 6탄 바다: 섬은 모래 (grass 도 모래색: 상자/제작대 밑), 물은 얕은 청록
  [REGION.JUNGLE]: { grass: ['#9aa65a', '#8a964c', '#aeb86c'], water: ['#3b8de0', '#74b9f0'], sand: ['#d8c98f', '#c9b97c', '#e6d8a3'], leaf: ['#1b5e20', '#2e7d32', '#66bb6a'] },
  [REGION.CANYON]: { grass: ['#d7a77a', '#c8966a', '#e6bb92'], water: ['#3b8de0', '#74b9f0'], sand: ['#e6c49b', '#d6b088', '#f0d4b0'], leaf: ['#6d7a3a', '#7d8b45', '#9aab5a'] },
  [REGION.SEA]:    { grass: ['#f0dc9c', '#e3cc86', '#f8e8b8'], water: ['#26c6da', '#80deea'], sand: ['#f0dc9c', '#e3cc86', '#f8e8b8'], leaf: ['#2e7d32', '#43a047', '#66bb6a'] },
};
GROUND[REGION.VILLAGE] = GROUND[REGION.CINE] = GROUND[REGION.MEADOW];
GROUND[REGION.ISLE] = { ...GROUND[REGION.MEADOW], water: ['#26c6da', '#80deea'], sand: GROUND[REGION.SEA].sand };

// 동물 (이름도 글자로 같이 보여준다. emoji 가 words.csv 와 같으면 잡은 뒤 그 단어 카드가 나온다)
//   drops: 잡으면 나오는 것 (동물에 맞게: 사냥하는 짐승은 고기/가죽, 거미/양은 실, 고슴도치/복어/전갈은 가시, 벌은 꿀, 물고기/게는 생선)
//   region: 사는 구역 (거기서 생기고, 쫓아가지 않을 때는 그 구역 안을 돌아다닌다), count: 몇 마리
//   hunts: 육식동물 (사람과 초식동물을 쫓는다), calm: 먼저 공격하지 않고 다가가면 도망간다,
//   likes: 좋아하는 음식 (그 음식이나 🍬 사탕을 맞으면 따라온다. 다른 음식은 고개를 젓는다)
//   (먹이를 맞으면 그 사람을 따라다닌다), swim: 물에서만 다닌다, ghost: 반투명하게 떠다니는 그림
const MONSTERS = {
  // 🌲 무서운 숲
  wolf:     { emoji: '🐺', ko: '늑대',   en: 'wolf',     hp: 4, speed: 2.0, size: 26, drops: { meat: 1, leather: 1 }, region: REGION.FOREST, count: 3, hunts: true },
  fox:      { emoji: '🦊', ko: '여우',   en: 'fox',      hp: 4, speed: 1.9, size: 26, drops: { meat: 1, leather: 1 }, region: REGION.FOREST, count: 3, hunts: true },
  bear:     { emoji: '🐻', ko: '곰',     en: 'bear',     hp: 6, speed: 1.5, size: 28, drops: { meat: 2, leather: 1 }, region: REGION.FOREST, count: 2, hunts: true },
  tiger:    { emoji: '🐯', ko: '호랑이', en: 'tiger',    hp: 7, speed: 1.8, size: 28, drops: { meat: 2, leather: 2 }, region: REGION.FOREST, count: 2, hunts: true },
  // 🏞️ 호수
  fish:     { emoji: '🐟', ko: '물고기', en: 'fish',     hp: 2, speed: 1.6, size: 22, drops: { fish: 1 },           region: REGION.LAKE, count: 8, calm: true, swim: true },
  blowfish: { emoji: '🐡', ko: '복어',   en: 'blowfish', hp: 3, speed: 1.2, size: 22, drops: { thorn: 1 },         region: REGION.LAKE, count: 4, calm: true, swim: true },
  hippo:    { emoji: '🦛', ko: '하마',   en: 'hippo',    hp: 5, speed: 1.3, size: 28, drops: { meat: 2, leather: 1 }, region: REGION.LAKE, count: 2 },
  crab:     { emoji: '🦀', ko: '게',     en: 'crab',     hp: 3, speed: 1.5, size: 22, drops: { fish: 1 },           region: REGION.LAKE, count: 3 },
  // 🍄 어두운 늪
  spider:   { emoji: '🕷️', ko: '거미',   en: 'spider',   hp: 3, speed: 1.6, size: 24, drops: { string: 2 },        region: REGION.SWAMP, count: 4, hunts: true },
  scorpion: { emoji: '🦂', ko: '전갈',   en: 'scorpion', hp: 4, speed: 1.6, size: 24, drops: { thorn: 1 },         region: REGION.SWAMP, count: 2, hunts: true },
  ant:      { emoji: '🐜', ko: '개미',   en: 'ant',      hp: 2, speed: 2.2, size: 20, drops: { apple: 1 },         region: REGION.SWAMP, count: 3 },
  bat:      { emoji: '🦇', ko: '박쥐',   en: 'bat',      hp: 2, speed: 2.4, size: 22, drops: { leather: 1 },       region: REGION.SWAMP, count: 3 },
  // 🌼 초원 (초식동물)
  rabbit:   { emoji: '🐰', ko: '토끼',   en: 'rabbit',   hp: 2, speed: 2.6, size: 22, drops: { meat: 1 },          region: REGION.MEADOW, count: 3, calm: true, likes: 'carrot' },
  sheep:    { emoji: '🐑', ko: '양',     en: 'sheep',    hp: 3, speed: 1.8, size: 26, drops: { string: 2 },        region: REGION.MEADOW, count: 3, calm: true, likes: 'apple' },
  cow:      { emoji: '🐄', ko: '소',     en: 'cow',      hp: 4, speed: 1.5, size: 28, drops: { meat: 1, leather: 1 }, region: REGION.MEADOW, count: 2, calm: true, likes: 'apple' },
  chicken:  { emoji: '🐔', ko: '닭',     en: 'hen',      hp: 2, speed: 2.0, size: 22, drops: { meat: 1 },          region: REGION.MEADOW, count: 3, calm: true, likes: 'carrot' },
  pig:      { emoji: '🐖', ko: '돼지',   en: 'pig',      hp: 3, speed: 1.7, size: 26, drops: { meat: 2 },          region: REGION.MEADOW, count: 2, calm: true, likes: 'apple' },
  deer:     { emoji: '🦌', ko: '사슴',   en: 'deer',     hp: 3, speed: 2.6, size: 28, drops: { meat: 1, leather: 1 }, region: REGION.MEADOW, count: 2, calm: true, likes: 'apple' },
  // 젤리삐: 엎어 놓은 컵 모양의 노란 병아리 젤리 (말랑말랑 통통 뛴다)
  jellippi: { emoji: '🐥', ko: '젤리삐', en: 'jelly chick', hp: 2, speed: 1.6, size: 24, drops: { honey: 1 },        region: REGION.MEADOW, count: 3, calm: true, likes: 'apple' },
  // 🍀 2탄 클로버 들판. eats: 네잎클로버를 찾아가서 먹는다 (먹으면 세잎클로버가 된다). 먹이를 주면 따라다니며 네잎클로버를 찾아 준다
  bunny:    { emoji: '🐇', ko: '토끼',   en: 'rabbit',   hp: 2, speed: 2.0, size: 24, drops: { meat: 1 },          region: REGION.CLOVER, count: 6, calm: true, eats: true, likes: 'carrot', kin: 'rabbit' },
  snail:    { emoji: '🐌', ko: '달팽이', en: 'snail',    hp: 2, speed: 0.8, size: 22, drops: { stone: 1 },         region: REGION.CLOVER, count: 3, calm: true, likes: 'carrot' }, // 달팽이 껍데기 → 돌
  hedgehog: { emoji: '🦔', ko: '고슴도치', en: 'hedgehog', hp: 4, speed: 1.7, size: 24, drops: { thorn: 2 },         region: REGION.CLOVER, count: 4, hunts: true },
  snake:    { emoji: '🐍', ko: '뱀',     en: 'snake',    hp: 4, speed: 1.9, size: 26, drops: { leather: 1 },       region: REGION.CLOVER, count: 3, hunts: true },
  bee:      { emoji: '🐝', ko: '벌',     en: 'bee',      hp: 2, speed: 2.6, size: 20, drops: { honey: 1 },         region: REGION.CLOVER, count: 4 },
  // 2탄 보스: 네잎클로버를 LUCK_FOR_BOSS 개 찾으면 나온다
  eagle:    { emoji: '🦅', ko: '독수리', en: 'eagle',    hp: 12, speed: 1.6, size: 52, drops: { meat: 2, gem: 1 },   region: REGION.CLOVER, count: 0, boss: true },
  // 🧭 3탄 절벽 미로: 어두운 미로에 사는 것들
  ghost:    { emoji: '👻', ko: '유령',   en: 'ghost',    hp: 4, speed: 1.5, size: 28, drops: { string: 1 },        region: REGION.MAZE, count: 5, hunts: true, ghost: true },
  rat:      { emoji: '🐀', ko: '쥐',     en: 'rat',      hp: 2, speed: 2.4, size: 22, drops: { carrot: 1 },        region: REGION.MAZE, count: 5, hunts: true },
  lizard:   { emoji: '🦎', ko: '도마뱀', en: 'lizard',   hp: 3, speed: 2.0, size: 24, drops: { leather: 1 },       region: REGION.MAZE, count: 4 },
  // 🌴 4탄 정글 미로
  monkey:   { emoji: '🐒', ko: '원숭이', en: 'monkey',   hp: 3, speed: 2.4, size: 24, drops: { apple: 1 },         region: REGION.JUNGLE, count: 4, calm: true, likes: 'apple' },
  leopard:  { emoji: '🐆', ko: '표범',   en: 'leopard',  hp: 5, speed: 2.1, size: 26, drops: { meat: 1, leather: 1 }, region: REGION.JUNGLE, count: 3, hunts: true },
  parrot:   { emoji: '🦜', ko: '앵무새', en: 'parrot',   hp: 2, speed: 2.6, size: 22, drops: { string: 1 },        region: REGION.JUNGLE, count: 3, calm: true },
  // 🏔️ 5탄 골짜기 미로
  goat:     { emoji: '🐐', ko: '염소',   en: 'goat',     hp: 3, speed: 2.0, size: 24, drops: { meat: 1, leather: 1 }, region: REGION.CANYON, count: 4, calm: true, likes: 'carrot' },
  ram:      { emoji: '🐏', ko: '숫양',   en: 'ram',      hp: 5, speed: 1.9, size: 26, drops: { string: 2 },        region: REGION.CANYON, count: 4, hunts: true },
  cavebat:  { emoji: '🦇', ko: '박쥐',   en: 'bat',      hp: 2, speed: 2.6, size: 22, drops: { leather: 1 },       region: REGION.CANYON, count: 4, hunts: true },
  // 🌊 6탄 바다 미로 (상어/문어는 바다에서만)
  shark:    { emoji: '🦈', ko: '상어',   en: 'shark',    hp: 5, speed: 1.8, size: 26, drops: { fish: 2 },          region: REGION.SEA, count: 6, hunts: true, swim: true },
  octopus:  { emoji: '🐙', ko: '문어',   en: 'octopus',  hp: 3, speed: 1.2, size: 24, drops: { string: 2 },        region: REGION.SEA, count: 4, calm: true, swim: true },
  turtle:   { emoji: '🐢', ko: '거북이', en: 'turtle',   hp: 4, speed: 0.9, size: 24, drops: { stone: 1 },         region: REGION.SEA, count: 4, calm: true, likes: 'apple' },
};
// 🗺️ 맵이 넓어져서 (예전 구역의 약 2배) 동물도 많이: 사냥터 2배, 미로 1.5배
for (const d of Object.values(MONSTERS)) if (d.count) d.count = Math.round(d.count * (d.region <= REGION.CLOVER ? 2 : 1.5));
const BOSS = { emoji: '🐉', ko: '용', en: 'dragon', hp: 12, speed: 1.4, size: 56, drops: { gem: 2, meat: 2 }, boss: true };

const FACING = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// 맵 만드는 방법이 바뀌면 +1 (예전 저장의 바뀐 칸은 버린다)
const WORLD_GEN = 3; // 3: 🏘️ 마을 + 사냥터 4개 + 미로 4개 (맵 나누기)

// ============================================================
// 유틸
// ============================================================
const $ = sel => document.querySelector(sel);
const delay = ms => new Promise(res => setTimeout(res, ms));
// 오류를 짧은 글로 (화면/서버 기록용)
const errText = err => String((err && (err.code ? `${err.code} ` : '') + (err.message || err)) || err).slice(0, 200);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// 맵 생성 때만 시드 난수로 바꿔서, 같은 시드면 두 기기에서 같은 맵이 나온다
let rng = Math.random;
const randInt = (a, b) => a + Math.floor(rng() * (b - a + 1));
const randFloat = (a, b) => a + rng() * (b - a);
function seededRandom(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stripVS = s => (s || '').replace(/[︎️]/g, '');

// ---------- 칸 가장자리를 둥글고 구불구불하게 (물가, 모래 가장자리) ----------
// O: 옆 칸 값 (t/b/l/r/tl/tr/bl/br, 다른 것이 아니면 null). 하나도 없으면 null
function edgeSides(nb, is) {
  const at = (dx, dy) => { const v = nb(dx, dy); return is(v) ? v : null; };
  const O = { t: at(0, -1), b: at(0, 1), l: at(-1, 0), r: at(1, 0), tl: at(-1, -1), tr: at(1, -1), bl: at(-1, 1), br: at(1, 1) };
  return Object.values(O).some(v => v != null) ? O : null;
}
const EDGE_CORNERS = [[-1, -1, 't', 'l', 'tl'], [1, -1, 't', 'r', 'tr'], [-1, 1, 'b', 'l', 'bl'], [1, 1, 'b', 'r', 'br']];
function mixHex(a, b, k) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
// 한 쪽 가장자리의 구불구불 (양 끝은 0 이라 옆 칸과 이어진다). s: 0~1
function edgeWave(x, y, side, s, amp, t = 0) {
  const k = { t: 1, b: 2, l: 3, r: 4 }[side];
  const c1 = hash(x, y, 300 + k) * 2 - 1, c2 = hash(x, y, 310 + k) * 2 - 1;
  return amp * (c1 * Math.sin(Math.PI * s) * Math.cos(t) + c2 * 0.6 * Math.sin(Math.PI * 2 * s) * Math.cos(t * 0.8 + 1));
}
function edgePoint(X, Y, side, u, d) {
  return side === 't' ? [X + u, Y + d] : side === 'b' ? [X + u, Y + T - d] : side === 'l' ? [X + d, Y + u] : [X + T - d, Y + u];
}
function arcShort(g, cx, cy, r, a0, a1) {
  let diff = a1 - a0;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  g.arc(cx, cy, r, a0, a1, diff < 0);
}
// 깊이 d 만큼 다른 것이 들어온 모양을 칠한다 (color(옆 칸 값) → 색). R: 볼록 모서리 둥글기
function edgeFill(g, X, Y, x, y, O, d, R, color) {
  g.save();
  g.beginPath(); g.rect(X, Y, T, T); g.clip();
  const amp = Math.min(2.4, 0.9 + d * 0.25);
  for (const side of ['t', 'b', 'l', 'r']) {
    if (O[side] == null) continue;
    g.beginPath();
    const [sx, sy] = edgePoint(X, Y, side, 0, -1);
    g.moveTo(sx, sy);
    for (let k = 0; k <= 12; k++) { const [px, py] = edgePoint(X, Y, side, T * k / 12, d + edgeWave(x, y, side, k / 12, amp)); g.lineTo(px, py); }
    const [ex, ey] = edgePoint(X, Y, side, T, -1);
    g.lineTo(ex, ey); g.closePath();
    g.fillStyle = color(O[side]); g.fill();
  }
  for (const [dx, dy, a, b, dg] of EDGE_CORNERS) {
    const cx = X + (dx > 0 ? T : 0), cy = Y + (dy > 0 ? T : 0);
    if (O[a] != null && O[b] != null) {
      // 볼록 모서리: R 네모에서 (R - d) 동그라미를 뺀 곳
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - dx * R, cy); g.lineTo(cx - dx * R, cy - dy * d);
      const ox = cx - dx * R, oy = cy - dy * R;
      if (R > d) arcShort(g, ox, oy, R - d, Math.atan2(dy, 0), Math.atan2(0, dx));
      g.lineTo(cx - dx * d, cy - dy * R); g.lineTo(cx, cy - dy * R); g.closePath();
      g.fillStyle = color(O[a]); g.fill();
    } else if (O[a] == null && O[b] == null && O[dg] != null) {
      // 오목 모서리: 대각선 칸 모서리 둘레 동그라미
      g.beginPath(); g.arc(cx, cy, d, 0, Math.PI * 2); g.fillStyle = color(O[dg]); g.fill();
    }
  }
  g.restore();
}
// 같은 모양의 테두리 선 (거품): 깊이 d, 시간 t 로 출렁인다
function edgeLine(g, X, Y, x, y, O, d, R, t) {
  const amp = 1.8;
  for (const side of ['t', 'b', 'l', 'r']) {
    if (O[side] == null) continue;
    const horiz = side === 't' || side === 'b';
    const u0 = O[horiz ? 'l' : 't'] != null ? R : 0, u1 = T - (O[horiz ? 'r' : 'b'] != null ? R : 0);
    for (let k = 0; k <= 10; k++) {
      const s = k / 10, [px, py] = edgePoint(X, Y, side, u0 + (u1 - u0) * s, d + edgeWave(x, y, side, s, amp, t));
      if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
  }
  for (const [dx, dy, a, b, dg] of EDGE_CORNERS) {
    const cx = X + (dx > 0 ? T : 0), cy = Y + (dy > 0 ? T : 0);
    if (O[a] != null && O[b] != null && R > d) {
      const ox = cx - dx * R, oy = cy - dy * R, a0 = Math.atan2(dy, 0);
      g.moveTo(ox + Math.cos(a0) * (R - d), oy + Math.sin(a0) * (R - d));
      arcShort(g, ox, oy, R - d, a0, Math.atan2(0, dx));
    } else if (O[a] == null && O[b] == null && O[dg] != null) {
      // 안쪽(칸 가운데)을 도는 4분의 1 동그라미
      const a0 = Math.atan2(0, -dx), a1 = Math.atan2(-dy, 0);
      g.moveTo(cx + Math.cos(a0) * d, cy + Math.sin(a0) * d);
      arcShort(g, cx, cy, d, a0, a1);
    }
  }
}

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// 받침에 맞는 조사: josa('도끼', '을', '를') → '도끼를', josa('칼', '을', '를') → '칼을'
function josa(word, withBatchim, without) {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xAC00 || c > 0xD7A3) return word + without;
  return word + ((c - 0xAC00) % 28 ? withBatchim : without);
}

// 색 밝기: k < 1 이면 어둡게 (곱하기), k > 1 이면 흰색 쪽으로 (#rgb / #rrggbb). 같은 색은 한 번만 계산
const shadeCache = new Map();
// 테두리 색: 칠한 색(또는 그라데이션의 바탕색)보다 진한 같은 계열. 모르는 색이면 부드러운 진갈색
function inkOf(fill, k = 0.52) {
  const base = typeof fill === 'string' ? fill : fill && fill._base;
  return base && /^#[0-9a-f]{3,6}$/i.test(base) ? shade(base, k) : '#5a4032';
}

function shade(hex, k) {
  const key = hex + k;
  if (shadeCache.has(key)) return shadeCache.get(key);
  let h = String(hex).replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return hex;
  const out = '#' + [0, 2, 4].map(i => {
    const c = parseInt(h.slice(i, i + 2), 16);
    return Math.round(Math.min(255, k <= 1 ? c * k : c + (255 - c) * (k - 1))).toString(16).padStart(2, '0');
  }).join('');
  shadeCache.set(key, out);
  return out;
}

// 별/반짝이 터지는 칭찬 연출
function burst() {
  const layer = $('#stars');
  const icons = ['⭐', '🌟', '✨', '💖', '🎉'];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('span');
    s.className = 'star';
    s.textContent = icons[i % icons.length];
    const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
    const dist = Math.min(innerWidth, innerHeight) * randFloat(0.3, 0.5);
    s.style.setProperty('--tx', `${Math.cos(ang) * dist}px`);
    s.style.setProperty('--ty', `${Math.sin(ang) * dist}px`);
    s.style.setProperty('--rot', `${randInt(-180, 180)}deg`);
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1400);
  }
}

function toast(html) {
  const layer = $('#toast-layer');
  while (layer.children.length >= 3) layer.firstChild.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

// 설정 언어에 맞춘 아이템 이름 (둘 다: 한글 크게 + 영어 작게)
function itemNames(def) {
  const lang = Store.settings.lang;
  if (lang === 'en') return { main: def.en, sub: '' };
  if (lang === 'ko') return { main: def.ko, sub: '' };
  return { main: def.ko, sub: def.en };
}

// ============================================================
// Store — localStorage 래퍼 (기기 안에만 저장)
// ============================================================
// net.js 는 한 주소로만 불러온다 (주소가 다르면 Firebase 가 두 번 시작되어 오류)
const NET_URL = './net.js?v=38';
// 게임 버전 (index.html 의 game.js?v= 와 같게). 서버가 방 정보에 적어 두면, 더 옛 버전 기기는 새로고침해서 새 버전으로
const GAME_V = 210;
const ART_V = 202; // 🎨 sprites 그림을 바꿨을 때만 올린다 (배포할 때마다 그림을 다시 받지 않게)

// 지금은 모두 한 방에서 논다: ▶ 를 누르면 이 방으로 (열려 있으면 들어가고, 없으면 내가 연다).
// 방 만들기 / 번호 넣기 버튼은 남겨 두되 누를 수 없게 해 둔다. null 로 바꾸면 예전처럼 방을 골라서 논다
// 주소에 ?room=1234 를 붙이면 그 방으로 (테스트할 때 노는 사람들 방에 섞이지 않게)
const HOME_ROOM = '1111'; // 늘 켜져 있는 우리 서버. 다른 번호는 찾는 사람이 있을 때 메인 서버가 열어 준다 (Game.hostChannels)
let ONE_ROOM = (new URLSearchParams(location.search).get('room') || '').match(/^(?!0000)\d{4}$/)?.[0] || HOME_ROOM; // 첫 화면의 서버 번호로 바뀐다 (Game.setRoom)

// 서버로 켜기: index.html?server=1111 (server/ 폴더의 실행 스크립트가 화면 없는 크롬으로 연다).
// 캐릭터 없이 그 채널의 세상(동물, 아이템, 보스, 바뀐 칸)을 돌리고, 사람 기기는 모두 손님으로 들어온다
const SERVER_CH = (new URLSearchParams(location.search).get('server') || '').match(/^\d{4}$/)?.[0] || null;
// 🖥️ 메인 서버로 켜기: index.html?main=1 (기본 맵을 갖고 있다가 rooms/0000/base 에 올리고, 켜진 채널 서버 목록을 본다)
const MAIN_SRV = new URLSearchParams(location.search).get('main') === '1';

// 채널 기본 맵의 시드: 채널 번호마다 늘 같은 맵 (방에 세상이 없을 때만 쓴다)
function channelSeed() { return BASE_SEED; } // 🗺️ 모든 채널이 같은 기본 맵

// 이 탭에서 하던 여럿이 하기 { mode: 'host'|'guest', code }. 새로고침하면 시작 화면 없이 그 방으로 저절로 다시 간다.
// sessionStorage 라 창을 닫았다 새로 열면 지워져서 시작 화면이 나온다
const Session = {
  KEY: 'bc.session',
  get() { try { return JSON.parse(sessionStorage.getItem(this.KEY)); } catch { return null; } },
  set(v) { try { sessionStorage.setItem(this.KEY, JSON.stringify(v)); } catch { /* 저장 불가 */ } },
  clear() { try { sessionStorage.removeItem(this.KEY); } catch { /* 저장 불가 */ } },
  // 게임이 스스로 새로고침할 때만 (새 버전, 새 맵) 그 방으로 바로 다시 간다. 사람이 F5 하면 시작 화면 (같은 컴퓨터로 다른 사람이 들어올 수 있게)
  reload() {
    try { sessionStorage.setItem('bc.resume', '1'); } catch { /* 저장 불가 */ }
    location.reload();
  },
  takeResume() {
    try { const v = sessionStorage.getItem('bc.resume'); sessionStorage.removeItem('bc.resume'); return v === '1'; } catch { return false; }
  },
};

// 이 탭의 이름 / 모양 (sessionStorage: 새로고침해도 남고, 탭마다 따로). 한 기기에서 여러 탭으로 놀아도 F5 하면 그 탭 사람으로.
// 새 탭은 이 기기에서 마지막으로 쓴 것(localStorage)으로 시작
const TabStore = {
  get(key, fallback) {
    try { const v = sessionStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* 저장 불가 */ } },
};

// room: 지난번 방 번호 { host: 내가 만든 방, join: 들어간 방 } (새로고침해도 같은 번호로)
const KEYS = { quiz: 'bc.quiz', room: 'bc.room', settings: 'bc.settings', stats: 'bc.stats', log: 'bc.log', csv: 'bc.wordsCsv', look: 'bc.look', name: 'bc.name', gender: 'bc.gender', world: 'bc.world' };

const Store = {
  settings: null,

  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 저장 불가(사생활 보호 모드 등) */ }
  },

  // 저장된 설정 + URL 파라미터(?lang=ko&level=1&strict=loose&stt=0)
  // URL 파라미터는 이번 실행에만 적용하고 저장하지 않는다
  loadSettings() {
    const s = { ...CONFIG.DEFAULT_SETTINGS, ...this.get(KEYS.settings, {}) };
    const q = new URLSearchParams(location.search);
    if (['ko', 'en', 'both'].includes(q.get('lang'))) s.lang = q.get('lang');
    const lv = parseInt(q.get('level'), 10);
    if (lv >= 1 && lv <= 3) s.maxLevel = lv;
    if (CONFIG.JUDGE_THRESHOLDS[q.get('strict')]) s.strictness = q.get('strict');
    if (q.has('stt')) s.stt = q.get('stt') !== '0';
    this.settings = s;
  },

  logAttempt(entry) {
    const log = this.get(KEYS.log, []);
    log.push({ t: Date.now(), ...entry });
    this.set(KEYS.log, log.slice(-CONFIG.LOG_LIMIT));
  },

  recordResult(word, method, tries) {
    const stats = this.get(KEYS.stats, {});
    const s = stats[word.id] || (stats[word.id] = { word: word.word, lang: word.lang, seen: 0, correct: 0, firstTry: 0, follow: 0, tap: 0 });
    s.seen++;
    if (method === 'speech') {
      s.correct++;
      if (tries === 0) s.firstTry++;
    } else if (method.startsWith('follow')) s.follow++;
    else s.tap++;
    s.last = Date.now();
    this.set(KEYS.stats, stats);
  },
};

// ============================================================
// Words — words.csv 로드 (부모가 불러온 CSV 가 localStorage 에 있으면 우선)
// ============================================================
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row);
      row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(f => f.trim()));
}

function parseWords(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  const col = name => head.indexOf(name);
  const cId = col('id'), cWord = col('word'), cLang = col('lang'), cEmoji = col('emoji'),
    cLevel = col('level'), cCat = col('category'), cAlts = col('alts');
  if (cWord < 0 || cLang < 0) {
    console.warn('[Words] CSV 에 word, lang 컬럼이 필요해요');
    return [];
  }
  const words = [];
  rows.slice(1).forEach((r, i) => {
    const get = c => (c >= 0 && r[c] != null ? r[c].trim() : '');
    const word = get(cWord), lang = get(cLang).toLowerCase();
    if (!word || !LANG_CODE[lang]) {
      console.warn(`[Words] ${i + 2}번째 줄 건너뜀:`, r.join(','));
      return;
    }
    words.push({
      id: get(cId) || `${lang}-${word}`,
      word,
      lang,
      emoji: get(cEmoji),
      level: clamp(parseInt(get(cLevel), 10) || 1, 1, 3),
      category: get(cCat),
      alts: get(cAlts).split('|').map(s => s.trim()).filter(Boolean),
    });
  });
  return words;
}

const Words = {
  all: [],
  source: 'default',
  lastId: null,
  nextLang: 'ko',

  async load() {
    const custom = Store.get(KEYS.csv, null);
    if (custom) {
      const words = parseWords(custom);
      if (words.length) {
        this.all = words; this.source = 'custom';
        console.log(`[Words] 부모가 불러온 CSV 사용: ${words.length}개`);
        return;
      }
    }
    const res = await fetch('words.csv', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`words.csv ${res.status}`);
    this.all = parseWords(await res.text());
    this.source = 'default';
    console.log(`[Words] words.csv 사용: ${this.all.length}개`);
  },

  // level 은 누적: maxLevel 2 → level 1~2
  pool(lang) {
    return this.all.filter(w => w.level <= Store.settings.maxLevel && (!lang || w.lang === lang));
  },

  // emoji 가 주어지면 같은 그림의 단어를 우선 (예: 거미를 잡으면 "거미" 카드)
  pick({ emoji } = {}) {
    let lang = Store.settings.lang;
    if (lang === 'both') {
      lang = this.nextLang;
      this.nextLang = lang === 'ko' ? 'en' : 'ko';
    }
    let pool = this.pool(lang);
    if (!pool.length) pool = this.pool();
    if (!pool.length) pool = this.all;
    if (emoji) {
      const match = pool.find(w => stripVS(w.emoji) === stripVS(emoji));
      if (match) return this.remember(match);
    }
    // TODO(4단계): 자주 틀리는 단어 가중치
    const choices = pool.length > 1 ? pool.filter(w => w.id !== this.lastId) : pool;
    return this.remember(choices[Math.floor(Math.random() * choices.length)]);
  },

  remember(w) { this.lastId = w.id; return w; },
};

// ============================================================
// Book — 📒 단어장 (이름마다): 한 번에 2번 맞힌 낱말은 다시 안 나오고, 그 낱말이 들어간 문장이 짧은 것부터 차례로 (맞힐 때마다 다음 문장).
//        틀리면 답을 한 번 읽어 주고 (따라 맞힐 수 있게) 다음 카드로 다시 나온다. 기기(localStorage) + 클라우드 rooms/0000/book/{이름}
// ============================================================
const BOOK_OK = 2; // 한 번에 맞힌 횟수가 이만큼이면 낱말은 다 익힘 → 문장으로
const Book = {
  ladders: {}, // 낱말 → [문장1, 문장2, ...] (word-sentences.txt)
  data: { w: {} }, // { w: { 사과: { ok: 한 번에 맞힌 수, lv: 다음 문장 번호, miss: 다시 볼 것, n: 본 수, t } }, t }
  name: '',
  lastId: null,

  async load() {
    try {
      const res = await fetch('word-sentences.txt', { cache: 'no-cache' });
      if (!res.ok) return;
      for (const line of (await res.text()).split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) continue;
        const [w, ...ss] = t.split('|').map(x => x.trim()).filter(Boolean);
        if (w && ss.length) this.ladders[w] = ss;
      }
      console.log(`[Book] 문장 ${Object.keys(this.ladders).length}낱말`);
    } catch (err) { console.warn('[Book] word-sentences.txt 못 읽음', err); }
  },

  key() { return `bc.book.${this.name}`; },

  // 들어갈 때: 이 이름의 단어장 (기기와 클라우드 중 새것)
  async open(name) {
    this.name = name || '';
    const local = Store.get(this.key(), null);
    const cloud = await Promise.race([import(NET_URL).then(Net => Net.loadBook(this.name)), delay(5000).then(() => null)]).catch(() => null);
    const best = [local, cloud].filter(b => b && b.w).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
    this.data = best || { w: {} };
    console.log(`[Book] ${this.name}: 익힌 낱말 ${this.list().filter(x => x.done).length}개`);
  },

  save() {
    this.data.t = Date.now();
    Store.set(this.key(), this.data);
    if (this.name) import(NET_URL).then(Net => Net.saveBook(this.name, this.data)).catch(err => console.warn('[Book] 클라우드 저장 실패', err));
  },

  // 이 낱말로 낼 카드 (낱말 → 다 익혔으면 다음 문장 → 문장도 다 했으면 null)
  cardFor(word) {
    const w = Words.all.find(x => x.word === word);
    if (!w) return null;
    const r = this.data.w[word];
    if (!r || (r.ok | 0) < BOOK_OK) return { ...w, book: word, stage: 0 };
    const lad = this.ladders[word] || [];
    if ((r.lv | 0) >= lad.length) return null;
    return { id: `b:${word}:${r.lv | 0}`, word: lad[r.lv | 0], lang: w.lang, emoji: w.emoji, level: 0, alts: [], book: word, stage: (r.lv | 0) + 1 };
  },

  // 다음 카드: 1) 지난번에 틀린 것 (오래된 것부터) 2) 잡은 몬스터 그림의 낱말 3) 아무거나 (방금 것 말고)
  next(emoji) {
    const missed = Object.entries(this.data.w).filter(([, r]) => r.miss).sort((a, b) => (a[1].t || 0) - (b[1].t || 0));
    for (const [word] of missed) { const c = this.cardFor(word); if (c && c.id !== this.lastId) return this.remember(c); }
    if (emoji) {
      const w = Words.all.find(x => stripVS(x.emoji) === stripVS(emoji));
      const c = w && this.cardFor(w.word);
      if (c) return this.remember(c);
    }
    const words = [...new Set(Words.pool().map(w => w.word))];
    let cards = words.map(w => this.cardFor(w)).filter(Boolean);
    if (cards.length > 1) cards = cards.filter(c => c.id !== this.lastId);
    if (cards.length) return this.remember(cards[Math.floor(Math.random() * cards.length)]);
    return Words.pick(emoji ? { emoji } : {}); // 다 익혔다: 아무 낱말이나
  },
  remember(c) { this.lastId = c.id; Words.lastId = c.id; return c; },

  // 카드 결과: 한 번에 맞힘 → 한 걸음 앞으로, 틀렸었음 → 다음 카드로 다시
  result(card, res) {
    if (!card || !card.book || !res) return;
    const r = this.data.w[card.book] ||= { ok: 0, lv: 0, n: 0 };
    r.n = (r.n | 0) + 1;
    r.t = Date.now();
    const first = res.method === 'speech' && !res.tries;
    if (first) {
      r.miss = false;
      if (card.stage === 0) {
        r.ok = (r.ok | 0) + 1;
        if (r.ok === BOOK_OK) { toast(`📒 ${card.emoji || ''} ${card.word} ${tr('다 익혔어요! 다음엔 문장으로', 'learned! Sentences next')}`); Sfx.levelUp?.(); }
      } else {
        r.lv = (r.lv | 0) + 1;
        if (r.lv >= (this.ladders[card.book] || []).length) toast(`🏆 ${card.emoji || ''} ${card.book} ${tr('문장까지 다 했어요!', 'all sentences done!')}`);
      }
    } else if (res.tries > 0 || String(res.method).startsWith('follow')) r.miss = true;
    this.save();
    if (Game.bookOpen) Game.renderBook();
  },

  // 단어장 목록 (보여 주기 / 파일)
  list() {
    return Object.entries(this.data.w).map(([word, r]) => {
      const w = Words.all.find(x => x.word === word) || {}, lad = this.ladders[word] || [];
      const done = (r.ok | 0) >= BOOK_OK;
      return { word, emoji: w.emoji || '', ok: r.ok | 0, lv: Math.min(r.lv | 0, lad.length), max: lad.length, done, all: done && (r.lv | 0) >= lad.length,
        next: done ? lad[r.lv | 0] || '' : '', miss: !!r.miss, n: r.n | 0, t: r.t || 0 };
    }).sort((a, b) => b.t - a.t);
  },

  // ⬇️ 단어장 파일 (CSV, 엑셀로 열린다)
  download() {
    const q = v => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [['낱말', '그림', '한번에맞춘수', '익힘', '문장단계', '문장수', '다음문장', '다시볼것', '본횟수', '마지막']];
    for (const x of this.list()) rows.push([x.word, x.emoji, x.ok, x.done ? 'O' : '', x.lv, x.max, x.next, x.miss ? 'O' : '', x.n, x.t ? new Date(x.t).toLocaleString('ko-KR') : '']);
    const csv = '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `단어장_${this.name || '이름없음'}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },
};

// ============================================================
// Sentences — 📝 문장 읽기 (1분마다 "계속하려면 읽어요!"). 띄어쓰기 빼고 8글자까지, 게임과 상관없는 한글 공부 문장.
//             정해 둔 문장 + 낱말 조각을 맞춰 만든 문장 중에서 아무거나 (최근 것은 다시 안 나오게)
// ============================================================
const SENTENCE_MAX = 8;
const SENTENCE_FIXED = [
  '엄마 아빠 사랑해요', '안녕하세요', '고맙습니다', '잘 먹겠습니다', '잘 자요', '좋은 아침이에요',
  '나는 할 수 있어', '우리 같이 놀자', '사이좋게 놀아요', '하늘이 파래요', '꽃이 예뻐요', '해가 떴어요',
  '비가 와요', '눈이 와요', '바람이 불어요', '별이 반짝반짝', '달님 안녕', '밥을 먹어요', '손을 씻어요',
  '이를 닦아요', '책을 읽어요', '물을 마셔요', '신발을 신어요', '옷을 입어요', '그림을 그려요',
  '노래를 불러요', '새가 날아요', '물고기가 헤엄쳐요', '나비가 날아요', '사과가 맛있어요', '우유를 마셔요',
  '오늘은 즐거워', '나는 멋진 아이', '같이 가요', '내가 도와줄게', '미안해 괜찮아', '참 잘했어요',
];
const SENTENCE_PARTS = {
  people: ['엄마', '아빠', '할머니', '할아버지', '친구', '선생님', '형', '누나', '언니', '오빠', '동생'],
  animals: ['강아지', '고양이', '토끼', '오리', '병아리', '곰', '사자', '돼지', '하마'],
  // 사람 + 하는 일 ("엄마가 웃어요"), 사람에게 하는 말 ("아빠 고마워요"), 함께 ("친구랑 놀아요")
  doing: ['웃어요', '노래해요', '춤춰요', '책을 읽어요', '밥을 먹어요', '잠을 자요', '안아 줘요'],
  toYou: ['사랑해요', '고마워요', '안녕', '최고예요', '보고 싶어요'],
  together: ['놀아요', '걸어요', '같이 가요', '노래해요'],
  animalDoing: ['뛰어요', '자요', '먹어요', '놀아요', '귀여워요', '하품해요'],
};
const SENTENCE_EN = ['I love you', 'Good morning', 'Thank you', 'I am happy', 'Let us play', 'I can do it', 'The sky is blue', 'Good night'];

const Sentences = {
  recent: [],
  custom: null, // sentences.txt 에 부모가 적어 둔 문장 (있으면 이것만 나온다)

  // sentences.txt: 한 줄에 한 문장. 빈 줄과 # 으로 시작하는 줄은 건너뛴다. 파일이 없거나 비어 있으면 원래 문장
  async load() {
    try {
      const res = await fetch('sentences.txt', { cache: 'no-cache' });
      if (!res.ok) return;
      const list = (await res.text()).split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
      if (list.length) { this.custom = [...new Set(list)]; this.recent = []; }
      console.log(`[Sentences] sentences.txt 사용: ${list.length}개`);
    } catch (err) { console.log('[Sentences] sentences.txt 없음, 원래 문장 사용', err); }
  },

  all() {
    const P = SENTENCE_PARTS, out = [...SENTENCE_FIXED];
    for (const w of P.people) {
      for (const d of P.doing) out.push(`${josa(w, '이', '가')} ${d}`);
      for (const d of P.toYou) out.push(`${w} ${d}`);
      for (const d of P.together) out.push(`${josa(w, '이랑', '랑')} ${d}`);
    }
    for (const a of P.animals) for (const d of P.animalDoing) out.push(`${josa(a, '이', '가')} ${d}`);
    return [...new Set(out)].filter(s => s.replace(/\s/g, '').length <= SENTENCE_MAX);
  },

  // 카드에 보여 줄 문장 (Card.show 가 받는 단어 모양)
  pick() {
    const en = Store.settings.lang === 'en';
    if (!this.pool) this.pool = this.all();
    // 정해 둔 문장 반, 맞춰 만든 문장 반 (만든 것이 훨씬 많아서 섞기만 하면 정해 둔 문장이 잘 안 나온다)
    const pool = en ? SENTENCE_EN : this.custom ? this.custom : Math.random() < 0.5 ? SENTENCE_FIXED : this.pool.filter(x => !SENTENCE_FIXED.includes(x));
    const choices = pool.filter(s => !this.recent.includes(s));
    const text = choices[Math.floor(Math.random() * choices.length)] || pool[0];
    this.recent = [text, ...this.recent].slice(0, Math.min(20, pool.length - 1));
    return { id: `s:${text}`, word: text, lang: en ? 'en' : 'ko', emoji: '📝', level: 0, alts: [] };
  },
};

// ============================================================
// Quiz — 1분마다 퀴즈를 돌아가며: 1) 📝 한글 문장 → 2) 🔢 산수 (더하기와 곱하기를 번갈아) → 3) 🔤 알파벳 읽기
//        산수와 알파벳은 처음엔 쉽게, 한 번에 맞히면 조금씩 어렵게 (3번 연속 → 한 단계 위, 따라 읽기로 넘기면 한 단계 아래)
// ============================================================
const QUIZ_KINDS = ['sentence', 'math', 'abc'];
const QUIZ_MAX_LV = 5;

// 말한 것에서 숫자 찾기: "24", "이십사", "스물넷" → [24]
function spokenNumbers(text) {
  const s = (text || '').replace(/\s/g, ''), out = [];
  for (const m of s.match(/\d+/g) || []) out.push(Number(m));
  // 한자어 수: 백/십/일~구 (이십사, 백이, 칠)
  const D = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 };
  for (const m of s.matchAll(/(?:([이삼사오육칠팔구])?백)?(?:([이삼사오육칠팔구])?십)?([일이삼사오육륙칠팔구])?/g)) {
    if (!m[0]) continue;
    out.push((m[0].includes('백') ? (m[1] ? D[m[1]] : 1) * 100 : 0) + (m[0].includes('십') ? (m[2] ? D[m[2]] : 1) * 10 : 0) + (m[3] ? D[m[3]] : 0));
  }
  if (/영|공/.test(s)) out.push(0);
  // 고유어 수: 열, 스물, 서른 ... + 하나~아홉 (스물넷, 열둘, 아홉)
  const TENS = { 열: 10, 스물: 20, 스무: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60, 일흔: 70, 여든: 80, 아흔: 90 };
  const ONES = { 하나: 1, 한: 1, 둘: 2, 두: 2, 셋: 3, 세: 3, 석: 3, 넷: 4, 네: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9 };
  const re = new RegExp(`(${Object.keys(TENS).join('|')})?(${Object.keys(ONES).sort((a, b) => b.length - a.length).join('|')})?`, 'g');
  for (const m of s.matchAll(re)) if (m[0]) out.push((TENS[m[1]] || 0) + (ONES[m[2]] || 0));
  return out;
}
// 숫자 뒤 조사 (12는, 3은): 끝소리에 받침이 있으면 '은'
const numJosa = n => (n % 10 === 0 || [1, 3, 6, 7, 8].includes(n % 10) ? '은' : '는');

const ABC_NAMES = {
  a: ['에이', '애이', '에'], b: ['비', '삐'], c: ['씨', '시'], d: ['디', '띠'], e: ['이'], f: ['에프', '애프', '에후'], g: ['지', '쥐'],
  h: ['에이치', '에이취', '에치', '에취'], i: ['아이'], j: ['제이', '재이'], k: ['케이', '캐이'], l: ['엘', '앨'], m: ['엠', '앰'],
  n: ['엔', '앤'], o: ['오'], p: ['피'], q: ['큐'], r: ['알', '아르'], s: ['에스', '애스'], t: ['티'], u: ['유'],
  v: ['브이', '뷔', '부이', '비이'], w: ['더블유', '더블류', '더블', '떠블유', '더유'], x: ['엑스', '액스', '엑쓰', '익스'], y: ['와이', '와'], z: ['지', '제트', '쥐', '즤', '젯', '지이'],
};
// 영어로 알아들었을 때 (B → "bee", C → "see")
const ABC_EN = {
  a: ['ay', 'eh', 'hey'], b: ['be', 'bee'], c: ['see', 'sea', 'si'], d: ['dee', 'the'], e: ['ee'], f: ['ef', 'eff'], g: ['gee', 'ji'],
  h: ['age', 'eich', 'each'], i: ['eye', 'ai'], j: ['jay'], k: ['kay', 'okay', 'ok'], l: ['el', 'elle', 'al'], m: ['em'], n: ['en', 'and'],
  o: ['oh', 'owe'], p: ['pee', 'pea'], q: ['queue', 'cue', 'kyu'], r: ['are', 'our'], s: ['es', 'ess', 'yes'], t: ['tea', 'tee'],
  u: ['you', 'yu'], v: ['vee', 'we'], w: ['double'], x: ['ex', 'axe'], y: ['why'], z: ['zee', 'zed'],
};
// 발음이 서툴러도: 센소리/된소리는 예사소리로 (피 = 비, 티 = 디), ㅐ = ㅔ 로 보고 자모가 60% 넘게 같으면 맞음
const ABC_SOFT = { 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅍ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ', 'ㅊ': 'ㅈ', 'ㅐ': 'ㅔ', 'ㅒ': 'ㅖ' };
function abcHeard(heard, ch) {
  const soft = t => Array.from(Judge.toJamo(t)).map(j => ABC_SOFT[j] || j).join('');
  const toks = (heard || '').normalize('NFC').toLowerCase().split(/[\s.,!?~]+/).map(t => t.replace(/[^\p{L}]/gu, '')).filter(Boolean);
  const en = ABC_EN[ch], ko = ABC_NAMES[ch].map(soft);
  const raw = [...toks.slice(0, 3), toks.join('')], cands = [...raw];
  for (const t0 of raw) cands.push(t0.replace(/(이에요|에요|예요|이요|요|이야|야|입니다)$/, '')); // "에이요" → "에이"도 "에"도
  for (const t of new Set(cands.filter(Boolean))) {
    if (t === ch || t === ch + ch || en.includes(t)) return true;
    if (/^[a-z]+$/.test(t)) continue;
    const syl = Array.from(t);
    for (const nm of ko) {
      const n = ABC_NAMES[ch][ko.indexOf(nm)].length;
      if (syl.length > n + 1) continue; // 긴 말 속의 우연은 빼고 (비행기 ≠ B)
      for (let len = Math.max(1, n - 1); len <= n + 1; len++) {
        for (let i = 0; i + len <= syl.length; i++) {
          const js = soft(syl.slice(i, i + len).join(''));
          if (js === nm || 1 - Judge.lev(js, nm) / Math.max(js.length, nm.length) >= 0.6) return true;
        }
      }
    }
  }
  return false;
}
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

const Quiz = {
  get st() {
    if (!this._st) this._st = Object.assign({ turn: 0, add: 1, mul: 1, abc: 1, addN: 0, mulN: 0, abcN: 0, mathOp: 'add' }, Store.get(KEYS.quiz, {}) || {});
    return this._st;
  },
  save() { Store.set(KEYS.quiz, this.st); },

  // 다음 퀴즈 종류 (영어 설정이면 문장만)
  nextKind() {
    if (Store.settings.lang === 'en') return 'sentence';
    const k = QUIZ_KINDS[this.st.turn % QUIZ_KINDS.length];
    this.st.turn = (this.st.turn + 1) % QUIZ_KINDS.length;
    this.save();
    return k;
  },

  // 더하기: 1 (8+5, 12+13 받아올림 없음) → 2 (두 자리 받아올림 없음) → 3 (두 자리 + 한 자리 받아올림) → 4 (두 자리 받아올림, 100 안쪽) → 5 (두 자리끼리 아무거나)
  // 곱하기: 1 (2~3 x 2~3) → 2 (2~5 단, 5까지) → 3 (2~9 단, 5까지) → 4 (구구단) → 5 (11~19 x 2~5)
  makeMath() {
    const st = this.st, op = st.mathOp;
    st.mathOp = op === 'add' ? 'mul' : 'add';
    this.save();
    const lv = st[op];
    let a, b;
    if (op === 'add') {
      const noCarry = (lo, hi) => { do { a = rint(lo, hi); b = rint(lo, hi); } while ((a % 10) + (b % 10) > 9); };
      if (lv <= 1) { if (Math.random() < 0.5) { a = rint(2, 9); b = rint(2, 9); } else noCarry(10, 15); }
      else if (lv === 2) noCarry(10, 39);
      else if (lv === 3) { do { a = rint(11, 49); b = rint(3, 9); } while ((a % 10) + b < 10); }
      else if (lv === 4) { do { a = rint(12, 59); b = rint(12, 39); } while ((a % 10) + (b % 10) < 10 || a + b >= 100); }
      else { a = rint(10, 99); b = rint(10, 99); }
    } else {
      if (lv <= 1) { a = rint(2, 3); b = rint(2, 3); }
      else if (lv === 2) { a = rint(2, 5); b = rint(2, 5); }
      else if (lv === 3) { a = rint(2, 9); b = rint(2, 5); }
      else if (lv === 4) { a = rint(2, 9); b = rint(2, 9); }
      else { a = rint(11, 19); b = rint(2, 5); }
    }
    const ans = op === 'add' ? a + b : a * b, sign = op === 'add' ? '+' : '×', ko = op === 'add' ? '더하기' : '곱하기';
    return {
      id: `q:${op}`, kind: op, word: `${a} ${sign} ${b} = ?`, answer: `${a} ${sign} ${b} = ${ans}`, lang: 'ko', emoji: '🔢', level: lv, alts: [],
      speak: `${a} ${ko} ${b}${numJosa(b)} ${ans}`, ask: `${a} ${ko} ${b}${numJosa(b)}?`, speakLang: 'ko', listen: 'ko',
      check: heard => spokenNumbers(heard).includes(ans),
    };
  },

  // 알파벳: 1 (A~E) → 2 (A~J) → 3 (A~O) → 4 (A~T) → 5 (A~Z), 대문자/소문자 아무거나
  makeAbc() {
    const lv = this.st.abc, n = [5, 10, 15, 20, 26][lv - 1] || 26;
    let ch;
    do { ch = 'abcdefghijklmnopqrstuvwxyz'[rint(0, n - 1)]; } while (ch === this.lastAbc && n > 1);
    this.lastAbc = ch;
    const shown = Math.random() < 0.5 ? ch.toUpperCase() : ch, names = ABC_NAMES[ch];
    return {
      id: 'q:abc', kind: 'abc', word: shown, lang: 'en', emoji: '🔤', level: lv, alts: [],
      speak: names[0], speakLang: 'ko', listen: 'ko',
      check: heard => abcHeard(heard, ch),
    };
  },

  // 맞힌 결과로 난이도 조절
  result(word, res) {
    const key = word.kind, st = this.st;
    if (!key || !(key in st)) return;
    if (res && res.method === 'speech' && res.tries === 0) {
      if (++st[`${key}N`] >= 3) { st[key] = Math.min(QUIZ_MAX_LV, st[key] + 1); st[`${key}N`] = 0; }
    } else if (res && String(res.method).startsWith('follow')) {
      st[key] = Math.max(1, st[key] - 1);
      st[`${key}N`] = 0;
    } else st[`${key}N`] = 0;
    this.save();
    console.log(`[Quiz] ${key} 단계 ${st[key]} (연속 ${st[`${key}N`]})`);
  },
};

// ============================================================
// Judge — 관대한 읽기 판정 (한글은 자모 단위 편집거리)
// ============================================================
const Judge = (() => {
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ',
    'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
  const JONG = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ',
    'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  const isHangul = ch => { const c = ch.charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3; };

  function normalize(s) {
    return (s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  }

  // ---------- 소리 나는 대로 (글자는 달라도 소리가 같으면 같게) ----------
  // 받침 대표음 (닭 → 닥, 꽃 → 꼳, 잎 → 입)
  const REP = {
    'ㄱ': 'ㄱ', 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄱㅅ': 'ㄱ', 'ㄹㄱ': 'ㄱ', 'ㄴ': 'ㄴ', 'ㄴㅈ': 'ㄴ', 'ㄴㅎ': 'ㄴ',
    'ㄷ': 'ㄷ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ',
    'ㄹ': 'ㄹ', 'ㄹㅂ': 'ㄹ', 'ㄹㅅ': 'ㄹ', 'ㄹㅌ': 'ㄹ', 'ㄹㅎ': 'ㄹ', 'ㅁ': 'ㅁ', 'ㄹㅁ': 'ㅁ',
    'ㅂ': 'ㅂ', 'ㅍ': 'ㅂ', 'ㅂㅅ': 'ㅂ', 'ㄹㅍ': 'ㅂ', 'ㅇ': 'ㅇ',
  };
  const TENSE = { 'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' };
  const ASPIRATE = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅂ': 'ㅍ', 'ㅈ': 'ㅊ', 'ㅅ': 'ㅆ' };
  const NASAL = { 'ㄱ': 'ㅇ', 'ㄷ': 'ㄴ', 'ㅂ': 'ㅁ' };
  // 한 글자 단어는 예사소리/된소리/거센소리를 하나로 본다 (아이가 "게"를 "께"처럼 말해도)
  const PLAIN = { 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅍ': 'ㅂ', 'ㅉ': 'ㅈ', 'ㅊ': 'ㅈ', 'ㅆ': 'ㅅ' };

  function syllable(ch) {
    const idx = ch.charCodeAt(0) - 0xAC00;
    return { c: CHO[Math.floor(idx / 588)], v: JUNG[Math.floor((idx % 588) / 28)], f: JONG[idx % 28] };
  }

  // 모음: ㅐ/ㅔ, ㅒ/ㅖ, ㅚ/ㅙ/ㅞ 는 소리가 같고, 자음 뒤 ㅖ 는 ㅔ (계 → 게), 자음 뒤 ㅢ 는 ㅣ (희 → 히)
  function vowel(c, v) {
    if (v === 'ㅐ') v = 'ㅔ';
    if (v === 'ㅒ') v = 'ㅖ';
    if (v === 'ㅗㅣ' || v === 'ㅗㅐ') v = 'ㅜㅔ';
    if (v === 'ㅖ' && c !== 'ㅇ' && c !== 'ㄹ') v = 'ㅔ';
    if (v === 'ㅡㅣ' && c !== 'ㅇ') v = 'ㅣ';
    return v;
  }

  // 한 덩어리(띄어 쓰지 않은 글자들)를 소리 나는 대로: 연음, ㅎ 탈락/거센소리, 비음화, 유음화, 된소리, 구개음화
  function pronounce(chars) {
    const syl = chars.map(syllable);
    for (let i = 0; i < syl.length; i++) {
      const s = syl[i], n = syl[i + 1];
      if (!s.f) continue;
      if (!n) { s.f = REP[s.f] || ''; continue; }
      if (n.c === 'ㅇ') {
        // 받침이 다음 글자 첫소리로 넘어간다 (복어 → 보거, 옷이 → 오시). ㅎ 은 없어진다 (좋아 → 조아)
        if (s.f === 'ㅎ') s.f = '';
        else if (s.f.length === 2) {
          const [first, second] = s.f;
          if (second === 'ㅎ') s.f = first;
          else { s.f = first; n.c = second; }
        } else if (s.f !== 'ㅇ') { n.c = s.f; s.f = ''; }
        if (n.v === 'ㅣ' && (n.c === 'ㄷ' || n.c === 'ㅌ')) n.c = n.c === 'ㄷ' ? 'ㅈ' : 'ㅊ'; // 굳이 → 구지
        continue;
      }
      // ㅎ 이 만나면 거센소리 (좋다 → 조타, 입학 → 이팍)
      if (s.f.endsWith('ㅎ') && ASPIRATE[n.c] && n.c !== 'ㅅ') { n.c = ASPIRATE[n.c]; s.f = s.f.length === 2 ? s.f[0] : ''; continue; }
      if (n.c === 'ㅎ' && (NASAL[REP[s.f]] || s.f === 'ㅈ')) { n.c = ASPIRATE[s.f === 'ㅈ' ? 'ㅈ' : REP[s.f]]; s.f = ''; continue; }
      s.f = REP[s.f] || '';
      if (NASAL[s.f] && (n.c === 'ㄴ' || n.c === 'ㅁ')) s.f = NASAL[s.f]; // 국물 → 궁물
      if (n.c === 'ㄹ') {
        if (s.f === 'ㄴ') s.f = 'ㄹ'; // 신라 → 실라
        else if (s.f !== 'ㄹ') { n.c = 'ㄴ'; if (NASAL[s.f]) s.f = NASAL[s.f]; } // 종로 → 종노
      }
      if (s.f === 'ㄹ' && n.c === 'ㄴ') n.c = 'ㄹ'; // 설날 → 설랄
      if (NASAL[s.f] && TENSE[n.c]) n.c = TENSE[n.c]; // 늑대 → 늑때
    }
    return syl.map(x => x.c + vowel(x.c, x.v) + x.f).join('');
  }

  // "나무" → "ㄴㅏㅁㅜ" (소리 나는 대로, 겹받침/이중모음도 쪼갠다)
  function toJamo(s) {
    let out = '', run = [];
    const flush = () => { if (run.length) out += pronounce(run); run = []; };
    for (const ch of s) {
      if (isHangul(ch)) run.push(ch);
      else { flush(); out += ch; }
    }
    flush();
    return out;
  }

  const plain = j => Array.from(j).map(ch => PLAIN[ch] || ch).join('');

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function similarity(a, b) {
    const ja = toJamo(a), jb = toJamo(b);
    return 1 - levenshtein(ja, jb) / Math.max(ja.length, jb.length, 1);
  }

  // 인식 결과가 정답보다 길면("나모야") 비슷한 길이의 구간들과 비교해 최고점을 쓴다
  function windowSimilarity(target, cand) {
    const t = Array.from(target), c = Array.from(cand);
    if (c.length <= t.length + 1) return similarity(target, cand);
    let best = 0;
    for (let len = Math.max(1, t.length - 1); len <= t.length + 1; len++) {
      for (let i = 0; i + len <= c.length; i++) {
        best = Math.max(best, similarity(target, c.slice(i, i + len).join('')));
      }
    }
    return best;
  }

  function scoreOne(t, c) {
    if (c === t) return { score: 1, how: 'exact' };
    // 글자는 달라도 소리가 같다 (닥 → 닭, 계 → 게)
    if (toJamo(c) === toJamo(t)) return { score: 1, how: 'same-sound' };
    const single = Array.from(t).length === 1 && isHangul(t);
    // 한 글자 단어: 인식 결과 안에 소리가 같은 글자가 있으면 통과 ("게" → "개야")
    if (single && Array.from(c).some(ch => plain(toJamo(ch)) === plain(toJamo(t)))) return { score: 1, how: 'single-char' };
    if (c.includes(t)) return { score: CONFIG.CONTAINS_SCORE, how: 'contains' };
    return { score: windowSimilarity(t, c), how: 'similar' };
  }

  // quiet: 말하는 도중(중간 결과) 판정은 통과할 때만 로그를 남긴다
  function judge(target, candidates, strictness = 'normal', alts = [], quiet = false) {
    const threshold = CONFIG.JUDGE_THRESHOLDS[strictness] ?? CONFIG.JUDGE_THRESHOLDS.normal;
    const targets = [target, ...alts].map(normalize).filter(Boolean);
    let best = { cand: '', score: 0, how: 'none' };
    for (const raw of candidates) {
      const c = normalize(raw);
      if (!c) continue;
      for (const t of targets) {
        const r = scoreOne(t, c);
        if (r.score > best.score) best = { cand: raw, ...r };
      }
    }
    const pass = best.score >= threshold;
    if (quiet && !pass) return { pass, score: best.score, best: best.cand, how: best.how, threshold };
    console.log(`[Judge]${quiet ? '(중간)' : ''} 목표="${target}" 후보=${JSON.stringify(candidates)} → 최고="${best.cand}" ` +
      `점수=${best.score.toFixed(2)} 기준=${threshold} (${best.how}) ${pass ? '✅ 통과' : '❌ 실패'}`);
    return { pass, score: best.score, best: best.cand, how: best.how, threshold };
  }

  return { judge, normalize, toJamo, similarity, lev: levenshtein, pronounce: s => toJamo(normalize(s)) };
})();

// ============================================================
// Sfx — WebAudio 로 만든 부드러운 효과음 (파일 없음)
// ============================================================
const Sfx = {
  ctx: null,
  vol: (() => { const v = Store.get('bc.volume', 0.8); return typeof v === 'number' && v >= 0 && v <= 1 ? v : 0.8; })(), // 효과음 크기 0~1 (이 기기에 저장)
  voice: (() => { const v = Store.get('bc.voiceVol', 0.5); return typeof v === 'number' && v >= 0 && v <= 1 ? v : 0.5; })(), // 🗣️ 목소리 크기 0~1 (따로)

  // 모든 효과음이 지나가는 소리 크기 마디
  out() {
    if (!this.master) { this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination); }
    this.master.gain.value = this.vol * this.vol * 1.25;
    return this.master;
  },

  setVolume(v) {
    this.vol = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
    Store.set('bc.volume', this.vol);
    if (this.master) this.master.gain.value = this.vol * this.vol * 1.25;
  },
  setVoice(v) {
    this.voice = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
    Store.set('bc.voiceVol', this.voice);
    if (this.voice === 0) window.speechSynthesis?.cancel();
  },

  // ⚙️ 설정 단추 (소리 · 단어 카드 · 단어장): 누르면 아래에 🔔 효과음 / 🗣️ 목소리 두 줄 (- 막대 +)
  initVolume() {
    const btn = $('#btn-volume'), pop = $('#volume-pop');
    const get = k => (k === 'voice' ? this.voice : this.vol);
    const put = (k, v) => (k === 'voice' ? this.setVoice(v) : this.setVolume(v));
    const show = () => {
      btn.innerHTML = this.vol === 0 && this.voice === 0 ? '🔇' : '⚙️';
      pop.querySelector('.vol-title').innerHTML = `⚙️ <b>${tr('설정', 'Settings')}</b>`;
      pop.querySelectorAll('.vol-row').forEach(r => {
        const v = get(r.dataset.k);
        r.querySelector('.vol-fill').style.width = `${v * 100}%`;
        r.querySelector('.vol-num').textContent = Math.round(v * 10);
      });
    };
    // 바꾸면 들려준다: 효과음은 딩, 목소리는 짧게 말하기
    let sayT = 0;
    const test = k => {
      this.unlock();
      if (k !== 'voice') { this.pickup(); return; }
      clearTimeout(sayT);
      sayT = setTimeout(() => (Store.settings.lang === 'en' ? Speech.speak('Hello!', 'en') : Speech.speak('안녕!', 'ko')), 250);
    };
    const set = (k, v) => { put(k, v); show(); test(k); };
    btn.addEventListener('pointerdown', e => e.stopPropagation()); // 다시 누르면 닫힌다
    btn.addEventListener('click', e => { e.stopPropagation(); this.click(); Game.showKid(); pop.classList.toggle('hidden'); });
    pop.querySelectorAll('.vol-row').forEach(r => {
      const k = r.dataset.k, bar = r.querySelector('.vol-bar');
      r.querySelector('.vol-down').addEventListener('click', e => { e.stopPropagation(); set(k, get(k) - 0.1); });
      r.querySelector('.vol-up').addEventListener('click', e => { e.stopPropagation(); set(k, get(k) + 0.1); });
      const drag = e => { const b = bar.getBoundingClientRect(); put(k, (e.clientX - b.left) / b.width); show(); };
      bar.addEventListener('pointerdown', e => { e.stopPropagation(); bar.setPointerCapture(e.pointerId); drag(e); });
      bar.addEventListener('pointermove', e => { if (bar.hasPointerCapture(e.pointerId)) drag(e); });
      bar.addEventListener('pointerup', () => test(k));
    });
    pop.addEventListener('pointerdown', e => e.stopPropagation());
    document.addEventListener('pointerdown', () => pop.classList.add('hidden'));
    show();
  },

  unlock() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      this.ctx.resume();
    } catch { this.ctx = null; }
  },

  tone(freq, dur, { type = 'sine', vol = 0.15, delay: wait = 0, to = null } = {}) {
    const ctx = this.ctx;
    if (!ctx || this.vol === 0) return;
    const t0 = ctx.currentTime + wait;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.out());
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  },

  // 버튼을 누르거나 닫을 때 '톡'
  click() { this.tone(700, 0.06, { type: 'triangle', to: 1000, vol: 0.1 }); },
  pickup() { this.tone(660, 0.08); this.tone(990, 0.14, { delay: 0.07 }); },
  // 아이템을 주웠다: 또르릉 올라가는 세 음 (주머니에 들어간 느낌)
  gain() { [784, 988, 1319].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', vol: 0.12, delay: i * 0.06 })); },
  success() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', delay: i * 0.09 })); },
  soft() { this.tone(330, 0.25, { to: 260, vol: 0.1 }); },
  swing() { this.tone(240, 0.12, { type: 'triangle', to: 120, vol: 0.06 }); },
  jump() { this.tone(330, 0.16, { type: 'triangle', to: 660, vol: 0.07 }); },
  door() { this.tone(392, 0.12, { type: 'triangle' }); this.tone(523, 0.18, { type: 'triangle', delay: 0.1 }); },
  hit() { this.tone(180, 0.1, { type: 'square', to: 90, vol: 0.08 }); },
  crit() { this.tone(900, 0.08, { type: 'triangle', to: 1400, vol: 0.07 }); this.tone(420, 0.14, { type: 'square', to: 120, vol: 0.06 }); },
  hurt() { this.tone(440, 0.2, { type: 'triangle', to: 220, vol: 0.1 }); },
  defeat() { [392, 523, 659].forEach((f, i) => this.tone(f, 0.12, { type: 'square', vol: 0.06, delay: i * 0.06 })); },
  // 사사사사: 작고 짧은 화이트 노이즈 발소리. 높은 쪽을 깎아 낮게, 다른 소리보다 훨씬 작게, 자주
  step(left) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = this.noise;
    low.type = 'lowpass';
    low.frequency.value = left ? 1200 : 1500;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(CONFIG.STEP_VOL, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    src.connect(low).connect(gain).connect(this.out());
    src.start(t0);
    src.stop(t0 + 0.09);
  },
  // 물소리 (걸러 낸 잡음): from → to 로 높이가 바뀐다
  wash(dur, { from = 1800, to = 500, vol = 0.12, delay: wait = 0, q = 0.8 } = {}) {
    const ctx = this.ctx;
    if (!ctx || this.vol === 0) return;
    if (!this.hiss) {
      this.hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = ctx.currentTime + wait, src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = this.hiss; src.loop = true;
    band.type = 'bandpass'; band.Q.value = q;
    band.frequency.setValueAtTime(from, t0); band.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0); gain.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur / 4)); gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(band).connect(gain).connect(this.out());
    src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
  },
  // 🎣 낚시: 휙 던지기 / 퐁당 / 톡톡 (입질) / 첨벙첨벙 (물었다!) / 촤악 + 드르륵 (끌어올리기)
  cast() { this.wash(0.32, { from: 700, to: 2600, vol: 0.13, q: 1.4 }); },
  plop() { this.tone(300, 0.09, { to: 720, vol: 0.13 }); this.tone(520, 0.12, { to: 190, vol: 0.12, delay: 0.08 }); this.wash(0.3, { from: 1500, to: 600, vol: 0.09, delay: 0.03 }); },
  nibble() { [0, 0.13].forEach(d => { this.tone(420, 0.06, { to: 660, vol: 0.09, delay: d }); this.wash(0.07, { from: 1800, to: 900, vol: 0.05, delay: d }); }); },
  bite() { this.wash(0.45, { from: 2200, to: 450, vol: 0.22 }); this.tone(500, 0.16, { to: 130, vol: 0.16 }); [880, 1175].forEach((f, i) => this.tone(f, 0.12, { type: 'triangle', vol: 0.13, delay: 0.1 + i * 0.1 })); },
  thrash() { this.wash(0.2, { from: 1500 + Math.random() * 900, to: 600, vol: 0.13 }); },
  reel() { for (let i = 0; i < 9; i++) this.tone(1500 + i * 60, 0.025, { type: 'square', vol: 0.028, delay: i * 0.055 }); this.wash(0.55, { from: 700, to: 2600, vol: 0.2 }); },
  munch() { this.wash(0.07, { from: 2600, to: 1200, vol: 0.12, q: 2 }); this.tone(190, 0.07, { type: 'square', to: 110, vol: 0.04 }); },
  // 두둥! (게임 시작): 낮은 북 두 번 + 반짝 올라가는 소리
  dudung() {
    this.tone(110, 0.22, { type: 'square', to: 70, vol: 0.14 });
    this.tone(82, 0.45, { type: 'square', to: 55, vol: 0.16, delay: 0.26 });
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: 0.08, delay: 0.62 + i * 0.06 }));
  },
  boss() { this.tone(110, 0.6, { type: 'sawtooth', to: 70, vol: 0.08 }); this.tone(147, 0.6, { type: 'sawtooth', to: 90, vol: 0.06, delay: 0.3 }); },
};

// ============================================================
// Speech — TTS(speechSynthesis) + STT(SpeechRecognition)
// ============================================================
const Speech = {
  SR: window.SpeechRecognition || window.webkitSpeechRecognition || null,
  voices: [],
  speaking: false,

  best: {},        // 말 코드(ko-KR) → 고른 목소리
  badVoices: new Set(), // 못 읽은 목소리 (인터넷 목소리가 끊겼을 때 등): 다음부터 빼고 고른다

  init() {
    if (!('speechSynthesis' in window)) return;
    const load = () => { this.voices = speechSynthesis.getVoices(); this.best = {}; };
    load();
    speechSynthesis.addEventListener('voiceschanged', load);
  },

  // 첫 사용자 탭 안에서 한 번 불러줘야 이후 TTS 가 막히지 않는다
  unlock() {
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    } catch { /* 미지원 */ }
  },

  // 기기/브라우저마다 가장 자연스러운 목소리를 점수로 고른다
  //  - Edge: "Microsoft SunHi Online (Natural)" 같은 AI 목소리가 제일 좋다 (영어는 아이 목소리 Ana)
  //  - 아이폰/아이패드/맥: 고품질(Premium) > 향상된(Enhanced) 유나, 장난 목소리(Bubbles, Zarvox 등)는 빼고
  //  - 크롬/안드로이드: Google 목소리
  voiceScore(v, code) {
    const n = v.name, lang = v.lang.replace('_', '-').toLowerCase();
    let sc = lang === code.toLowerCase() ? 10 : 0;
    if (/natural|neural/i.test(n)) sc += 100;
    else if (/premium|고품질|프리미엄/i.test(n)) sc += 90;
    else if (/enhanced|향상/i.test(n)) sc += 80;
    else if (/google/i.test(n)) sc += 60;
    else if (/online/i.test(n)) sc += 50;
    else if (/yuna|유나|samantha|ava|allison|susan|zoe/i.test(n)) sc += 40;
    else if (/microsoft/i.test(n)) sc += 10; // 윈도우 기본 목소리 (Heami, Zira: 딱딱하다)
    if (/sunhi|선히|ana\b|jenny|aria|ava/i.test(n)) sc += 6; // 부드러운 목소리 (Ana 는 아이 목소리)
    if (/multilingual/i.test(n)) sc -= 5;
    if (/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandpa|grandma|eddy|flo|reed|rocko|sandy|shelley/i.test(n)) sc -= 200;
    if (v.default) sc += 1;
    return sc;
  },

  pickVoice(code) {
    if (this.best[code] && !this.badVoices.has(this.best[code].name)) return this.best[code];
    const prefix = code.slice(0, 2).toLowerCase();
    const vs = this.voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(prefix) && !this.badVoices.has(v.name));
    let best = null, bestSc = -Infinity;
    for (const v of vs) { const sc = this.voiceScore(v, code); if (sc > bestSc) { best = v; bestSc = sc; } }
    if (best) {
      this.best[code] = best;
      console.log(`[Speech] ${code} 목소리: ${best.name} (점수 ${bestSc}, 후보 ${vs.length}개)`);
    }
    return best;
  },

  // AI/고품질 목소리는 원래 소리가 자연스러워서 높낮이를 건드리지 않는다
  isNatural(v) { return !!v && /natural|neural|premium|enhanced|고품질|향상|google|online/i.test(v.name); },

  speak(text, lang, retry = true) {
    return new Promise(resolve => {
      if (!('speechSynthesis' in window)) return resolve();
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
      if (Sfx.voice === 0) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = LANG_CODE[lang] || 'ko-KR';
      u.volume = Sfx.voice; // 🗣️ 목소리 크기 (효과음과 따로)
      const voice = this.pickVoice(u.lang);
      if (voice) u.voice = voice;
      const natural = this.isNatural(voice);
      u.rate = natural ? 0.92 : 0.85;
      u.pitch = natural ? 1 : 1.1;
      const t0 = performance.now();
      let done = false;
      // 안드로이드에서 onend 가 안 오는 경우가 있어 시간 제한을 둔다
      const timer = setTimeout(() => finish(), 1500 + text.length * 250);
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        setTimeout(() => { this.speaking = false; resolve(); }, CONFIG.TTS_TAIL_MS);
      };
      u.onend = finish;
      u.onerror = e => {
        // 인터넷 목소리가 바로 실패하면 (오프라인 등) 그 목소리를 빼고 다음으로 좋은 목소리로 한 번 더
        const err = e && e.error;
        if (retry && voice && !done && !['interrupted', 'canceled'].includes(err) && performance.now() - t0 < 3000) {
          console.log(`[Speech] 목소리 실패 (${voice.name}: ${err}), 다른 목소리로`);
          this.badVoices.add(voice.name);
          done = true;
          clearTimeout(timer);
          this.speak(text, lang, false).then(resolve);
          return;
        }
        finish();
      };
      // 카드가 듣는 중에 안내 음성이 나오면 마이크를 잠깐 끈다 (게임 목소리를 아이 말로 듣지 않게). 음성이 끝나면 다시 켜진다
      if (Card.listener) { Card.stopListening(); Card.scheduleListen(300); }
      this.speaking = true;
      speechSynthesis.speak(u);
    });
  },

  // 계속 듣기 (말할 때마다 결과가 온다). stop() 하면 이후 이벤트는 모두 무시된다
  // 한 번 듣고 끝나는 방식은 다시 켜지는 사이에 한 말을 놓치기 쉬워서 continuous 로 둔다
  // 앞의 인식이 아직 다 안 꺼졌으면 꺼질 때까지(최대 1초) 기다렸다가 켠다: 바로 켜면 기기에 따라 아무 소식 없이 멈춘다
  prevEnded: Promise.resolve(),
  listen(lang, h) {
    let live = true, rec = null;
    const handle = { stop() { live = false; try { rec && rec.abort(); } catch { /* 이미 끝남 */ } } };
    Promise.race([this.prevEnded, delay(1000)]).then(() => { if (live) rec = this.startRec(lang, h, () => live, () => { live = false; }); });
    return handle;
  },

  startRec(lang, h, isLive, kill) {
    const rec = new this.SR();
    let markEnded;
    this.prevEnded = new Promise(r => { markEnded = r; });
    rec.lang = LANG_CODE[lang];
    rec.continuous = true;
    rec.interimResults = true; // 말하는 도중 글자를 보여주고, 맞으면 바로 통과
    rec.maxAlternatives = CONFIG.MAX_ALTERNATIVES;
    const guard = fn => (...args) => { if (isLive()) fn(...args); };
    rec.onstart = guard(() => { console.log(`[Speech] 듣기 시작 (${rec.lang})`); h.onStart?.(); });
    rec.onsoundstart = guard(() => h.onSound());
    rec.onspeechstart = guard(() => h.onSound());
    rec.onresult = guard(e => {
      // 이번에 말한 부분(resultIndex 이후)만 본다. 여러 조각이면 이어 붙인 것도 후보로 넣는다
      const parts = Array.from(e.results).slice(e.resultIndex);
      const alts = [];
      if (parts.length > 1) alts.push(parts.map(res => res[0].transcript).join(''));
      for (const res of parts) for (let i = 0; i < res.length; i++) alts.push(res[i].transcript);
      const final = parts.every(res => res.isFinal);
      if (final) console.log('[Speech] 들은 말:', alts);
      h.onResult(alts, final);
    });
    rec.onerror = guard(e => h.onError(e.error));
    rec.onend = () => { markEnded(); if (isLive()) { kill(); h.onEnd(); } };
    try {
      rec.start();
    } catch (err) {
      markEnded();
      setTimeout(guard(() => { h.onError('start-failed'); kill(); h.onEnd(); }), 0);
    }
    return rec;
  },
};

// ============================================================
// Meter — 🎤 주변에 소리 크기를 보여준다 (마이크가 내 목소리를 듣고 있는지 확인용)
// 안드로이드는 마이크를 두 곳에서 동시에 쓰면 음성 인식이 실패할 수 있어 끈다
// ============================================================
const Meter = {
  enabled: !/Android/i.test(navigator.userAgent),
  stream: null,
  analyser: null,
  source: null,
  data: null,
  level: 0,

  async start() {
    if (!this.enabled || this.stream || !Sfx.ctx || !navigator.mediaDevices) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!Card.active || Card.passed) { stream.getTracks().forEach(tr => tr.stop()); return; }
      this.stream = stream;
      this.source = Sfx.ctx.createMediaStreamSource(stream);
      this.analyser = Sfx.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.data = new Uint8Array(this.analyser.fftSize);
      this.source.connect(this.analyser);
    } catch (err) {
      console.warn('[Meter] 사용 안 함:', err.name);
      this.enabled = false;
    }
  },

  stop() {
    if (this.stream) this.stream.getTracks().forEach(tr => tr.stop());
    if (this.source) this.source.disconnect();
    this.stream = this.source = this.analyser = null;
    this.level = 0;
  },

  // 0~1 (조용한 말소리도 보이도록 크게 키운다)
  read() {
    if (!this.analyser) return 0;
    this.analyser.getByteTimeDomainData(this.data);
    let sum = 0;
    for (const v of this.data) sum += ((v - 128) / 128) ** 2;
    const rms = Math.sqrt(sum / this.data.length);
    this.level = Math.max(Math.min(1, rms * 6), this.level * 0.85);
    return this.level;
  },
};

// ============================================================
// Card — 단어 카드 읽기
//   speech : 음성 인식으로 판정 (최대 3번)
//   follow : 3번 실패 → 읽어준 뒤 소리만 나도 통과 (또는 ✅)
//   tap    : 마이크 불가 → ✅ 누르면 통과
// ============================================================
const Card = {
  el: null,
  active: false,
  passed: false,
  word: null,
  mode: 'speech',
  tries: 0,
  heard: false,
  gotAttempt: false,
  quickEnds: 0,
  startedAt: 0,
  listener: null,
  hintTimer: null,
  restartTimer: null,
  resolve: null,

  init() {
    this.el = {
      overlay: $('#card-overlay'), card: $('#card'), word: $('#card-word'), reveal: $('#card-reveal'),
      praise: $('#card-praise'), follow: $('#card-follow'), speaker: $('#btn-speaker'), mic: $('#mic'),
      pass: $('#btn-pass'), heard: $('#card-heard'), status: $('#card-status'),
    };
    this.el.pass.addEventListener('click', () => this.tapPass());
    document.addEventListener('visibilitychange', () => {
      if (!this.active || this.passed) return;
      if (document.hidden) this.stopListening();
      else this.scheduleListen(300);
    });
  },

  show(word) {
    Object.assign(this, {
      active: true, passed: false, word, tries: 0, heard: false, gotAttempt: false, quickEnds: 0, stuck: 0,
      mode: Game.tapMode ? 'tap' : 'speech',
    });
    // 15초 동안 아무 말도 못 알아들으면 (마이크 문제 등) 따라 읽기로: 낱말을 읽어 주고 넘어가기 단추가 보인다
    clearTimeout(this.noHearTimer);
    this.noHearTimer = setTimeout(() => {
      if (this.active && !this.passed && this.word === word && this.mode === 'speech' && !this.gotAttempt) {
        console.warn('[Card] 15초 동안 못 들음: 따라 읽기로');
        this.enterFollow();
      }
    }, 15000);
    const e = this.el;
    e.card.className = `card lang-${word.lang}`;
    e.word.textContent = word.word;
    e.word.lang = word.lang;
    e.reveal.textContent = '';
    e.praise.textContent = '';
    e.heard.textContent = '';
    e.follow.textContent = `👂 ${FOLLOW_TEXT[word.speakLang || word.lang]}`;
    e.overlay.classList.remove('hidden');
    this.fitWord();
    this.updateUI();
    this.setHint(false);
    this.scheduleListen(CONFIG.LISTEN_START_DELAY_MS);
    if (!Game.tapMode) Meter.start();
    console.log(`[Card] 표시 "${word.word}" (${word.lang}, level ${word.level}) 모드=${this.mode}`);
    return new Promise(res => { this.resolve = res; });
  },

  // 글자를 카드 폭에 맞춰 최대한 크게
  fitWord(mult = 1) {
    if (!this.word) return;
    const len = Array.from(this.word.word).length;
    const perChar = this.word.lang === 'ko' ? 1.05 : 0.62;
    const maxW = this.el.card.clientWidth * 0.88;
    const base = Math.min(innerWidth, innerHeight) * 0.3;
    this.el.word.style.fontSize = `${Math.min(base, maxW / (len * perChar)) * mult}px`;
  },

  updateUI() {
    const e = this.el;
    e.card.classList.toggle('follow-mode', this.mode === 'follow');
    e.follow.classList.toggle('hidden', this.mode !== 'follow');
    e.pass.classList.toggle('hidden', this.mode === 'speech');
    // 부모 확인용: 탭 모드가 된 이유
    e.status.textContent = Game.tapMode ? `🎤✖ ${Game.tapReason}` : '';
    if (!this.listener) this.setMic(this.micIdleState());
  },

  micIdleState() { return Game.tapMode ? 'off' : 'idle'; },
  setMic(state) { this.el.mic.dataset.state = state; },
  setHint(on) { this.el.speaker.classList.toggle('hint', on); },

  canListen() {
    return this.active && !this.passed && !Game.tapMode && this.mode !== 'tap' &&
      !Speech.speaking && !document.hidden && !this.listener;
  },

  scheduleListen(ms) {
    clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => this.listen(), ms);
  },

  listen() {
    // 안내 음성이 나오는 중이면 (용을 잡자마자 "황금 나무가 생겼어요" 등) 끝난 뒤 다시
    if (Speech.speaking && this.active && !this.passed && !this.listener) { this.scheduleListen(300); return; }
    if (!this.canListen()) return;
    this.startedAt = performance.now();
    this.heard = false;
    let started = false;
    // 지킴이: 켰는데 3.5초 안에 "듣기 시작" 소식이 없으면 멈춘 것 → 끄고 다시 켠다
    clearTimeout(this.watchTimer);
    const listener = this.listener = Speech.listen(this.word.listen || this.word.lang, {
      onStart: () => { started = true; },
      onSound: () => {
        this.heard = true;
        if (!this.el.heard.textContent) this.el.heard.textContent = '🗣️ …';
      },
      onResult: (alts, final) => this.onResult(alts, final),
      onError: err => this.onError(err),
      onEnd: () => this.onEnd(),
    });
    this.watchTimer = setTimeout(() => {
      if (started || this.listener !== listener || !this.active || this.passed) return;
      console.warn('[Card] 마이크가 켜지지 않음: 다시 켠다');
      this.stuck = (this.stuck || 0) + 1;
      this.stopListening();
      if (this.stuck >= 3) this.enterFollow(); // 계속 안 되면 따라 읽기 (넘어가기 단추가 보인다)
      else this.scheduleListen(300);
    }, 3500);
    this.setMic('listening');
  },

  stopListening() {
    clearTimeout(this.restartTimer);
    clearTimeout(this.watchTimer);
    if (this.listener) {
      this.listener.stop();
      this.listener = null;
    }
    this.setMic(this.micIdleState());
  },

  // final=false 는 말하는 도중의 중간 결과: 맞으면 바로 통과, 틀린 판정은 최종 결과에서만
  onResult(alts, final = true) {
    this.showHeard(alts[0]);
    if (this.mode === 'follow') {
      this.gotAttempt = true;
      this.log(alts, null, 'follow');
      this.pass('follow');
      return;
    }
    // 산수/알파벳 카드는 저마다 답을 확인한다 (보여 주는 글자와 말할 답이 다르다)
    const r = this.word.check
      ? (ok => ({ pass: ok, score: ok ? 1 : 0, how: 'check' }))(alts.some(a => this.word.check(a)))
      : Judge.judge(this.word.word, alts, Store.settings.strictness, this.word.alts, !final);
    if (!r.pass && !final) return;
    this.gotAttempt = true;
    this.log(alts, r, 'speech');
    if (r.pass) this.pass('speech');
    else this.fail();
  },

  // 아이가 말한 것이 글자로 보이면 "듣고 있구나" 를 알 수 있다
  showHeard(text) {
    this.el.heard.textContent = text ? `🗣️ ${text}` : '';
  },

  onError(err) {
    if (err === 'aborted') return;
    console.warn('[Speech] 인식 오류:', err);
    if (FATAL_SPEECH_ERRORS.includes(err)) {
      Game.setTapMode(err);
      return;
    }
    // 소리는 났는데 알아듣지 못함 → 시도 1회로 친다
    if (err === 'no-match' && this.mode === 'speech') {
      this.gotAttempt = true;
      this.log([], null, 'no-match');
      this.fail();
    }
  },

  onEnd() {
    this.listener = null;
    if (!this.active || this.passed) return;
    this.setMic(this.micIdleState());
    if (this.mode === 'follow' && this.heard) {
      this.log([], null, 'follow-sound');
      this.pass('follow');
      return;
    }
    if (performance.now() - this.startedAt < CONFIG.QUICK_END_MS) {
      if (++this.quickEnds >= CONFIG.QUICK_END_LIMIT) {
        Game.setTapMode('quick-end');
        return;
      }
    } else this.quickEnds = 0;
    this.scheduleListen(250);
  },

  fail() {
    this.tries++;
    Sfx.soft();
    const w = this.el.word;
    w.classList.remove('shake');
    void w.offsetWidth; // 애니메이션 재시작
    w.classList.add('shake');
    this.setHint(true);
    if (this.tries >= CONFIG.MAX_TRIES) this.enterFollow();
    else if (this.tries === 1 && this.word.book && this.mode === 'speech') this.sayWord(); // 📒 처음 틀리면 답을 읽어 준다 → 따라 맞히기
  },

  async enterFollow() {
    this.mode = 'follow';
    this.stopListening();
    this.updateUI();
    console.log(`[Card] "${this.word.word}" 따라 읽기 모드`);
    await this.sayWord();
  },

  async sayWord() {
    if (!this.active || this.passed) return;
    this.stopListening();
    this.gotAttempt = true;
    this.setHint(false);
    this.el.speaker.classList.add('playing');
    await Speech.speak(this.word.speak || this.word.word, this.word.speakLang || this.word.lang);
    this.el.speaker.classList.remove('playing');
    this.scheduleListen(0);
  },

  tapPass() {
    if (!this.active || this.passed || this.mode === 'speech') return;
    this.log([], null, this.mode === 'follow' ? 'follow-tap' : 'tap');
    this.pass(this.mode === 'follow' ? 'follow-tap' : 'tap');
  },

  // 마이크를 쓸 수 없게 됐을 때 (권한 거부, 오류 등)
  toTap() {
    if (!this.active || this.passed) return;
    if (this.mode === 'speech') this.mode = 'tap';
    this.stopListening();
    Meter.stop();
    this.updateUI();
  },

  async pass(method) {
    if (this.passed) return;
    this.passed = true;
    this.stopListening();
    clearTimeout(this.hintTimer);
    this.setHint(false);
    Store.recordResult(this.word, method, this.tries);
    console.log(`[Card] 통과 "${this.word.word}" 방법=${method} 실패=${this.tries}`);

    const e = this.el;
    e.card.classList.add('success');
    e.reveal.textContent = /^[sq]:/.test(this.word.id || '') ? '' : this.word.emoji || '⭐'; // 퀴즈 (문장/산수/알파벳) 는 그림 없이
    const sl = this.word.speakLang || this.word.lang;
    e.praise.textContent = PRAISE[sl];
    if (this.word.answer != null) e.word.textContent = this.word.answer; // 산수: 맞춘 뒤 답을 보여 준다
    this.fitWord(0.55);
    Sfx.success();
    burst();
    const praise = Speech.speak(`${this.word.speak || this.word.word}! ${PRAISE[sl]}`, sl);
    // 맞춘 뒤에는 아무 곳이나 누르면(아무 키나) 칭찬 말을 끊고 바로 게임으로
    const skip = new Promise(resolve => {
      const since = performance.now();
      const onInput = e => {
        if (performance.now() - since < 250) return;
        e.preventDefault();
        e.stopPropagation();
        resolve();
      };
      addEventListener('pointerdown', onInput, true);
      addEventListener('keydown', onInput, true);
      this.stopSkip = () => {
        removeEventListener('pointerdown', onInput, true);
        removeEventListener('keydown', onInput, true);
      };
    });
    const skipped = await Promise.race([Promise.all([praise, delay(CONFIG.SUCCESS_SHOW_MS)]), skip.then(() => true)]);
    this.stopSkip();
    if (skipped && 'speechSynthesis' in window) speechSynthesis.cancel();
    this.close({ method, tries: this.tries });
  },

  close(result) {
    this.el.overlay.classList.add('hidden');
    this.active = false;
    clearTimeout(this.noHearTimer);
    clearTimeout(this.watchTimer);
    Meter.stop();
    const resolve = this.resolve;
    this.resolve = null;
    if (resolve) resolve(result);
  },


  log(heard, r, kind) {
    Store.logAttempt({
      id: this.word.id, word: this.word.word, lang: this.word.lang, kind, heard,
      score: r ? Number(r.score.toFixed(2)) : null,
      pass: r ? r.pass : kind !== 'no-match',
    });
  },
};

// ============================================================
// Craft — 집 안 제작대: 그림 + 글자 레시피를 보고 🔨 을 눌러 무기를 만든다
// ============================================================
const Craft = {
  has(type, n) { return (Game.inventory[type] || 0) >= n; },
  // 무기 / 방패 / 옷을 이미 가졌나 (✅ 표시. 또 만들 수는 있다)
  owned(r) {
    const def = baseDef(r.result);
    return !!(def && def.slot) && Game.gear.some(g => g.b === r.result);
  },
  canMake(r) {
    return Object.entries(r.needs).every(([type, n]) => this.has(type, n));
  },
  // 미로 제작대 🔨 알림은 아직 없는 무기(방패)나 옷을 만들 수 있을 때만 (가진 것을 또 만들 수 있다고 늘 튀지 않게)
  canMakeAny(only = CRAFT_AT.forge) { return RECIPES.some(r => only(r) && this.canMake(r) && !this.owned(r)); },

  make(r) {
    if (!r || !this.canMake(r)) return;
    const w = WEAPONS[r.result] || ITEMS[r.result], { main } = itemNames(w);
    if (w.slot && Game.looseGear().length >= GEAR_MAX) { Sfx.soft(); toast(tr('🎒 장비가 꽉 찼어요! ⚒️ 대장간 앞 공룡에게 가서 분해해요', '🎒 Gear is full! Visit the dinosaur by the ⚒️ forge')); return; }
    for (const [type, n] of Object.entries(r.needs)) Game.inventory[type] -= n;
    if (w.slot) {
      // 무기/방패/옷: 보통 등급 장비 하나. 그 곳이 비었거나 지금 것보다 좋으면 바로 입는다 (무기는 손에 든다)
      const g = makeGear(0, r.result), id = `g:${g.u}`;
      Game.addGear(g);
      Game.gainXp(10);
      if (!Game.equip[w.slot] || Game.better(id)) Game.wear(id, false);
    } else {
      Game.inventory[r.result] = (Game.inventory[r.result] || 0) + (r.count || 1);  // 블록/음식/물약은 가방에 (손에 든 것은 그대로)
    }
    console.log(`[Craft] ${w.ko} 제작`);
    Sfx.success();
    burst();
    toast(`${iconHtml(w)} ${main} ${w.slot ? '!' : `➜ 🎒 ${Game.inventory[r.result]}`}`);
    if (Store.settings.lang === 'en') Speech.speak(`${w.en}!`, 'en');
    else Speech.speak(`${josa(w.ko, '을', '를')} 만들었어요!`, 'ko');
    Game.renderInventory();
    if (recipeGroup(r) === 'block') Quests.onAct('block', r.count || 1);
    if (CRAFT_AT.kitchen(r)) Quests.onAct('cook');
  },

};

// ============================================================
// Forge — 만드는 창 모두 (크기 · 모양이 같다): ⚒️ 앞마당 제작 / 강화 / 분해 (CREW), 🍲 화덕, 🧱 블럭공방, ⛺ 텐트 · 미로 대장간
// ============================================================
// 만드는 곳마다: 어떤 레시피(only)를 몇 칸씩(n 열 · m 줄) 보여 주나. groups: 한 줄씩
const MAKE_AT = {
  make: { only: CRAFT_AT.forge, groups: ['weapon', 'wear'], n: 7, m: 2 },
  kitchen: { only: CRAFT_AT.kitchen, groups: ['food', 'potion'], n: 4, m: 2, icon: '🍲', guide: ['만들 물약이나 사탕을 선택하세요', 'Choose a potion or candy'] },
  workshop: { only: CRAFT_AT.workshop, groups: ['block'], n: 5, m: 1, icon: '🧱', guide: ['만들 블록을 선택하세요', 'Choose a block to make'] },
  station: { only: CRAFT_AT.station, groups: ['block', 'potion'], n: 4, m: 2, guide: ['만들 것을 선택하세요', 'Choose what to make'] },
};
const Forge = {
  open: false, tab: 'make', resolve: null,
  rec: null,        // 제작: 고른 것 (RECIPES 번호)
  head: null,       // 제목 { face 그림 id, emoji, title, more 부탁 단추 글자 }
  gear: null,       // 강화: 고른 장비 번호 (u)
  enhRes: null,     // 강화: 방금 결과 ('ok' / 'no')
  picks: new Set(), // 분해: 고른 장비들 (u)
  got: null,        // 분해: 방금 나온 것 { 아이템: 개수 }
  ask: false,       // 분해: 아까운 장비가 섞여서 한 번 더 묻는 중
  kb: null,         // 키보드로 가리키는 것 (data-k)

  init() { addEventListener('keydown', e => { if (this.open) this.onKey(e); }); },

  // tab: 어느 창인지 ('make' 제작 / 'enh' 강화 / 'salv' 분해 / 'kitchen' / 'workshop' / 'station'). 닫히면 끝난다 ('more' = 부탁 보기)
  show(tab = 'make', head = {}) {
    this.open = true;
    this.tab = tab;
    const w = CREW.find(x => x.job === tab);
    this.head = w ? { face: w.id, title: `${w.icon} ${tr(w.act, w.actEn)}` } : head;
    this.reset();
    if (MAKE_AT[tab]) {
      const all = this.things();
      this.rec = (all.find(t => t.ready && !t.owned) || all.find(t => t.ready) || all[0]).k;
    }
    this.el = document.createElement('div');
    this.el.className = 'overlay forge-ov';
    this.el.innerHTML = '<div class="forge-panel"></div>'; // 틀은 한 번만 (누를 때마다 튀지 않게)
    this.el.addEventListener('click', e => {
      if (e.target === this.el) { this.close(); return; }
      const b = e.target.closest('[data-k]');
      if (b && !b.disabled) { this.kb = null; this.act(b.dataset.k); }
    });
    document.body.appendChild(this.el);
    this.render();
    return new Promise(res => { this.resolve = res; });
  },
  close(act) {
    if (!this.open) return;
    this.open = false;
    this.el.remove();
    Sfx.click();
    const done = this.resolve;
    this.resolve = null;
    if (done) done(act || null);
  },
  reset() { this.picks.clear(); this.got = null; this.ask = false; this.enhRes = null; this.kb = null; },
  // 이 창에서 만들 수 있는 것들 { k, group, d 그림 · 이름, needs, ready 만들 수 있나, owned, n 몇 개, text 설명 }
  things() {
    const at = MAKE_AT[this.tab];
    return RECIPES.map((r, i) => ({ r, i })).filter(({ r }) => at.only(r)).map(({ r, i }) => {
      const d = baseDef(r.result), owned = Craft.owned(r);
      return { k: String(i), r, group: recipeGroup(r), d, needs: r.needs, ready: Craft.canMake(r), owned, n: r.count || 1,
        text: d.slot ? `${d.power ? `${'⭐'.repeat(d.power)} ` : ''}${statText(d.stats)}` : itemDesc(r.result) };
    });
  },
  // 강화할 수 있는 것: 입은 것 먼저, 그다음 가방 (좋은 것부터)
  allGear() { const on = Object.values(Game.equip); return [...Game.gear].sort((a, b) => on.includes(`g:${b.u}`) - on.includes(`g:${a.u}`) || b.r - a.r); },

  act(k) {
    const [a, v] = k.split(':');
    if (a === 'close') { this.close(); return; }
    if (a === 'more') { this.close('more'); return; }
    if (a === 'rec') { this.rec = v; Sfx.click(); }
    else if (a === 'make') { const t = this.things().find(x => x.k === this.rec); if (!t || !t.ready) Sfx.soft(); else Craft.make(t.r); }
    else if (a === 'gear') { this.gear = v; this.enhRes = null; Sfx.click(); }
    else if (a === 'enh') {
      const g = Game.gear.find(x => x.u === this.gear), e = g ? g.e | 0 : 0;
      if (!g || e >= ENH_MAX || !Village.hasAll(enhCost(e))) { Sfx.soft(); return; }
      Village.enhance(g.u);
      this.enhRes = (g.e | 0) > e ? 'ok' : 'no';
    } else if (a === 'pick') { this.picks.has(v) ? this.picks.delete(v) : this.picks.add(v); this.got = null; this.ask = false; Sfx.click(); }
    else if (a === 'easy') {
      const easy = Village.salvEasy().map(g => g.u), all = easy.every(u => this.picks.has(u));
      for (const u of easy) all ? this.picks.delete(u) : this.picks.add(u);
      this.got = null; this.ask = false; Sfx.click();
    } else if (a === 'salv') this.salvage();
    this.render();
  },
  picked() { return Game.salvable().filter(g => this.picks.has(g.u)); },
  // 희귀 · 전설, 강화한 것이 섞여 있으면 한 번 더 묻는다
  salvage() {
    const list = this.picked();
    if (!list.length) { Sfx.soft(); return; }
    if (!this.ask && list.some(g => g.r >= 2 || g.e)) { this.ask = true; Sfx.soft(); return; }
    this.ask = false;
    this.got = Game.salvage(list.map(g => `g:${g.u}`));
    this.picks.clear();
    Game.renderInventory();
    Game.writeSave();
  },

  // ---------- 그리기 ----------
  render() {
    const old = this.el.querySelector('.bag-items'), keep = old && old.dataset.tab === this.tab ? old.scrollTop : 0;
    const h = this.head, face = !h.face ? `<i class="fg-face emo">${h.emoji}</i>` : `<i class="fg-face f-${h.face}" style="background-image:url(sprites/npc/${h.face}.png?v=${ART_V})"></i>`;
    this.el.firstChild.innerHTML = `<div class="bag-head">${face}<span>${h.title}</span>${h.more ? `<button class="fg-more" data-k="more">${h.more}</button>` : ''}<button class="bag-close" data-k="close" aria-label="close">✖</button></div>
      <div class="bag-right t-${this.tab}"><div class="bag-folder">${MAKE_AT[this.tab] ? this.make() : this[this.tab]()}</div></div>`;
    const list = this.el.querySelector('.bag-items');
    list.scrollTop = keep;
    if (this.kb) this.mark();
  },
  cells(cls, html, style = '') { return `<div class="bag-items" data-tab="${this.tab}"><div class="bag-cells ${cls}"${style && ` style="${style}"`}>${html}</div></div>`; },
  needs(needs) {
    return `<div class="fg-needs">${Object.entries(needs).map(([k, n]) => { const have = Game.inventory[k] | 0; return `<span class="${have >= n ? 'ok' : 'no'}">${iconHtml(ITEMS[k])}<i>${itemNames(ITEMS[k]).main}</i><b>${have}/${n}</b></span>`; }).join('')}</div>`;
  },
  gearCell(g, kind, on, extra = '') {
    const def = gearDef(`g:${g.u}`);
    return `<button class="bag-cell rar${g.r}${on ? ` ${kind === 'pick' ? 'pick' : 'sel'}` : ''}" data-k="${kind}:${g.u}" aria-label="${itemNames(def).main}">${iconHtml(def)}${enhBadge(g)}${extra}</button>`;
  },
  empty(n) { return '<span class="bag-empty"></span>'.repeat(Math.max(0, n)); },

  // 🔨 만들기: 위에 만들 것들 (만들 수 있으면 바탕색), 아래에 고른 것과 재료
  make() {
    const at = MAKE_AT[this.tab], all = this.things(), t = all.find(x => x.k === this.rec) || all[0], forge = this.tab === 'make';
    const cell = x => `<button class="bag-cell${x.k === t.k ? ' sel' : ''}${x.ready ? ' ready' : ''}" data-k="rec:${x.k}" aria-label="${itemNames(x.d).main}">${iconHtml(x.d)}</button>`;
    const fill = l => l.map(cell).join('') + this.empty((at.n - l.length % at.n) % at.n);
    const html = forge ? at.groups.map(g => fill(all.filter(x => x.group === g))).join('') : fill(all); // 대장간은 윗줄 무기, 아랫줄 옷
    const guide = at.guide ? `👆 ${tr(...at.guide)}` : '';
    const have = !t.d.slot ? Game.inventory[t.r.result] | 0 : 0;
    return (guide ? `<div class="fg-guide">${guide}</div>` : '') + this.cells('sq g-make', html, `--n:${at.n};--m:${at.m}`) +
      `<div class="fg-info"><span class="bag-info-icon">${iconHtml(t.d)}</span>
        <div class="fg-text"><b>${itemNames(t.d).main}${t.n > 1 ? ` ×${t.n}` : ''}</b>${have ? ` <small>🎒 ${have}</small>` : ''}<p>${t.text}</p>
        ${this.needs(t.needs)}</div>
        <button class="fg-go" data-k="make"${t.ready ? '' : ' disabled'}>🔨 ${tr('만들기', 'Make')}</button></div>`;
  },

  // ⚒️ 강화: 위에 내 장비 (입은 것 먼저), 아래에 지금 → 다음
  enh() {
    const list = this.allGear(), on = Object.values(Game.equip);
    if (!list.some(g => g.u === this.gear)) this.gear = list.length ? list[0].u : null;
    const g = list.find(x => x.u === this.gear);
    let info = `<p class="bag-hint">${tr('강화할 장비가 없어요. 🔨 두더지에게 가서 먼저 만들어요', 'No gear yet. Make some first')}</p>`;
    if (g) {
      const def = gearDef(`g:${g.u}`), e = g.e | 0, max = e >= ENH_MAX, next = max ? null : enhStats({ ...g, e: e + 1 }), cost = enhCost(e), pct = Math.round((ENH_CHANCE[e] || 0) * 100);
      info = `<span class="bag-info-icon rar${g.r}${this.enhRes ? ` fg-${this.enhRes}` : ''}">${iconHtml(def)}</span>
        <div class="fg-text"><b class="rar-name rar${g.r}">${itemNames(def).main}</b> <span class="fg-stars">${'★'.repeat(e)}<s>${'★'.repeat(ENH_MAX - e)}</s></span>
        <p>${max ? statText(def.stats) : STATS.filter(x => next[x.key]).map(x => { const a = def.stats[x.key] || 0, b = next[x.key]; return `${x.icon} ${tr(x.ko, x.en)} ${a}%${b > a ? ` <em>➜ ${b}%</em>` : ''}`; }).join(' · ')}</p>
        ${max ? `<p>🏆 ${tr('끝까지 강화했어요!', 'Fully upgraded!')}</p>` : this.needs(cost)}</div>
        ${max ? '<span class="fg-max">MAX</span>' : `<div class="fg-side"><small>${this.enhRes === 'ok' ? tr('🎉 성공했어요!', '🎉 Success!') : this.enhRes === 'no' ? tr('💨 아쉬워요!', '💨 So close!') : tr(`성공 ${pct}%`, `${pct}% chance`)}</small><button class="fg-go" data-k="enh"${Village.hasAll(cost) ? '' : ' disabled'}>✨ +${e + 1} ${tr('강화', 'Upgrade')}</button><small>${tr('실패해도 그대로', 'Gear is safe')}</small></div>`}`;
    }
    return `<div class="fg-guide">👆 ${tr('강화할 장비를 선택하세요', 'Choose gear to upgrade')}</div>` +
      this.cells('sq g-gear', list.map(x => this.gearCell(x, 'gear', x.u === this.gear, on.includes(`g:${x.u}`) ? '<u class="worn">👕</u>' : '')).join('') + this.empty(Math.max(36, Math.ceil(list.length / 12) * 12) - list.length)) + `<div class="fg-info">${info}</div>`;
  },

  // 💠 분해: 위에 가방 장비 (여러 개 고르기), 아래에 재료, 맨 아래 분해 단추
  salv() {
    const list = Game.salvable().sort((a, b) => a.r - b.r), picked = this.picked(), easy = Village.salvEasy();
    const out = this.got || (picked.length ? Game.salvOut(picked) : {}), done = !!this.got, keys = Object.keys(out);
    return `<div class="fg-guide">👆 ${tr('해체할 장비를 선택하세요', 'Choose gear to take apart')}${easy.length ? `<button class="bag-auto" data-k="easy">${easy.every(g => this.picks.has(g.u)) ? tr('고르기 취소', 'Clear') : tr(`보통 장비 모두 (${easy.length})`, `All common (${easy.length})`)}</button>` : ''}</div>` +
      this.cells('sq g-gear', list.map(g => this.gearCell(g, 'pick', this.picks.has(g.u))).join('') + this.empty(GEAR_MAX - list.length)) +
      `<div class="fg-mats${done ? ' done' : ''}"><b>🪵 ${tr('재료', 'Materials')}<small>${done ? tr('나왔어요! 가방에 넣었어요', 'Got these! They are in your bag') : keys.length ? tr('분해하면 이만큼 나와요', 'You will get these') : tr('분해하면 여기에 나와요', 'Materials appear here')}</small></b>
        <div>${keys.map(k => `<span class="fg-mat">${iconHtml(ITEMS[k])}<b>+${out[k]}</b><i>${itemNames(ITEMS[k]).main}</i></span>`).join('')}${this.empty(8 - keys.length)}</div></div>
      <button class="fg-go wide${this.ask ? ' ask' : ''}" data-k="salv"${picked.length ? '' : ' disabled'}>${this.ask ? `❗ ${tr('좋은 장비가 있어요. 정말 분해할까요?', 'Good gear inside. Really salvage?')}` : `🔥 ${tr('분해', 'Salvage')}${picked.length ? ` (${picked.length})` : ''}`}</button>`;
  },

  // ---------- 키보드: 화살표(WASD) 고르기, 스페이스 누르기, Esc/Q 닫기 ----------
  onKey(e) {
    e.stopImmediatePropagation();
    const d = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[e.code];
    if (e.code !== 'F5') e.preventDefault();
    if (d) { const was = this.kb; this.move(d); if (!this.one(this.kb) || was === this.kb) Sfx.click(); }
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { if (!this.kb) this.move([0, 0]); else this.act(this.one(this.kb) ? (this.tab === 'enh' ? 'enh' : 'make') : this.kb); } // 고른 칸에서는 바로 만들기 · 강화
    else if (e.code === 'Escape' || e.code === 'KeyQ') this.close();
  },
  one(k) { return /^(rec|gear):/.test(k); }, // 하나만 고르는 칸 (제작 · 강화). 키보드로 가면 바로 고른 것이 된다
  move([dx, dy]) {
    const all = [...this.el.querySelectorAll('[data-k]')].filter(b => !b.disabled), box = b => { const r = b.getBoundingClientRect(); return { b, x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    let cur = all.find(b => b.dataset.k === this.kb);
    const from = !cur && all.find(b => b.matches('.bag-cell.sel')); // 처음 누르면 고른 칸에서 시작해 바로 움직인다
    if (from) { cur = from; this.kb = from.dataset.k; }
    if (!cur) this.kb = (all.find(b => b.matches('.bag-cell')) || all[0]).dataset.k;
    else if (dx || dy) {
      const c = box(cur), next = all.map(box).map(p => ({ b: p.b, f: (p.x - c.x) * dx + (p.y - c.y) * dy, s: Math.abs((p.x - c.x) * dy) + Math.abs((p.y - c.y) * dx) }))
        .filter(p => p.f > 6 && (!dx || p.s < 30)).sort((a, b) => (dx ? a.f + a.s : a.f * 3 + a.s) - (dx ? b.f + b.s : b.f * 3 + b.s))[0];
      if (next) this.kb = next.b.dataset.k;
    }
    if (this.one(this.kb) && !this.el.querySelector('.bag-cell.sel')?.matches(`[data-k="${this.kb}"]`)) this.act(this.kb); // 아래 설명도 같이 바뀐다
    this.mark();
  },
  mark() {
    for (const b of this.el.querySelectorAll('[data-k]')) b.classList.toggle('kb', b.dataset.k === this.kb);
    const b = this.el.querySelector('.kb');
    if (b) b.scrollIntoView({ block: 'nearest' }); else this.kb = null;
  },
};

// ============================================================
// World — 타일 맵 생성 + 픽셀 그림
// ============================================================
const T = CONFIG.TILE;
const TILE = {
  GRASS: 0, TREE: 1, WATER: 2, SAND: 3, ROCK: 4, FLOWER: 5, HOUSE: 6, DOOR: 7, PATH: 8,
  BRICK: 9, GATE: 10, BRIDGE: 11, TORCH: 12, // 놓아서 생기는 칸 (GATE 는 집 문(DOOR)과 다른 내가 놓는 문)
  CLOVER: 13, LUCKY: 14, // 2탄: 세잎클로버 / 네잎클로버 (지나갈 수 있다. 네잎클로버만 뽑는다)
  LOCK_TREE: 15, GOLD_TREE: 16, // 탄 사이 테두리의 잠긴 나무 → 보스를 잡으면 황금 나무 (캐면 다음 탄으로 가는 길)
  THORN: 17, // 놓아서 생기는 가시 울타리 (막고, 부딪친 사나운 동물은 따끔)
  CLIFF: 18, CHEST: 19, // 3탄: 미로 벽 절벽 (캘 수 없다) / 미로 끝 보물 상자
  STATION: 20, // 2탄 ⛺ 텐트 / 3탄 ⚒️ 대장간 제작대 (부딪치면 제작대가 열린다. 그림은 칸 위로 크게)
  SAPLING: 21, // 심은 묘목 (조금 지나면 나무로 자란다. 자라다가 사람이 끼지 않게 막는 칸)
  JUNGLE: 22, CHASM: 23, SEA: 24, // 4탄 동글동글 덤불 벽 / 5탄 낭떠러지 / 6탄 깊은 바다. 캘 수 없다 (낭떠러지/바다 위에는 🌉 다리를 놓는다)
  CRACK: 25, BUSH: 26, // 3탄 금 간 바위 벽 / 4탄 얇은 덤불 벽: 부수면 길이 생긴다 (미로 벽의 절반쯤)
  PORTAL: 29, // 🚪 맵 사이 문 (맵 테두리. 밟으면 이어진 맵으로)
  CARROT_PLANT: 30, CARROT_RIPE: 31, APPLE_PLANT: 32, APPLE_RIPE: 33, // 🥕 밭: 손으로 심은 것(PLANT) / 옆으로 저절로 늘어난 것(RIPE). 모습과 하는 일은 같고, 저절로 난 것을 거둬야 농부 부탁 · 경험치 (지나갈 수 있다)
  // 🌱 자라는 중 (싹 → 자람 → 거의 다 자람): 심은 것(_P) / 저절로 난 것(_R). 다 자라면 위의 PLANT / RIPE 가 된다. 못 거둔다
  CARROT_P1: 34, CARROT_P2: 35, CARROT_P3: 36, CARROT_R1: 37, CARROT_R2: 38, CARROT_R3: 39,
  APPLE_P1: 40, APPLE_P2: 41, APPLE_P3: 42, APPLE_R1: 43, APPLE_R2: 44, APPLE_R3: 45,
  TOWER: 27, SNARE: 28, // 🏹 망루 (가까운 사나운 동물에게 저절로 화살) / 🪤 덫 (밟은 사나운 동물이 다치고 느려진다. 한 번 쓰면 없어진다)
};
const BLOCKING = new Set([TILE.TOWER, TILE.TREE, TILE.WATER, TILE.ROCK, TILE.HOUSE, TILE.BRICK, TILE.TORCH, TILE.LOCK_TREE, TILE.GOLD_TREE, TILE.THORN, TILE.CLIFF, TILE.CHEST, TILE.STATION, TILE.SAPLING, TILE.JUNGLE, TILE.CHASM, TILE.SEA, TILE.CRACK, TILE.BUSH]);
const MONSTER_BLOCKING = new Set([...BLOCKING, TILE.GATE, TILE.PORTAL]); // 문은 몬스터만 막는다
const ARROW_BLOCKING = new Set([TILE.TOWER, TILE.TREE, TILE.ROCK, TILE.HOUSE, TILE.BRICK, TILE.GATE, TILE.TORCH, TILE.LOCK_TREE, TILE.GOLD_TREE, TILE.CLIFF, TILE.CHEST, TILE.STATION, TILE.JUNGLE, TILE.CRACK, TILE.BUSH]);
const CHUNK = 16; // 그림 조각 크기 (칸)
const HD_CHUNK = 4; // 새 그림체 조각 크기 (칸). 화면 배율만큼 크게 그려서 작게 나눈다
// ☀️ 해는 왼쪽 위: 키 큰 칸은 오른쪽 아래 땅에 그림자를 드리운다 (둥근 것: 나무/바위/덤불, 네모: 벽/절벽/상자)
const ROUND_CASTERS = new Set([TILE.TREE, TILE.LOCK_TREE, TILE.GOLD_TREE, TILE.ROCK, TILE.BUSH, TILE.JUNGLE]);
const WALL_CASTERS = new Set([TILE.CLIFF, TILE.CRACK, TILE.BRICK, TILE.CHEST]);
const NO_SHADOW_ON = new Set([...ROUND_CASTERS, ...WALL_CASTERS, TILE.HOUSE, TILE.DOOR, TILE.STATION, TILE.TOWER]);
const MINI_COLORS = ['#7ccf6f', '#2e7d32', '#3b8de0', '#e9d68f', '#8d939b', '#f48fb1', '#c0392b', '#c0392b', '#c8a06a',
  '#b5523b', '#8d5a2b', '#a0703f', '#ffb300',
  '#5fbf4f', '#5fbf4f', '#2e7d32', '#ffd54f', '#33691e', '#5d4037', '#ffb300', '#e65100', '#66bb6a',
  '#1b5e20', '#2b1a12', '#0d47a1', '#a1907f', '#558b2f', '#8d5a2b', '#9e9e9e', '#f6d365', '#43a047', '#fb8c00', '#2e7d32', '#e53935', ...Array(12).fill('#9ccc65')]; // 네잎클로버는 작은 지도에서 세잎클로버와 같은 색 (찾는 재미)
// 캐기: 칸 → 나오는 것, 맨손 횟수, 도구 횟수(tools 를 들었을 때), 캔 뒤 칸
const DIG = {
  [TILE.FLOWER]: { gives: ['flower'], hand: 1 },
  [TILE.TREE]: { gives: ['wood', 'wood', 'sapling'], hand: 'TREE_HITS', tool: 1, tools: ['axe'] }, // 통나무 2 + 묘목 (심으면 다시 나무)
  [TILE.ROCK]: { gives: ['stone', 'stone'], hand: 'ROCK_HITS', tool: 'ROCK_HITS_TOOL', tools: ['axe', 'sword'] },
  [TILE.SAPLING]: { gives: ['sapling'], hand: 1 },
  [TILE.CARROT_PLANT]: { gives: ['carrot'], hand: 1 }, [TILE.APPLE_PLANT]: { gives: ['apple'], hand: 1 },
  [TILE.CARROT_RIPE]: { gives: ['carrot'], hand: 1 }, [TILE.APPLE_RIPE]: { gives: ['apple'], hand: 1 },
  [TILE.BRICK]: { gives: ['brick'], hand: 'ROCK_HITS', tool: 'ROCK_HITS_TOOL', tools: ['axe', 'sword'] },
  [TILE.GATE]: { gives: ['gate'], hand: 'TREE_HITS', tool: 1, tools: ['axe'] },
  [TILE.BRIDGE]: { gives: ['bridge'], hand: 1, after: TILE.WATER },
  [TILE.TORCH]: { gives: ['torch'], hand: 1 },
  [TILE.THORN]: { gives: ['fence'], hand: 'TREE_HITS', tool: 1, tools: ['axe'] },
  [TILE.TOWER]: { gives: ['tower'], hand: 'TREE_HITS', tool: 1, tools: ['axe'] },
  [TILE.SNARE]: { gives: ['snare'], hand: 1 },
  [TILE.LUCKY]: { gives: ['clover'], hand: 1, after: TILE.CLOVER }, // 뽑으면 세잎클로버가 남는다
  [TILE.GOLD_TREE]: { gives: [], hand: 'TREE_HITS', tool: 1, tools: ['axe'] }, // 나오는 것 없이 길만 열린다
  [TILE.CRACK]: { gives: ['stone'], hand: 'TREE_HITS', tool: 1, tools: ['axe', 'sword'] }, // 금 간 바위 벽: 부수면 길
  [TILE.BUSH]: { gives: ['wood'], hand: 'TREE_HITS', tool: 1, tools: ['axe', 'sword'] },   // 얇은 덤불 벽: 베면 길 + 통나무 (다리 재료)
};
// 🌉 다리를 놓을 수 있는 칸: 물, 5탄 낭떠러지, 6탄 깊은 바다 (캐면 원래 칸으로)
const BRIDGE_ON = new Set([TILE.WATER, TILE.CHASM, TILE.SEA]);
// 땅 (풀밭, 모래, 물, 흙 길): 움직일 수 없다. 캐지도 못하고 아이템도 안 나온다. 블록은 풀밭/모래 위에만 놓는다
const PLACE_ON = new Set([TILE.GRASS, TILE.SAND]);
const LAND = new Set([TILE.GRASS, TILE.SAND, TILE.WATER, TILE.PATH]);
// 땅이 바뀐 칸은 원래 맵대로 되돌린다 (땅을 캐고 놓던 때 바뀐 칸: 흙 자국, 옮긴 물/모래/풀)
function fixLand(i, v) {
  const base = World.base[i];
  if (base === TILE.STATION) return base; // 건물 터는 늘 건물 (옮겨 온 자리에 예전에 바뀐 칸이 남아 있어도)
  if (v === base || !LAND.has(v)) return v;
  if (v === TILE.WATER && base === TILE.BRIDGE) return v; // 다리를 캔 자리는 물
  if (v === TILE.GRASS && !LAND.has(base)) return v; // 나무/바위/꽃을 캔 자리 (원래대로 풀밭)
  return LAND.has(base) ? base : TILE.GRASS;
}
// 손에 들 수 있는 것: 무기 또는 놓을 수 있는 블록
// 아래 주머니 4칸: 손에 들 것을 종류마다 한 칸 (1~4 키)
const POUCH = [
  { key: 'weapon', icon: '⚔️', ko: '무기', en: 'Weapons' },
  { key: 'block',  icon: '🧱', ko: '블록', en: 'Blocks' },
  { key: 'food',   icon: '🍎', ko: '음식', en: 'Food' },
  { key: 'potion', icon: '⚗️', ko: '물약', en: 'Potions' },
];
// 어느 주머니 칸에 들어가는지 (손에 들 수 없으면 null)
const pouchOf = id => WEAPONS[id] ? 'weapon' : !ITEMS[id] ? null : ITEMS[id].tile ? 'block' : ['food', 'potion'].includes(ITEMS[id].kind) ? ITEMS[id].kind : null;

// 가방에서 아이템을 누르면 나오는 한 줄 설명
function itemDesc(id) {
  const d = WEAPONS[id] || ITEMS[id];
  if (WEAPONS[id]) return tr(`힘 ${'⭐'.repeat(d.power)} · 손에 들고 ✋ 로 휘둘러요`, `Power ${'⭐'.repeat(d.power)} · Hold it and press ✋`);
  if (d.tile) return id === 'sapling' ? tr('땅에 심으면 나무로 자라요', 'Plant it and it grows into a tree')
    : tr('손에 들고 ✋ 로 앞에 놓아요', 'Hold it and press ✋ to place it');
  if (d.kind === 'food') {
    const fans = [...new Set(Object.values(MONSTERS).filter(m => m.likes === id).map(m => m.emoji))].join('');
    const who = id === 'cake' ? tr(' · 모든 동물이 좋아해요', ' · Every animal loves it') : fans ? tr(` · 좋아하는 동물 ${fans}`, ` · Loved by ${fans}`) : '';
    return tr(`먹으면 HP +${d.heal}`, `Eat: HP +${d.heal}`) + who;
  }
  if (d.kind === 'potion') {
    if (d.heal) return tr(`마시면 HP +${d.heal}`, `Drink: HP +${d.heal}`);
    if (d.mp) return tr(`마시면 💧 MP +${d.mp}`, `Drink: 💧 MP +${d.mp}`);
    if (d.brave) return tr(`마시면 ${d.brave}초 동안 공격력 +${BRAVE_ATK}% 🦁`, `Drink: attack +${BRAVE_ATK}% for ${d.brave}s 🦁`);
    if (d.speed) return tr(`마시면 ${d.speed}초 동안 빨리 달려요 🏃`, `Drink: run fast for ${d.speed}s 🏃`);
    return tr(`마시면 ${d.light}초 동안 어두운 곳이 밝아요 💡`, `Drink: bright for ${d.light}s 💡`);
  }
  if (d.kind === 'wear') return d.stats ? statText(d.stats) : tr('입으면 캐릭터에 보여요', 'Wear it to show on your character');
  if (id.startsWith('pstone')) return tr('장비를 분해하면 나오는 소중한 돌이에요. 잘 모아 두세요!', 'A precious stone from salvaged gear. Keep it safe!');
  return tr('제작대에서 만들 때 써요', 'Used at the crafting table');
}

const holdable = id => !!WEAPONS[id] || !!(ITEMS[id] && (ITEMS[id].tile || ['food', 'potion'].includes(ITEMS[id].kind)));
// 옷 입는 곳 (Q 고르는 칸 맨 위 줄). 입은 옷은 가방에서 빠지고, 벗으면 가방으로 돌아간다
const WEAR_SLOTS = [
  { slot: 'weapon', ko: '무기', en: 'Weapon', pic: 'SWORD' },
  { slot: 'head', ko: '머리', en: 'Head', pic: 'HAT' },
  { slot: 'body', ko: '몸통', en: 'Body', pic: 'VEST' },
  { slot: 'feet', ko: '다리', en: 'Legs', pic: 'BOOTS' },
  { slot: 'arm', ko: '방패', en: 'Shield', pic: 'SHIELD' },
  { slot: 'acc', ko: '장신구', en: 'Charm', pic: 'AMULET' },
];
// ⭐ 레벨 (2-1): 몹을 잡으면 경험치. 레벨이 오르면 최대 HP + 공격, 새 스킬
const LEVEL_MAX = 30;
const ATK_PER_LV = 4;                               // 레벨마다 공격 +4%
const xpNeed = lv => 20 + lv * 15;                 // 다음 레벨까지 경험치
// 🗺️ 맵 (World.stageAt 이 돌려주는 번호). 맵마다 따로 테두리가 있고, 테두리의 🚪 문(TILE.PORTAL)으로 이어진다.
// 위 줄(STAGE_H 위)은 아래 MAP_RECTS 자리에, 미로 4개는 예전 3탄~6탄 자리 그대로
const MAP = { VILLAGE: 0, MEADOW: 1, FOREST: 2, LAKE: 3, SWAMP: 4, MAZE: 5, JUNGLE: 6, CANYON: 7, SEA: 8, ISLE: 9, CINE: 10 };
const isMaze = st => st >= MAP.MAZE && st <= MAP.SEA; // 미로 4개는 서로 길로 이어져 있다
const MAP_RECTS = [
  { x: 84, y: 66, w: 48, h: 36 },  // 🏘️ 마을
  { x: 0, y: 0, w: 80, h: 64 },    // 🌼 사냥터1 초원 (+ 🍀 클로버밭)
  { x: 80, y: 0, w: 80, h: 64 },   // 🌲 사냥터2 숲
  { x: 160, y: 0, w: 80, h: 64 },  // 🏞️ 사냥터3 호수
  { x: 0, y: 64, w: 80, h: 68 },   // 🍄 사냥터4 늪 (🐉 용)
];
MAP_RECTS[MAP.ISLE] = { x: 0, y: CONFIG.ISLE_Y, w: 48, h: 36 }; // 🏝️ 섬마을 (미로 자리는 비워 둔다)
MAP_RECTS[MAP.CINE] = { x: 60, y: CONFIG.ISLE_Y, w: 41, h: 29 }; // 🎬 영화관 (섬마을 줄의 빈 땅)
const MAP_INFO = [
  ['🏘️', '마을', 'Village'], ['🌼', '초원', 'Meadow'], ['🌲', '무서운 숲', 'Dark Forest'], ['🏞️', '호수', 'Lakes'], ['🍄', '어두운 늪', 'Dark Swamp'],
  ['🧭', '절벽 미로', 'Cliff Maze'], ['🌴', '정글 미로', 'Jungle Maze'], ['🏔️', '골짜기 미로', 'Canyon Maze'], ['🌊', '바다 미로', 'Sea Maze'],
  ['🏝️', '섬마을', 'Island Village'], ['🎬', '영화관', 'Cinema'],
];
// 모든 채널이 같은 기본 맵 (바뀐 칸만 채널마다 따로 저장)
const BASE_SEED = 20261129;
const STAGE_LV = [1, 1, 5, 10, 15, 10, 15, 20, 25, 1, 1];  // 맵마다 추천 레벨
const stageMul = st => 1 + 0.07 * ((STAGE_LV[st] || 1) - 1); // 추천 레벨이 높은 맵일수록 몹 체력 (Lv1 1배 ~ Lv25 2.7배)
const mobMaxHp = (def, x, y) => (def.boss || x == null ? def.hp : Math.max(1, Math.round(def.hp * stageMul(World.stageAtPx(x, y)))));
// ⭐ 몹 레벨: 맵 추천 레벨 + 몸집 (토끼 +0 ~ 호랑이 +3), 보스 +5. 이름표에 보인다. 0 = 레벨 없음 (🌙 습격 몹은 따로 세진다)
const mobLv = m => (!m.def || !m.def.hp || m.raid ? 0 : (STAGE_LV[World.stageAtPx(m.x, m.y)] || 1) + (m.def.boss ? 5 : Math.max(0, Math.round(m.def.hp / 2) - 1)));
// 사람이 때릴 때만 몹이 이만큼 질기다 (피해를 나눈다). 동물끼리 · 덫 · 가시 · 망루는 그대로
const TOUGH = { mob: 3.5, mobKid: 2.2, boss: 8, bossKid: 5, raid: 1.25 };
// 레벨 차이 (내 레벨 - 몹 레벨) 1마다 주는 피해 ±6%, 받는 피해 ∓4%
const lvEdge = m => { const l = mobLv(m); return l ? clamp(1 + 0.06 * (Game.level - l), Game.kid ? 0.7 : 0.45, 1.8) : 1; };
const lvGuard = m => { const l = mobLv(m); return l ? clamp(1 - 0.04 * (Game.level - l), 0.5, Game.kid ? 1 : 1.6) : 1; };
const toughOf = m => (m.raid ? TOUGH.raid : m.def.boss ? (Game.kid ? TOUGH.bossKid : TOUGH.boss) : Game.kid ? TOUGH.mobKid : TOUGH.mob);
// 🛡️🏹🔮 직업 (2-2): 처음에 고르고, 집 앞에서 바꾼다. 자기 직업 무기가 아니면 힘이 60%
const CLASSES = {
  knight: { emoji: '🛡️', ko: '기사',   en: 'Knight', weapons: ['sword', 'axe'], start: 'sword', stats: { block: 15 }, hearts: 1,
    desc: ['앞을 넓게 베요 · HP +20 · 막기 +15%', 'Wide swings · HP +20 · Block +15%'] },
  hunter: { emoji: '🏹', ko: '사냥꾼', en: 'Hunter', weapons: ['bow'], start: 'bow', stats: { crit: 10, spd: 10 }, hearts: 0,
    desc: ['멀리서 화살 · 치명타 +10% · 빠르기 +10%', 'Arrows from afar · Crit +10% · Speed +10%'] },
  mage:   { emoji: '🔮', ko: '마법사', en: 'Mage', weapons: ['staff'], start: 'staff', stats: { atk: 15 }, hearts: 0,
    desc: ['앞으로 쏘는 마법 구슬 · 공격 +15%', 'Magic orbs shot forward · Attack +15%'] },
};
// ✨ 스킬 (2-3): 직업마다 4개, 레벨 5 / 10 / 15 / 20 에 하나씩 생긴다 (그전에는 단추도 없다). mp: 💧 마나, cd: 다시 쓰기까지 초
const SKILLS = {
  knight: [
    { id: 'dash',  icon: '💨', ko: '돌진',     en: 'Dash',      lv: 5,  mp: 15, cd: 4, desc: ['앞으로 쌩 달려가며 부딪친 몬스터를 다 때려요', 'Rush forward and hit everything in the way'] },
    { id: 'whirl', icon: '🌀', ko: '회전 베기', en: 'Whirl',     lv: 10, mp: 25, cd: 6, desc: ['빙글 돌면서 내 둘레 몬스터를 한꺼번에 때려요', 'Spin and hit all monsters around you'] },
    { id: 'wall',  icon: '🧱', ko: '철벽',     en: 'Iron wall', lv: 15, mp: 20, cd: 14, desc: ['6초 동안 몸이 단단해져서 공격을 훨씬 잘 막아요', 'Block attacks much better for 6 seconds'] },
    { id: 'aegis', icon: '🌟', ko: '무적',     en: 'Invincible', lv: 20, mp: 50, cd: 25, desc: ['3초 동안 아무리 맞아도 안 다쳐요', 'Nothing can hurt you for 3 seconds'] },
  ],
  hunter: [
    { id: 'multi', icon: '🎯', ko: '세 발',    en: 'Triple',    lv: 5,  mp: 12, cd: 2.5, desc: ['화살을 세 갈래로 한꺼번에 쏴요', 'Shoot three arrows at once'] },
    { id: 'trap',  icon: '🕸️', ko: '덫',       en: 'Trap',      lv: 10, mp: 20, cd: 8, desc: ['발밑에 덫을 놓아요. 몬스터가 밟으면 크게 다쳐요', 'Set a trap that hurts monsters who step on it'] },
    { id: 'hawk',  icon: '🦅', ko: '매의 눈',  en: 'Hawk eye',  lv: 15, mp: 20, cd: 14, desc: ['8초 동안 빨라지고 치명타가 자주 나와요', 'Faster, with more critical hits for 8 seconds'] },
    { id: 'rain',  icon: '🌧️', ko: '화살비',   en: 'Arrow rain', lv: 20, mp: 50, cd: 20, desc: ['몬스터 머리 위로 화살이 비처럼 쏟아져요', 'Arrows rain down on the monsters'] },
  ],
  mage: [
    { id: 'fire',  icon: '🔥', ko: '불꽃',     en: 'Fire',      lv: 5,  mp: 18, cd: 5, desc: ['몬스터 발밑에 불을 피워요. 3초 동안 계속 뜨거워요', 'Light a fire that burns for 3 seconds'] },
    { id: 'frost', icon: '❄️', ko: '얼음',     en: 'Frost',     lv: 10, mp: 22, cd: 7, desc: ['둘레 몬스터를 얼려서 때리고 느리게 해요', 'Freeze monsters around you and slow them down'] },
    { id: 'blink', icon: '💫', ko: '순간이동', en: 'Blink',     lv: 15, mp: 15, cd: 6, desc: ['보고 있는 쪽으로 4칸까지 뿅! 하고 옮겨 가요', 'Blink up to 4 tiles forward'] },
    { id: 'bolt',  icon: '⚡', ko: '번개',     en: 'Lightning', lv: 20, mp: 45, cd: 15, desc: ['번개가 몬스터 5마리까지 이어서 때려요', 'Lightning jumps between up to 5 monsters'] },
  ],
};
const SKILL_KEYS = ['KeyZ', 'KeyX', 'KeyV', 'KeyR'];
// 🏚️ 무너진 마을 (3-1): 집 둘레 터 5곳. 재료를 넣으면 (방 모두 같이) 다시 지어진다. at: 집(왼쪽 위) 기준 2x2 터의 왼쪽 위
// open: 처음부터 다 지어진 건물 (🏘️ 마을 1: 재료 모으기가 너무 힘들어서). 나중에 마을 2 건물은 open 없이 → 재료를 채워서 짓는다
const OLD_LOTS = [[3, -9], [-9, -3], [-21, 9]]; // 건물이 있던 2x2 터 (촌장 집, 옮기기 전 화덕 · 밭): 지금은 풀밭. 다른 칸은 예전 그대로라 WORLD_GEN 은 안 올린다
const TOWN = [
  { id: 'forge',   open: true, emoji: '⚒️', ko: '대장간',    en: 'Forge',      at: [9, -3],  needs: { stone: 25, wood: 10, gem: 3 },
    roof: '#616161', wall: '#bcaaa4', desc: ['앞마당: 🔨 두더지 제작 · ✨ 여우 강화 · 🔥 공룡 분해', 'In the yard: 🔨 Mole makes · ✨ Fox upgrades · 🔥 Dino salvages'] },
  { id: 'kitchen', open: true, emoji: '🍲', ko: '화덕',      en: 'Kitchen',    at: [12, 11], needs: { stone: 15, wood: 10, meat: 5, honey: 3 },
    roof: '#e53935', wall: '#fff3e0', desc: ['물약 · 사탕 만들기', 'Make potions and candy'] },
  { id: 'workshop', open: true, emoji: '🧱', ko: '블럭공방', en: 'Block workshop', at: [7, 11], needs: { wood: 15, stone: 15 },
    roof: '#8d6e63', wall: '#ffccbc', desc: ['벽돌 · 문 · 다리 · 횃불 · 울타리 만들기', 'Make bricks, doors, bridges, torches and fences'] },
  { id: 'farm',    open: true, emoji: '🥕', ko: '헛간',   en: 'Barn', at: [-7, -11], needs: { wood: 10, sapling: 6, carrot: 8, apple: 5 },
    roof: '#fb8c00', wall: '#fff3e0', desc: ['바로 앞 밭에 당근 · 사과를 심어요', 'Plant carrots and apples in the field'] },
  { id: 'pen',     open: true, emoji: '🐾', ko: '동물 우리', en: 'Animal pen', at: [-7, 10], size: 3, needs: { wood: 20, leather: 6, thorn: 6 },
    desc: ['동물을 맡기면 재료를 모아 줘요', 'Animals here make materials for you'] },
];
// 🏝️ 섬마을 건물 (마을 2): 재료를 채워서 짓는다. at: 섬 맵 왼쪽 위 기준
const ISLE_TOWN = [
  { id: 'light',   emoji: '🗼', ko: '등대',   en: 'Lighthouse',   at: [15, 11], needs: { wood: 8, stone: 8 },
    roof: '#e53935', wall: '#fafafa', desc: ['다 지으면 마을 북문이 열려서 섬까지 바로 오가요', 'Opens the village north gate straight to the island'] },
  { id: 'fishing', emoji: '🎣', ko: '낚시집', en: 'Fishing hut',  at: [32, 12], needs: { wood: 8, flower: 5 },
    roof: '#0288d1', wall: '#ffe0b2', desc: ['다 지으면 섬 바닷가에서 낚시할 수 있어요', 'Lets you fish from the island shore'] },
];
const ALL_TOWN = [...TOWN, ...ISLE_TOWN];
// 🎣 낚시: 던지고 기다리다가 ❗ 가 뜨면 ✋ (초). 나오는 것과 비율
const FISHING = { fly: 0.5, pull: 0.8, wait: [1.6, 3.6], bite: 1.6, biteKid: 3.5, loot: [['fish', 62], ['shell', 33], ['gem', 5]] };
// 👴 마을 사람 (3-2): 건물을 다시 지으면 돌아온다
const NPCS = {
  smith:  { emoji: '🧔', ko: '대장장이',  en: 'Smith',   home: 'forge',
    hi: ['장비 일은 앞마당 친구들에게 가 보렴!', 'My friends in the yard work on gear!'] },
  cook:   { emoji: '🧁', ko: '달콤이',  en: 'Sweetie',    home: 'kitchen', // 디저트 요정: 떠 있고 반짝이가 난다 (drawTown)
    hi: ['달콤달콤! 맛있는 거 만들어 줄까?', 'Sweet, sweet! Shall we cook something yummy?'] },
  farmer: { emoji: '🐶', ko: '농부 콜리', en: 'Farmer Collie', home: 'farm', // 밭을 돌아다니며 일한다 (FarmDog)
    hi: ['멍멍! 밭은 내가 돌볼게!', 'Woof! I look after the field!'] },
  carpenter: { emoji: '👷', ko: '목수',  en: 'Carpenter', home: 'workshop',
    hi: ['집 지을 블록은 여기서 만들어요!', 'Blocks for building are made here!'] },
  granny: { emoji: '👵', ko: '펫 할머니', en: 'Granny',  home: 'pen',
    hi: ['동물 친구들은 내가 돌봐 줄게', "I'll look after your animal friends"] },
  fisher: { emoji: '🧓', ko: '낚시꾼',   en: 'Fisher',  home: 'fishing',
    hi: ['바다를 보고 낚싯대를 던져 보렴!', 'Face the sea and cast your line!'] },
};
const townSize = b => (b.def || b).size || 2; // 터 크기 (칸)
// 🎨 마을 사람 그림 (Canva). 아직 없거나 못 받으면 이모지
const NPC_ART = ['smith', 'cook', 'farmer', 'granny', 'carpenter', 'mole', 'fox', 'dino', 'farmdog'];
// ⚒️ 대장간 앞마당 일꾼 셋 (창은 Forge). at: 집(왼쪽 위) 기준 발밑 자리 (칸). 맵의 칸은 안 바꾼다 (마을 사람처럼 막지 않는다)
const CREW = [
  { id: 'mole', job: 'make', at: [14.6, -0.3], emoji: '🔨', icon: '🔨', ko: '두더지', en: 'Mole', act: '제작', actEn: 'Make', hi: ['뚝딱뚝딱! 뭘 만들어 줄까?', 'Clang clang! What shall I make?'] },
  { id: 'fox', job: 'enh', at: [15.4, 3.7], emoji: '✨', icon: '✨', ko: '여우 마법사', en: 'Fox wizard', act: '강화', actEn: 'Upgrade', hi: ['마법의 힘을 넣어 줄게!', 'I will add magic power!'] },
  { id: 'dino', job: 'salv', at: [18.8, -0.3], emoji: '🔥', icon: '🔥', ko: '공룡', en: 'Dino', act: '분해', actEn: 'Salvage', hi: ['안 쓰는 장비는 녹여 줄게!', 'I will melt the gear you do not need!'] },
];
// ⚒️ 대장간 땅 (칸, 집 기준): 은은한 흙빛으로 그린다. 그림뿐이라 맵의 칸은 그대로 (꽃도 그대로 피어 있다)
const FORGE_YARD = { x: 8, y: -3, w: 13, h: 8 };
// 🥕 밭 (칸, 집 기준): 마을 왼쪽 위. 흙빛 땅 + 이랑. 동물이 좋아하는 먹이(사탕 빼고)를 들고 ✋ 하면 앞칸에 심는다
const CHEW = { gap: 9, sec: 4.4, bite: 0.72, left: [1, 0.86, 0.72, 0.56, 0.4, 0.22] }; // 🐄 동물이 작물을 먹는 시간 (초), 한 입의 길이, 한 입마다 남은 크기
const FARM_FIELD = { x: -15, y: -8, w: 11, h: 9 };
const CROPS = { carrot: { plant: TILE.CARROT_PLANT, ripe: TILE.CARROT_RIPE }, apple: { plant: TILE.APPLE_PLANT, ripe: TILE.APPLE_RIPE } };
const RIPE = new Set(Object.values(CROPS).map(c => c.ripe));
const CROP_TILES = new Set(Object.values(CROPS).flatMap(c => [c.plant, c.ripe]));
// 🌱 자라는 칸 → { food, step 1~3, next 다음 칸 }
const GROWING = new Map(Object.keys(CROPS).flatMap(food => ['P', 'R'].flatMap(o => [1, 2, 3].map(step => [TILE[`${food.toUpperCase()}_${o}${step}`],
  { food, step, next: step < 3 ? TILE[`${food.toUpperCase()}_${o}${step + 1}`] : CROPS[food][o === 'P' ? 'plant' : 'ripe'] }]))));
for (const [food, k] of Object.entries(CROPS)) { k.seed = TILE[`${food.toUpperCase()}_P1`]; k.sprout = TILE[`${food.toUpperCase()}_R1`]; } // 심으면 / 저절로 나면 처음 칸
const GROW_SEC = { carrot: 40, apple: 50 }; // 한 단계 자라는 데 (초, 칸마다 조금씩 다르다)
const CROP_FIRST = 180, CROP_EVERY = 300; // 다 자라고 처음 옆에 하나 늘 때까지 / 그다음 (초). 한 포기마다 옆 8칸 가운데 빈칸 하나에
// 👪 마을 동물 가족이 저절로 늘어난 작물을 먹는다 (직접 심은 것은 안 먹는다). KEEP 포기는 남기고, 먹은 자리는 REST 초 동안 안 난다
const CROP_KEEP = 20, CROP_REST = 600;
const Farm = {
  rest: new Map(), // 동물이 먹고 간 칸 → 다시 날 수 있는 시각 (서버 · 혼자)
  ripe() {
    const h = World.house, F = FARM_FIELD, out = [];
    if (h.x) for (let y = h.y + F.y; y < h.y + F.y + F.h; y++) for (let x = h.x + F.x; x < h.x + F.x + F.w; x++) if (RIPE.has(World.tile(x, y))) out.push({ x, y, i: y * World.w + x });
    return out;
  },
  at: new Map(), // 심은 칸 → { v 칸 종류, t 다음에 자라거나 늘어날 시각 } (서버 · 혼자 할 때만 쓴다)
  // 밭이면 가장자리까지 거리 { l, t, r, b }
  field(x, y) {
    const h = World.house, F = FARM_FIELD, a = x - h.x - F.x, b = y - h.y - F.y;
    return h.x && a >= 0 && b >= 0 && a < F.w && b < F.h ? { l: a, t: b, r: F.w - 1 - a, b: F.h - 1 - b } : null;
  },
  free(x, y) { return !!this.field(x, y) && World.tile(x, y) === TILE.GRASS && !Items.list.some(it => it.tx === x && it.ty === y); },
  // 자란 순간 (모든 기기, 보이는 곳만): 흙이 톡톡 + ✨
  pop(i, from, to) {
    const x = (i % World.w + 0.5) * T, y = (Math.floor(i / World.w) + 0.85) * T;
    if (!GROWING.has(to) && !(GROWING.has(from) && CROP_TILES.has(to))) return;
    if (Game.state !== 'play' || Math.hypot(Player.x - x, Player.y - y) > 10 * T) return;
    Particles.add(x, y, 5, { speed: [12, 32], life: [0.3, 0.55], colors: ['#8d6242', '#66bb6a', '#aed581'], size: 2, gravity: 120, up: 26 });
    if (CROP_TILES.has(to)) Floaters.add(x, y - 26, '✨', 14);
  },
  // 싹은 한 단계씩 자라고, 다 자란 것 옆 빈칸에는 새싹이 하나씩 튼다 (5초마다, 서버 · 혼자)
  grow() {
    const h = World.house, F = FARM_FIELD, now = Date.now(), live = new Set();
    for (let y = h.y + F.y; y < h.y + F.y + F.h; y++) for (let x = h.x + F.x; x < h.x + F.x + F.w; x++) {
      const i = y * World.w + x, crop = Object.values(CROPS).find(c => c.plant === World.tiles[i] || c.ripe === World.tiles[i]);
      const v = World.tiles[i], up = GROWING.get(v);
      if (!crop && !up) continue;
      live.add(i);
      const wait = sec => this.at.set(i, { v, t: now + sec * 1000 });
      if (!this.at.has(i) || this.at.get(i).v !== v) wait(up ? GROW_SEC[up.food] * randFloat(0.8, 1.25) : CROP_FIRST);
      if (now < this.at.get(i).t) continue;
      if (up) { Multi.editTile(i, v, up.next); continue; }
      const near = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (this.free(x + dx, y + dy) && !(this.rest.get((y + dy) * World.w + x + dx) > now)) near.push((y + dy) * World.w + x + dx);
      if (!near.length) { wait(10); continue; } // 옆이 꽉 찼다: 거두면 다시
      wait(CROP_EVERY);
      Multi.editTile(near[Math.floor(Math.random() * near.length)], TILE.GRASS, crop.sprout);
    }
    for (const i of this.at.keys()) if (!live.has(i)) this.at.delete(i);
    for (const [i, t] of this.rest) if (t <= now) this.rest.delete(i);
  },
};
// 🐶 농부 보더콜리: 밭을 걸어 다니며 잡초 뽑기 · 돌멩이 골라 밖으로 던지기 · 물 주기. 그림뿐이라 밭의 칸은 안 바꾼다.
// 할 일은 시계로 정해서 (JOB_SEC 마다 하나) 모든 기기에서 거의 같은 곳에 보인다. 늘 걸어서 가고 막는 칸은 돌아간다 (길이 없으면 쉰다)
const FarmDog = {
  JOB_SEC: 12, SPEED: 1.9,
  x: 0, y: 0, face: -1, walkT: 0, slot: -1, job: null, path: [], t: 0, talk: false,
  rnd(n, k) { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); },
  open(x, y) { return !!Farm.field(x, y) && !MONSTER_BLOCKING.has(World.tile(x, y)); },
  tile() { return { x: Math.floor(this.x / T), y: Math.floor(this.y / T) }; },
  // 밭 안에서 걸어갈 길 (칸 목록). 없으면 null
  route(tx, ty) {
    const a = this.tile(), key = (x, y) => y * World.w + x, from = new Map([[key(a.x, a.y), null]]), q = [a];
    for (let p; (p = q.shift());) {
      if (p.x === tx && p.y === ty) { const out = []; for (let v = p; v && v !== a; v = from.get(key(v.x, v.y))) out.unshift(v); return out; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = { x: p.x + dx, y: p.y + dy };
        if (from.has(key(v.x, v.y)) || !this.open(v.x, v.y)) continue;
        from.set(key(v.x, v.y), p); q.push(v);
      }
    }
    return null;
  },
  // n 번째 할 일 { kind, ox, oy (일감 칸), sx, sy (설 칸), face }
  plan(n) {
    const h = World.house, F = FARM_FIELD, X = h.x + F.x, Y = h.y + F.y, crops = [];
    for (let y = Y; y < Y + F.h; y++) for (let x = X; x < X + F.w; x++) if (CROP_TILES.has(World.tile(x, y)) || GROWING.has(World.tile(x, y))) crops.push({ x, y });
    const k0 = this.rnd(n, 1);
    for (let k = 0; k < 24; k++) {
      const kind = k < 12 && crops.length && k0 > 0.6 ? 'water' : k0 < 0.35 || k0 > 0.8 ? 'weed' : 'stone';
      const o = kind === 'water' ? crops[Math.floor(this.rnd(n, 10 + k) * crops.length)]
        : { x: X + 1 + Math.floor(this.rnd(n, 40 + k) * (F.w - 2)), y: Y + 1 + Math.floor(this.rnd(n, 70 + k) * (F.h - 2)) };
      if (kind !== 'water' && World.tile(o.x, o.y) !== TILE.GRASS) continue;
      // 돌은 가까운 밭 끝을 보고 던진다
      const face = kind === 'stone' ? (o.x - X < F.w / 2 ? -1 : 1) : this.rnd(n, 100 + k) < 0.5 ? -1 : 1, sx = o.x - face;
      if (!this.open(sx, o.y)) continue;
      const path = this.route(sx, o.y);
      if (path) return { kind, ox: o.x, oy: o.y, sx, sy: o.y, face, path };
    }
    return null;
  },
  SPOUT: [13.5, 9.5], // 물뿌리개 주둥이 (발밑에서 앞 · 위 px)
  LEN: { weed: 2.9, stone: 3.1, water: 3.4 },
  update(dt) {
    const h = World.house;
    if (!h.x) return;
    if (this.key !== `${h.x},${h.y}`) { this.key = `${h.x},${h.y}`; this.x = (h.x + FARM_FIELD.x + 5.5) * T; this.y = (h.y + FARM_FIELD.y + 2.7) * T; this.job = null; this.slot = -1; }
    dt = Math.min(dt, 0.1);
    const j = this.job, n = Math.floor(Date.now() / 1000 / this.JOB_SEC);
    this.moving = false;
    this.talkT = this.talk ? (this.talkT || 0) + dt : 0;
    const wait = this.talk && this.talkT < 4; // 옆에 온 아이를 4초 기다리고 다시 일한다
    if (j && !j.at) { // 걸어간다
      if (wait) { this.face = Player.x < this.x ? -1 : 1; return; }
      const p = j.path[0];
      if (p && !this.open(p.x, p.y)) { const again = this.route(j.sx, j.sy); if (again) j.path = again; else this.job = null; return; }
      const tx = ((p ? p.x : j.sx) + 0.5) * T, ty = ((p ? p.y : j.sy) + 0.7) * T, dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy), st = this.SPEED * T * dt;
      if (d <= st) { this.x = tx; this.y = ty; if (p) j.path.shift(); if (!j.path.length) { j.at = true; this.t = 0; this.face = j.face; } }
      else { this.x += dx / d * st; this.y += dy / d * st; if (Math.abs(dx) > 1) this.face = Math.sign(dx); }
      this.moving = true; this.walkT += dt;
      return;
    }
    if (j) { this.t += dt; if (this.t >= this.LEN[j.kind]) { this.job = null; this.t = 0; } return; }
    this.t += dt;
    if (n !== this.slot && !wait) { this.slot = n; this.job = this.plan(n); this.t = 0; }
  },
  // 그림 번호: 0 앞 (인사) 1 · 2 걷기 3 뽑기 4 던지기 5 물 주기
  frame() {
    const j = this.job, t = this.t;
    if (this.moving) return 1 + Math.floor(this.walkT * 6) % 2;
    if (!j || !j.at) return 0;
    if (j.kind === 'weed') return t < 1.8 ? 3 : 0;
    if (j.kind === 'stone') return t < 0.9 ? 3 : t < 2.1 ? 4 : 0;
    return t < 2.8 ? 5 : 0;
  },
};
const Crew = {
  // 이 칸이 대장간 땅이면 가장자리까지 거리 { l, t, r, b }
  yard(x, y) {
    const h = World.house, a = x - h.x - FORGE_YARD.x, b = y - h.y - FORGE_YARD.y;
    return h.x && a >= 0 && b >= 0 && a < FORGE_YARD.w && b < FORGE_YARD.h ? { l: a, t: b, r: FORGE_YARD.w - 1 - a, b: FORGE_YARD.h - 1 - b } : null;
  },
  // 지금 맵의 일꾼들 { id, crew, def, x, y(px) }
  list() {
    const h = World.house, k = `${h.x},${h.y}`;
    if (this.key !== k) { this.key = k; this.all = CREW.map(d => ({ id: d.id, crew: true, def: d, x: (h.x + d.at[0]) * T, y: (h.y + d.at[1]) * T })); }
    return h.x ? this.all : [];
  },
  dist(w) { return Math.hypot((Player.x - w.x) * 0.8, Player.y - w.y + 8); },
  // 일터 자리에는 블록을 못 놓는다
  taken(tx, ty) { return this.list().some(w => Math.abs((tx + 0.5) * T - w.x) < T * 1.5 && (ty + 1) * T > w.y - T * 1.2 && ty * T < w.y); },
  async open(w) {
    Game.state = 'craft';
    Input.reset();
    Sfx.door();
    if (Store.settings.lang === 'en') Speech.speak(w.def.hi[1], 'en'); else Speech.speak(w.def.hi[0], 'ko');
    await Forge.show(w.def.job);
    Game.state = 'play';
  },
};
const NpcArt = {
  img: {},
  get(id) {
    if (!(id in this.img)) {
      this.img[id] = null;
      if (!NPC_ART.includes(id)) return null;
      const i = new Image();
      i.onload = () => { this.img[id] = i; };
      i.src = `sprites/npc/${id}.png?v=${ART_V}`;
    }
    return this.img[id];
  },
};
const NPC_OF = Object.fromEntries(Object.entries(NPCS).map(([k, v]) => [v.home, k]));
const QUEST_MAX = 3;
const BRAVE_ATK = 30; // 🦁 용맹 물약: 공격력 +%
// 🥕 밭: 내 밭 4칸 (이름마다). 심고 기다리면 3개
// 예전 (v197 까지) 농부 창에서 심던 작물: 가방에 남아 있으면 거둔 것으로 돌려준다
const OLD_CROPS = {
  carrot: { seed: 'carrot',  give: 'carrot', n: 3, min: 6 },
  apple:  { seed: 'sapling', give: 'apple',  n: 3, min: 10 },
  flower: { seed: 'flower',  give: 'flower', n: 3, min: 4 },
};
// 🐾 우리: 채널 공동 (v174, rooms/{채널}/pen) 12마리까지. 누구나 맡기고 누구나 데려간다 (데려간 사람 것). 10분마다 그 동물 재료 하나 (5개까지 모아 둔다)
const PEN_MAX = 24, PEN_MS = 10 * 60 * 1000, PEN_CAP = 5; // PEN_MAX: 가장 넓힌 우리 (지금 넓이는 penCap)
// 🔨 우리 넓히기 (모두 같이): 할머니 창의 팻말에 재료를 넣으면 12 → 16 → 20 → 24 마리. 넣은 수는 rooms/{채널}/town/penup (모두 합친 수)
const PEN_LV = [12, 16, 20, 24];
const PEN_UP = [{ wood: 20, stone: 10 }, { wood: 30, stone: 20 }, { wood: 40, stone: 30, gem: 2 }]; // 단계마다 더 넣을 것
const penUpCum = L => { const o = {}; for (let i = 0; i < L; i++) for (const [k, v] of Object.entries(PEN_UP[i])) o[k] = (o[k] || 0) + v; return o; };
function penLevel() {
  const have = (Town.prog && Town.prog.penup) || {};
  let L = 0;
  while (L < PEN_UP.length && Object.entries(penUpCum(L + 1)).every(([k, v]) => (have[k] | 0) >= v)) L++;
  return L;
}
const penCap = () => PEN_LV[penLevel()];
// 👪 한 쌍은 아기를 차례로 둘 (첫째 뒤 KID_GAP_MS 에 둘째). 아기는 엄마·아빠보다 조금 작게 (KID_SIZE) 다 큰다.
// 둘 다 다 크면 온 가족이 우리 문을 열고 마을로 나간다 (Family)
const FAMILY_KIDS = 2, KID_SIZE = 0.85, KID_GAP_MS = 10 * 60 * 1000;
// 🍼 우리 번식: 같은 동물 다 큰 두 마리 (엄마·아빠와 자식 사이는 빼고) → 합사 5분 뒤 아기 (그다음은 30분마다).
// 아기는 40% 크기로 태어나 게임 하루(밤낮 한 바퀴, 20분)마다 5%씩 자란다 → 100% 까지 게임 12일 (게임을 꺼도 시계로 자란다)
// 🍼 같은 동물을 합사하면 PAIR_MS 뒤 아기 (다 큰 둘 다 우리에 그만큼 있으면). 한 번 낳은 엄마·아빠는 BREED_MS 뒤에 또
const kinOf = t => (MONSTERS[t] && MONSTERS[t].kin) || t; // 같은 동물 (🐰 🐇 은 둘 다 토끼)
const PAIR_MS = 5 * 60 * 1000, BREED_MS = 30 * 60 * 1000, BABY_SIZE = 0.4, GROW_PER_DAY = 0.05, GAME_DAY_MS = 20 * 60 * 1000;
const GROW_MS = (1 - BABY_SIZE) / GROW_PER_DAY * GAME_DAY_MS;
const penSize = p => BABY_SIZE + ((p.sz || (p.b && !p.o ? KID_SIZE : 1)) - BABY_SIZE) * penGrow(p); // 지금 크기 (아기 0.4 → 0.85, 엄마·아빠 없는 아기 · 어른 1)
// 👪 이 동물에게 우리 안 가족이 있나: 아기는 엄마·아빠 중 하나라도 (🍼), 어른은 짝이나 아기가 (💕)
const penHasKid = (id, list = Game.pen) => list.some(q => q.b && (q.p || []).includes(id));
const penLove = (p, list = Game.pen) => !p.b && ((p.m && list.some(q => q.id === p.m)) || penHasKid(p.id, list));
// 🐾 우리 크기 (칸): 동물이 늘면 넓어진다. 4마리부터는 동물마다 칸을 나눈다
const PEN_DIMS = [[3, 3], [5, 3], [7, 3], [7, 5], [7, 7]];
const penId = () => Math.random().toString(36).slice(2, 8);
const penGrow = p => (p.b ? clamp((Date.now() - p.b) / GROW_MS, 0, 1) : 1);
// 🐾 우리 동물 하나 정리 (Firebase 에서 온 것 / 예전 가방 것) → { id, t, c, at, in, b?, grown?, p, bt }
function penNorm(id, v) {
  if (!v || !MONSTERS[v.t]) return null;
  const now = Date.now();
  return { id: String(id), t: v.t, c: v.c | 0, at: +v.at || now, in: +v.in || +v.at || now, ...(v.b ? { b: +v.b, grown: v.grown ? 1 : 0 } : {}),
    p: Array.isArray(v.p) ? v.p.slice(0, 2).map(String) : [], bt: +v.bt || 0, m: v.m ? String(v.m) : '', k: v.k | 0, ...(+v.sz > 0 && +v.sz < 1 ? { sz: +v.sz } : {}), ...(v.b && v.o ? { o: 1 } : {}) };
}
// Firebase 에 쓸 모양 (id 는 칸 이름. undefined 가 있으면 안 써져서 빼고)
const penStore = p => ({ t: p.t, c: p.c | 0, at: p.at, in: p.in, ...(p.b ? { b: p.b, grown: p.grown ? 1 : 0 } : {}), p: p.p || [], bt: p.bt || 0,
  ...(p.m ? { m: p.m } : {}), ...(p.k ? { k: p.k } : {}), ...(p.sz && p.sz < 1 ? { sz: p.sz } : {}), ...(p.b && p.o ? { o: 1 } : {}) });
// 작게 큰 동물 (아기였던 동물): 몬스터로 나올 때 크기
const szExtra = (type, sz) => (sz > 0 && sz < 1 && MONSTERS[type] ? { sz, def: { ...MONSTERS[type], size: Math.round(MONSTERS[type].size * sz) } } : {});
// 지금 우리 자리 { x, y, w, h } (칸): 처음 우리 칸에서 이어진 우리 칸(STATION) 전체를 감싸는 네모.
// 넓힌 칸은 방에 남아서 모든 기기가 같다. 아이가 둘레에 친 울타리 안쪽으로 (어느 쪽으로든) 넓어진다
let penRectCache = null;
function penRect(b) {
  const now = performance.now();
  if (penRectCache && penRectCache.b === b && now - penRectCache.t < 400) return penRectCache.r;
  let x0 = b.x, y0 = b.y, x1 = b.x, y1 = b.y;
  const seen = new Set(), todo = [[b.x, b.y]];
  while (todo.length) {
    const [x, y] = todo.pop(), k = y * World.w + x;
    if (seen.has(k) || World.tile(x, y) !== TILE.STATION || Math.abs(x - b.x) > 8 || Math.abs(y - b.y) > 8) continue;
    seen.add(k);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const r = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  penRectCache = { b, t: now, r };
  return r;
}
const penDims = b => { const r = penRect(b); return [r.w, r.h]; };
// 🎨 초식동물 색깔: 0 = 원래 색, 아니면 색(0~359) * 10 + 진하기(1~9)
const randomAnimalCol = () => (Math.random() < 0.3 ? 0 : Math.floor(Math.random() * 36) * 100 + 4 + Math.floor(Math.random() * 6));
const colParts = c => (c ? { h: Math.floor(c / 10), s: (c % 10) / 9 } : { h: 0, s: 0 });
// 아기 색: 엄마 · 아빠 색을 섞고 조금 다르게
function mixAnimalCol(a, b) {
  const A = colParts(a), B = colParts(b), ws = A.s + B.s;
  let s = (A.s + B.s) / 2 + (Math.random() - 0.5) * 0.2;
  if (ws < 0.05) return Math.random() < 0.15 ? randomAnimalCol() : 0; // 둘 다 원래 색: 가끔 새 색
  const x = Math.cos(A.h * Math.PI / 180) * A.s + Math.cos(B.h * Math.PI / 180) * B.s;
  const y = Math.sin(A.h * Math.PI / 180) * A.s + Math.sin(B.h * Math.PI / 180) * B.s;
  let h = Math.round(Math.atan2(y, x) * 180 / Math.PI + (Math.random() - 0.5) * 24);
  h = ((h % 360) + 360) % 360;
  if (!(A.s && B.s)) s = Math.max(0.2, s); // 원래 색 + 색 → 옅은 그 색
  const si = clamp(Math.round(s * 9), 0, 9);
  return si ? h * 10 + si : 0;
}
const animalFilter = c => {
  if (!c) return 'none';
  const { h, s } = colParts(c);
  return `sepia(${(0.35 + 0.55 * s).toFixed(2)}) saturate(${(1 + 2.4 * s).toFixed(2)}) hue-rotate(${h - 35}deg)`;
};
const animalCss = c => (c ? `display:inline-block;filter:${animalFilter(c)}` : 'display:inline-block');
// ⚒️ 강화 (+1 ~ +5): 한 단계마다 능력치 +15%, 무기는 공격 +6%. 실패해도 장비는 그대로 (재료만)
const ENH_MAX = 5, ENH_CHANCE = [1, 1, 0.8, 0.6, 0.4];
const enhCost = e => ({ stone: 3 * (e + 1), wood: 2 * (e + 1), ...(e >= 2 ? { gem: e - 1 } : {}) });
const MP_MAX = 100;

// ⚔️ 장비 능력치 (%): 공격 힘 / 막기(맞아도 안 다칠 확률) / 빠르기 / 치명타 (기본 CRIT_CHANCE 에 더한다)
const STATS = [
  { key: 'atk',   icon: '⚔️', ko: '공격', en: 'Attack' },
  { key: 'block', icon: '🛡️', ko: '막기', en: 'Block' },
  { key: 'spd',   icon: '👟', ko: '빠르기', en: 'Speed' },
  { key: 'crit',  icon: '💥', ko: '치명타', en: 'Crit' },
  { key: 'vamp',  icon: '💖', ko: '회복', en: 'Life' }, // 잡으면 HP 20 찰 확률
];
const BLOCK_MAX = 60; // 막기는 이만큼까지만 (🧱 철벽 중에는 85)
// 입은 것들의 능력치 합
function gearStats(equip) {
  const st = { atk: 0, block: 0, spd: 0, crit: 0, vamp: 0 };
  for (const id of Object.values(equip || {})) for (const [k, v] of Object.entries((itemDef(id) || {}).stats || {})) st[k] = (st[k] || 0) + v;
  return st;
}
// ---------- 💎 전리품 장비 (디아블로처럼): 등급 + 무작위 능력치. 가방에는 'g:번호' 로 적는다 ----------
const RARITY = [
  { ko: '보통', en: 'Common',    c: '#eeeeee', extra: 0, mul: 1 },
  { ko: '마법', en: 'Magic',     c: '#64b5f6', extra: 1, mul: 1.2 },
  { ko: '희귀', en: 'Rare',      c: '#ffd54f', extra: 2, mul: 1.45 },
  { ko: '전설', en: 'Legendary', c: '#ff9800', extra: 3, mul: 1.8 },
];
const LOOT_BEAM = [null, '#1e88e5', '#ffb300', '#ff6d00']; // 바닥 빛기둥 색 (진하게)
const LOOT_BASES = ['hat', 'vest', 'boots', 'ring', 'amulet', 'crown', 'shield', 'axe', 'bow', 'sword', 'staff'];
const baseDef = b => ITEMS[b] || (b !== 'hand' && WEAPONS[b]) || null;
const AFFIX = { atk: [5, 12], block: [4, 9], spd: [4, 9], crit: [3, 7], vamp: [5, 12] }; // 덧붙는 능력치 [최소, 최대] × 등급 배수
const AFFIX_NAME = { atk: ['힘센', 'Mighty'], block: ['튼튼한', 'Sturdy'], spd: ['날쌘', 'Swift'], crit: ['날카로운', 'Keen'], vamp: ['생명의', 'Living'] };
const GEAR_MAX = 30; // 가방에 든 장비 최대 (입은 것은 빼고)
const BAG_CELLS = 18; // 가방 재료 · 블록 · 음식 · 물약 칸 수 (종류마다 한 칸. 종류가 더 많아지면 한 줄씩 는다)
const SALVAGE = [{ pstone1: 1 }, { pstone1: 2 }, { pstone2: 1 }, { pstone3: 1 }]; // 🔨 대장간에서 분해하면 나오는 소중한돌 (보통 파랑 1 · 마법 파랑 2 · 희귀 노랑 · 전설 주황)
const QUICK_MAX = 6; // 1번으로 번갈아 드는 무기 최대 (맨손 포함)
const enhBadge = g => (g && g.e ? `<b>+${g.e}</b>` : ''); // 칸 오른쪽 아래: 강화 숫자 (등급은 바탕색으로만)
const isGear = id => typeof id === 'string' && id.startsWith('g:');
const gearOf = id => isGear(id) && typeof Game !== 'undefined' ? (Game.gear || []).find(g => `g:${g.u}` === id) || null : null;
// 무작위 장비 하나 (rar: 등급 0~3)
function makeGear(rar, base) {
  base = base || LOOT_BASES[Math.floor(Math.random() * LOOT_BASES.length)];
  const R = RARITY[rar], s = {};
  for (const [k, v] of Object.entries(baseDef(base).stats || {})) s[k] = Math.round(v * R.mul);
  const keys = Object.keys(AFFIX).filter(k => !s[k]), added = [];
  for (let i = 0; i < R.extra && keys.length; i++) {
    const k = keys.splice(Math.floor(Math.random() * keys.length), 1)[0], [a, b] = AFFIX[k];
    s[k] = Math.round((a + Math.random() * (b - a)) * R.mul);
    added.push(k);
  }
  return { u: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), b: base, r: rar, s, p: added[0] || null };
}
// 장비 이름: "날쌘 장화", 전설은 "전설의 장화"
function gearName(g) {
  const base = baseDef(g.b), pre = g.r === 3 ? ['전설의', 'Legendary'] : g.p ? AFFIX_NAME[g.p] : null;
  const e = g.e ? `+${g.e} ` : '';
  return pre ? { ko: `${e}${pre[0]} ${base.ko}`, en: `${e}${pre[1]} ${base.en}` } : { ko: `${e}${base.ko}`, en: `${e}${base.en}` };
}
// 전리품 장비를 아이템처럼 (그림은 바탕 아이템 것)
function gearDef(id) {
  const g = gearOf(id);
  return g && baseDef(g.b) ? { ...baseDef(g.b), ...gearName(g), stats: enhStats(g), rar: g.r, gear: g } : null;
}
// ⚒️ 강화한 만큼 능력치
function enhStats(g) {
  const e = g.e | 0;
  if (!e) return g.s;
  const st = {};
  for (const [k, v] of Object.entries(g.s || {})) st[k] = Math.round(v * (1 + 0.15 * e));
  if (WEAPONS[g.b]) st.atk = (st.atk || 0) + 6 * e;
  return st;
}
const itemDef = id => WEAPONS[id] || ITEMS[id] || gearDef(id);
const gearScore = st => Object.values(st || {}).reduce((a, v) => a + v, 0);
// 장비 값어치 (좋은지 비교): 능력치 합 + 무기는 힘 x10
const gearValue = d => (d ? gearScore(d.stats) + (d.power || 0) * 10 : 0);
const statText = stats => STATS.filter(x => stats && stats[x.key]).map(x => `${x.icon} ${tr(x.ko, x.en)} +${stats[x.key]}%`).join(' · ');
// 입은 옷 id 목록 (그림 / 다른 사람에게 보내기)
const wornList = equip => WEAR_SLOTS.map(w => isGear(equip[w.slot]) ? (gearOf(equip[w.slot]) || {}).b : equip[w.slot]).filter(id => ITEMS[id] && ['wear', 'gear'].includes(ITEMS[id].kind));
const holdEmoji = id => (WEAPONS[id] || ITEMS[id] || WEAPONS.hand).emoji;

// 맞는 이모지가 없는 재료의 픽셀 그림 (8x8 칸, 글자 하나 = 한 칸 색)
const PIXEL_ICONS = {
  // 가죽: 펼친 짐승 가죽 (가장자리 바느질 점)
  LEATHER: { rows: ['.dd..dd.', 'dmmmmmmd', '.mlmmsm.', '.mmmmmm.', '.msmmlm.', '.mmmmmm.', 'dmmmmmmd', '.dd..dd.'],
    colors: { d: '#6d4321', m: '#a8723f', l: '#c8935a', s: '#e6c08a' } },
  // 가시: 끝이 하얀 뾰족한 가시 묶음
  THORN: { rows: ['....w...', '...wd...', '.w.dd..w', '.wddd.wd', 'wdddd.dd', 'dddddddd', '.bbbbbb.', '........'],
    colors: { w: '#f5f5f5', d: '#8d6e63', b: '#5d4037' } },
  // 물약: 코르크 마개 + 유리병 (물약마다 색)
  POTION_R: potionIcon('#e53935', '#ff8a80'),
  POTION_B: potionIcon('#1e88e5', '#90caf9'),
  POTION_Y: potionIcon('#fdd835', '#fff9c4'),
  // 재료
  LOG: { rows: ['........', '.kkbbbbb', 'kyykbbbd', 'kyrykbbd', 'kyykbbbd', '.kkbbbbb', '..dddddd', '........'],
    colors: { k: '#6d4c41', y: '#e6c08a', r: '#a1887f', b: '#8d5a2b', d: '#5d3a1a' } },
  STONE: { rows: ['........', '..ggg...', '.glggg..', 'gllgggg.', 'ggggggdg', '.gggddd.', '..dddd..', '........'],
    colors: { l: '#e0e0e0', g: '#9e9e9e', d: '#616161' } },
  SPOOL: { rows: ['.bbbbbb.', '..wwww..', '.wwwwww.', '.wlwwlw.', '.wwwwww.', '..wwww..', '.bbbbbb.', '........'],
    colors: { b: '#8d6e63', w: '#f5f5f5', l: '#bdbdbd' } },
  GEM: { rows: ['........', '.cccccc.', 'cllcccdc', '.cllccd.', '..cccd..', '...cd...', '........', '........'],
    colors: { l: '#e1f5fe', c: '#4fc3f7', d: '#0277bd' } },
  // 음식
  APPLE: { rows: ['....s...', '..rrsll.', '.rrrrrr.', 'rwrrrrrr', 'rrrrrrrr', 'rrrrrrrd', '.rrrrrd.', '..rr.r..'],
    colors: { s: '#6d4c41', l: '#43a047', w: '#ffcdd2', r: '#e53935', d: '#b71c1c' } },
  CARROT: { rows: ['.....g.g', '....gggg', '....oog.', '...oooo.', '..oolo..', '.oooo...', '.oo.....', 'o.......'],
    colors: { g: '#43a047', o: '#fb8c00', l: '#ffcc80' } },
  MEAT: { rows: ['........', '...mmmm.', '..mmmmmm', '..mlmmmm', '..mmmmmd', '.wbmmmd.', 'ww.bb...', 'w.......'],
    colors: { m: '#b5651d', l: '#e0a060', d: '#7b3f10', b: '#8d6e63', w: '#fafafa' } },
  FISH: { rows: ['........', '........', '.bbbb..b', 'bwbbbbbb', 'bblllbbb', '.bbbb..b', '........', '........'],
    colors: { b: '#42a5f5', l: '#bbdefb', w: '#0d47a1' } },
  HONEY: { rows: ['..bbbb..', '.yyyyyy.', '.ylyyyy.', '.yyyyyy.', '.yybbyy.', '.yyyyyy.', '..yyyy..', '........'],
    colors: { b: '#8d6e63', y: '#ffb300', l: '#ffe082' } },
  CAKE: { rows: ['...r....', '...w....', '.pppppp.', '.wwwwww.', '.pppppp.', '.yyyyyy.', '.yyyyyy.', '........'],
    colors: { r: '#e53935', w: '#fafafa', p: '#f48fb1', y: '#ffe0b2' } },
  // 무기 / 방패 / 왕관
  AXE: { rows: ['....ggg.', '...gggll', '...ggggl', '....bgg.', '...bb...', '..bb....', '.bb.....', 'bb......'],
    colors: { g: '#90a4ae', l: '#eceff1', b: '#8d5a2b' } },
  SWORD: { rows: ['......ww', '.....wwg', '....wwg.', '...wwg..', 'hhwwg...', '.hhg....', '.bhh....', 'b..h....'],
    colors: { w: '#eceff1', g: '#90a4ae', h: '#fbc02d', b: '#6d4c41' } },
  BOW: { rows: ['..bb.s..', '.b...s..', 'b....s..', 'b.aaaaaw', 'b....s..', '.b...s..', '..bb.s..', '........'],
    colors: { b: '#8d5a2b', s: '#eeeeee', a: '#a1887f', w: '#90a4ae' } },
  SHIELD: { rows: ['.bbbbbb.', 'bwwyywwb', 'bwwyywwb', 'byyyyyyb', 'bwwyywwb', '.bwyywb.', '..bwwb..', '...bb...'],
    colors: { b: '#5d4037', w: '#a8723f', y: '#ffca28' } },
  CROWN: { rows: ['........', 'y..yy..y', 'yy.yy.yy', 'yyyyyyyy', 'yryybyry', 'yyyyyyyy', '........', '........'],
    colors: { y: '#fdd835', r: '#e53935', b: '#1e88e5' } },
  // 옷
  HAT: { rows: ['........', '..dddd..', '.dmmmmd.', '.mmmmmm.', '.bbbbbb.', 'dmmmmmmd', 'dddddddd', '........'],
    colors: { d: '#6d4321', m: '#a8723f', b: '#4e342e' } },
  VEST: { rows: ['.mm..mm.', 'mmm..mmm', 'mmmllmmm', 'mmmllmmm', 'mmmllmmm', 'mmmllmmm', 'mmmmmmmm', '.dddddd.'],
    colors: { d: '#6d4321', m: '#a8723f', l: '#e6c08a' } },
  BOOTS: { rows: ['........', '.mm..mm.', '.mm..mm.', '.ll..ll.', '.mm..mm.', 'mmm.mmm.', 'ddd.ddd.', '........'],
    colors: { d: '#4e342e', m: '#8d5a2b', l: '#e6c08a' } },
  CAPE: { rows: ['.yyyyyy.', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr', '.rrrrrd.', '.rrrrrd.', '..rrdd..', '........'],
    colors: { y: '#fdd835', r: '#d32f2f', d: '#9a1b1b' } },
  WREATH: { rows: ['........', '..gpgy..', '.g....g.', 'p......y', 'g......g', '.y....p.', '..gpgg..', '........'],
    colors: { g: '#43a047', p: '#f06292', y: '#fdd835' } },
};
function potionIcon(liquid, light) {
  return { rows: ['...cc...', '...ww...', '..wllw..', '.wlhllw.', '.wllllw.', '.wllllw.', '..wwww..', '........'],
    colors: { c: '#8d6e63', w: '#b3e5fc', l: liquid, h: light } };
}

// 맵 칸 그림 한 칸짜리 (블록 아이템 그림, 네잎클로버) 또는 픽셀 그림 (PIXEL_ICONS). 한 번 그려서 저장
// ============================================================
// 아이템 그림 (24 칸 기준 좌표로 그리고, 실제 크기(24 / 16)의 픽셀마다 계산한다 → 어느 크기든 1 칸 = 1 px, 늘린 그림이 아니다)
//   d.rect / d.ell / d.line / d.poly / d.fill(fn): 색 또는 fn(nx, ny, u, v) → 색. 빛은 위 왼쪽에서
// ============================================================
function iconPainter(g, n) {
  const k = n / 24;
  const fill = (test, col) => {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / k, v = (j + 0.5) / k, r = test(u, v);
        if (r === false || r == null) continue;
        const c = typeof col === 'function' ? col(r, u, v) : col;
        if (c) { g.fillStyle = c; g.fillRect(i, j, 1, 1); }
      }
    }
  };
  const segDist = (u, v, x0, y0, x1, y1) => {
    const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / l));
    return { d: Math.hypot(u - x0 - t * dx, v - y0 - t * dy), t };
  };
  const inPoly = (u, v, pts) => {
    let inside = false;
    for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
      const [xa, ya] = pts[a], [xb, yb] = pts[b];
      if ((ya > v) !== (yb > v) && u < (xb - xa) * (v - ya) / (yb - ya) + xa) inside = !inside;
    }
    return inside;
  };
  return {
    fill,
    // 사각형: col 이 함수면 (상자 안 위치 0~1) 을 받는다
    rect: (x, y, w, h, col) => fill((u, v) => (u >= x && u < x + w && v >= y && v < y + h ? [(u - x) / w, (v - y) / h] : null), typeof col === 'function' ? r => col(r[0], r[1]) : col),
    // 타원: col 이 함수면 (nx, ny: -1~1, d: 0~1 가운데에서 거리)
    ell: (cx, cy, rx, ry, col) => fill((u, v) => {
      const nx = (u - cx) / rx, ny = (v - cy) / ry, d = nx * nx + ny * ny;
      return d <= 1 ? [nx, ny, d] : null;
    }, typeof col === 'function' ? r => col(r[0], r[1], r[2]) : col),
    // 굵은 선: col 이 함수면 (t: 0~1 선 따라, s: -1~1 가로질러)
    line: (x0, y0, x1, y1, w, col) => fill((u, v) => {
      const { d, t } = segDist(u, v, x0, y0, x1, y1);
      if (d > w / 2) return null;
      const side = Math.sign((x1 - x0) * (v - y0) - (y1 - y0) * (u - x0)) || 1;
      return [t, side * d / (w / 2)];
    }, typeof col === 'function' ? r => col(r[0], r[1]) : col),
    poly: (pts, col) => fill((u, v) => (inPoly(u, v, pts) ? [u, v] : null), typeof col === 'function' ? r => col(r[0], r[1]) : col),
    // 공 모양 명암 (밝음 / 보통 / 어두움)
    ball: (nx, ny, [l, m, d], hi) => {
      const s = nx * 0.55 + ny * 0.8;
      if (hi && (nx + 0.38) ** 2 + (ny + 0.42) ** 2 < 0.045) return hi;
      return s < -0.48 ? l : s > 0.42 ? d : m;
    },
  };
}

const ICON_ART = {
  LOG: d => {
    d.rect(3, 7, 16, 11, (x, y) => (y < 0.18 ? '#b07a45' : y > 0.82 ? '#5d3a1a' : '#8d5a2b'));
    for (const [x, y, w] of [[5, 10, 7], [9, 13, 8], [4, 15, 5], [12, 9, 5]]) d.rect(x, y, w, 1, '#6d4321');
    d.ell(3.5, 12.5, 1.6, 5.5, '#6d4321');
    d.ell(19, 12.5, 3.6, 5.6, '#6d4c41');
    d.ell(19, 12.5, 2.9, 4.8, (nx, ny, r) => (r > 0.55 && r < 0.75 ? '#c8935a' : r < 0.12 ? '#a1887f' : '#e6c08a'));
  },
  STONE: d => {
    d.ell(12, 14, 9.5, 7.5, (nx, ny) => d.ball(nx, ny, ['#e0e0e0', '#a8a8a8', '#6e6e6e']));
    d.poly([[6, 12], [11, 8], [16, 9], [12, 13]], '#c9c9c9');
    d.line(13, 13, 17, 17, 1, '#7a7a7a');
  },
  SPOOL: d => {
    d.rect(7, 6, 10, 12, (x, y) => (Math.floor((x * 10 + y * 12) / 3) % 2 ? '#e8e8e8' : x > 0.8 ? '#bdbdbd' : '#fafafa'));
    for (const y of [3, 18]) { d.rect(5, y, 14, 3, '#8d6e63'); d.rect(5, y, 14, 1, '#a1887f'); d.rect(5, y + 2, 14, 1, '#6d4c41'); }
    d.line(17, 14, 21, 21, 1, '#f5f5f5');
  },
  GEM: d => {
    d.poly([[4, 9], [8, 4], [16, 4], [20, 9], [12, 21]], '#29b6f6');
    d.poly([[4, 9], [8, 4], [12, 9]], '#b3e5fc');
    d.poly([[8, 4], [16, 4], [12, 9]], '#e1f5fe');
    d.poly([[16, 4], [20, 9], [12, 9]], '#4fc3f7');
    d.poly([[4, 9], [12, 9], [12, 21]], '#4fc3f7');
    d.poly([[12, 9], [20, 9], [12, 21]], '#0277bd');
    d.rect(9, 6, 1, 1, '#ffffff');
  },
  APPLE: d => {
    d.ell(8.5, 14, 6.5, 7.5, (nx, ny) => d.ball(nx, ny, ['#ff8a80', '#e53935', '#b71c1c']));
    d.ell(15.5, 14, 6.5, 7.5, (nx, ny) => d.ball(nx * 0.6 + 0.3, ny, ['#ff8a80', '#e53935', '#b71c1c']));
    d.ell(12, 7.5, 2, 1.2, '#8e1b1b');
    d.line(12, 8, 13, 2.5, 1.6, '#6d4c41');
    d.ell(16.5, 4.5, 3.2, 1.7, (nx, ny) => (ny < 0 ? '#66bb6a' : '#2e7d32'));
    d.ell(7.5, 11, 1.4, 2.2, '#ffcdd2');
  },
  CARROT: d => {
    d.poly([[12.5, 5.5], [19, 12], [6, 21.5], [3.5, 19.5]], (u, v) => ((u - v) < -9 ? '#ffb74d' : (u - v) > -3 ? '#e65100' : '#fb8c00'));
    for (const [x, y] of [[8, 15], [11, 12], [6, 18.5], [13, 15]]) d.line(x, y, x + 2, y + 2, 1, '#d84315');
    for (const [x, y] of [[19.5, 1.5], [22, 4], [22.5, 8]]) d.line(16, 8, x, y, 2, '#43a047');
    d.line(16, 8, 20.5, 3, 1, '#2e7d32');
  },
  MEAT: d => {
    d.line(10, 14, 4.5, 19.5, 3, '#f5f5f5');
    d.ell(3.5, 18.5, 2, 2, '#fafafa'); d.ell(5.5, 20.8, 2, 2, '#e0e0e0');
    d.ell(14, 10, 8, 6.8, (nx, ny) => d.ball(nx, ny, ['#e8a868', '#b5651d', '#7b3f10'], '#ffd7a8'));
    d.line(10, 7, 17, 9, 1, '#8d4a16'); d.line(11, 11, 18, 12.5, 1, '#8d4a16');
  },
  FISH: d => {
    d.poly([[17, 12], [23, 6.5], [22, 12], [23, 17.5]], '#1e88e5');
    d.ell(11, 12, 8.5, 5.5, (nx, ny) => (ny > 0.35 ? '#bbdefb' : ny < -0.45 ? '#90caf9' : '#42a5f5'));
    d.poly([[9, 7], [14, 6.5], [12, 8.5]], '#1e88e5');
    d.line(7.5, 9, 7.5, 15, 1, '#1565c0');
    d.ell(5, 11, 1.4, 1.4, '#ffffff'); d.rect(4.5, 10.5, 1, 1, '#0d47a1');
    d.rect(10, 11, 1, 1, '#90caf9'); d.rect(13, 13, 1, 1, '#90caf9'); d.rect(15, 11, 1, 1, '#90caf9');
  },
  HONEY: d => {
    d.ell(12, 15, 8.5, 7, (nx, ny) => d.ball(nx, ny, ['#ffe082', '#ffb300', '#e08600'], '#fff8e1'));
    d.rect(6.5, 6, 11, 3.5, '#8d6e63'); d.rect(6.5, 6, 11, 1, '#a1887f'); d.rect(6.5, 8.5, 11, 1, '#6d4c41');
    d.rect(10.5, 3, 3, 3, '#6d4c41');
    d.line(9, 9.5, 9, 13, 2, '#ffca28');
    d.rect(10, 14, 6, 4, '#fff3e0'); d.rect(10, 17, 6, 1, '#e0c9a6');
  },
  CAKE: d => {
    d.ell(12, 21, 10.5, 1.8, '#cfd8dc');
    d.rect(3.5, 11, 17, 9.5, (x, y) => (y > 0.38 && y < 0.55 ? '#f48fb1' : x > 0.85 ? '#f2cf9f' : '#ffe0b2'));
    d.ell(12, 11, 8.5, 2.8, '#fafafa');
    for (const x of [5, 9, 14, 18]) d.ell(x, 13.5, 1, 1.8, '#fafafa');
    d.rect(11, 3.5, 2, 6.5, (x, y) => (Math.floor(y * 6.5) % 2 ? '#ffffff' : '#e53935'));
    d.ell(12, 2.2, 1.2, 1.8, '#ffca28');
    d.rect(7, 10, 1, 1, '#e53935'); d.rect(16, 10, 1, 1, '#e53935');
  },
  AXE: d => {
    d.line(5, 21, 14.5, 5, 2.6, (t, sd) => (sd < -0.2 ? '#a86d36' : '#7a4a22'));
    // 도끼 머리: 자루에 꽂힌 쐐기 + 둥근 날 (날 끝이 밝다)
    d.poly([[11, 4.5], [15, 2.5], [19, 1.5], [22, 4], [22.5, 9], [20, 12], [16, 11], [12, 8.5]],
      (u, v) => (u > 19.5 ? '#eceff1' : v < 5 ? '#b0bec5' : v > 9.5 ? '#607d8b' : '#90a4ae'));
    d.rect(11.5, 4, 3, 5, '#546e7a');
    d.rect(16, 4, 1, 1, '#eceff1');
  },
  SWORD: d => {
    d.line(7, 17, 20.5, 3.5, 3.8, (t, s) => (s < -0.25 ? '#ffffff' : s > 0.35 ? '#90a4ae' : '#cfd8dc'));
    d.line(8.5, 15.5, 19, 5, 0.9, '#b0bec5');
    d.line(3.5, 13, 11, 20.5, 2.6, '#fbc02d');
    d.line(5.5, 18.5, 2.5, 21.5, 2.6, '#6d4c41');
    d.ell(2.2, 21.8, 1.6, 1.6, '#fbc02d');
  },
  BOW: d => {
    d.fill((u, v) => {
      const r = Math.hypot(u - 2, v - 12), a = Math.atan2(v - 12, u - 2);
      return Math.abs(r - 14) < 1.4 && Math.abs(a) < 1.05 ? r : null;
    }, r => (r < 14 ? '#a86d36' : '#6d4321'));
    d.line(9, 0.5, 9, 23.5, 0.8, '#eeeeee');
    d.line(3, 12, 21, 12, 1.2, '#a1887f');
    d.poly([[23.5, 12], [19.5, 9.5], [19.5, 14.5]], '#90a4ae');
    d.poly([[3, 12], [5.5, 9.5], [6.5, 12], [5.5, 14.5]], '#e53935');
  },
  SHIELD: d => {
    const shape = [[3, 3], [21, 3], [21, 12], [12, 22.5], [3, 12]];
    d.poly(shape, '#4e342e');
    d.poly([[4.5, 4.5], [19.5, 4.5], [19.5, 11.5], [12, 20.5], [4.5, 11.5]], (u) => (Math.floor((u - 4.5) / 3.75) % 2 ? '#a8723f' : '#93612f'));
    d.rect(4.5, 4.5, 15, 1, '#c8935a');
    d.ell(12, 11, 3.4, 3.4, (nx, ny) => d.ball(nx, ny, ['#fff59d', '#ffca28', '#e09b00']));
  },
  CROWN: d => {
    d.poly([[3, 19], [3, 6], [8, 11], [12, 4], [16, 11], [21, 6], [21, 19]], (u, v) => (v > 16 ? '#e0a800' : u < 8 ? '#fff176' : '#fdd835'));
    d.rect(3, 15, 18, 1, '#f9a825');
    d.ell(12, 13, 1.9, 1.9, '#e53935'); d.ell(6.5, 13.5, 1.3, 1.3, '#1e88e5'); d.ell(17.5, 13.5, 1.3, 1.3, '#1e88e5');
    for (const [x, y] of [[3, 5], [12, 3], [21, 5]]) d.ell(x, y, 1.5, 1.5, '#fff59d');
  },
  HAT: d => {
    d.ell(12, 16.5, 11, 3.6, (nx, ny) => (ny < -0.2 ? '#8d5a2b' : '#6d4321'));
    d.fill((u, v) => {
      const nx = (u - 12) / 6.8, ny = (v - 10.5) / 6.5;
      return nx * nx + ny * ny <= 1 && v < 16.5 ? [nx, ny] : null;
    }, ([nx, ny]) => d.ball(nx, ny, ['#c8935a', '#a8723f', '#7a5230']));
    d.rect(5.3, 13, 13.4, 2.4, '#4e342e');
    d.line(10, 5, 12, 7, 1, '#7a5230'); d.line(14, 5, 12, 7, 1, '#7a5230');
  },
  VEST: d => {
    d.poly([[4, 4], [9, 4], [12, 10], [15, 4], [20, 4], [22, 9], [19.5, 10.5], [19.5, 21], [4.5, 21], [4.5, 10.5], [2, 9]],
      (u) => (u < 7 ? '#c8935a' : u > 17 ? '#8d5a2b' : '#a8723f'));
    d.line(12, 10, 12, 21, 1, '#6d4321');
    for (const y of [13, 16, 19]) d.rect(10.5, y, 3, 1, '#e6c08a');
    d.rect(4.5, 19.5, 15, 1.5, '#6d4321');
    d.rect(8, 4, 1, 4, '#e6c08a'); d.rect(15, 4, 1, 4, '#e6c08a');
  },
  BOOTS: d => {
    const boot = (ox, dark) => {
      const c = dark ? ['#6d4321', '#5d3a1a'] : ['#8d5a2b', '#a8723f'];
      d.rect(ox, 4, 6, 13, (x) => (x < 0.25 ? c[1] : c[0]));
      d.ell(ox + 6, 17.5, 4, 3.2, c[0]);
      d.rect(ox, 14.5, 7, 6, c[0]);
      d.rect(ox - 0.5, 3, 7, 2.5, dark ? '#c8a272' : '#e6c08a');
      d.rect(ox, 20, 10, 1.6, '#3e2723');
    };
    boot(12, true);
    boot(2, false);
  },
  LEATHER: d => {
    for (const [x, y] of [[4.5, 5], [19.5, 5], [4.5, 19], [19.5, 19]]) d.ell(x, y, 2.8, 2.6, '#8d5a2b');
    d.ell(12, 12, 9.3, 8.3, (nx, ny) => d.ball(nx, ny, ['#c8935a', '#a8723f', '#7a5230']));
    d.fill((u, v) => {
      const nx = (u - 12) / 7, ny = (v - 12) / 6, r = nx * nx + ny * ny;
      return Math.abs(r - 1) < 0.12 && Math.floor(Math.atan2(ny, nx) * 4) % 2 === 0;
    }, '#e6c08a');
    d.ell(10, 10, 1.6, 1.1, '#d6a56b'); d.ell(14.5, 14, 1.4, 1, '#d6a56b');
  },
  THORN: d => {
    d.rect(2, 19, 20, 3, '#5d4037'); d.rect(2, 19, 20, 1, '#6d4c41');
    for (const [x0, top, x1] of [[3, 7, 9], [8, 2, 16], [15, 8, 21]]) {
      const mid = (x0 + x1) / 2;
      d.poly([[x0, 19.5], [mid, top], [x1, 19.5]], (u) => (u < mid - 0.5 ? '#a1887f' : u > mid + 1 ? '#5d4037' : '#8d6e63'));
      d.poly([[mid - 0.9, top + 2.6], [mid, top], [mid + 0.9, top + 2.6]], '#f5f5f5');
    }
  },
  LUCKY: d => {
    d.line(12, 12, 16, 22.5, 1.6, '#2e7d32');
    // 하트 잎 네 장 (잎마다 동그라미 두 개 + 가운데로 모이는 끝)
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const cx = 12 + dx * 5.6, cy = 11.5 + dy * 5.6, px = -dy, py = dx;
      const col = (nx, ny) => (nx * 0.5 + ny * 0.8 < -0.35 ? '#81c784' : nx * 0.5 + ny * 0.8 > 0.55 ? '#2e7d32' : '#43a047');
      d.poly([[cx + px * 4.2 + dx * 0.6, cy + py * 4.2 + dy * 0.6], [cx - px * 4.2 + dx * 0.6, cy - py * 4.2 + dy * 0.6], [12 + dx * 1.2, 11.5 + dy * 1.2]], '#43a047');
      for (const sg of [-1, 1]) d.ell(cx + px * 2.1 * sg + dx * 0.9, cy + py * 2.1 * sg + dy * 0.9, 2.4, 2.4, col);
    }
    d.ell(12, 11.5, 1.2, 1.2, '#2e7d32');
  },
};
for (const [name, liquid, light] of [['POTION_R', '#e53935', '#ff8a80'], ['POTION_B', '#1e88e5', '#90caf9'], ['POTION_Y', '#fdd835', '#fff9c4']]) {
  ICON_ART[name] = d => {
    d.rect(9.5, 1.5, 5, 3.2, '#8d6e63'); d.rect(9.5, 1.5, 5, 1, '#a1887f');
    d.rect(10, 4.5, 4, 5, '#b3e5fc');
    d.ell(12, 15.5, 8, 7.5, '#b3e5fc');
    d.ell(12, 15.5, 6.8, 6.3, (nx, ny) => (ny < -0.25 ? '#e1f5fe' : d.ball(nx, ny, [light, liquid, shade(liquid, 0.7)])));
    d.ell(8.3, 13, 1, 2.6, '#ffffff');
    d.rect(13, 16, 1, 1, light); d.rect(14, 13.5, 1, 1, light);
  };
}

// 블록 아이템 그림 (가방/주머니/손/땅에 떨어진 것). 맵에 놓은 칸 그림은 World.drawTile
Object.assign(ICON_ART, {
  BLOCK_FLOWER: d => {
    d.line(12, 11, 12, 22, 1.6, '#2e7d32');
    d.ell(8.5, 18, 3.2, 1.4, '#43a047'); d.ell(15.5, 16, 3.2, 1.4, '#66bb6a');
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      d.ell(12 + dx * 3.4, 8 + dy * 3.4, 3.1, 3.1, (nx, ny) => d.ball(nx, ny, ['#ff8a80', '#e74c3c', '#b03a2e']));
    }
    d.ell(12, 8, 2, 2, (nx, ny) => (nx + ny < -0.6 ? '#fffde7' : '#fdd835'));
  },
  BLOCK_SAPLING: d => {
    d.ell(12, 20.5, 7.5, 2.8, (nx, ny) => (ny < -0.3 ? '#8d6e63' : '#6d4c41'));
    d.line(12, 20, 12, 8, 1.7, (t, sd) => (sd < 0 ? '#7cb342' : '#558b2f'));
    d.ell(7.5, 10.5, 4.4, 2.2, (nx, ny) => (ny < -0.2 ? '#a5d6a7' : '#66bb6a'));
    d.ell(16.5, 7, 4.4, 2.2, (nx, ny) => (ny < -0.2 ? '#81c784' : '#43a047'));
  },
  BLOCK_BRICK: d => {
    d.rect(2, 3, 20, 18, '#d9c5a0');
    for (let row = 0; row < 4; row++) {
      const y = 3 + row * 4.5, off = row % 2 ? 0 : 5;
      for (let x = 2 - off; x < 22; x += 10) {
        const x0 = Math.max(2, x + 0.5), x1 = Math.min(22, x + 9.5);
        if (x1 - x0 < 1) continue;
        d.rect(x0, y, x1 - x0, 3.7, (bx, by) => (by < 0.28 ? '#c96a50' : by > 0.72 ? '#8f3f2c' : '#b5523b'));
      }
    }
  },
  BLOCK_GATE: d => {
    d.rect(4, 1.5, 16, 21, '#5d3a1a');
    for (const [x, w] of [[5, 4.6], [9.8, 4.6], [14.6, 4.4]]) d.rect(x, 2.5, w, 19, (bx) => (bx < 0.2 ? '#a86d36' : bx > 0.8 ? '#6d4321' : '#8d5a2b'));
    for (const y of [5, 17]) { d.rect(5, y, 14, 2.2, '#6d4321'); d.rect(6, y + 0.6, 1, 1, '#bdbdbd'); d.rect(17, y + 0.6, 1, 1, '#bdbdbd'); }
    d.rect(16, 11, 1.8, 2.2, '#f1c40f');
  },
  BLOCK_BRIDGE: d => {
    for (let x = 2.5; x < 21; x += 4.6) d.rect(x, 6, 3.8, 12, (bx) => (bx < 0.25 ? '#c08a50' : bx > 0.75 ? '#7a5230' : '#a0703f'));
    for (const y of [4, 17]) { d.rect(1.5, y, 21, 3, '#5d4037'); d.rect(1.5, y, 21, 1, '#795548'); }
    for (const x of [2, 21]) d.rect(x, 2, 1.8, 18, '#4e342e');
  },
  BLOCK_TORCH: d => {
    d.line(12, 22.5, 12, 11, 3, (t, sd) => (sd < 0 ? '#8d6e63' : '#6d4c41'));
    d.rect(9.8, 9, 4.4, 3.2, '#5d4037'); d.rect(9.8, 11, 4.4, 1, '#4e342e');
    d.ell(12, 5.8, 4.2, 5.2, (nx, ny) => (ny < -0.5 ? '#ffb74d' : '#ff9800'));
    d.ell(12, 6.8, 2.4, 3.4, '#ffeb3b');
    d.ell(12, 7.8, 1.1, 1.7, '#fffde7');
  },
  BLOCK_THORN: d => {
    // 맵의 가시 울타리와 같은 모양 (받침 + 가시 네 개)
    for (const [cx, top, hw] of [[4.5, 8, 3.4], [10, 2, 3.6], [15.5, 4.5, 3.6], [20.5, 9, 3.2]]) {
      d.poly([[cx - hw, 19.5], [cx, top], [cx + hw, 19.5]], (u) => (u < cx - 0.6 ? '#a1887f' : u > cx + 0.6 ? '#6d4c41' : '#8d6e63'));
      d.poly([[cx - 0.9, top + 2.4], [cx, top], [cx + 0.9, top + 2.4]], '#f5f5f5');
    }
    d.rect(1, 18.5, 22, 4, '#5d4037'); d.rect(1, 18.5, 22, 1, '#8d6e63'); d.rect(1, 21.5, 22, 1, '#3e2723');
  },
});

// 아이템 그림 크기: 24 (땅, 가방, 주머니) / 16 (손에 든 것, 던진 먹이). 1 칸 = 1 px 로 그려서 맵/캐릭터와 픽셀 크기가 같다.
// 8x8 로 그린 그림을 Scale3x(24) / Scale2x(16) 로 다듬는다 (계단 모서리가 매끈해진다)
const tileIcons = {};
function tileIcon(name, size = 24) {
  const key = `${name}|${size}`;
  if (!tileIcons[key]) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const tileName = name.startsWith('TILE:') ? name.slice(5) : null;
    if (!tileName && ICON_ART[name]) {
      // 24 칸 기준 그림을 이 크기로 바로 그린다 (늘리지 않는다)
      ICON_ART[name](iconPainter(g, size));
      outlinePixels(g, size);
    } else if (!tileName && PIXEL_ICONS[name]) {
      const pix = PIXEL_ICONS[name], rows = size === 24 ? scale3x(pix.rows) : size === 16 ? scale2x(pix.rows) : pix.rows, u = size / rows.length;
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (pix.colors[ch]) { g.fillStyle = pix.colors[ch]; g.fillRect(x * u, y * u, u, u); }
      }));
      outlinePixels(g, size);
    } else {
      // 블록: 맵 칸 그림(32x32)을 땅 없이 그려서 그림이 있는 곳을 이 크기만큼 잘라 낸다 (1:1, 줄이지 않는다)
      const t = document.createElement('canvas');
      t.width = t.height = T;
      const tg = t.getContext('2d', { willReadFrequently: true });
      World.drawTile(tg, 0, 0, TILE[tileName || name], undefined, true);
      const d = tg.getImageData(0, 0, T, T).data;
      let x0 = T, y0 = T, x1 = -1, y1 = -1;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (d[(y * T + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      if (x1 < 0) { x0 = y0 = 0; x1 = y1 = T - 1; }
      // 칸 크기(32)면 칸 그대로 (놓을 자리 미리보기), 작으면 그림이 있는 곳 가운데 (키가 크면 위쪽부터)
      const full = size >= T, sx = full ? 0 : Math.round((x0 + x1 + 1) / 2 - size / 2), sy = full ? 0 : y1 - y0 + 1 > size ? y0 : Math.round((y0 + y1 + 1) / 2 - size / 2);
      g.drawImage(t, sx, sy, size, size, 0, 0, size, size);
      if (!full) outlinePixels(g, size);
    }
    tileIcons[key] = { canvas: c, url: c.toDataURL() };
  }
  return tileIcons[key];
}

// ============================================================
// HD 아이템 그림: 나무/동물/캐릭터와 같은 그림체 (둥근 모양 + 왼쪽 위 빛 + 칠한 색의 진한 테두리).
// 24 칸 기준으로 그리고, 크게(96px) 그려 두었다가 줄여 쓴다 (픽셀 그림을 쓰지 않는다)
// ============================================================
function hdKit(g) {
  const stops = (gr, cs) => { cs.forEach((c, i) => gr.addColorStop(i / (cs.length - 1), c)); gr._base = cs[Math.floor((cs.length - 1) / 2)]; return gr; };
  const L = (x0, y0, x1, y1, ...cs) => stops(g.createLinearGradient(x0, y0, x1, y1), cs);
  // 공 모양 빛 (왼쪽 위가 밝다)
  const B = (cx, cy, r, ...cs) => stops(g.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.08, cx, cy, r * 1.08), cs);
  // 모양 하나 칠하고 테두리 (base: 테두리 색을 낼 색. null 이면 테두리 없음)
  const P = (build, fill, { base, lw = 0.85, ink } = {}) => {
    g.beginPath(); build(); g.fillStyle = fill; g.fill();
    if (base !== null) { g.strokeStyle = ink || inkOf(base || fill); g.lineWidth = lw; g.stroke(); }
  };
  const ell = (x, y, rx, ry, rot = 0) => () => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  const rr = (x, y, w, h, r) => () => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const poly = pts => () => { g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.closePath(); };
  // 반짝 (하얀 타원)
  const shine = (x, y, rx, ry, rot = 0, a = 0.6) => { g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); g.restore(); };
  // 선 (둥근 끝)
  const line = (pts, color, w, a = 1) => { g.save(); g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); g.stroke(); g.restore(); };
  // 테두리 있는 굵은 선 (막대, 손잡이)
  const bar = (pts, w, fill, base) => { line(pts, inkOf(base || fill), w + 1.5); line(pts, fill, w); };
  // 아래 그늘 (모양 안쪽 아래를 어둡게)
  const shadeIn = (build, y0, y1, a = 0.28) => { g.save(); g.beginPath(); build(); g.clip(); const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(40,20,10,0)'); gr.addColorStop(1, `rgba(40,20,10,${a})`); g.fillStyle = gr; g.fillRect(0, y0, 24, y1 - y0); g.restore(); };
  return { g, L, B, P, ell, rr, poly, shine, line, bar, shadeIn };
}

// 💠 소중한돌: 여섯 모로 깎은 둥근 보석 (색만 다르다)
const preciousArt = (l, m, d, b) => ({ L, P, poly, line, shine }) => {
  P(poly([[12, 3], [19.6, 7.4], [19.6, 16.2], [12, 20.8], [4.4, 16.2], [4.4, 7.4]]), L(5, 3, 19, 21, l, m, d), { base: b });
  P(poly([[12, 7], [16.2, 9.4], [16.2, 14.4], [12, 16.8], [7.8, 14.4], [7.8, 9.4]]), L(8, 7, 16, 17, '#ffffff', l, m), { base: null });
  for (const pts of [[[12, 3], [12, 7]], [[19.6, 7.4], [16.2, 9.4]], [[19.6, 16.2], [16.2, 14.4]], [[12, 20.8], [12, 16.8]], [[4.4, 16.2], [7.8, 14.4]], [[4.4, 7.4], [7.8, 9.4]]]) line(pts, '#ffffff', 0.6, 0.6);
  shine(9.6, 9.6, 1.5, 0.8, -0.5, 0.9);
};
const HD_ICONS = {
  PSTONE_B: preciousArt('#bbdefb', '#42a5f5', '#0d47a1', '#0d47a1'),
  PSTONE_Y: preciousArt('#fff9c4', '#fdd835', '#f9a825', '#c17900'),
  PSTONE_O: preciousArt('#ffe0b2', '#fb8c00', '#e65100', '#bf360c'),
  TOWER: ({ g, L, P, poly, bar, line, rr }) => {
    bar([[6.5, 22], [8, 10]], 1.7, '#a1683a', '#6d4321'); bar([[17.5, 22], [16, 10]], 1.7, '#a1683a', '#6d4321');
    line([[7, 20], [17, 13]], '#8d5a2b', 1.2); line([[17, 20], [7, 13]], '#8d5a2b', 1.2);
    P(rr(4, 8.4, 16, 3.4, 1), L(0, 8, 0, 12, '#c69c6d', '#8d5a2b'), { base: '#6d4321' });
    P(poly([[3, 8.6], [12, 1.8], [21, 8.6]]), L(0, 2, 0, 9, '#ef5350', '#c62828'), { base: '#b71c1c' });
    line([[12, 1.8], [12, -0.5]], '#5d4037', 1);
  },
  SNARE: ({ g, L, P, ell, poly, line }) => {
    P(ell(12, 16, 9, 4.2), L(0, 12, 0, 20, '#e0e0e0', '#757575'), { base: '#616161' });
    P(ell(12, 16, 5, 2), '#5d4037', { base: null });
    for (let k = 0; k < 6; k++) { const x = 5 + k * 2.8; P(poly([[x, 13.5], [x + 1.2, 10.5], [x + 2.4, 13.5]]), '#f5f5f5', { base: '#9e9e9e', lw: 0.5 }); }
    line([[18, 18], [22, 21]], '#795548', 1.2);
  },
  APPLE: ({ g, B, L, P, ell, shine, line }) => {
    const body = () => { g.moveTo(12, 8.2); g.bezierCurveTo(9, 5.6, 3.6, 6.6, 4, 12.8); g.bezierCurveTo(4.4, 18.6, 8.6, 21.2, 12, 19.9); g.bezierCurveTo(15.4, 21.2, 19.6, 18.6, 20, 12.8); g.bezierCurveTo(20.4, 6.6, 15, 5.6, 12, 8.2); g.closePath(); };
    P(body, B(11, 13, 9, '#ff8a80', '#e53935', '#a31515'), { base: '#e53935' });
    line([[12, 8.6], [12.4, 6.4], [13.4, 4.2]], '#6d4c41', 1.4);
    P(ell(16.2, 5.6, 3.1, 1.45, -0.45), L(13, 4, 19, 7, '#aed581', '#66bb6a', '#2e7d32'), { base: '#43a047', lw: 0.7 });
    shine(8.2, 11.2, 1.5, 2.5, 0.35);
  },
  CARROT: ({ g, L, P, ell, line }) => {
    for (const [x, y, rot] of [[16.2, 4.6, -0.2], [18.6, 4.2, 0.55], [19.6, 6.8, 1.25]]) P(ell(x, y, 1.25, 3.3, rot), L(x - 2, y - 3, x + 2, y + 3, '#aed581', '#66bb6a', '#2e7d32'), { base: '#43a047', lw: 0.7 });
    const body = () => { g.moveTo(12.6, 7.4); g.quadraticCurveTo(17.6, 5.6, 17.8, 10.6); g.lineTo(6.6, 20.8); g.quadraticCurveTo(4.6, 21.6, 5, 19.4); g.closePath(); };
    P(body, L(11, 7, 16, 12, '#ffcc80', '#fb8c00', '#d84315'), { base: '#fb8c00' });
    for (const [x0, y0, x1, y1] of [[10.4, 11.2, 12.6, 12.6], [12.6, 9.4, 14.6, 10.6], [8.4, 14.6, 10.2, 15.6], [7, 17.4, 8.2, 18.2]]) line([[x0, y0], [x1, y1]], '#c75a10', 0.7, 0.8);
    line([[11.2, 9.4], [6.6, 18.4]], '#fff', 0.9, 0.45);
  },
  MEAT: ({ g, B, P, ell, shine, bar }) => {
    bar([[13.5, 13.5], [18.6, 18.6]], 2.6, '#fff8e1', '#d7ccc8');
    P(ell(19.6, 17.4, 1.9, 1.9), '#fff8e1', { base: '#d7ccc8' });
    P(ell(17.4, 19.8, 1.9, 1.9), '#fff8e1', { base: '#d7ccc8' });
    P(ell(10.2, 10.2, 7, 5.8, -0.75), B(10, 10, 7, '#f4a47c', '#c0603a', '#7f2f16'), { base: '#c0603a' });
    shine(7.6, 8.2, 2.2, 1.2, -0.75, 0.45);
  },
  FISH: ({ g, L, P, ell, poly, shine }) => {
    P(poly([[16.4, 12], [21.6, 7.4], [20.4, 12], [21.6, 16.6]]), L(17, 8, 21, 16, '#4fc3f7', '#0288d1'), { base: '#0288d1' });
    P(ell(11, 12, 7.4, 4.6), L(11, 7.4, 11, 16.6, '#b3e5fc', '#29b6f6', '#0277bd'), { base: '#0288d1' });
    P(poly([[9.5, 7.8], [13, 5.6], [14, 8.2]]), '#0288d1', { base: '#0288d1', lw: 0.6 });
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(7.2, 11.2, 1.15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(6.8, 10.8, 0.45, 0, Math.PI * 2); g.fill();
    shine(11, 9.6, 3.6, 1, 0, 0.45);
  },
  HONEY: ({ g, L, B, P, rr, shine }) => {
    P(rr(5, 8, 14, 13.5, 4.5), B(11, 14, 9, '#ffe082', '#ffb300', '#d07a00'), { base: '#ffa000' });
    P(rr(6, 4.4, 12, 4.4, 1.6), L(0, 4.4, 0, 8.8, '#bcaaa4', '#8d6e63', '#5d4037'), { base: '#8d6e63' });
    // 넘쳐 흐른 꿀
    P(() => { g.moveTo(7, 8.6); g.lineTo(15, 8.6); g.quadraticCurveTo(15, 11.6, 13.8, 11.8); g.quadraticCurveTo(12.8, 11.8, 12.6, 10.4); g.quadraticCurveTo(11.6, 12.6, 10.4, 10.2); g.quadraticCurveTo(8.4, 11.8, 7, 9.8); g.closePath(); }, '#ffca28', { base: null });
    P(rr(8, 13, 8, 5, 1.4), '#fff8e1', { base: '#d7a74a', lw: 0.6 });
    g.fillStyle = '#f9a825'; g.font = 'bold 4px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('꿀', 12, 15.6);
    shine(7.2, 12.8, 0.9, 2.6, 0, 0.55);
  },
  CANDY: ({ g, L, P, ell, rr, shine, line }) => {
    P(() => { g.moveTo(4, 11); g.lineTo(4, 18.2); g.ellipse(12, 18.2, 8, 3, 0, Math.PI, 0, true); g.lineTo(20, 11); g.closePath(); }, L(4, 0, 20, 0, '#f8bbd0', '#f48fb1', '#d81b60'), { base: '#f06292' });
    line([[4.4, 15], [19.6, 15]], '#fff3e0', 1.2, 0.9);
    P(ell(12, 11, 8, 3.1), L(0, 8, 0, 14, '#ffffff', '#fff3e0'), { base: '#e0c9b0' });
    // 크림 방울
    for (const x of [6.4, 9.2, 12, 14.8, 17.6]) P(ell(x, 12.6, 1.3, 1.6), '#fffaf3', { base: null });
    const g2 = g.createRadialGradient(11.2, 6.8, 0.2, 12, 7.6, 2.4); g2.addColorStop(0, '#ff8a80'); g2.addColorStop(0.5, '#e53935'); g2.addColorStop(1, '#a31515'); g2._base = '#e53935';
    P(ell(12, 7.6, 2.2, 2.2), g2, { base: '#e53935' });
    line([[12.2, 5.6], [13.6, 3.4]], '#558b2f', 0.9);
    shine(11.3, 6.9, 0.6, 0.5, 0, 0.8);
  },
  GEM: ({ g, L, P, poly, line, shine }) => {
    const out = poly([[5.6, 8.6], [9, 4.6], [15, 4.6], [18.4, 8.6], [12, 20.4]]);
    P(out, L(6, 4, 18, 20, '#e1f5fe', '#4fc3f7', '#01579b'), { base: '#0288d1' });
    P(poly([[9, 4.6], [15, 4.6], [16, 8.6], [8, 8.6]]), L(0, 4.6, 0, 8.6, '#ffffff', '#b3e5fc'), { base: null });
    for (const pts of [[[5.6, 8.6], [18.4, 8.6]], [[8, 8.6], [12, 20.4]], [[16, 8.6], [12, 20.4]], [[12, 8.6], [12, 20.4]]]) line(pts, '#e1f5fe', 0.55, 0.7);
    shine(9.8, 6.4, 1.3, 0.6, -0.3, 0.9);
  },
  STONE: ({ g, B, P, shine, line }) => {
    const body = () => { g.moveTo(4, 16.6); g.bezierCurveTo(3, 11.6, 6.6, 7, 11.4, 6.8); g.bezierCurveTo(16.4, 6.4, 20.6, 10, 20.4, 15); g.bezierCurveTo(20.2, 19, 16.6, 19.8, 12, 19.8); g.bezierCurveTo(7.4, 19.8, 4.4, 19.2, 4, 16.6); g.closePath(); };
    P(body, B(11, 12, 10, '#f5f5f5', '#a8adb3', '#5f656b'), { base: '#8f969c' });
    line([[13, 9.6], [14.4, 12.4], [13.4, 14.6]], '#6f767c', 0.7, 0.8);
    shine(8.6, 10, 2.4, 1.3, -0.4, 0.55);
  },
  LOG: ({ g, L, P, ell, rr, line }) => {
    P(rr(5.5, 7.4, 15, 10.6, 4), L(0, 7.4, 0, 18, '#c48a52', '#8d5a2b', '#5d3a1a'), { base: '#8d5a2b' });
    for (const [x, y, w] of [[10, 10, 6], [12, 13, 7], [9, 15.6, 5]]) line([[x, y], [x + w, y]], '#5d3a1a', 0.7, 0.6);
    P(ell(6, 12.7, 3.3, 5.3), L(3, 8, 9, 18, '#f3d29b', '#e0b576', '#b8864e'), { base: '#b8864e' });
    g.save(); g.strokeStyle = '#b0804a'; g.lineWidth = 0.55; for (const r of [1.2, 2.4]) { g.beginPath(); g.ellipse(6, 12.7, r * 0.62, r, 0, 0, Math.PI * 2); g.stroke(); } g.restore();
    P(ell(18.2, 6.6, 1.9, 1.1, -0.5), '#7cb342', { base: '#558b2f', lw: 0.6 });
  },
  SPOOL: ({ g, L, P, ell, rr, line }) => {
    P(rr(6.4, 7, 11.2, 10, 2), L(6, 0, 18, 0, '#ffffff', '#eeeeee', '#bdbdbd'), { base: '#bdbdbd' });
    for (let y = 8.4; y < 16.6; y += 1.6) line([[6.8, y], [17.2, y + 0.6]], '#c9c9c9', 0.55, 0.9);
    for (const y of [5.6, 18.4]) P(rr(4.4, y - 1.6, 15.2, 3.2, 1.4), L(0, y - 1.6, 0, y + 1.6, '#bcaaa4', '#8d6e63', '#5d4037'), { base: '#8d6e63' });
    line([[17.4, 15], [20, 17.6], [19.2, 20.4]], '#f5f5f5', 0.8);
  },
  LEATHER: ({ g, B, P }) => {
    const hide = () => { g.moveTo(6, 4.6); g.quadraticCurveTo(12, 6.6, 18, 4.6); g.quadraticCurveTo(17, 8, 20, 9.6); g.quadraticCurveTo(18, 12, 20, 14.6); g.quadraticCurveTo(17, 16.2, 18, 19.6); g.quadraticCurveTo(12, 17.6, 6, 19.6); g.quadraticCurveTo(7, 16.2, 4, 14.6); g.quadraticCurveTo(6, 12, 4, 9.6); g.quadraticCurveTo(7, 8, 6, 4.6); g.closePath(); };
    P(hide, B(11, 11, 10, '#dcae74', '#b07a45', '#7a4b22'), { base: '#a8723f' });
    g.save(); g.setLineDash([1, 1]); g.strokeStyle = '#f3d6a8'; g.lineWidth = 0.6;
    g.beginPath(); g.rect(8, 8, 8, 8.2); g.stroke(); g.restore();
  },
  THORN: ({ g, L, P, poly, rr }) => {
    for (const [x, h, lean] of [[7, 9, -2], [12, 13, 0], [17, 9.6, 2.2]]) {
      P(poly([[x - 2.6, 18], [x + lean, 18 - h], [x + 2.6, 18]]), L(x, 18 - h, x, 18, '#ffffff', '#bcaaa4', '#6d4c41'), { base: '#8d6e63' });
    }
    P(rr(3.6, 17.4, 16.8, 3.2, 1.4), L(0, 17.4, 0, 20.6, '#8d6e63', '#5d4037'), { base: '#5d4037' });
  },
  LUCKY: ({ g, L, P, ell, line }) => {
    line([[12, 13], [13.6, 18], [15.6, 21]], '#558b2f', 1.3);
    for (let k = 0; k < 4; k++) {
      const a = -Math.PI / 4 + k * Math.PI / 2, cx = 12 + Math.cos(a) * 4, cy = 11.4 + Math.sin(a) * 4;
      g.save(); g.translate(cx, cy); g.rotate(a + Math.PI / 2);
      const leaf = () => { g.moveTo(0, 3.4); g.bezierCurveTo(-5, 0, -2.6, -4.4, 0, -2); g.bezierCurveTo(2.6, -4.4, 5, 0, 0, 3.4); g.closePath(); };
      P(leaf, L(-3, -4, 3, 3, '#c5e1a5', '#66bb6a', '#2e7d32'), { base: '#43a047', lw: 0.7 });
      g.restore();
    }
    P(ell(12, 11.4, 1, 1), '#2e7d32', { base: null });
  },
  HEART: ({ g, B, P, shine }) => {
    const h = () => { g.moveTo(12, 20); g.bezierCurveTo(2, 13.6, 3.2, 5, 8.2, 5.2); g.bezierCurveTo(10.4, 5.3, 11.4, 6.6, 12, 8); g.bezierCurveTo(12.6, 6.6, 13.6, 5.3, 15.8, 5.2); g.bezierCurveTo(20.8, 5, 22, 13.6, 12, 20); g.closePath(); };
    P(h, B(10, 11, 10, '#ff8a80', '#ef3b3b', '#a31515'), { base: '#e53935' });
    shine(8.2, 8.6, 1.9, 1.2, -0.6, 0.75);
  },
  HAT: ({ g, L, B, P, ell, line }) => {
    P(ell(12, 16, 10.4, 3.6), L(0, 12.4, 0, 19.6, '#c8935a', '#8d5a2b', '#5d3a1a'), { base: '#8d5a2b' });
    P(() => { g.moveTo(6.6, 15.6); g.bezierCurveTo(6, 9, 7.6, 5.6, 10, 6.2); g.quadraticCurveTo(12, 7.6, 14, 6.2); g.bezierCurveTo(16.4, 5.6, 18, 9, 17.4, 15.6); g.quadraticCurveTo(12, 17.2, 6.6, 15.6); g.closePath(); }, B(10, 10, 8, '#d6a068', '#a8723f', '#6d4321'), { base: '#a8723f' });
    P(() => { g.moveTo(6.7, 13.2); g.quadraticCurveTo(12, 14.6, 17.3, 13.2); g.lineTo(17.4, 15.4); g.quadraticCurveTo(12, 17, 6.6, 15.4); g.closePath(); }, '#5d3a1a', { base: null });
    line([[9, 8.4], [8.6, 12]], '#fff', 0.9, 0.35);
  },
  RING: ({ g, L, P, ell, poly, line, shine }) => {
    // 금 고리 + 위에 초록 보석
    g.save(); g.lineCap = 'round';
    g.strokeStyle = '#8a5a00'; g.lineWidth = 4.2; g.beginPath(); g.ellipse(12, 14.6, 6.4, 5.6, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#fbc02d'; g.lineWidth = 2.8; g.beginPath(); g.ellipse(12, 14.6, 6.4, 5.6, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(12, 14.6, 6.4, 5.6, 0, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
    g.restore();
    P(poly([[8.4, 7.4], [10.2, 4.4], [13.8, 4.4], [15.6, 7.4], [12, 11]]), L(8, 4, 16, 11, '#e8f5e9', '#66bb6a', '#1b5e20'), { base: '#2e7d32' });
    shine(10.6, 6, 1, 0.5, -0.3, 0.9);
  },
  AMULET: ({ g, L, P, B, ell, shine }) => {
    // 구슬 줄 + 아래 빨간 구슬
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (-0.08 + i * 0.116), x = 12 + Math.cos(a) * 7.4, y = 5 + Math.sin(a) * 8;
      P(ell(x, y, 1.3, 1.3), '#bcaaa4', { base: '#5d4037', lw: 0.4 });
    }
    P(ell(12, 17.6, 3.4, 3.6), B(11, 16, 4, '#ffcdd2', '#e53935', '#8e0000'), { base: '#c62828' });
    shine(10.8, 15.8, 1, 0.7, -0.4, 0.85);
  },
  // 🐚 조개: 부채꼴 + 골
  SHELL: ({ L, P, poly, line, shine }) => {
    const pts = [[12, 20]];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.08 + i * 0.07), r = i % 2 ? 9.6 : 8.6; pts.push([12 + Math.cos(a) * r, 13.5 + Math.sin(a) * r]); }
    P(poly(pts), L(4, 4, 20, 20, '#fff3e0', '#ffab91', '#d8694f'), { base: '#d8694f' });
    for (const x of [6.2, 9, 12, 15, 17.8]) line([[12, 19], [x, 7.5 + Math.abs(x - 12) * 0.45]], '#fff8f0', 0.8, 0.75);
    P(poly([[9.6, 18.6], [14.4, 18.6], [13.4, 21], [10.6, 21]]), '#ffccbc', { base: '#d8694f' });
    shine(9, 8.4, 1.3, 0.6, -0.5, 0.8);
  },
  SHELLNECK: ({ L, P, poly, ell, line, shine }) => {
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (-0.08 + i * 0.116); P(ell(12 + Math.cos(a) * 7.4, 4.6 + Math.sin(a) * 7.6, 1.2, 1.2), '#e1f5fe', { base: '#0288d1', lw: 0.4 }); }
    P(poly([[12, 21], [7.4, 15.4], [9, 12.6], [12, 11.6], [15, 12.6], [16.6, 15.4]]), L(8, 12, 16, 21, '#fff3e0', '#ffab91', '#d8694f'), { base: '#d8694f' });
    for (const x of [9.6, 12, 14.4]) line([[12, 20], [x, 13.6]], '#fff8f0', 0.7, 0.8);
    shine(10.4, 14, 0.8, 0.5, -0.4, 0.8);
  },
  CROWN: ({ g, L, P, poly, ell, rr, shine }) => {
    P(poly([[4, 8], [8, 12], [12, 5.4], [16, 12], [20, 8], [18.6, 17], [5.4, 17]]), L(0, 5, 0, 17, '#fff59d', '#fbc02d', '#c77800'), { base: '#f9a825' });
    P(rr(5, 16, 14, 3.4, 1.2), L(0, 16, 0, 19.4, '#ffe082', '#f9a825', '#b26a00'), { base: '#f9a825' });
    for (const [x, y] of [[4, 8], [12, 5.4], [20, 8]]) P(ell(x, y - 0.4, 1.2, 1.2), '#fff8e1', { base: '#f9a825', lw: 0.5 });
    P(ell(12, 13.2, 1.7, 1.7), '#e53935', { base: '#e53935', lw: 0.6 });
    P(ell(7.6, 14.2, 1.1, 1.1), '#1e88e5', { base: '#1e88e5', lw: 0.5 });
    P(ell(16.4, 14.2, 1.1, 1.1), '#1e88e5', { base: '#1e88e5', lw: 0.5 });
    shine(11.5, 12.6, 0.5, 0.4, 0, 0.9);
    shine(7, 11.6, 0.6, 2, 0.3, 0.45);
  },
  VEST: ({ g, L, P, ell, line }) => {
    const side = d => () => { g.save(); g.translate(12, 0); g.scale(d, 1); g.moveTo(-1, 9); g.lineTo(-4, 4.2); g.lineTo(-7.2, 5.2); g.quadraticCurveTo(-8.6, 8.4, -8.4, 11); g.lineTo(-8.4, 19.6); g.quadraticCurveTo(-5, 20.6, -0.8, 19.8); g.closePath(); g.restore(); };
    for (const d of [-1, 1]) P(side(d), L(4, 4, 20, 20, '#c8935a', '#a8723f', '#6d4321'), { base: '#a8723f' });
    line([[12, 9.4], [12, 19.6]], '#5d3a1a', 0.7, 0.7);
    for (const y of [12, 15, 18]) P(ell(10.4, y, 0.75, 0.75), '#f3d6a8', { base: '#8d5a2b', lw: 0.4 });
    g.save(); g.setLineDash([0.9, 0.9]); g.strokeStyle = '#f3d6a8'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(5, 9.6); g.lineTo(5, 18.6); g.moveTo(19, 9.6); g.lineTo(19, 18.6); g.stroke(); g.restore();
  },
  BOOTS: ({ g, L, P, rr, shine }) => {
    for (const [ox, k] of [[1.6, 0.92], [8.6, 1]]) {
      const boot = () => { g.moveTo(ox + 2, 4.4); g.lineTo(ox + 8, 4.4); g.lineTo(ox + 8, 14.6); g.quadraticCurveTo(ox + 13.4, 15, ox + 13.6, 18.6); g.lineTo(ox + 13.6, 20.2); g.lineTo(ox + 1.6, 20.2); g.closePath(); };
      g.save(); if (k < 1) g.globalAlpha = 0.95;
      P(boot, L(ox, 4, ox + 13, 20, '#ffd54f', '#f9a825', '#c77800'), { base: '#f9a825' });
      P(rr(ox + 1.6, 18.4, 12, 2.2, 0.9), '#5d4037', { base: '#5d4037', lw: 0.5 });
      P(rr(ox + 1.4, 4, 7, 2, 0.8), '#fff176', { base: '#f9a825', lw: 0.5 });
      shine(ox + 3.6, 10, 0.7, 3.4, 0, 0.5);
      g.restore();
    }
  },
  SHIELD: ({ g, L, B, P, ell, line }) => {
    const sh = () => { g.moveTo(12, 3.6); g.quadraticCurveTo(16.4, 5.6, 20, 5.2); g.quadraticCurveTo(20.6, 15.6, 12, 21); g.quadraticCurveTo(3.4, 15.6, 4, 5.2); g.quadraticCurveTo(7.6, 5.6, 12, 3.6); g.closePath(); };
    P(sh, L(4, 4, 20, 20, '#eceff1', '#90a4ae', '#546e7a'), { base: '#90a4ae' });
    const inner = () => { g.moveTo(12, 5.6); g.quadraticCurveTo(15.6, 7.2, 18.2, 7); g.quadraticCurveTo(18.4, 14.8, 12, 19); g.quadraticCurveTo(5.6, 14.8, 5.8, 7); g.quadraticCurveTo(8.4, 7.2, 12, 5.6); g.closePath(); };
    P(inner, L(6, 6, 18, 19, '#64b5f6', '#1e88e5', '#0d47a1'), { base: null });
    line([[12, 6], [12, 18.6]], '#fff8e1', 1.2, 0.85); line([[6.2, 10.6], [17.8, 10.6]], '#fff8e1', 1.2, 0.85);
    P(ell(12, 10.6, 2, 2), B(12, 10.6, 2, '#fff59d', '#fbc02d', '#c77800'), { base: '#f9a825', lw: 0.6 });
    line([[7, 7.6], [7.6, 12.6]], '#fff', 0.9, 0.4);
  },
  AXE: ({ g, L, P, bar, line }) => {
    bar([[6.6, 20.6], [16.4, 5]], 2.3, '#a1683a', '#8d5a2b');
    line([[7.2, 19.4], [15.6, 6]], '#c48a52', 0.7, 0.8);
    const head = () => { g.moveTo(13.4, 5.4); g.quadraticCurveTo(15.8, 2.4, 19.8, 3); g.quadraticCurveTo(22.2, 7.6, 20.2, 12.4); g.quadraticCurveTo(17, 10.4, 14.6, 10.6); g.closePath(); };
    P(head, L(14, 3, 21, 12, '#fafafa', '#b0bec5', '#607d8b'), { base: '#90a4ae' });
    line([[19.8, 3.6], [20.8, 11.4]], '#ffffff', 0.8, 0.8);
  },
  SWORD: ({ g, L, P, poly, ell, bar, line }) => {
    P(poly([[9.2, 13.4], [17.8, 4.8], [20.2, 3.8], [19.2, 6.2], [10.6, 14.8]]), L(10, 14, 20, 4, '#cfd8dc', '#f5f7f8', '#90a4ae'), { base: '#90a4ae' });
    line([[10.2, 13.8], [19.2, 4.8]], '#78909c', 0.45, 0.7);
    bar([[7, 11.2], [12.8, 17]], 1.9, '#fbc02d', '#f9a825');
    bar([[9.6, 14.4], [5.4, 18.6]], 1.9, '#8d5a2b', '#6d4321');
    P(ell(4.8, 19.2, 1.5, 1.5), '#fbc02d', { base: '#f9a825', lw: 0.6 });
  },
  STAFF: ({ g, L, P, B, ell, bar, shine }) => {
    // 나무 막대 + 위에 빛나는 보라 구슬
    bar([[5, 20], [15.4, 8.8]], 2.2, '#a1683a', '#6d4321');
    P(ell(16.8, 7.2, 4.4, 4.4), B(16, 6, 5, '#f3e5f5', '#ab47bc', '#4a148c'), { base: '#6a1b9a' });
    P(ell(16.8, 7.2, 1.6, 1.6), '#ffffff', { base: null });
    shine(15.4, 5.6, 1.2, 0.8, -0.5, 0.9);
  },
  BOW: ({ g, line, bar, P, poly, L }) => {
    line([[8.4, 3.6], [8.4, 20.4]], '#f5f5f5', 0.7);
    g.save(); g.lineCap = 'round';
    g.strokeStyle = inkOf('#8d5a2b'); g.lineWidth = 3.2; g.beginPath(); g.moveTo(8.4, 3.6); g.quadraticCurveTo(22, 12, 8.4, 20.4); g.stroke();
    g.strokeStyle = L(8, 3, 18, 20, '#c48a52', '#8d5a2b', '#6d4321'); g.lineWidth = 1.9; g.beginPath(); g.moveTo(8.4, 3.6); g.quadraticCurveTo(22, 12, 8.4, 20.4); g.stroke();
    g.restore();
    // 화살 한 개
    line([[5, 12], [16.4, 12]], '#8d6e63', 0.9);
    P(poly([[18.6, 12], [15.8, 10.4], [15.8, 13.6]]), '#b0bec5', { base: '#90a4ae', lw: 0.5 });
    P(poly([[4.2, 10.4], [6.4, 12], [4.2, 13.6], [5.6, 12]]), '#e53935', { base: '#e53935', lw: 0.4 });
  },
  POTION_R: d => hdPotion(d, '#ff8a80', '#e53935', '#a31515'),
  POTION_B: d => hdPotion(d, '#90caf9', '#1e88e5', '#0d47a1'),
  POTION_HP2: d => hdPotion(d, '#ff8a80', '#e53935', '#a31515'),
  POTION_MP2: d => hdPotion(d, '#90caf9', '#1e88e5', '#0d47a1'),
  POTION_EYE: d => hdPotion(d, '#fff59d', '#fdd835', '#c79a00'),
  POTION_RUN: d => hdPotion(d, '#b9f6ca', '#43c463', '#1b7a35'),
  POTION_LION: d => hdPotion(d, '#ffcc80', '#fb8c00', '#b45309'),
};
function hdPotion({ g, L, B, P, ell, rr, shine }, l, m, dk) {
  const flask = () => { g.moveTo(10, 5.6); g.lineTo(10, 9.6); g.bezierCurveTo(5.4, 11, 4.4, 14.6, 5.2, 17); g.bezierCurveTo(6.2, 20.6, 17.8, 20.6, 18.8, 17); g.bezierCurveTo(19.6, 14.6, 18.6, 11, 14, 9.6); g.lineTo(14, 5.6); g.closePath(); };
  P(flask, 'rgba(235,248,255,.75)', { base: '#90a4ae', ink: '#6f8a99' });
  g.save(); g.beginPath(); flask(); g.clip();
  g.fillStyle = B(11, 15, 7, l, m, dk); g.fillRect(0, 12.4, 24, 12);
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(12, 12.4, 6.4, 0.9, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  g.beginPath(); flask(); g.strokeStyle = '#6f8a99'; g.lineWidth = 0.85; g.stroke();
  P(rr(9.2, 3, 5.6, 3.6, 1.2), L(0, 3, 0, 6.6, '#d7b48a', '#a1683a', '#6d4321'), { base: '#a1683a' });
  shine(7.6, 14.6, 0.8, 2.4, 0.25, 0.7);
  shine(15.4, 16.6, 0.45, 0.45, 0, 0.7);
  P(ell(13.4, 15.4, 0.7, 0.7), 'rgba(255,255,255,.55)', { base: null });
}

// 🎨 Canva 로 그린 아이템 그림 (sprites/items/이름.png, 144px). 못 받으면 위의 HD_ICONS 로 그린다 (받는 동안은 비워 둔다)
const ITEM_PICS = {};
for (const n of ['HAT', 'CROWN', 'VEST', 'BOOTS', 'RING', 'AMULET', 'SHELLNECK', 'SHIELD', 'AXE', 'BOW', 'SWORD', 'STAFF',
  'APPLE', 'CARROT', 'MEAT', 'FISH', 'HONEY', 'CANDY', 'POTION_R', 'POTION_B', 'POTION_HP2', 'POTION_MP2', 'POTION_EYE', 'POTION_RUN', 'POTION_LION',
  'VEST_BACK', 'BOOT', // 입은 모습 (뒤 · 옆에서 본 갑옷, 신은 장화 한 짝)
  'LOG', 'STONE', 'SPOOL', 'LEATHER', 'THORN', 'LUCKY', 'GEM', 'SHELL', 'PSTONE_B', 'PSTONE_Y', 'PSTONE_O', 'HEART', 'TOWER', 'SNARE']) ITEM_PICS[n] = null;
function itemPic(name) {
  let e = ITEM_PICS[name];
  if (!e) {
    const canvas = document.createElement('canvas'), img = new Image();
    canvas.width = canvas.height = 144;
    e = ITEM_PICS[name] = { canvas, img, url: `sprites/items/${name}.png?v=${ART_V}`, hd: true, ok: false, bad: false };
    img.onload = () => { canvas.getContext('2d').drawImage(img, 0, 0, 144, 144); e.ok = true; };
    img.onerror = () => { e.bad = true; };
    img.src = e.url;
  }
  return e;
}

const hdIcons = {};
function hdIcon(name, px = 96) {
  if (name in ITEM_PICS) { const p = itemPic(name); if (!p.bad || !HD_ICONS[name]) return p; }
  const key = `${name}|${px}`;
  if (!hdIcons[key]) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.scale(px / 24, px / 24);
    g.lineJoin = 'round'; g.lineCap = 'round';
    HD_ICONS[name](hdKit(g));
    hdIcons[key] = { canvas: c, url: c.toDataURL(), hd: true };
  }
  return hdIcons[key];
}

// 아이템/무기 정의 → 그림 (블록은 BLOCK_ 그림, 없으면 맵 칸을 잘라 낸 것)
// 블록 아이템 그림: 새 그림체 칸 그림 (땅 없이). px 크기로 크게 그려 두고 줄여 쓴다
const blockArts = {};
function blockArt(tileName, px = 96) {
  const key = `${tileName}|${px}`;
  if (!blockArts[key]) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const g = c.getContext('2d');
    g.scale(px / T, px / T);
    World.drawTileHD(g, 0, 0, TILE[tileName], undefined, true);
    blockArts[key] = { canvas: c, url: c.toDataURL(), hd: true };
  }
  return blockArts[key];
}

function itemIcon(def, size = 24) {
  if (def.icon && (def.icon in ITEM_PICS || HD_ICONS[def.icon])) return hdIcon(def.icon);
  if (def.icon) return tileIcon(def.icon, size);
  if (def.tile) return blockArt(def.tile);
  return tileIcon(ICON_ART[`BLOCK_${def.tile}`] ? `BLOCK_${def.tile}` : `TILE:${def.tile}`, size);
}

// 그림 둘레 빈칸에 옆 색을 아주 어둡게 한 테두리 (몬스터 그림과 같은 방식)
function outlinePixels(g, n) {
  const img = g.getImageData(0, 0, n, n), d = img.data, src = new Uint8ClampedArray(d);
  const at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? -1 : (y * n + x) * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = at(x, y);
      if (src[i + 3]) continue;
      const nb = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].find(j => j >= 0 && src[j + 3]);
      if (nb === undefined) continue;
      d[i] = src[nb] * 0.3; d[i + 1] = src[nb + 1] * 0.3; d[i + 2] = src[nb + 2] * 0.3; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

// 화면(HTML)에 쓰는 아이템 그림: 블록은 맵 칸 그림, icon 이 있으면 그 그림, 나머지는 이모지
// 땅에 놓이고 주고받을 수 있는 것 (❤️ 와 ✋ 손 빼고 모든 아이템과 무기)
const giftDef = type => (ITEMS[type] && ITEMS[type].kind !== 'heart' ? ITEMS[type] : null) || (type !== 'hand' && WEAPONS[type]) || (type === 'heart' ? ITEMS.heart : null);

// 🎨 Canva 그림 단추 (sprites/ui): 기기마다 다르게 보이는 이모지 대신
const uiIcon = id => `<img class="ui-ico" src="sprites/ui/${id}.png?v=${ART_V}" alt="">`;
function iconHtml(def) {
  if (def.ui) return uiIcon(def.ui);
  if (def.icon in ITEM_PICS && !HD_ICONS[def.icon] && itemPic(def.icon).bad) return def.emoji; // 그림을 못 받음
  if (def.tile || def.icon) return `<img class="tile-icon${def.tile || def.icon in ITEM_PICS || HD_ICONS[def.icon] ? ' hd' : ''}${def.tile === 'FLOWER' || def.tile === 'SAPLING' ? ' blk' : ''}" src="${itemIcon(def).url}" alt="">`;
  return def.fix ? `<span class="emo-${def.fix}">${def.emoji}</span>` : def.emoji;
}

// 8x8 그림을 16x16 으로 (Scale2x: 계단 모서리를 반 칸씩 다듬어 해상도가 두 배인 픽셀 그림처럼)
function scale2x(rows) {
  const h = rows.length, w = rows[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? null : rows[y][x]);
  const out = Array.from({ length: h * 2 }, () => []);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = rows[y][x], a = at(x, y - 1) ?? p, b = at(x + 1, y) ?? p, c = at(x - 1, y) ?? p, d = at(x, y + 1) ?? p;
      const ok = a !== d && c !== b;
      out[2 * y][2 * x] = ok && c === a ? a : p;
      out[2 * y][2 * x + 1] = ok && a === b ? b : p;
      out[2 * y + 1][2 * x] = ok && d === c ? c : p;
      out[2 * y + 1][2 * x + 1] = ok && b === d ? d : p;
    }
  }
  return out.map(r => r.join(''));
}

// 8x8 → 24x24 (Scale3x / AdvMAME3x)
function scale3x(rows) {
  const h = rows.length, w = rows[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? rows[Math.min(h - 1, Math.max(0, y))][Math.min(w - 1, Math.max(0, x))] : rows[y][x]);
  const out = Array.from({ length: h * 3 }, () => []);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = rows[y][x], F = at(x + 1, y),
        G = at(x - 1, y + 1), H = at(x, y + 1), I = at(x + 1, y + 1);
      let e = [E, E, E, E, E, E, E, E, E];
      if (B !== H && D !== F) {
        e = [
          D === B ? D : E,
          (D === B && E !== C) || (B === F && E !== A) ? B : E,
          B === F ? F : E,
          (D === B && E !== G) || (D === H && E !== A) ? D : E,
          E,
          (B === F && E !== I) || (H === F && E !== C) ? F : E,
          D === H ? D : E,
          (D === H && E !== I) || (H === F && E !== G) ? H : E,
          H === F ? F : E,
        ];
      }
      for (let k = 0; k < 9; k++) out[y * 3 + Math.floor(k / 3)][x * 3 + (k % 3)] = e[k];
    }
  }
  return out.map(r => r.join(''));
}

// ============================================================
// PixelSprite — 몬스터 그림: 이모지를 작은 칸(16x16, 용은 24x24)으로 줄여 색을 단순하게 하고 까만 테두리를 둘러
//               픽셀 그림처럼 만든다. 이모지마다 한 번만 만들어 둔다 (글꼴을 다 받기 전에는 이모지 그대로)
// ============================================================
// 이모지 스티커: 화면 해상도로 그린 이모지 + 진한 테두리 (몬스터 몸). 크기/배율마다 한 번 그려 둔다
// ============================================================
// Critters — 아기 동물 그림 (머리가 크고 눈이 촉촉한 2등신, 걸으면 다리/꼬리/귀가 움직인다)
// 왼쪽을 보는 모습으로 그린다 (오른쪽은 거울). 단위: 24 = 몸 크기 (발바닥 y = 0)
// ============================================================
const CRITTERS = {
  // plan: quad 네발 / bird 새 / fly 나는 것 / fish 물고기 / bug 벌레 / snake 뱀 / snail 달팽이 / turtle 거북 / octo 문어 / ghost 유령
  wolf:     { plan: 'quad', c: '#9aa6b2', belly: '#eef2f5', ear: 'pointy', snout: 'muzzle', tail: 'fluffy', sheet: 'sprites/critters/wolf.png', sh: 30 },
  fox:      { plan: 'quad', c: '#f28c3a', belly: '#fff4e8', ear: 'pointy', earTip: '#5d4037', snout: 'muzzle', tail: 'fluffy', tailTip: '#ffffff', sheet: 'sprites/critters/fox.png', sh: 30 },
  bear:     { plan: 'quad', c: '#a8784f', belly: '#ecd0ae', ear: 'round', snout: 'muzzle', tail: 'pom', sheet: 'sprites/critters/bear.png', sh: 31 },
  tiger:    { plan: 'quad', c: '#f7a62a', belly: '#fff6e5', ear: 'pointy', snout: 'muzzle', tail: 'thin', stripes: '#4a2c14', sheet: 'sprites/critters/tiger.png', sh: 30 },
  hippo:    { plan: 'quad', c: '#b3a6cf', belly: '#ddd3ec', ear: 'tiny', snout: 'hippo', tail: 'pom', chunky: true, sheet: 'sprites/critters/hippo.png', sh: 30 },
  sheep:    { plan: 'quad', c: '#fbf6ee', face: '#f2d7c2', ear: 'floppy', snout: 'none', tail: 'pom', wool: true, legs: '#6d5a4b', sheet: 'sprites/critters/sheep.png', sh: 29 },
  cow:      { plan: 'quad', c: '#ffffff', ear: 'floppy', snout: 'cow', tail: 'thin', patches: '#3e302b', horns: 'nub', sheet: 'sprites/critters/cow.png', sh: 31 },
  pig:      { plan: 'quad', c: '#ffb9c6', ear: 'floppy', snout: 'pig', tail: 'curl', sheet: 'sprites/critters/pig.png', sh: 28 },
  deer:     { plan: 'quad', c: '#c98b55', belly: '#f6e3cb', ear: 'leaf', snout: 'tinynose', tail: 'pom', tailColor: '#ffffff', dots: '#fff8ec', slim: true, sheet: 'sprites/critters/deer.png', sh: 33 },
  rabbit:   { plan: 'bun', c: '#f7f3ee', earIn: '#f6b8cc', sheet: 'sprites/rabbit.png', anim: 'hop', sh: 33, pad: 5 },
  bunny:    { plan: 'quad', c: '#cfa77d', belly: '#f3e3cf', ear: 'long', earIn: '#f8bbd0', snout: 'tinynose', tail: 'pom', tailColor: '#ffffff', hop: true, sheet: 'sprites/critters/bunny.png', anim: 'hopb', sh: 32 },
  hedgehog: { plan: 'quad', c: '#f2d6b3', ear: 'tiny', snout: 'tinynose', tail: 'none', spikes: '#7a5a44', low: true, sheet: 'sprites/critters/hedgehog.png', sh: 26 },
  rat:      { plan: 'quad', c: '#a9a9b3', belly: '#e6e6ea', ear: 'big', earIn: '#f8bbd0', snout: 'tinynose', tail: 'long', tailColor: '#f4a7b9', low: true, sheet: 'sprites/critters/rat.png', sh: 27 },
  monkey:   { plan: 'quad', c: '#8d5a3b', face: '#f2d0a9', ear: 'side', snout: 'none', tail: 'curlLong', sheet: 'sprites/critters/monkey.png', sh: 28 },
  leopard:  { plan: 'quad', c: '#f3c76f', belly: '#fff7e6', ear: 'pointy', snout: 'muzzle', tail: 'thin', spots: '#6d4c2f', sheet: 'sprites/critters/leopard.png', sh: 29 },
  goat:     { plan: 'quad', c: '#f3ede3', ear: 'floppy', snout: 'tinynose', tail: 'pom', horns: 'goat', beard: true, slim: true, sheet: 'sprites/critters/goat.png', sh: 31 },
  ram:      { plan: 'quad', c: '#f7f1e6', face: '#e9d3bd', ear: 'floppy', snout: 'none', tail: 'pom', wool: true, horns: 'ram', legs: '#6d5a4b', sheet: 'sprites/critters/ram.png', sh: 30 },
  dragon:   { plan: 'quad', c: '#5fc06c', belly: '#f7e7a6', ear: 'none', snout: 'dragon', tail: 'dragon', horns: 'dragon', wings: '#7fd08a', backSpikes: '#f9a825', sheet: 'sprites/critters/dragon.png', sh: 34 },
  chicken:  { plan: 'bird', c: '#ffffff', wing: '#f2f2f2', comb: '#e53935', beak: '#ffa726', feet: '#ffa726', sheet: 'sprites/critters/chicken.png', sh: 28 },
  parrot:   { plan: 'bird', c: '#4caf50', head: '#e53935', wing: '#1e88e5', crest: '#ffeb3b', beak: '#fff3c4', feet: '#8d6e63', tailLong: '#1e88e5', sheet: 'sprites/critters/parrot.png', anim: 'fly', sh: 27 },
  eagle:    { plan: 'bird', c: '#8a5a33', head: '#ffffff', wing: '#6d4426', beak: '#ffc107', feet: '#ffc107', big: true, sheet: 'sprites/critters/eagle.png', anim: 'fly', sh: 32 },
  bat:      { plan: 'fly', c: '#7a5aa6', wing: '#4a3570', ear: 'pointy', sheet: 'sprites/critters/bat.png', anim: 'fly', sh: 28 },
  cavebat:  { plan: 'fly', c: '#5b4b6e', wing: '#3a2f48', ear: 'pointy', sheet: 'sprites/critters/cavebat.png', anim: 'fly', sh: 33 },
  bee:      { plan: 'fly', c: '#ffd54f', wing: 'rgba(255,255,255,.75)', stripes: '#3e2723', antenna: true, stinger: true, sheet: 'sprites/critters/bee.png', anim: 'fly', sh: 27 },
  fish:     { plan: 'fish', c: '#4fc3f7', fin: '#0288d1', sheet: 'sprites/critters/fish.png', anim: 'swim', sh: 22 },
  blowfish: { plan: 'fish', c: '#ffd180', fin: '#ffb74d', puff: true, sheet: 'sprites/critters/blowfish.png', anim: 'swim', sh: 24 },
  shark:    { plan: 'fish', c: '#9fb3bf', belly: '#ffffff', fin: '#78909c', shark: true, sheet: 'sprites/critters/shark.png', anim: 'swim', sh: 25 },
  spider:   { plan: 'bug', c: '#6c5a96', legs: 8, kind: 'spider', sheet: 'sprites/critters/spider.png', sh: 26 },
  scorpion: { plan: 'bug', c: '#d9a64e', legs: 6, kind: 'scorpion', sheet: 'sprites/critters/scorpion.png', sh: 30 },
  ant:      { plan: 'bug', c: '#a1453a', legs: 6, kind: 'ant', sheet: 'sprites/critters/ant.png', sh: 28 },
  crab:     { plan: 'bug', c: '#ef6a5a', legs: 6, kind: 'crab', sheet: 'sprites/critters/crab.png', sh: 26 },
  snake:    { plan: 'snake', c: '#86c25a', belly: '#e4f2d0', sheet: 'sprites/critters/snake.png', sh: 27 },
  lizard:   { plan: 'snake', c: '#4fb8ac', belly: '#d6f2ee', legs: true, sheet: 'sprites/critters/lizard.png', sh: 26 },
  snail:    { plan: 'snail', c: '#f2dfc4', shell: '#d79a5b', sheet: 'sprites/critters/snail.png', sh: 24 },
  turtle:   { plan: 'turtle', c: '#a9d67c', shell: '#5f9e3a', sheet: 'sprites/critters/turtle.png', sh: 25 },
  octopus:  { plan: 'octo', c: '#f59bbd', sheet: 'sprites/critters/octopus.png', anim: 'swim', sh: 29 },
  ghost:    { plan: 'ghost', c: '#ffffff', sheet: 'sprites/critters/ghost.png', anim: 'fly', sh: 30 },
  jellippi: { plan: 'jelly', c: '#fdd835', sheet: 'sprites/critters/jellippi.png', anim: 'hopb', sh: 26 },
};
const CRITTER_BY_EMOJI = { '🐉': 'dragon' };

const Critter = {
  OL: '#5a4032',

  // 그림 상자: 움직이면 걸음 8장, 가만히 있으면 숨쉬기 12장, 맞음/깜빡 1장씩 미리 그려 두고 쓴다 (그라데이션이 많아 매번 그리면 무겁다)
  cache: new Map(),
  drawCached(c, type, s, m, time) {
    // 그림 시트가 아직 안 왔으면 담아 두지 않고 바로 그린다 (오면 그림으로 바뀐다)
    const sp = CRITTERS[type] || CRITTERS[CRITTER_BY_EMOJI[m.def && m.def.emoji]];
    if (sp && sp.sheet && !this.sheetImg(sp)) return this.draw(c, type, s, m, time);
    const tf = c.getTransform(), k = Math.round(Math.hypot(tf.a, tf.b) * 4) / 4;
    const S = s, mv = (m.animMv || 0) > 0.35, hurt = m.hitT > 0;
    const blink = !hurt && (time + m.phase * 3) % 4.2 < 0.12;
    let frame, q;
    if (hurt) { frame = 'h'; q = { animMv: 0, animT: 0, t: 0.3 }; }
    else if (blink) { frame = 'b'; q = { animMv: 0, animT: 0, t: 0.05 }; }
    else if (mv) { const f = ((Math.floor(((m.animT || 0) * 11 + m.phase) / (Math.PI / 4)) % 8) + 8) % 8; frame = 'w' + f; q = { animMv: 1, animT: (f * Math.PI / 4) / 11, t: f * 0.125 }; }
    else { const f = Math.floor((time + m.phase) * 6) % 12; frame = 'i' + f; q = { animMv: 0, animT: 0, t: f / 6 }; }
    const key = `${type}|${S}|${k}|${frame}`;
    let bmp = this.cache.get(key);
    if (!bmp) {
      const px = Math.max(8, Math.ceil(S * 1.8 * k));
      bmp = document.createElement('canvas');
      bmp.width = bmp.height = px;
      const g = bmp.getContext('2d');
      g.setTransform(px / (S * 1.8), 0, 0, px / (S * 1.8), px / 2, px * (1.5 / 1.8));
      // 맞음: hitT > 0, 깜빡: 시간으로 맞춘다 (phase 0 기준)
      const fake = { def: m.def, phase: 0, animMv: q.animMv, animT: q.animT, hitT: hurt ? 1 : 0 };
      this.draw(g, type, S, fake, blink ? 0.05 + 4.2 * 10 : q.t + 0.5);
      if (this.cache.size > 900) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(key, bmp);
    }
    c.drawImage(bmp, -S * 0.9, -S * 1.5, S * 1.8, S * 1.8);
  },

  // m: 몬스터 (움직임/맞음 상태). 원점 = 발바닥 가운데, s = 몸 크기 (월드 px)
  draw(c, type, s, m, time) {
    const spec = CRITTERS[type] || CRITTERS[CRITTER_BY_EMOJI[m.def.emoji]] || CRITTERS.bear;
    const k = s / 24;
    c.save();
    c.scale(k, k);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = Math.max(0.5, k * 0.36) / k;
    c.strokeStyle = this.OL;
    const mv = m.animMv || 0, ph = (m.animT || 0) * 11 + m.phase;
    const st = { spec, mv, ph, time, hurt: m.hitT > 0, blink: (time + m.phase * 3) % 4.2 < 0.12, lw: c.lineWidth, fierce: !(m.def && m.def.calm) };
    if (spec.sheet && this.sheetImg(spec)) this.sprite(c, st);
    else if (!spec.sheet || this.sheets[spec.sheet].bad) this[spec.plan](c, st);
    c.restore();
  },

  // ---------- 그림 시트 (이미지 생성으로 만든 6 자세: 0 앉기, 1 귀 까딱, 2 웅크림, 3 공중, 4 착지, 5 맞음) ----------
  sheets: {},
  sheetImg(spec) {
    let e = this.sheets[spec.sheet];
    if (!e) {
      e = this.sheets[spec.sheet] = { img: new Image(), ok: false };
      e.img.onload = () => { e.ok = true; };
      e.img.onerror = () => { e.bad = true; }; // 못 받았을 때만 예전 그림
      e.img.src = `${spec.sheet}?v=${ART_V}`;
    }
    return e.ok ? e.img : null;
  },
  // anim: hop 깡총 (토끼: 0 앉기, 1 귀 까딱, 2 웅크림, 3 공중, 4 착지, 5 맞음)
  //       walk 걷기 / fly 날기 / swim 헤엄 (0 가만히, 1 눈 깜빡, 2~4 걸음/날갯짓/꼬리 한 바퀴, 5 맞음)
  // sh: 그림 높이 (24 = 몸 크기), pad: 시트 아래 여백(px, 발바닥 맞추기)
  sprite(c, st) {
    const sp = st.spec, img = this.sheetImg(sp), FW = img.width / 6, FH = img.height, anim = sp.anim || 'walk';
    let f, lift = 0, sx = 1, sy = 1;
    if (st.hurt) f = 5;
    else if (anim === 'hop' || anim === 'hopb') {
      // hopb: 1번 그림이 눈 깜빡 (귀 까딱 대신)
      if (!st.mv) { f = anim === 'hopb' ? (st.blink ? 1 : 0) : st.blink ? 0 : Math.floor(st.time / 0.9) % 2; sy = 1 + Math.sin(st.time * 2.4) * 0.015; }
      else {
        const p = (((st.ph / (Math.PI * 2)) % 1) + 1) % 1;   // 깡총 한 번
        if (p < 0.22) { f = 2; sy = 0.96; sx = 1.03; }
        else if (p < 0.72) { f = 3; lift = Math.sin((p - 0.22) / 0.5 * Math.PI) * 2.5; }
        else { f = 4; sy = 0.97; sx = 1.02; }
      }
    } else {
      // 걷는 것은 가만히 있으면 숨쉬기 + 깜빡, 나는 것/헤엄치는 것은 가만히 있어도 계속 날갯짓/꼬리질 (조금 느리게)
      const still = !st.mv && anim === 'walk';
      if (still) { f = st.blink ? 1 : 0; sy = 1 + Math.sin(st.time * 2.4) * 0.02; }
      else {
        const p = st.mv ? (((st.ph / (Math.PI * 2)) % 1) + 1) % 1 : (st.time * 1.5) % 1;
        f = st.blink && !st.mv ? 1 : [2, 3, 4, 3][Math.floor(p * 4) % 4];
        if (anim === 'walk') lift = Math.abs(Math.sin(p * Math.PI * 2)) * 0.8;
        else lift = Math.sin(p * Math.PI * 2) * (anim === 'fly' ? 1.5 : 0.8);
      }
    }
    const h = sp.sh || 30, w = h * FW / FH, pad = sp.pad == null ? 4 : sp.pad;   // 24 칸 기준 (원점 = 발바닥)
    c.save();
    c.translate(0, -lift); c.scale(sx, sy);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(img, f * FW, 0, FW, FH, -w / 2, -h + h * pad / FH, w, h);
    c.restore();
  },

  // 🥕 먹는 자세: 네 발 동물은 몸은 서 있고 머리만 숙여 박는다 (그림을 머리 · 몸으로 나눠 그린다). 다른 동물은 몸을 앞으로 숙인다
  // e: 먹기 시작한 뒤 초. 한 입 = 박고 → 물고 흔들고 → 뜯으며 살짝 든다. false = 그림이 아직 없다
  eatPose(c, type, s, m, e) {
    const sp = CRITTERS[type] || CRITTERS[CRITTER_BY_EMOJI[m.def && m.def.emoji]], img = sp && sp.sheet && this.sheetImg(sp);
    if (!img) return false;
    const FW = img.width / 6, FH = img.height, h = (sp.sh || 30) * s / 24, w = h * FW / FH, top = -h + h * (sp.pad == null ? 4 : sp.pad) / FH;
    const k0 = clamp(e / 0.4, 0, 1), down = k0 * k0 * (3 - 2 * k0), q = (e / CHEW.bite) % 1, tug = q > 0.72 ? Math.sin((q - 0.72) / 0.28 * Math.PI) : 0, gnaw = q < 0.72 ? Math.sin(e * 34) * 0.06 : 0, f = Math.floor(e * 5) % 2 && down > 0.9 ? 1 : 0;
    const put = () => c.drawImage(img, f * FW, 0, FW, FH, -w / 2, top, w, h);
    c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (sp.plan === 'quad' && (sp.anim || 'walk') === 'walk') {
      const neck = top + h * 0.62, px = -w * 0.08;
      c.rotate(-0.05 * down + tug * 0.04 + Math.sin(e * 9) * 0.008); // 엉덩이가 살짝 들린다
      c.save(); c.beginPath(); c.ellipse(w * 0.06, neck + h * 0.24, w * 0.52, h * 0.33, 0, 0, 7); c.rect(-w / 2, neck + h * 0.18, w, h * 0.4); c.clip(); put(); c.restore();
      c.translate(px - w * 0.13 * down, neck + h * (0.13 * down - 0.07 * tug)); c.rotate(-0.72 * down + tug * 0.3 + gnaw * down);
      c.translate(-px, -neck);
      c.beginPath(); c.rect(-w * 0.7, top - 2, w * 1.4, h * 0.5); c.ellipse(px, neck - h * 0.13, w * 0.42, h * 0.2, 0, 0, 7); c.clip(); put();
    } else {
      c.translate(-w * 0.2, 0); c.rotate(-0.42 * down + tug * 0.24 + gnaw * down); c.translate(w * 0.2 - w * 0.06 * down, 0);
      put();
    }
    c.restore();
    return true;
  },

  // ---------- 그리기 도구 ----------
  // 테두리는 칠한 색의 진한 색: 빛 받는 왼쪽 위는 옅게, 그늘진 오른쪽 아래는 진하게
  sh(c, fill, fn, stroke = true) {
    c.beginPath(); fn();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (!stroke) return;
    const base = typeof fill === 'string' ? fill : fill && fill._base;
    if (base && /^#[0-9a-f]{3,6}$/i.test(base)) {
      const g = c.createLinearGradient(-10, -24, 10, 2);
      g.addColorStop(0, shade(base, 0.66));
      g.addColorStop(1, shade(base, 0.4));
      c.strokeStyle = g;
    }
    c.stroke();
    c.strokeStyle = this.OL;
  },
  el(c, x, y, rx, ry, rot = 0) { return () => c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); },
  rr(c, x, y, w, h, r) { return () => c.roundRect(x, y, w, h, r); },
  // 둥근 몸 칠: 왼쪽 위가 밝고, 가운데 본색, 가장자리/오른쪽 아래가 그늘 (입체감)
  grad(c, x, y, r, c0, c1) {
    const g = c.createRadialGradient(x - r * 0.38, y - r * 0.48, r * 0.05, x + r * 0.1, y + r * 0.05, r * 1.12);
    g.addColorStop(0, shade(c1, 1.32));
    g.addColorStop(0.35, c0);
    g.addColorStop(0.72, c1);
    g.addColorStop(1, shade(c1, 0.68));
    g._base = c1;
    return g;
  },
  // 반짝 윤기 (왼쪽 위)
  gloss(c, x, y, r) {
    c.save();
    c.fillStyle = 'rgba(255,255,255,.42)';
    c.beginPath(); c.ellipse(x - r * 0.42, y - r * 0.5, r * 0.32, r * 0.17, -0.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath(); c.arc(x - r * 0.62, y - r * 0.38, r * 0.07, 0, Math.PI * 2); c.fill();
    c.restore();
  },
  // 머리가 몸에 드리운 그늘
  ao(c, x, y, rx, ry) {
    c.save();
    const g = c.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(40,20,10,.32)');
    g.addColorStop(1, 'rgba(40,20,10,0)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  },

  // 촉촉한 큰 눈 + 걱정스러운 눈썹 + 작은 입 + 볼터치. (cx, cy) = 두 눈 가운데, w = 눈 사이 거리, er = 눈 크기
  face(c, st, cx, cy, w, er, opt = {}) {
    if (st.fierce) return this.fierceFace(c, st, cx, cy, w, er, opt);
    const { hurt, blink } = st;
    const dark = opt.eyeColor || '#2a1a12';
    for (const ex of [cx - w / 2, cx + w / 2]) {
      if (hurt) {
        // 맞으면 질끈 > <
        c.strokeStyle = dark; c.lineWidth = st.lw * 1.2;
        const d = ex < cx ? 1 : -1;
        c.beginPath(); c.moveTo(ex - er * 0.8 * d, cy - er * 0.6); c.lineTo(ex + er * 0.5 * d, cy); c.lineTo(ex - er * 0.8 * d, cy + er * 0.6); c.stroke();
      } else if (blink) {
        c.strokeStyle = dark; c.lineWidth = st.lw * 1.2;
        c.beginPath(); c.arc(ex, cy - er * 0.2, er * 0.8, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
      } else {
        c.fillStyle = dark;
        c.beginPath(); c.ellipse(ex, cy, er * 0.85, er, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(120,80,60,.55)';
        c.beginPath(); c.ellipse(ex, cy + er * 0.45, er * 0.6, er * 0.42, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(ex - er * 0.32, cy - er * 0.38, er * 0.36, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(ex + er * 0.3, cy + er * 0.35, er * 0.16, 0, Math.PI * 2); c.fill();
        // 눈물 고인 반짝임 (아래 눈꺼풀)
        c.strokeStyle = 'rgba(180,225,255,.9)'; c.lineWidth = st.lw * 0.8;
        c.beginPath(); c.arc(ex, cy + er * 0.15, er * 0.88, Math.PI * 0.2, Math.PI * 0.8); c.stroke();
      }
    }
    // 걱정 눈썹 (안쪽이 올라간)
    if (!opt.noBrow) {
      c.strokeStyle = opt.browColor || 'rgba(58,38,24,.75)'; c.lineWidth = st.lw * 0.9;
      for (const d of [-1, 1]) {
        const bx = cx + d * w / 2;
        c.beginPath(); c.moveTo(bx - d * er * 0.9, cy - er * 1.45); c.lineTo(bx + d * er * 0.6, cy - er * 1.15); c.stroke();
      }
    }
    // 눈물 (맞았을 때)
    if (hurt) {
      c.fillStyle = '#7fd3ff';
      for (const ex of [cx - w / 2 - er * 0.3, cx + w / 2 + er * 0.3]) { c.beginPath(); c.moveTo(ex, cy + er * 0.6); c.quadraticCurveTo(ex + er * 0.55, cy + er * 1.5, ex, cy + er * 1.7); c.quadraticCurveTo(ex - er * 0.55, cy + er * 1.5, ex, cy + er * 0.6); c.fill(); }
    }
    // 볼터치
    if (!opt.noBlush) {
      c.fillStyle = 'rgba(255,120,140,.42)';
      for (const d of [-1, 1]) { c.beginPath(); c.ellipse(cx + d * (w / 2 + er * 0.7), cy + er * 1.25, er * 0.75, er * 0.42, 0, 0, Math.PI * 2); c.fill(); }
    }
    // 입: 작게 오므린 (ㅅ 모양, 맞으면 o)
    if (!opt.noMouth) {
      const my = cy + er * (opt.mouthY || 1.55);
      c.strokeStyle = '#6d3326'; c.lineWidth = st.lw * 0.85;
      c.beginPath();
      if (hurt) c.arc(cx, my + er * 0.1, er * 0.32, 0, Math.PI * 2);
      else { c.moveTo(cx - er * 0.45, my + er * 0.15); c.quadraticCurveTo(cx - er * 0.2, my - er * 0.2, cx, my); c.quadraticCurveTo(cx + er * 0.2, my - er * 0.2, cx + er * 0.45, my + er * 0.15); }
      c.stroke();
    }
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
  },

  // 무찔러야 하는 몬스터: 눈꼬리가 치켜 올라간 매서운 눈 + 찡그린 눈썹 + 송곳니. 볼터치/눈물 없음
  fierceFace(c, st, cx, cy, w, er, opt) {
    const { hurt, blink } = st;
    const dark = opt.eyeColor || '#1e120c';
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const d of [-1, 1]) {
      const ex = cx + d * w / 2;
      // 눈썹 선: 바깥쪽은 높고 안쪽(코 쪽)은 낮게 → 화난 V
      const ox = ex + d * er * 1.05, oy = cy - er * 1.15;
      const ix = ex - d * er * 1.05, iy = cy - er * 0.2;
      if (hurt) {
        c.strokeStyle = dark; c.lineWidth = st.lw * 1.2;
        c.beginPath(); c.moveTo(ex - er * 0.8 * -d, cy - er * 0.6); c.lineTo(ex + er * 0.5 * -d, cy); c.lineTo(ex - er * 0.8 * -d, cy + er * 0.6); c.stroke();
      } else if (blink) {
        c.strokeStyle = dark; c.lineWidth = st.lw * 1.2;
        c.beginPath(); c.moveTo(ex - er * 0.8, cy + er * 0.1); c.lineTo(ex + er * 0.8, cy + er * 0.1); c.stroke();
      } else {
        // 눈썹 아래만 보이게 잘라서 눈을 그린다 (위가 납작한 매서운 눈)
        c.save();
        c.beginPath(); c.moveTo(ox + d * er, oy - er * 0.2); c.lineTo(ix - d * er, iy + er * 0.45); c.lineTo(ix - d * er, cy + er * 3); c.lineTo(ox + d * er, cy + er * 3); c.closePath(); c.clip();
        c.fillStyle = '#fffdf6';
        c.beginPath(); c.ellipse(ex, cy, er * 0.95, er * 0.9, 0, 0, Math.PI * 2); c.fill();
        // 눈동자: 작고 진하게, 붉은 기
        const g = c.createRadialGradient(ex, cy + er * 0.1, 0, ex, cy + er * 0.1, er * 0.62);
        g.addColorStop(0, '#120804'); g.addColorStop(0.55, '#3a0f08'); g.addColorStop(1, '#b8321c');
        c.fillStyle = g;
        c.beginPath(); c.ellipse(ex - d * er * 0.12, cy + er * 0.12, er * 0.55, er * 0.66, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,.95)';
        c.beginPath(); c.arc(ex - d * er * 0.3, cy - er * 0.1, er * 0.17, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(60,25,15,.75)'; c.lineWidth = st.lw * 0.7;
        c.beginPath(); c.ellipse(ex, cy, er * 0.95, er * 0.9, 0, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      // 찡그린 굵은 눈썹
      if (!opt.noBrow) {
        c.strokeStyle = opt.browColor || 'rgba(40,22,14,.92)'; c.lineWidth = st.lw * 1.7;
        c.beginPath(); c.moveTo(ox + d * er * 0.1, oy - er * 0.25); c.lineTo(ix + d * er * 0.1, iy + er * 0.05); c.stroke();
      }
    }
    // 입: 심술 난 ㅅ 뒤집힌 모양 + 송곳니 두 개
    const my = cy + er * (opt.mouthY || 1.55) + er * 0.15;
    if (!opt.noMouth) {
      c.strokeStyle = '#4a1e14'; c.lineWidth = st.lw * 0.9;
      c.beginPath();
      if (hurt) c.arc(cx, my + er * 0.1, er * 0.32, 0, Math.PI * 2);
      else { c.moveTo(cx - er * 0.6, my + er * 0.2); c.quadraticCurveTo(cx, my - er * 0.35, cx + er * 0.6, my + er * 0.2); }
      c.stroke();
    }
    if (!hurt) {
      const fy = opt.noMouth ? cy + er * 2.1 : my - er * 0.02;
      c.fillStyle = '#fffef8'; c.strokeStyle = 'rgba(80,40,30,.6)'; c.lineWidth = st.lw * 0.5;
      for (const d of [-1, 1]) {
        const fx = cx + d * er * 0.32;
        c.beginPath(); c.moveTo(fx - er * 0.16, fy); c.lineTo(fx + er * 0.16, fy); c.lineTo(fx, fy + er * 0.48); c.closePath(); c.fill(); c.stroke();
      }
    }
    c.restore();
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
  },

  // ---------- 네발 동물 ----------
  quad(c, st) {
    const S = st.spec, { mv, ph } = st, sw = Math.sin(ph) * mv;
    const hop = S.hop ? Math.max(0, Math.sin(ph)) * 3 * mv : 0;
    const bob = S.hop ? hop : Math.abs(Math.sin(ph)) * 0.9 * mv + Math.sin(st.time * 2.2) * 0.25;
    const low = S.low ? 2 : 0, chunky = S.chunky ? 1.15 : 1, slim = S.slim ? 0.8 : 1;
    const dark = shade(S.c, 0.8), legC = S.legs || shade(S.c, 0.88);
    c.save();
    c.translate(0, -bob);
    c.rotate(S.hop ? -Math.sin(ph) * 0.12 * mv : -0.05 * mv); // 움직이면 앞으로 살짝 기운다
    // 뒤쪽 다리 (어둡게)
    const leg = (x, lift, col) => { const lg = c.createLinearGradient(x - 1.5, 0, x + 1.5, 0); lg.addColorStop(0, shade(col, 1.12)); lg.addColorStop(1, shade(col, 0.78)); this.sh(c, lg, this.rr(c, x - 1.5 * slim, -5 + low + lift * -1, 3 * slim * chunky, 5 - low + lift * 0, 1.4)); };
    if (!S.hop) { leg(6.5 - sw * 1.6, Math.max(0, -sw) * 2.4, shade(legC, 0.85)); leg(-0.5 + sw * 1.6, Math.max(0, sw) * 2.4, shade(legC, 0.85)); }
    // 꼬리
    this.tail(c, st, S, 9.5, -7 + low * 0.5);
    // 날개 (아기 용)
    if (S.wings) {
      const f = Math.sin(st.time * (mv ? 9 : 3)) * 0.35;
      c.save(); c.translate(5, -11); c.rotate(-0.4 + f);
      this.sh(c, S.wings, () => { c.moveTo(0, 0); c.quadraticCurveTo(3, -9, 10, -9); c.quadraticCurveTo(8, -5, 9, -3); c.quadraticCurveTo(6, -3, 6, -1); c.quadraticCurveTo(3, -1, 0, 0); });
      c.restore();
    }
    // 몸통
    const bx = 3.5, by = -7.2 + low * 0.6, brx = 7.6 * chunky, bry = 5.4 * chunky;
    if (S.wool) {
      for (const [dx, dy, r] of [[-3, -1.5, 3.4], [0.5, -3, 3.8], [4, -2.2, 3.6], [6, 0.8, 3.2], [-2.5, 1.8, 3], [2, 2, 3.4]]) this.sh(c, S.c, () => c.arc(bx + dx, by + dy, r + 0.6, 0, Math.PI * 2));
      for (const [dx, dy, r] of [[-3, -1.5, 3.4], [0.5, -3, 3.8], [4, -2.2, 3.6], [6, 0.8, 3.2], [-2.5, 1.8, 3], [2, 2, 3.4]]) this.sh(c, S.c, () => c.arc(bx + dx, by + dy, r, 0, Math.PI * 2), false);
    } else {
      this.sh(c, this.grad(c, bx, by, brx, shade(S.c, 1.12), S.c), this.el(c, bx, by, brx, bry));
      if (S.belly) this.sh(c, S.belly, this.el(c, bx - 0.5, by + bry * 0.45, brx * 0.65, bry * 0.42), false);
      if (S.stripes) { c.strokeStyle = S.stripes; c.lineWidth = 1.1; for (const sx of [1, 4, 7]) { c.beginPath(); c.moveTo(bx + sx - 3, by - bry + 0.6); c.quadraticCurveTo(bx + sx - 2, by - 1, bx + sx - 3.5, by + 0.5); c.stroke(); } c.strokeStyle = this.OL; c.lineWidth = st.lw; }
      if (S.spots) { c.fillStyle = S.spots; for (const [sx, sy] of [[0, -3], [4, -4], [7, -1.5], [2, -0.5]]) { c.beginPath(); c.arc(bx + sx - 1, by + sy, 0.9, 0, Math.PI * 2); c.fill(); } }
      if (S.dots) { c.fillStyle = S.dots; for (const [sx, sy] of [[-1, -3.6], [2.5, -4.2], [6, -3], [4, -1.8], [0.5, -1.6]]) { c.beginPath(); c.arc(bx + sx, by + sy, 0.75, 0, Math.PI * 2); c.fill(); } }
      if (S.patches) { c.fillStyle = S.patches; c.beginPath(); c.ellipse(bx + 3, by - 1.5, 2.6, 2, 0.4, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(bx - 2.5, by + 1.5, 1.6, 1.3, 0, 0, Math.PI * 2); c.fill(); }
      if (S.spikes) {
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (1.02 + i * 0.13), px = bx + Math.cos(a) * brx, py = by + Math.sin(a) * bry;
          this.sh(c, S.spikes, () => { c.moveTo(px - 1.6, py + 1); c.lineTo(bx + Math.cos(a) * (brx + 3.2), by + Math.sin(a) * (bry + 3.2)); c.lineTo(px + 1.6, py + 1); });
        }
        this.sh(c, S.spikes, this.el(c, bx + 1, by - 0.8, brx * 0.92, bry * 0.85), false);
      }
      if (S.backSpikes) for (let i = 0; i < 3; i++) this.sh(c, S.backSpikes, () => { const x0 = bx - 2 + i * 3.2, y0 = by - bry + 0.5 + Math.abs(i - 1) * 0.4; c.moveTo(x0 - 1.2, y0 + 0.6); c.lineTo(x0, y0 - 2.2); c.lineTo(x0 + 1.2, y0 + 0.6); });
    }
    // 앞쪽 다리
    if (S.hop) { leg(6.5, 0, legC); leg(-0.5, 0, legC); }
    else { leg(8.5 + sw * 1.6, Math.max(0, sw) * 2.4, legC); leg(1.5 - sw * 1.6, Math.max(0, -sw) * 2.4, legC); }
    // 머리 (크게): 걸으면 살짝 끄덕
    const nod = Math.sin(ph * 2) * 0.4 * mv;
    const hx = -4.2, hy = -13.2 + low * 0.8 + nod, hr = 7.6 * (S.chunky ? 1.05 : 1);
    this.ears(c, st, S, hx, hy, hr, 'back');
    if (S.horns) this.horns(c, S, hx, hy, hr, 'back');
    this.ao(c, hx + 2.5, by - bry * 0.55, hr * 1.05, hr * 0.55);
    const headC = S.face && !S.wool ? S.c : S.face || S.c;
    if (S.wool) this.sh(c, S.c, () => c.arc(hx + 1, hy - 2.5, hr * 0.85, 0, Math.PI * 2));
    this.sh(c, this.grad(c, hx, hy, hr, shade(headC, 1.12), headC), () => c.ellipse(hx, hy, hr, hr * 0.94, 0, 0, Math.PI * 2));
    if (S.wool) { for (const [dx, dy] of [[-3, -5.5], [0, -6.5], [3, -5.5]]) this.sh(c, S.c, () => c.arc(hx + dx, hy + dy, 2.4, 0, Math.PI * 2)); }
    if (S.face && !S.wool) this.sh(c, S.face, () => { c.ellipse(hx - 0.8, hy + 1, hr * 0.72, hr * 0.62, 0, 0, Math.PI * 2); }, false);
    if (S.stripes) { c.strokeStyle = S.stripes; c.lineWidth = 0.9; for (const d of [-1.5, 0, 1.5]) { c.beginPath(); c.moveTo(hx + d * 1.6, hy - hr + 0.5); c.lineTo(hx + d * 1.3, hy - hr + 2.6); c.stroke(); } c.strokeStyle = this.OL; c.lineWidth = st.lw; }
    this.gloss(c, hx, hy, hr);
    this.ears(c, st, S, hx, hy, hr, 'front');
    if (S.horns) this.horns(c, S, hx, hy, hr, 'front');
    // 주둥이 + 얼굴
    const fx = hx - 1.2, fy = hy + 0.2;
    this.snout(c, st, S, fx, fy + 3.6);
    this.face(c, st, fx, fy, 6, 1.75, { noMouth: S.snout !== 'none' && S.snout !== 'tinynose', mouthY: 1.7 });
    if (S.beard) this.sh(c, '#ffffff', () => { c.moveTo(fx - 1, fy + 5.5); c.lineTo(fx, fy + 8.5); c.lineTo(fx + 1, fy + 5.5); });
    c.restore();
  },

  ears(c, st, S, hx, hy, hr, layer) {
    const wig = Math.sin(st.ph * 2) * 0.12 * st.mv + Math.sin(st.time * 1.7) * 0.03;
    const earC = S.face && !S.wool ? S.c : S.wool ? (S.face || S.c) : S.c, inC = S.earIn || shade(earC, 1.15);
    const pair = layer === 'back' ? [1] : [-1];
    for (const d of pair) {
      const ex = hx + d * hr * 0.55, ey = hy - hr * 0.72;
      c.save(); c.translate(ex, ey); c.rotate(d * 0.25 + wig * (layer === 'back' ? -1 : 1));
      const col = layer === 'back' ? shade(earC, 0.9) : earC;
      switch (S.ear) {
        case 'pointy':
          this.sh(c, col, () => { c.moveTo(-2.6, 1.5); c.lineTo(0, -4.4); c.lineTo(2.6, 1.5); c.closePath(); });
          this.sh(c, S.earTip || inC, () => { c.moveTo(-1.2, 0.6); c.lineTo(0, -2.6); c.lineTo(1.2, 0.6); c.closePath(); }, false);
          break;
        case 'round': case 'big': {
          const r = S.ear === 'big' ? 3.3 : 2.4;
          this.sh(c, col, () => c.arc(0, -0.6, r, 0, Math.PI * 2));
          this.sh(c, inC, () => c.arc(0, -0.4, r * 0.55, 0, Math.PI * 2), false);
          break;
        }
        case 'tiny': this.sh(c, col, () => c.arc(0, 0.4, 1.4, 0, Math.PI * 2)); break;
        case 'long': {
          const flop = Math.sin(st.ph) * 0.18 * st.mv;
          c.rotate(flop);
          this.sh(c, col, () => c.ellipse(0, -5, 1.9, 5.4, 0, 0, Math.PI * 2));
          this.sh(c, inC, () => c.ellipse(0, -4.6, 0.9, 4, 0, 0, Math.PI * 2), false);
          break;
        }
        case 'leaf': this.sh(c, col, () => c.ellipse(d * 2.2, -1, 3.4, 1.6, d * 0.5, 0, Math.PI * 2)); this.sh(c, '#f8d7c0', () => c.ellipse(d * 2.2, -1, 2, 0.8, d * 0.5, 0, Math.PI * 2), false); break;
        case 'floppy': this.sh(c, col, () => c.ellipse(d * 2.8, 2.5, 1.8, 3.4, d * -0.9 + wig, 0, Math.PI * 2)); break;
        case 'side': c.restore(); c.save(); this.sh(c, col, () => c.arc(hx + d * (hr - 0.3), hy + 0.5, 2.6, 0, Math.PI * 2)); this.sh(c, S.face || inC, () => c.arc(hx + d * (hr - 0.3), hy + 0.5, 1.4, 0, Math.PI * 2), false); break;
        default: break;
      }
      c.restore();
    }
  },

  horns(c, S, hx, hy, hr, layer) {
    const d = layer === 'back' ? 1 : -1, x = hx + d * hr * 0.35, y = hy - hr * 0.85;
    if (S.horns === 'nub') this.sh(c, '#f3e2c0', () => c.ellipse(x, y, 1, 1.6, d * 0.3, 0, Math.PI * 2));
    else if (S.horns === 'goat') this.sh(c, '#d7c4a3', () => { c.moveTo(x - 0.9, y + 1); c.quadraticCurveTo(x + 1.5, y - 3, x + 3, y - 3.2); c.quadraticCurveTo(x + 1.6, y - 1.2, x + 0.9, y + 1); c.closePath(); });
    else if (S.horns === 'ram') this.sh(c, '#c8a97e', () => { c.arc(x + d * 1.4, y + 2.2, 2.6, 0, Math.PI * 2); }), c.strokeStyle = 'rgba(90,60,30,.6)', c.beginPath(), c.arc(x + d * 1.4, y + 2.2, 1.2, 0, Math.PI * 1.5), c.stroke(), c.strokeStyle = this.OL;
    else if (S.horns === 'dragon') this.sh(c, '#fff3c4', () => { c.moveTo(x - 1, y + 1); c.quadraticCurveTo(x + 0.5, y - 2, x + 2, y - 4); c.quadraticCurveTo(x + 1.6, y - 1, x + 1, y + 1); c.closePath(); });
  },

  snout(c, st, S, x, y) {
    switch (S.snout) {
      case 'muzzle':
        this.sh(c, S.belly || shade(S.c, 1.3), () => c.ellipse(x - 0.4, y + 0.4, 2.8, 2, 0, 0, Math.PI * 2), false);
        this.sh(c, '#3a2618', () => c.ellipse(x - 0.4, y - 0.9, 1, 0.7, 0, 0, Math.PI * 2), false);
        c.strokeStyle = '#6d3326'; c.lineWidth = st.lw * 0.8; c.beginPath(); c.moveTo(x - 0.4, y - 0.3); c.lineTo(x - 0.4, y + 0.6); c.moveTo(x - 1.4, y + 1); c.quadraticCurveTo(x - 0.4, y + 1.6, x + 0.6, y + 1); c.stroke(); c.strokeStyle = this.OL; c.lineWidth = st.lw;
        break;
      case 'pig': this.sh(c, '#ff9fb3', () => c.ellipse(x - 0.4, y + 0.2, 2.4, 1.7, 0, 0, Math.PI * 2)); c.fillStyle = '#c2185b'; for (const d of [-0.8, 0.8]) { c.beginPath(); c.ellipse(x - 0.4 + d, y + 0.2, 0.4, 0.6, 0, 0, Math.PI * 2); c.fill(); } break;
      case 'cow': this.sh(c, '#ffc2cf', () => c.ellipse(x - 0.4, y + 0.6, 3.2, 2, 0, 0, Math.PI * 2)); c.fillStyle = '#ad5070'; for (const d of [-1.1, 1.1]) { c.beginPath(); c.arc(x - 0.4 + d, y + 0.5, 0.45, 0, Math.PI * 2); c.fill(); } break;
      case 'hippo': this.sh(c, shade(S.c, 1.12), () => c.ellipse(x - 0.4, y + 0.8, 3.8, 2.5, 0, 0, Math.PI * 2)); c.fillStyle = '#5e4b7a'; for (const d of [-1.3, 1.3]) { c.beginPath(); c.arc(x - 0.4 + d, y - 0.1, 0.45, 0, Math.PI * 2); c.fill(); } break;
      case 'dragon': this.sh(c, shade(S.c, 1.15), () => c.ellipse(x - 0.6, y + 0.6, 3.2, 2.1, 0, 0, Math.PI * 2)); c.fillStyle = '#2e5e33'; for (const d of [-0.9, 0.9]) { c.beginPath(); c.arc(x - 0.6 + d, y - 0.1, 0.35, 0, Math.PI * 2); c.fill(); } break;
      case 'tinynose': this.sh(c, '#f48fb1', () => c.ellipse(x - 0.4, y - 0.6, 0.8, 0.55, 0, 0, Math.PI * 2), false); break;
      default: break;
    }
  },

  tail(c, st, S, x, y) {
    const wag = Math.sin(st.ph * (st.mv ? 1 : 0.4) + 1) * (0.25 + 0.2 * st.mv) + Math.sin(st.time * 2) * 0.08;
    const col = S.tailColor || S.c;
    c.save(); c.translate(x, y); c.rotate(wag);
    switch (S.tail) {
      case 'fluffy':
        this.sh(c, col, () => c.ellipse(3.6, -2.6, 4.2, 2.4, -0.7, 0, Math.PI * 2));
        if (S.tailTip) this.sh(c, S.tailTip, () => c.ellipse(6.2, -5.2, 1.6, 1.3, -0.7, 0, Math.PI * 2));
        break;
      case 'pom': this.sh(c, col, () => c.arc(0.8, -0.6, 2.1, 0, Math.PI * 2)); break;
      case 'thin': case 'long':
        c.strokeStyle = shade(col, 0.5); c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -1, 5.5, -4.5); c.stroke();
        c.strokeStyle = col; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -1, 5.5, -4.5); c.stroke();
        if (S.stripes || S.spots) this.sh(c, S.stripes || S.spots, () => c.arc(5.5, -4.5, 1, 0, Math.PI * 2), false);
        break;
      case 'curl': c.strokeStyle = shade(col, 0.5); c.lineWidth = 1.8; c.beginPath(); c.arc(2, -1, 1.6, Math.PI, Math.PI * 2.6); c.stroke(); c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.arc(2, -1, 1.6, Math.PI, Math.PI * 2.6); c.stroke(); break;
      case 'curlLong': c.strokeStyle = shade(col, 0.5); c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, 0, 6, -5); c.arc(4.5, -5, 1.5, 0, Math.PI * 1.3, true); c.stroke(); c.strokeStyle = col; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, 0, 6, -5); c.arc(4.5, -5, 1.5, 0, Math.PI * 1.3, true); c.stroke(); break;
      case 'dragon': this.sh(c, col, () => { c.moveTo(-1, -2); c.quadraticCurveTo(5, -1, 7, -5); c.lineTo(8.5, -3.5); c.quadraticCurveTo(6, 1.5, -1, 2); c.closePath(); }); this.sh(c, S.backSpikes, () => { c.moveTo(6.6, -4.6); c.lineTo(9.2, -6.4); c.lineTo(8.6, -3.4); c.closePath(); }); break;
      default: break;
    }
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
    c.restore();
  },

  // ---------- 새 ----------
  bird(c, st) {
    const S = st.spec, { mv, ph } = st, sw = Math.sin(ph) * mv;
    const bob = Math.abs(Math.sin(ph)) * 1 * mv + Math.sin(st.time * 2.5) * 0.25;
    // 다리
    c.strokeStyle = S.feet; c.lineWidth = 1.2;
    for (const [lx, l] of [[-1, Math.max(0, sw)], [2, Math.max(0, -sw)]]) { c.beginPath(); c.moveTo(lx, -4); c.lineTo(lx, -l * 1.4); c.lineTo(lx - 1.4, -l * 1.4); c.stroke(); }
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
    c.save(); c.translate(0, -bob);
    if (S.tailLong) this.sh(c, S.tailLong, () => c.ellipse(8, -6, 4.5, 1.6, 0.5, 0, Math.PI * 2));
    else this.sh(c, S.c, () => { c.moveTo(6, -9); c.lineTo(10.5, -12.5); c.lineTo(9.5, -7); c.closePath(); });
    this.sh(c, this.grad(c, 1.5, -9.5, 8, shade(S.c, 1.1), S.c), () => c.ellipse(1.5, -9.5, 7.5, 6.6, 0, 0, Math.PI * 2));
    // 날개 (퍼덕)
    const flap = Math.sin(st.time * (mv ? 14 : 3)) * (mv ? 0.5 : 0.12);
    c.save(); c.translate(3, -10); c.rotate(-0.3 - flap);
    this.sh(c, S.wing, () => c.ellipse(1.5, 1, 4.2, 2.8, 0.4, 0, Math.PI * 2));
    c.restore();
    // 머리 (몸과 붙은 큰 동그라미)
    const hx = -3, hy = -14.5;
    if (S.comb) this.sh(c, S.comb, () => { c.arc(hx - 1, hy - 6, 1.6, 0, Math.PI * 2); c.moveTo(hx + 2.6, hy - 5.6); c.arc(hx + 1.2, hy - 5.8, 1.5, 0, Math.PI * 2); });
    if (S.crest) this.sh(c, S.crest, () => { c.moveTo(hx, hy - 5); c.quadraticCurveTo(hx + 1, hy - 9, hx + 4, hy - 8.5); c.quadraticCurveTo(hx + 2, hy - 7, hx + 2, hy - 4.5); c.closePath(); });
    this.ao(c, hx + 2, hy + 5, 6.5, 3);
    this.sh(c, this.grad(c, hx, hy, 6.3, shade(S.head || S.c, 1.1), S.head || S.c), () => c.arc(hx, hy, 6.2, 0, Math.PI * 2));
    this.gloss(c, hx, hy, 6.2);
    // 부리 (작고 둥근)
    this.sh(c, S.beak, () => { c.moveTo(hx - 4.6, hy + 0.6); c.quadraticCurveTo(hx - 8, hy + 1.6, hx - 4.4, hy + 3); c.closePath(); });
    if (S.comb) this.sh(c, S.comb, () => c.ellipse(hx - 4.2, hy + 4, 0.9, 1.4, 0, 0, Math.PI * 2));
    this.face(c, st, hx - 0.6, hy - 0.8, 5.2, 1.6, { noMouth: true });
    c.restore();
  },

  // ---------- 나는 것 (박쥐, 벌): 공중에 둥실, 날개 퍼덕 ----------
  fly(c, st) {
    const S = st.spec, float = Math.sin(st.time * 3 + st.ph * 0.1) * 1.2;
    c.save(); c.translate(0, -5 + float);
    const flap = Math.sin(st.time * (S.stripes ? 30 : 12)) * 0.55;
    for (const d of [1, -1]) {
      c.save(); c.translate(d * 3.5, -9); c.rotate(d * (0.2 + flap));
      if (S.stripes) this.sh(c, S.wing, () => c.ellipse(d * 4, -3, 4, 2.4, d * 0.5, 0, Math.PI * 2));
      else this.sh(c, S.wing, () => { c.moveTo(0, 0); c.quadraticCurveTo(d * 5, -6, d * 9.5, -3); c.quadraticCurveTo(d * 8, -1, d * 8.2, 1); c.quadraticCurveTo(d * 6, -0.2, d * 5.4, 2); c.quadraticCurveTo(d * 3.5, 0.6, 0, 2); c.closePath(); });
      c.restore();
    }
    if (S.stinger) this.sh(c, '#3e2723', () => { c.moveTo(6.5, -6); c.lineTo(9.5, -5); c.lineTo(6.5, -4); c.closePath(); });
    this.sh(c, this.grad(c, 0, -9, 8, shade(S.c, 1.15), S.c), () => c.ellipse(0, -9, 7.4, 7, 0, 0, Math.PI * 2));
    if (S.stripes) { c.save(); c.beginPath(); c.ellipse(0, -9, 7.4, 7, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = S.stripes; for (const sx of [1.5, 5]) c.fillRect(sx, -17, 1.8, 16); c.restore(); this.sh(c, null, () => c.ellipse(0, -9, 7.4, 7, 0, 0, Math.PI * 2)); }
    if (S.ear === 'pointy') for (const d of [-1, 1]) this.sh(c, S.c, () => { c.moveTo(d * 2 - 2, -14.5); c.lineTo(d * 3.5, -19); c.lineTo(d * 4.6 + 0.4, -14); c.closePath(); });
    if (S.antenna) { c.lineWidth = st.lw; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 1.5 - 1, -15.5); c.quadraticCurveTo(d * 2 - 1, -19, d * 3.5 - 1.5, -19.5); c.stroke(); this.sh(c, '#3e2723', () => c.arc(d * 3.5 - 1.5, -19.5, 0.9, 0, Math.PI * 2), false); } }
    this.gloss(c, 0, -9, 7.2);
    this.face(c, st, -1.2, -9.5, 5.4, 1.75);
    c.restore();
  },

  // ---------- 물고기 ----------
  fish(c, st) {
    const S = st.spec, wag = Math.sin(st.time * (st.mv ? 12 : 5) + st.ph * 0.1) * 0.35;
    c.save(); c.translate(0, -8 + Math.sin(st.time * 2 + st.ph * 0.1) * 0.8);
    c.save(); c.translate(7, 0); c.rotate(wag);
    this.sh(c, S.fin, () => { c.moveTo(0, 0); c.quadraticCurveTo(4, -5, 6.5, -5); c.quadraticCurveTo(5, 0, 6.5, 5); c.quadraticCurveTo(4, 5, 0, 0); });
    c.restore();
    if (S.shark) this.sh(c, S.fin, () => { c.moveTo(-1, -5.5); c.quadraticCurveTo(1, -11, 4, -11); c.quadraticCurveTo(3, -7, 4, -5); c.closePath(); });
    else if (!S.puff) this.sh(c, S.fin, () => { c.moveTo(-2, -5); c.quadraticCurveTo(1, -9, 4, -6.5); c.lineTo(3, -4.5); c.closePath(); });
    const rx = S.puff ? 7.6 : 8.6, ry = S.puff ? 7.4 : 6.2;
    if (S.puff) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; this.sh(c, '#e6a84f', () => { c.moveTo(Math.cos(a - 0.15) * rx, Math.sin(a - 0.15) * ry); c.lineTo(Math.cos(a) * (rx + 2.4), Math.sin(a) * (ry + 2.4)); c.lineTo(Math.cos(a + 0.15) * rx, Math.sin(a + 0.15) * ry); }); }
    this.sh(c, this.grad(c, 0, 0, rx, shade(S.c, 1.15), S.c), () => c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2));
    if (S.belly) this.sh(c, S.belly, () => c.ellipse(-1, 2.8, rx * 0.75, ry * 0.42, 0, 0, Math.PI * 2), false);
    // 옆 지느러미 (팔랑)
    c.save(); c.translate(1, 1.5); c.rotate(0.5 + wag * 0.8);
    this.sh(c, S.fin, () => c.ellipse(1.8, 0, 2.6, 1.3, 0, 0, Math.PI * 2));
    c.restore();
    this.gloss(c, 0, 0, Math.min(rx, ry));
    this.face(c, st, -3.6, -1, 4.6, 1.6, { mouthY: 1.9 });
    c.restore();
  },

  // ---------- 벌레 (거미, 전갈, 개미, 게): 많은 다리가 꼼지락 ----------
  bug(c, st) {
    const S = st.spec, wig = st.time * (st.mv ? 16 : 3);
    c.save(); c.translate(0, -Math.abs(Math.sin(wig)) * 0.5 * st.mv);
    const legs = S.legs, half = legs / 2;
    c.lineWidth = 1.4;
    for (let i = 0; i < half; i++) for (const d of [-1, 1]) {
      const bx = -3 + i * (8 / Math.max(1, half - 1)), w = Math.sin(wig + i * 1.6 + (d > 0 ? Math.PI : 0)) * 1.2;
      c.strokeStyle = shade(S.c, 0.5); c.lineWidth = 1.9;
      c.beginPath(); c.moveTo(bx, -5); c.quadraticCurveTo(bx + d * 3 + w, -8.5 + (d > 0 ? 0.5 : 0), bx + d * 4.2 + w, -0.4); c.stroke();
      c.strokeStyle = shade(S.c, 0.85); c.lineWidth = 1;
      c.beginPath(); c.moveTo(bx, -5); c.quadraticCurveTo(bx + d * 3 + w, -8.5 + (d > 0 ? 0.5 : 0), bx + d * 4.2 + w, -0.4); c.stroke();
    }
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
    if (S.kind === 'scorpion') {
      const t = Math.sin(st.time * 3) * 0.15;
      c.save(); c.translate(7, -6); c.rotate(t);
      this.sh(c, S.c, () => { c.moveTo(0, 1.5); c.quadraticCurveTo(6, 0, 5.5, -7); c.quadraticCurveTo(3.5, -9.5, 1.5, -7.5); c.lineTo(3, -6.5); c.quadraticCurveTo(3.5, -2, -0.5, -1.5); c.closePath(); });
      this.sh(c, '#8d6e63', () => { c.moveTo(1.4, -7.6); c.lineTo(-0.6, -9); c.lineTo(1, -6.4); });
      c.restore();
    }
    if (S.kind === 'ant') { this.sh(c, S.c, () => c.ellipse(6, -6, 4, 3.4, 0, 0, Math.PI * 2)); this.sh(c, S.c, () => c.ellipse(1.5, -6.5, 2.4, 2.2, 0, 0, Math.PI * 2)); }
    else if (S.kind !== 'crab') this.sh(c, this.grad(c, 4, -7, 6, shade(S.c, 1.15), S.c), () => c.ellipse(4, -7, 6.2, 5.2, 0, 0, Math.PI * 2));
    if (S.kind === 'crab' || S.kind === 'scorpion') {
      const snap = Math.sin(st.time * 6) * 0.25;
      for (const [d, cx] of [[-1, -7], [1, 7]]) {
        if (S.kind === 'scorpion' && d > 0) continue;
        c.save(); c.translate(cx * (S.kind === 'scorpion' ? 1 : 1), -10); c.rotate(d * 0.3);
        this.sh(c, S.c, () => c.ellipse(0, -1, 2.8, 2.2, 0, 0, Math.PI * 2));
        this.sh(c, shade(S.c, 1.1), () => { c.moveTo(-0.5, -2.4); c.quadraticCurveTo(d * 1 - 1.6, -5 - snap * 3, -2.6, -3.4); c.closePath(); });
        c.restore();
      }
    }
    // 머리 (크게)
    const hx = S.kind === 'crab' ? 0 : -3.6, hy = S.kind === 'crab' ? -9 : -10.5, hr = S.kind === 'crab' ? 7.8 : 6.4;
    if (S.kind === 'ant') for (const d of [-1, 1]) { c.beginPath(); c.moveTo(hx + d * 1.6, hy - hr + 0.8); c.quadraticCurveTo(hx + d * 2.6 - 1, hy - hr - 3.5, hx + d * 4 - 2, hy - hr - 3.6); c.stroke(); }
    if (S.kind === 'crab') for (const d of [-1, 1]) { c.beginPath(); c.moveTo(hx + d * 2.6, hy - hr + 1.5); c.lineTo(hx + d * 3, hy - hr - 2); c.stroke(); this.sh(c, '#ffffff', () => c.arc(hx + d * 3, hy - hr - 2.6, 1.4, 0, Math.PI * 2)); }
    this.sh(c, this.grad(c, hx, hy, hr, shade(S.c, 1.15), S.c), () => c.ellipse(hx, hy, hr, hr * (S.kind === 'crab' ? 0.75 : 0.92), 0, 0, Math.PI * 2));
    this.gloss(c, hx, hy, hr);
    if (S.kind === 'spider') { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(hx + 3, hy - 4, 0.6, 0, Math.PI * 2); c.arc(hx - 0.5, hy - 4.6, 0.6, 0, Math.PI * 2); c.fill(); }
    this.face(c, st, hx - (S.kind === 'crab' ? 0 : 0.8), hy, 5, 1.65);
    c.restore();
  },

  // ---------- 뱀 / 도마뱀 ----------
  snake(c, st) {
    const S = st.spec, w = st.time * (st.mv ? 9 : 2.5);
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([i * 1.6, -3 - Math.sin(w - i * 0.7) * (S.legs ? 0.6 : 1.6) * (i / 10)]);
    if (S.legs) for (const [lx, d] of [[2, 0], [9, Math.PI]]) for (const side of [-1, 1]) {
      const l = Math.sin(w + d) * st.mv * 1.4;
      this.sh(c, shade(S.c, side > 0 ? 0.85 : 1), () => c.ellipse(lx + l * side * 0.3, -1.4, 1.2, 1.8, side * 0.6, 0, Math.PI * 2));
    }
    // 몸통: 굵은 선 (테두리 → 색 → 배)
    const stroke = (col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) c.lineTo(x, y); c.stroke(); };
    stroke(shade(S.c, 0.45), 5.8); stroke(shade(S.c, 0.8), 4.6);
    c.save(); c.translate(0, -0.9); stroke(S.c, 2.8); c.translate(0, -0.6); stroke(shade(S.c, 1.25), 1); c.restore();
    c.strokeStyle = S.belly; c.lineWidth = 1.6; c.beginPath(); c.moveTo(pts[0][0], pts[0][1] + 1.2); for (const [x, y] of pts.slice(1, 8)) c.lineTo(x, y + 1.2); c.stroke();
    if (!S.legs) { c.fillStyle = shade(S.c, 0.78); for (const i of [3, 6, 9]) { c.beginPath(); c.arc(pts[i][0], pts[i][1] - 0.8, 0.9, 0, Math.PI * 2); c.fill(); } }
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
    // 머리 (크게)
    const hx = -3, hy = -8.5 + Math.sin(w) * 0.5;
    if (!S.legs && Math.sin(st.time * 2.3) > 0.6) { c.strokeStyle = '#e53935'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(hx - 6.5, hy + 2.5); c.lineTo(hx - 9, hy + 2.8); c.lineTo(hx - 9.8, hy + 2); c.moveTo(hx - 9, hy + 2.8); c.lineTo(hx - 9.8, hy + 3.6); c.stroke(); c.strokeStyle = this.OL; c.lineWidth = st.lw; }
    this.sh(c, this.grad(c, hx, hy, 6.4, shade(S.c, 1.15), S.c), () => c.ellipse(hx, hy, 6.6, 6, 0, 0, Math.PI * 2));
    this.gloss(c, hx, hy, 6.4);
    this.face(c, st, hx - 0.8, hy - 0.5, 5, 1.7);
  },

  snail(c, st) {
    const S = st.spec, str = Math.sin(st.time * (st.mv ? 5 : 1.5)) * 0.6;
    this.sh(c, S.c, () => { c.moveTo(-9 - str, 0); c.quadraticCurveTo(-10, -6, -6, -8); c.lineTo(8, -2); c.quadraticCurveTo(10, 0, 8, 0); c.closePath(); });
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(-7 + d, -7.5); c.lineTo(-8 + d * 1.6, -12); c.stroke(); this.sh(c, S.c, () => c.arc(-8 + d * 1.6, -12.5, 1.1, 0, Math.PI * 2)); }
    this.sh(c, this.grad(c, 3, -8.5, 7, shade(S.shell, 1.2), S.shell), () => c.arc(3, -8.5, 7, 0, Math.PI * 2));
    c.strokeStyle = shade(S.shell, 0.65); c.lineWidth = 1; c.beginPath();
    for (let a = 0, r = 0.5; a < Math.PI * 5; a += 0.3, r += 0.12) { const x = 3 + Math.cos(a) * r * 0.9, y = -8.5 + Math.sin(a) * r * 0.9; if (a === 0) c.moveTo(x, y); else c.lineTo(x, y); }
    c.stroke(); c.strokeStyle = this.OL; c.lineWidth = st.lw;
    this.face(c, st, -7.2, -5, 3.4, 1.25, { noBrow: false });
  },

  turtle(c, st) {
    const S = st.spec, sw = Math.sin(st.ph) * st.mv;
    for (const [lx, l] of [[-4, sw], [5, -sw]]) this.sh(c, S.c, () => c.ellipse(lx, -1.6 - Math.max(0, l) * 0.8, 2, 1.8, 0, 0, Math.PI * 2));
    this.sh(c, S.c, () => c.ellipse(9.5, -3.6, 1.8, 1, 0.3, 0, Math.PI * 2));
    this.sh(c, this.grad(c, 2, -7, 8, shade(S.shell, 1.25), S.shell), () => { c.ellipse(2, -4.5, 8.4, 6.4, 0, Math.PI, Math.PI * 2); c.closePath(); });
    c.strokeStyle = shade(S.shell, 0.65); c.lineWidth = 0.9;
    c.beginPath(); c.ellipse(2, -6, 3, 2.2, 0, 0, Math.PI * 2); c.moveTo(-1, -6); c.lineTo(-5, -5); c.moveTo(5, -6); c.lineTo(9, -5); c.moveTo(2, -8.2); c.lineTo(2, -10.4); c.stroke();
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
    this.sh(c, shade(S.shell, 0.8), () => c.roundRect(-7, -5, 18, 1.8, 0.9));
    const hx = -8.5, hy = -8 + Math.sin(st.ph) * 0.4 * st.mv;
    this.sh(c, this.grad(c, hx, hy, 5.6, shade(S.c, 1.15), S.c), () => c.ellipse(hx, hy, 5.6, 5.2, 0, 0, Math.PI * 2));
    this.gloss(c, hx, hy, 5.6);
    this.face(c, st, hx - 0.6, hy - 0.4, 4.4, 1.5);
  },

  octo(c, st) {
    const S = st.spec, t = st.time * (st.mv ? 7 : 2.5);
    c.save(); c.translate(0, Math.sin(st.time * 2) * 0.8);
    for (let i = 0; i < 5; i++) {
      const x = -6 + i * 3, w = Math.sin(t + i * 1.2) * 1.5;
      this.sh(c, shade(S.c, i % 2 ? 0.9 : 1), () => { c.moveTo(x - 1.4, -6); c.quadraticCurveTo(x - 1.2 + w, -2, x + w * 1.4, -0.4); c.quadraticCurveTo(x + 1.4 + w, -2, x + 1.4, -6); c.closePath(); });
    }
    this.sh(c, this.grad(c, 0, -12, 8.5, shade(S.c, 1.12), S.c), () => c.ellipse(0, -12, 8.6, 8, 0, 0, Math.PI * 2));
    this.gloss(c, 0, -12, 8.4);
    this.face(c, st, -1, -10.5, 5.6, 1.8);
    c.restore();
  },

  // ---------- 젤리삐: 엎어 놓은 컵 모양 말랑 젤리 + 병아리 (부리, 머리 깃, 작은 날개, 주황 발) ----------
  jelly(c, st) {
    const { mv, ph } = st;
    const hop = Math.max(0, Math.sin(ph)) * 3.2 * mv;          // 통통 뛰기
    const land = mv ? Math.max(0, -Math.sin(ph)) : 0;          // 땅에 닿으면 납작
    const br = Math.sin(st.time * 2.6) * 0.035;                // 가만히 있으면 말랑말랑 숨쉬기
    const sx = 1 + land * 0.13 + br, sy = 1 - land * 0.13 - br + (hop > 0.5 ? 0.06 : 0);
    // 그림자 쪽 발 (땅에 그대로)
    for (const d of [-1, 1]) this.sh(c, this.grad(c, d * 4.2, -0.6, 2.4, '#ffb74d', '#fb8c00'), this.el(c, d * 4.4, -0.3, 2.4, 1.15));
    c.save();
    c.translate(0, -hop);
    c.scale(sx, sy);
    const body = () => {
      c.moveTo(-11.5, -1.2);
      c.bezierCurveTo(-12.6, -12.5, -7.2, -19.6, 0, -19.6);
      c.bezierCurveTo(7.2, -19.6, 12.6, -12.5, 11.5, -1.2);
      c.quadraticCurveTo(8, 1.1, 4, 0.1); c.quadraticCurveTo(0, 1.4, -4, 0.1); c.quadraticCurveTo(-8, 1.1, -11.5, -1.2);
      c.closePath();
    };
    // 작은 날개 (몸 옆에서 살랑)
    const flap = Math.sin(st.time * (mv ? 9 : 3) + 1) * (mv ? 0.9 : 0.35);
    for (const d of [-1, 1]) this.sh(c, this.grad(c, d * 11, -8, 3.6, '#fff176', '#fbc02d'), this.el(c, d * 11.3, -7.4 - flap * d * 0.4, 2.6, 3.7, d * (0.5 + flap * 0.15)));
    // 몸: 노란 젤리
    this.sh(c, this.grad(c, -1, -10, 13, '#fff59d', '#fdd835'), body);
    c.save(); c.beginPath(); body(); c.clip();
    // 아래는 젤리 속이 비쳐 진하게, 테두리 안쪽에 밝은 빛
    const ig = c.createLinearGradient(0, -20, 0, 1.5);
    ig.addColorStop(0, 'rgba(255,255,255,0)'); ig.addColorStop(0.68, 'rgba(255,255,255,0)'); ig.addColorStop(1, 'rgba(245,160,20,.45)');
    c.fillStyle = ig; c.fillRect(-14, -21, 28, 23);
    c.strokeStyle = 'rgba(255,255,240,.55)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(9.6, -4); c.bezierCurveTo(10.6, -10, 7.4, -15.4, 3, -17.4); c.stroke();
    // 젤리 속 작은 방울
    c.fillStyle = 'rgba(255,255,255,.6)';
    for (const [bx, by, r] of [[6.2, -5, 1], [7.8, -8, 0.6], [-7.4, -3.6, 0.7]]) { c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill(); }
    c.restore();
    // 반짝 (젤리 윤기)
    c.save();
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath(); c.ellipse(-6.2, -14.2, 3.4, 1.6, -0.7, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)';
    c.beginPath(); c.arc(-8.6, -11.2, 0.85, 0, Math.PI * 2); c.fill();
    c.restore();
    // 머리 깃 (꼬불 두 가닥)
    c.save();
    c.strokeStyle = '#f9a825'; c.lineWidth = 1.15;
    c.beginPath(); c.moveTo(-0.4, -19.3); c.quadraticCurveTo(-2.8, -23, -0.2, -23.8);
    c.moveTo(0.9, -19.4); c.quadraticCurveTo(2.8, -22.6, 4.4, -21.6); c.stroke();
    c.restore();
    // 착한 얼굴: 반짝 큰 눈 + 볼터치, 눈썹 없이 (입 대신 부리)
    this.face(c, { ...st, fierce: false }, -1.4, -10.2, 6.2, 1.9, { noBrow: true, noMouth: true });
    this.sh(c, this.grad(c, -1.4, -7.4, 2.2, '#ffcc80', '#fb8c00'), () => {
      c.moveTo(-3.4, -7.7); c.quadraticCurveTo(-1.4, -9.2, 0.6, -7.7); c.quadraticCurveTo(-1.4, -5.1, -3.4, -7.7); c.closePath();
    });
    c.restore();
  },

  // ---------- 토끼 (실루엣 방식): 머리-등-엉덩이를 한 줄 곡선으로, 그 안에 명암/허벅지/발. 귀는 끝이 가늘어지는 잎 모양 ----------
  bun(c, st) {
    const S = st.spec, { mv, ph } = st;
    const hop = Math.max(0, Math.sin(ph)) * 3.4 * mv;
    const air = hop > 0.4 ? 1 : 0, land = mv ? Math.max(0, -Math.sin(ph)) : 0;
    const br = Math.sin(st.time * 2.4) * 0.02;
    const col = S.c, dark = shade(col, 0.78), deep = shade(col, 0.62);
    c.save();
    c.translate(0, -hop);
    c.scale(1 + land * 0.08 - br, 1 - land * 0.08 + br + air * 0.05);
    c.rotate(mv ? -Math.sin(ph) * 0.1 : 0);
    // 귀 (끝이 가늘어지는 잎 모양, 뒤로 살짝 눕는다)
    const flop = Math.sin(ph) * 0.22 * mv + Math.sin(st.time * 1.3) * 0.04;
    const ear = (x, y, rot, fill, inner) => {
      c.save(); c.translate(x, y); c.rotate(rot);
      const shape = (w, h) => () => { c.moveTo(-w * 0.55, 0.6); c.bezierCurveTo(-w * 1.15, -h * 0.4, -w * 0.5, -h * 0.95, w * 0.1, -h); c.bezierCurveTo(w * 0.9, -h * 0.9, w * 1.05, -h * 0.35, w * 0.6, 0.6); c.closePath(); };
      const g = c.createLinearGradient(-2, 0, 2, -10); g.addColorStop(0, shade(fill, 0.9)); g.addColorStop(1, shade(fill, 1.06)); g._base = fill;
      this.sh(c, g, shape(2.5, 11));
      if (inner) {
        const ig = c.createLinearGradient(0, 0, 0, -9); ig.addColorStop(0, shade(inner, 0.92)); ig.addColorStop(1, 'rgba(255,214,226,.55)');
        this.sh(c, ig, () => { c.moveTo(-0.6, -0.4); c.bezierCurveTo(-1.5, -3.5, -0.9, -7.6, 0.15, -8.6); c.bezierCurveTo(1.1, -7.4, 1.3, -3.4, 0.7, -0.4); c.closePath(); }, false);
      }
      c.restore();
    };
    ear(-1.2, -17.6, 0.42 + flop, shade(col, 0.88), shade(S.earIn, 0.85));
    // 몸 실루엣 (왼쪽 보기): 턱 → 얼굴 앞 → 이마 → 뒤통수 → 등 → 엉덩이 → 바닥 → 가슴
    const body = () => {
      c.moveTo(-6.6, -7.6);
      c.bezierCurveTo(-9.9, -8.3, -11.3, -11.2, -10.7, -14.1);
      c.bezierCurveTo(-10.1, -17.6, -6.9, -19.7, -3.6, -19.3);
      c.bezierCurveTo(-0.5, -18.9, 1.3, -16.8, 1.7, -14.3);
      c.bezierCurveTo(2.1, -12.5, 3.9, -11.6, 6.2, -11.1);
      c.bezierCurveTo(10.4, -10.2, 12.5, -6.4, 11.7, -2.9);
      c.bezierCurveTo(11.3, -0.7, 9.3, 0.25, 6.6, 0.15);
      c.quadraticCurveTo(1, 0.5, -3.2, 0.1);
      c.bezierCurveTo(-5.4, -0.2, -6, -3.8, -6.6, -7.6);
      c.closePath();
    };
    // 꼬리 (몸 뒤에서 몽실)
    const tg = this.grad(c, 11.6, -4.6, 3.2, '#ffffff', shade(col, 0.95));
    this.sh(c, tg, () => { const N = 8; for (let i = 0; i <= N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 0.5) / N * Math.PI * 2, r = 3; const p = [12 + Math.cos(a0) * r, -4.8 + Math.sin(a0) * r], q = [12 + Math.cos(a1) * (r + 0.9), -4.8 + Math.sin(a1) * (r + 0.9)], e = [12 + Math.cos(a1 + Math.PI / N) * r, -4.8 + Math.sin(a1 + Math.PI / N) * r]; if (!i) c.moveTo(...p); if (i < N) c.quadraticCurveTo(...q, ...e); } c.closePath(); });
    // 몸 칠 + 안쪽 명암
    const bg = c.createRadialGradient(-5, -15, 1, 2, -8, 15);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.45, col); bg.addColorStop(1, dark); bg._base = col;
    this.sh(c, bg, body);
    c.save(); c.beginPath(); body(); c.clip();
    // 아래쪽 그늘
    const sg = c.createLinearGradient(0, -6, 0, 0.5); sg.addColorStop(0, 'rgba(120,90,80,0)'); sg.addColorStop(1, 'rgba(120,90,80,.28)');
    c.fillStyle = sg; c.fillRect(-12, -7, 26, 8);
    // 뒷다리 허벅지: 엉덩이 안쪽의 둥근 덩어리 (선이 아닌 명암으로)
    const th = c.createRadialGradient(6.4, -5.6, 0.5, 6.4, -4.8, 6.4);
    th.addColorStop(0, 'rgba(255,255,255,.55)'); th.addColorStop(0.62, 'rgba(255,255,255,0)'); th.addColorStop(0.8, 'rgba(110,80,70,.16)'); th.addColorStop(1, 'rgba(110,80,70,0)');
    c.fillStyle = th; c.beginPath(); c.arc(6.4, -4.8, 6.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(120,90,80,.32)'; c.lineWidth = st.lw * 0.9;
    c.beginPath(); c.moveTo(1.6, -3.2); c.bezierCurveTo(1.8, -8.6, 8.6, -10, 10.2, -5.4); c.stroke();
    // 가슴 털 (밝게)
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath(); c.ellipse(-5.6, -5.4, 2.4, 3.6, 0.15, 0, Math.PI * 2); c.fill();
    // 뺨 볼록 (얼굴 아래 밝게)
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath(); c.ellipse(-7.6, -10.6, 3, 2.2, -0.2, 0, Math.PI * 2); c.fill();
    // 머리 위 빛
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.beginPath(); c.ellipse(-5.4, -17.4, 3.2, 1.1, -0.25, 0, Math.PI * 2); c.fill();
    c.restore();
    // 목덜미 털 결 (짧은 붓질)
    c.strokeStyle = shade(col, 0.72); c.lineWidth = st.lw * 0.75;
    c.beginPath(); c.moveTo(2.5, -12.4); c.quadraticCurveTo(3.4, -11.6, 4.6, -11.5); c.moveTo(-10.4, -9.8); c.quadraticCurveTo(-9.4, -9.4, -9, -8.6); c.stroke();
    // 발: 뒷발 (길쭉, 바닥에), 앞발 (가슴 아래 작게 두 개)
    const foot = (x, y, rx, ry, f) => this.sh(c, this.grad(c, x, y, rx, '#ffffff', f), this.el(c, x, y, rx, ry));
    foot(3.4, -0.9, 3.6, 1.35, shade(col, 0.93));
    foot(-4.6, -0.9, 1.6, 1.15, shade(col, 0.9));
    foot(-2.6, -0.8, 1.6, 1.15, col);
    // 앞쪽 귀
    ear(-4.6, -18.4, 0.18 + flop * 0.7, col, S.earIn);
    // 얼굴: 큰 눈 하나 + 반대쪽 눈은 살짝 (3/4 보기), 분홍 코, ω 입, 볼터치
    const ex = -7.2, ey = -13.4;
    if (st.hurt) {
      c.strokeStyle = '#2a1a12'; c.lineWidth = st.lw * 1.2;
      c.beginPath(); c.moveTo(ex + 1.4, ey - 1.2); c.lineTo(ex - 0.4, ey); c.lineTo(ex + 1.4, ey + 1.2); c.stroke();
    } else if (st.blink) {
      c.strokeStyle = '#2a1a12'; c.lineWidth = st.lw * 1.2;
      c.beginPath(); c.arc(ex, ey - 0.3, 1.5, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    } else {
      const eg = c.createLinearGradient(0, ey - 2, 0, ey + 2); eg.addColorStop(0, '#1d120c'); eg.addColorStop(1, '#5a3a2c');
      c.fillStyle = eg; c.beginPath(); c.ellipse(ex, ey, 1.55, 1.95, 0.05, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(ex - 0.5, ey - 0.75, 0.65, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + 0.55, ey + 0.7, 0.28, 0, Math.PI * 2); c.fill();
      // 반대쪽 눈 (얼굴 앞 가장자리, 작게)
      c.fillStyle = '#2a1a12'; c.beginPath(); c.ellipse(-10.1, ey + 0.1, 0.55, 1.5, 0, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = 'rgba(255,128,150,.45)'; c.beginPath(); c.ellipse(-6.4, -10.6, 1.7, 0.9, 0, 0, Math.PI * 2); c.fill();
    this.sh(c, '#f48fb1', () => { c.moveTo(-10.6, -11.6); c.quadraticCurveTo(-9.7, -12.3, -9.2, -11.4); c.quadraticCurveTo(-9.9, -10.6, -10.6, -11.6); c.closePath(); }, false);
    c.strokeStyle = '#8d5a4c'; c.lineWidth = st.lw * 0.75;
    c.beginPath(); c.moveTo(-9.9, -11.1); c.lineTo(-9.9, -10.3); c.quadraticCurveTo(-9.3, -9.7, -8.7, -10.2); c.moveTo(-9.9, -10.3); c.quadraticCurveTo(-10.5, -9.7, -10.9, -10.1); c.stroke();
    c.strokeStyle = this.OL; c.lineWidth = st.lw;
    c.restore();
  },

  ghost(c, st) {
    const S = st.spec, t = st.time * 3;
    c.save(); c.translate(0, -3);
    this.sh(c, 'rgba(255,255,255,.95)', () => {
      c.moveTo(-8, -10); c.arc(0, -11, 8, Math.PI, 0); c.lineTo(8, -2);
      for (let i = 0; i < 4; i++) { const x0 = 8 - i * 4; c.quadraticCurveTo(x0 - 1, 1 + Math.sin(t + i) * 1.2, x0 - 2, -1); c.quadraticCurveTo(x0 - 3, -3, x0 - 4, -1.5); }
      c.closePath();
    });
    c.save(); c.clip(); const gg = c.createLinearGradient(-6, -18, 6, 2); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(120,140,200,.35)'); c.fillStyle = gg; c.fillRect(-12, -22, 24, 26); c.restore();
    this.gloss(c, 0, -11, 8);
    for (const d of [-1, 1]) this.sh(c, '#ffffff', () => c.ellipse(d * 8.4, -7 + Math.sin(t + d) * 0.6, 1.8, 1.3, d * 0.4, 0, Math.PI * 2));
    this.face(c, st, -1, -11, 5.4, 1.8);
    c.restore();
  },
};

// ============================================================
// TitleScene — 시작 화면: 아침 마을 그림. 가운데에 내 캐릭터, 둘레에 동물 친구와 마을 사람
// 배경은 한 번만 그려 두고 (paint), 움직이는 것만 매번 그린다. 그림을 다 받은 것만 그린다 (옛 그림이 잠깐 보이지 않게)
// ============================================================
const TitleScene = {
  TILES: ['house', 'tent', 'tree0', 'tree1', 'tree2', 'gold_tree', 'flower_pink', 'flower_red', 'flower_yellow', 'rock0', 'rock1', 'chest', 'torch', 'sapling'],
  // side: 내 캐릭터에서 왼쪽(-) / 오른쪽(+) 으로 얼마나 (키의 몇 배), y: 앞(+) / 뒤(-), s: 키 (내 키의 몇 배)
  PALS: [
    { id: 'cow', x: -2.3, y: -0.2, s: 0.74 }, { id: 'sheep', x: -1.62, y: -0.1, s: 0.56 }, { id: 'rabbit', x: -0.92, y: 0.07, s: 0.42 }, { id: 'chicken', x: -2.0, y: 0.08, s: 0.38 },
    { id: 'fox', x: 0.98, y: 0.05, s: 0.52 }, { id: 'bear', x: 1.72, y: -0.12, s: 0.76 }, { id: 'jellippi', x: 1.5, y: 0.04, s: 0.32 }, { id: 'tiger', x: 2.38, y: -0.02, s: 0.62 },
  ],
  FOLK: [{ id: 'farmer', x: 0.27, y: 0.2 }, { id: 'granny', x: 0.115, y: 0.27 }, { id: 'smith', x: 0.79, y: 0.22 }],
  init() {
    if (/[?&]server=|[?&]main=/.test(location.search)) return; // 서버는 그리지 않는다
    this.title = $('#title');
    this.canvas = $('#title-scene');
    this.ctx = this.canvas.getContext('2d');
    this.img = {};
    this.heroT = -1; this.jumpT = 0; this.bits = [];
    this.pals = this.PALS.map((p, i) => ({ ...p, m: { phase: i * 1.7, animMv: 0, animT: 0, hitT: 0, def: { calm: true } }, next: 1 + Math.random() * 5, go: 0 }));
    const load = (k, src) => new Promise(done => { const i = new Image(); i.onload = () => { this.img[k] = i; done(); }; i.onerror = done; i.src = src; });
    const art = Promise.all([...this.TILES.map(n => load(n, `sprites/tiles/${n}.png?v=${ART_V}`)), ...this.FOLK.map(f => load(f.id, `sprites/npc/${f.id}.png?v=${ART_V}`))]);
    Hero.get('boy'); Hero.get('girl');
    this.resize();
    addEventListener('resize', () => this.resize());
    this.last = performance.now();
    const font = document.fonts && document.fonts.load ? document.fonts.load('40px "Luckiest Guy"', 'BABYCRAFT').catch(() => {}) : null;
    // 배경 그림과 로고 글꼴이 오면 한꺼번에 보여 준다 (늦으면 2.5초 뒤에 있는 것만)
    Promise.race([Promise.all([art, font]), delay(2500)]).then(() => { this.paint(); this.title.classList.add('ready'); });
    art.then(() => { this.paint(); Hero.get('jiyul'); Hero.get('princess'); }); // 다른 사람 캐릭터도 미리 받는다
    const loop = now => {
      requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      if (this.title.classList.contains('hidden') || document.hidden) return;
      this.update(dt);
      this.draw(now / 1000);
    };
    requestAnimationFrame(loop);
  },

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = this.title.clientWidth || innerWidth; this.H = this.title.clientHeight || innerHeight;
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
    this.hz = this.H * 0.47; // 땅이 시작되는 높이
    this.paint();
    this.layout();
  },

  // 로고와 이름 칸 사이에 캐릭터가 선다
  layout() {
    if (this.title.classList.contains('going') && this.size) return; // 들어가는 중에는 그 자리 그대로
    const card = $('.title-card').getBoundingClientRect(), logo = $('.logo').getBoundingClientRect();
    const low = card.height ? card.top : this.H * 0.85;
    this.foot = low - Math.max(12, this.H * 0.035);
    this.size = Math.max(70, Math.min((this.foot - logo.bottom) * 0.92, this.H * 0.36, this.W * 0.24)); // 내 캐릭터 키
  },

  // 고른 것이 바뀌었다: 뿅 하고 다시 나온다
  hop() { this.heroT = 0; this.jumpT = 0; this.sparkle(); },
  sparkle() {
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; this.bits.push({ x: this.W / 2, y: this.foot - this.size * 0.5, vx: Math.cos(a) * this.size * 1.1, vy: Math.sin(a) * this.size, t: 0, life: 0.8, star: true, r: 4 + Math.random() * 5, c: ['#fff59d', '#ffd54f', '#ffffff'][i % 3] }); }
  },

  update(dt) {
    this.layT = (this.layT || 0) - dt;
    if (this.layT <= 0) { this.layT = 0.4; this.layout(); }
    if (this.heroT >= 0) this.heroT += dt;
    this.jumpT += dt;
    for (const p of this.pals) {
      p.next -= dt;
      if (p.next <= 0) { p.go = 0.9; p.next = 3 + Math.random() * 6; }
      p.go = Math.max(0, p.go - dt);
      p.m.animMv += ((p.go > 0 ? 1 : 0) - p.m.animMv) * Math.min(1, dt * 10);
      p.m.animT += dt;
    }
    // 꽃잎이 바람에 날린다
    if (this.bits.length < 26 && Math.random() < dt * 5) this.bits.push({ x: -10 + Math.random() * this.W, y: -10, vx: 14 + Math.random() * 22, vy: 22 + Math.random() * 22, t: Math.random() * 3, life: 26, r: 3 + Math.random() * 3.5, c: ['#ffc1d6', '#ffe0ec', '#fff3c4'][Math.floor(Math.random() * 3)] });
    for (const b of this.bits) { b.t += dt; b.x += (b.vx + (b.star ? 0 : Math.sin(b.t * 1.7) * 18)) * dt; b.y += b.vy * dt; if (b.star) b.vy += 260 * dt; }
    this.bits = this.bits.filter(b => b.t < b.life && b.y < this.H + 20 && b.x < this.W + 20);
  },

  // ---------- 멈춰 있는 배경 ----------
  paint() {
    const { W, H, dpr, hz } = this, u = Math.min(H, W * 0.62);
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingQuality = 'high';
    const grad = (y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((v, i) => g.addColorStop(i / (cs.length - 1), v)); return g; };
    // 산과 언덕: 멀수록 옅게
    const ridge = (y, amp, n, seed, fill) => {
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) { const t = x / W * n * Math.PI * 2 + seed; c.lineTo(x, y - amp * (0.5 + 0.32 * Math.sin(t) + 0.18 * Math.sin(t * 2.3 + seed))); }
      c.lineTo(W + 8, H); c.closePath(); c.fillStyle = fill; c.fill();
    };
    ridge(hz - u * 0.02, u * 0.2, 1.6, 0.6, grad(hz - u * 0.22, hz, '#9ccbe9', '#d3ecf0'));
    ridge(hz + u * 0.01, u * 0.13, 1.2, 2.6, grad(hz - u * 0.13, hz + u * 0.04, '#86cba0', '#bfe6a8'));
    ridge(hz + u * 0.03, u * 0.08, 1.7, 4.4, grad(hz - u * 0.06, hz + u * 0.08, '#8ad06c', '#a4dc72'));
    // 들판
    c.fillStyle = grad(hz, H, '#a6df70', '#7cca50', '#55ab3a');
    c.beginPath(); c.moveTo(0, hz + u * 0.03); c.quadraticCurveTo(W / 2, hz - u * 0.03, W, hz + u * 0.03); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    const G = H - hz, at = f => hz + G * f; // 땅 위 깊이 (0 멀리 ~ 1 맨 앞)
    for (let i = 0; i < 16; i++) { // 얼룩덜룩한 잔디
      const f = 0.12 + hash(i, 1, 5) * 0.85;
      c.fillStyle = i % 2 ? 'rgba(200,240,120,.20)' : 'rgba(40,120,40,.10)';
      c.beginPath(); c.ellipse(hash(i, 2, 5) * W, at(f), u * (0.08 + f * 0.16), u * (0.015 + f * 0.035), 0, 0, 7); c.fill();
    }
    // 길: 집에서 굽이굽이 앞으로
    const road = (grow, col) => {
      c.beginPath(); c.moveTo(W * 0.215 - grow * 0.4, at(0.12)); c.bezierCurveTo(W * 0.24, at(0.32), W * 0.52, at(0.2), W * 0.33 - grow, at(1.05));
      c.lineTo(W * 0.67 + grow, at(1.05)); c.bezierCurveTo(W * 0.62, at(0.22), W * 0.3, at(0.3), W * 0.235 + grow * 0.4, at(0.12)); c.closePath(); c.fillStyle = col; c.fill();
    };
    road(u * 0.018, 'rgba(94,140,50,.55)'); road(0, grad(at(0.1), H, '#f0d9a4', '#dfb97c'));
    for (let i = 0; i < 26; i++) { const f = 0.35 + hash(i, 3, 9) * 0.65; c.fillStyle = 'rgba(150,105,60,.22)'; c.beginPath(); c.ellipse(W * (0.5 + (hash(i, 4, 9) - 0.5) * 0.26 * f), at(f), u * 0.012 * f + 1, u * 0.006 * f + 1, 0, 0, 7); c.fill(); }
    // 풀
    c.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const f = 0.08 + hash(i, 6, 3) * 0.92, x = hash(i, 7, 3) * W, y = at(f), s = u * (0.008 + f * 0.02);
      if (f > 0.25 && Math.abs(x / W - 0.5) < 0.19) continue;
      c.strokeStyle = i % 3 ? 'rgba(52,130,44,.45)' : 'rgba(215,248,140,.6)'; c.lineWidth = Math.max(1, s * 0.16);
      for (const d of [-0.4, 0, 0.45]) { c.beginPath(); c.moveTo(x + d * s * 0.4, y); c.quadraticCurveTo(x + d * s * 0.6, y - s * 0.6, x + d * s * 1.3, y - s); c.stroke(); }
    }
    // 놓인 것들: 뒤에서 앞으로. [그림, x, 깊이, 키]
    const put = (n, x, f, h) => {
      const i = this.img[n]; if (!i) return;
      const hh = u * h, w = hh * i.naturalWidth / i.naturalHeight, y = at(f);
      c.fillStyle = 'rgba(30,70,25,.24)'; c.beginPath(); c.ellipse(W * x, y - hh * 0.02, w * 0.46, hh * 0.07, 0, 0, 7); c.fill();
      c.drawImage(i, W * x - w / 2, y - hh, w, hh);
    };
    for (let i = 0; i < 13; i++) { const x = 0.02 + i / 12 * 0.96; if (Math.abs(x - 0.22) > 0.09) put('tree' + i % 3, x, 0.03 + hash(i, 8, 2) * 0.05, 0.095 + hash(i, 9, 2) * 0.045); }
    put('house', 0.225, 0.15, 0.31); put('gold_tree', 0.69, 0.14, 0.2); put('tree2', 0.09, 0.17, 0.26); put('tent', 0.86, 0.2, 0.25); put('tree1', 0.955, 0.16, 0.25);
    for (const p of this.FOLK) put(p.id, p.x, p.y, 0.125);
    put('rock1', 0.725, 0.33, 0.05); put('torch', 0.77, 0.36, 0.12); put('sapling', 0.06, 0.46, 0.08); put('chest', 0.885, 0.68, 0.11);
    for (const [n, x, f, h] of [['flower_pink', 0.3, 0.3, 0.05], ['flower_yellow', 0.035, 0.36, 0.055], ['flower_red', 0.7, 0.45, 0.06], ['flower_pink', 0.98, 0.44, 0.06], ['flower_yellow', 0.8, 0.52, 0.065]]) put(n, x, f, h);
    // 맨 앞: 큰 나무와 꽃이 화면을 감싼다
    put('tree2', -0.035, 0.8, 0.52); put('tree0', 1.035, 0.84, 0.56);
    for (const [n, x, f, h] of [['flower_red', 0.075, 0.86, 0.12], ['flower_yellow', 0.125, 0.95, 0.13], ['flower_pink', 0.035, 1, 0.15], ['rock0', 0.19, 1, 0.08], ['flower_pink', 0.915, 0.9, 0.12], ['flower_yellow', 0.965, 1, 0.15], ['flower_red', 0.87, 1, 0.13], ['rock1', 0.815, 1.01, 0.08]]) put(n, x, f, h);
    this.bg = cv;
  },

  // ---------- 매번 그리기 ----------
  draw(time) {
    const c = this.ctx, { W, H, dpr, hz } = this, u = Math.min(H, W * 0.62);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingQuality = 'high';
    const sky = c.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#2f9be8'); sky.addColorStop(0.55, '#86d0f8'); sky.addColorStop(1, '#fff0cf');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // 로고 뒤에서 퍼지는 햇살
    const lx = W / 2, ly = H * 0.17, R = Math.hypot(W, H) * 0.62;
    const ray = c.createRadialGradient(lx, ly, 0, lx, ly, R);
    ray.addColorStop(0, 'rgba(255,250,205,.55)'); ray.addColorStop(1, 'rgba(255,250,205,0)');
    c.fillStyle = ray;
    c.beginPath();
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + time * 0.045; c.moveTo(lx, ly); c.lineTo(lx + Math.cos(a) * R, ly + Math.sin(a) * R); c.lineTo(lx + Math.cos(a + 0.2) * R, ly + Math.sin(a + 0.2) * R); c.closePath(); }
    c.fill();
    const glow = c.createRadialGradient(lx, ly, 0, lx, ly, u * 0.62);
    glow.addColorStop(0, 'rgba(255,255,235,.85)'); glow.addColorStop(1, 'rgba(255,255,235,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, hz);
    // 뭉게구름
    for (const [f, y, s, v] of [[0.06, 0.13, 1.15, 5], [0.34, 0.33, 0.6, 3], [0.66, 0.3, 0.7, 3.6], [0.9, 0.12, 1.25, 6], [1.2, 0.24, 0.8, 4]]) {
      const cw = u * 0.3 * s, x = (f * W + time * v) % (W + cw * 2) - cw * 0.9, cy = H * y;
      const g = c.createLinearGradient(0, cy - cw * 0.34, 0, cy + cw * 0.12);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d9effc');
      c.fillStyle = g; c.beginPath();
      for (const [px, py, r] of [[-0.36, 0, 0.13], [-0.17, -0.08, 0.19], [0.06, -0.13, 0.22], [0.27, -0.04, 0.16], [0.42, 0.02, 0.1]]) { c.moveTo(x + px * cw + r * cw, cy + py * cw); c.arc(x + px * cw, cy + py * cw, r * cw, 0, 7); }
      c.roundRect ? c.roundRect(x - cw * 0.48, cy - cw * 0.02, cw * 0.98, cw * 0.13, cw * 0.065) : c.rect(x - cw * 0.44, cy, cw * 0.9, cw * 0.1);
      c.fill();
    }
    if (this.bg) c.drawImage(this.bg, 0, 0, W, H);

    // 캐릭터 · 동물: 뒤에 있는 것부터
    const { foot, size } = this, cx = W / 2, look = Multi.myLook(), S = [];
    const step = Math.min(size, W * 0.158); // 넓지 않은 화면에서는 촘촘히
    const shadow = (x, y, w) => { c.fillStyle = 'rgba(60,45,20,.26)'; c.beginPath(); c.ellipse(x, y, w, w * 0.24, 0, 0, 7); c.fill(); };
    for (const p of this.pals) {
      const x = cx + p.x * step, y = foot + p.y * size, spec = CRITTERS[p.id], px = size * p.s;
      if (x < px * 0.5 || x > W - px * 0.5 || !Critter.sheetImg(spec)) continue;
      S.push([y, () => {
        shadow(x, y, px * 0.4);
        c.save(); c.translate(x, y); if (p.x < 0) c.scale(-1, 1); // 모두 가운데를 본다
        Critter.draw(c, p.id, px * 24 / (spec.sh || 30), p.m, time); c.restore();
      }]);
    }
    const person = (id, x, k, lk, jump, happy) => {
      if (!Hero.get(id)) return false;
      const h = HERO_SETS[id].h;
      S.push([foot, () => {
        shadow(x, foot, size * 0.24 * (1 - jump * 0.3));
        c.save(); c.translate(x, foot - jump * size * 0.2); c.scale(size / h * k, size / h * (2 - k) * k);
        Hero.draw(c, 0, 0, 'down', { moving: false, walkT: 0, happyT: happy ? 1 : 0 }, lk, [], null, false, id);
        c.restore();
      }]);
      return true;
    };
    const jp = this.jumpT % 5, jump = jp > 3.9 && jp < 4.45 ? Math.sin((jp - 3.9) / 0.55 * Math.PI) : 0;
    if (Game.gender) {
      const t = Math.max(0, this.heroT), pop = t >= 0.45 ? 1 : Math.max(0.05, 1 + 2.2 * (t / 0.45 - 1) ** 3 + 1.2 * (t / 0.45 - 1) ** 2);
      if (person(look.hero, cx, pop, look, jump, t < 1.6 || jump > 0) && this.heroT < 0) this.hop();
    } else { // 아직 안 골랐으면 둘이 함께
      person('boy', cx - size * 0.36, 1, lookWith(7, 'boy'), jump, jump > 0);
      person('girl', cx + size * 0.36, 1, lookWith(5, 'girl'), 0, false);
    }
    S.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());

    for (const b of this.bits) {
      c.globalAlpha = Math.max(0, Math.min(1, b.star ? 1 - b.t / b.life : 0.9));
      c.fillStyle = b.c;
      c.save(); c.translate(b.x, b.y); c.rotate(b.t * (b.star ? 5 : 1.6)); c.beginPath();
      if (b.star) for (let i = 0; i < 10; i++) { const r = i % 2 ? b.r * 0.45 : b.r, a = i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      else c.ellipse(0, 0, b.r, b.r * 0.55, 0, 0, 7);
      c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  },
};

const EmojiSticker = {
  cache: new Map(),
  get(emoji, size, scale, white = false) {
    if (!PixelSprite.ready) return null;
    const px = Math.min(320, Math.max(16, Math.round(size * 1.24 * scale)));
    const key = `${emoji}|${px}|${white ? 1 : 0}`;
    if (!this.cache.has(key)) {
      if (this.cache.size > 300) this.cache.clear();
      this.cache.set(key, this.make(emoji, px, white));
    }
    return this.cache.get(key);
  },
  make(emoji, px, white) {
    const pad = Math.max(2, Math.round(px * 0.05)), body = px / 1.24;
    const src = document.createElement('canvas');
    src.width = src.height = px;
    const g = src.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${Math.round(body)}px ${FONT_EMOJI}`;
    g.fillStyle = '#000';
    g.fillText(emoji, px / 2, px / 2 + body * 0.06);
    // 테두리: 모양만 진한 색으로 칠해 여러 방향으로 찍는다
    const sil = document.createElement('canvas');
    sil.width = sil.height = px;
    const sg = sil.getContext('2d');
    sg.drawImage(src, 0, 0);
    sg.globalCompositeOperation = 'source-in';
    sg.fillStyle = white ? '#ffffff' : 'rgba(45,28,18,.9)';
    sg.fillRect(0, 0, px, px);
    const out = document.createElement('canvas');
    out.width = out.height = px;
    const o = out.getContext('2d');
    const t = Math.max(1, Math.round(px * 0.028));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      o.drawImage(sil, Math.cos(a) * t, Math.sin(a) * t);
    }
    o.drawImage(white ? sil : src, 0, 0);
    if (white) { o.globalAlpha = 0.45; o.drawImage(src, 0, 0); }
    void pad;
    return out;
  },
};

const PixelSprite = {
  cache: new Map(),
  ready: false,

  init() {
    try {
      Promise.all([document.fonts.ready, document.fonts.load(`20px "BC Emoji"`, EMOJI_FALLBACK).catch(() => {})])
        .then(() => { this.ready = true; this.cache.clear(); EmojiSticker.cache.clear(); });
      // 이모지 글꼴 조각이 늦게 오면 다시 만든다
      document.fonts.addEventListener('loadingdone', () => { this.cache.clear(); EmojiSticker.cache.clear(); });
    } catch { this.ready = true; }
  },

  get(emoji, n) {
    if (!this.ready) return null;
    const key = `${emoji}|${n}`;
    if (!this.cache.has(key)) this.cache.set(key, this.make(emoji, n));
    return this.cache.get(key);
  },

  make(emoji, n) {
    const K = 4, S = n * K; // 크게 그린 다음 K x K 칸씩 평균
    const src = document.createElement('canvas');
    src.width = src.height = S;
    const g = src.getContext('2d', { willReadFrequently: true });
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${S * 0.86}px ${FONT_EMOJI}`;
    g.fillText(emoji, S / 2, S / 2 + S * 0.04);
    const data = g.getImageData(0, 0, S, S).data;
    const M = n + 2, px = new Array(M * M).fill(null); // 둘레 1칸은 테두리 자리
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let r = 0, gg = 0, b = 0, a = 0;
        for (let dy = 0; dy < K; dy++) for (let dx = 0; dx < K; dx++) {
          const i = ((y * K + dy) * S + x * K + dx) * 4, al = data[i + 3];
          r += data[i] * al; gg += data[i + 1] * al; b += data[i + 2] * al; a += al;
        }
        if (a / (K * K) < 110) continue; // 반쯤 비면 빈칸 (가장자리가 또렷하게)
        const q = v => Math.min(255, Math.round(v / a / 28) * 28); // 색을 몇 단계로만
        px[(y + 1) * M + x + 1] = [q(r), q(gg), q(b)];
      }
    }
    const out = document.createElement('canvas');
    out.width = out.height = M;
    const o = out.getContext('2d');
    const img = o.createImageData(M, M);
    for (let y = 0; y < M; y++) {
      for (let x = 0; x < M; x++) {
        const i = y * M + x, c = px[i], j = i * 4;
        if (c) { img.data[j] = c[0]; img.data[j + 1] = c[1]; img.data[j + 2] = c[2]; img.data[j + 3] = 255; continue; }
        // 빈칸인데 옆에 그림이 있으면 테두리 (옆 색을 아주 어둡게)
        const nb = [px[i - 1], px[i + 1], px[i - M], px[i + M]].find(Boolean);
        if (!nb) continue;
        img.data[j] = nb[0] * 0.25; img.data[j + 1] = nb[1] * 0.25; img.data[j + 2] = nb[2] * 0.25; img.data[j + 3] = 255;
      }
    }
    o.putImageData(img, 0, 0);
    return { canvas: out, scale: M / n };
  },
};
PixelSprite.init();

// 🧱 3D 장난감 그림 칸 (sprites/tiles/이름.png 한 장 = 칸 그림 하나). 다 받으면 칸 조각을 새로 그린다 (그 전에는 예전 그림)
const TileArt = {
  NAMES: ['tree0', 'tree1', 'tree2', 'sapling', 'gold_tree', 'lock_tree', 'rock0', 'rock1', 'rock2',
    'flower_red', 'flower_yellow', 'flower_pink', 'brick', 'gate', 'torch', 'thorn', 'chest',
    'clover0', 'clover1', 'lucky0', 'lucky1', 'tent', 'forge', 'bridge', 'house', 'rockfill', 'clifftop', 'hedge', 'tower', 'snare', 'kitchen', 'smithy', 'blockshop', 'barn', 'farm_weed', 'ws_anvil', 'ws_chest', 'ws_furnace', 'cinema', 'cine_seat', 'crop_carrot', 'crop_apple', 'plant_carrot', 'plant_apple', 'grow_carrot1', 'grow_carrot2', 'grow_carrot3', 'grow_apple1', 'grow_apple2', 'grow_apple3'],
  img: {},
  started: false,
  start() {
    if (this.started) return;
    this.started = true;
    for (const n of Object.keys(ITEM_PICS)) itemPic(n); // 아이템 그림도 미리
    let left = this.NAMES.length;
    const done = () => { if (--left === 0 && World.hdChunks) World.hdChunks.clear(); };
    for (const n of this.NAMES) {
      const i = new Image();
      i.onload = () => { this.img[n] = i; done(); };
      i.onerror = done;
      i.src = `sprites/tiles/${n}.png?v=${ART_V}`;
    }
  },
  // 칸 하나를 꽉 채워 그린다 (벽돌/울타리/문/다리: 옆 칸과 이어진다)
  fill(g, X, Y, n) {
    this.start();
    const im = this.img[n];
    if (!im) return false;
    g.drawImage(im, X, Y, T, T);
    return true;
  },
  // 칸(32) 안에 가운데 맞춰 그린다: 폭 w, 높이 h 안에 들게, 바닥은 칸 위에서 bottom px
  draw(g, X, Y, n, w = 30, h = 31, bottom = 31) {
    this.start();
    const im = this.img[n];
    if (!im) return false;
    const k = Math.min(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k;
    g.drawImage(im, X + 16 - dw / 2, Y + bottom - dh, dw, dh);
    return true;
  },
};

const World = {
  recent: [], // 최근에 바뀐 칸 { i, from, to, at, mine } (🤝 놀아주기가 본다)
  mine: new Map(), // 내가 바꾸려고 한 칸 → 시각
  w: 0,
  h: 0,
  tiles: null,
  reachable: null,
  house: { x: 0, y: 0 },
  door: { x: 0, y: 0 },
  spawn: { x: 0, y: 0 },
  base: null, // 만들었을 때의 맵 (바뀐 칸만 방에 기록하므로 원래 값이 필요하다)
  chunks: new Map(), // 그림 조각: 'cx,cy' → 캔버스 (맵이 커서 보이는 조각만 그린다)
  hdChunks: new Map(), // 새 그림체 조각 (HD_CHUNK 칸, 배율 hdR)
  hdR: 0,
  mini: null, // 작은 지도 그림 (한 칸 = 1px)
  regions: null, // 칸마다 구역 번호 (REGION)
  regionCenters: [], // 구역마다 가운데 칸 (동물이 구역 밖으로 나가면 이쪽으로 돌아온다)
  torches: [], // 🔥 횃불 위치 (px, 칸 가운데)

  generate(seed) {
    rng = seededRandom(seed);
    try { this.build(); } finally { rng = Math.random; }
  },

  // 탄(스테이지)마다 STAGE_W 칸씩 오른쪽으로 이어 붙인다. 1탄은 예전 맵 그대로 (같은 시드면 같은 맵, 저장해 둔 바뀐 칸도 그대로).
  // 탄 사이 테두리 나무 한 줄 가운데 하나가 🔒 잠긴 나무: 그 탄의 보스를 잡으면 ✨ 황금 나무가 되어 캘 수 있다
  // 3탄은 2탄 아래에 붙인다 (맵이 아래로 길어져도 칸 번호 = y * W + x 라서 1탄/2탄의 바뀐 칸은 그대로)
  build() {
    const SW = CONFIG.STAGE_W, SH = CONFIG.STAGE_H;
    this.h = CONFIG.MAP_H;
    const W = this.w = CONFIG.MAP_W; // 칸 번호 = y * W + x (모든 탄을 합친 넓이)
    const t = this.tiles = new Uint8Array(W * this.h);
    // 위 줄: 맵 사이 빈 곳은 나무로 채운다 (아무도 못 가는 곳)
    t.fill(TILE.TREE, 0, W * SH);
    this.regions = new Uint8Array(W * this.h);
    this.regionCenters = [];
    this.computeMapIdx();
    this.stageGates = [null, { x: 180, y: SH - 1 }]; // [1]: 🧭 절벽 미로 입구 (위 테두리. 🏘️ 마을 동문과 이어진 🚪)
    this.buildVillage(t, W);
    this.buildHunts(t, W);
    this.buildStage3(t, W, SH, SW);
    this.buildMazes456(t, W, SH, SW);
    this.crackWalls(t, W);
    this.linkPortals(t, W);
    this.buildStations(t, W);
    this.buildIsle(t, W); // 난수 순서가 바뀌지 않게 맨 끝에
    this.buildCine(t, W);
    this.base = t.slice();
    this.edited();
  },

  // 🗺️ 칸마다 몇 번 맵인지 (255 = 아무 맵도 아닌 곳)
  computeMapIdx() {
    const W = this.w, SH = CONFIG.STAGE_H, SW = CONFIG.STAGE_W, MY = CONFIG.MAZE_Y;
    const m = this.mapIdx = new Uint8Array(W * this.h).fill(255);
    MAP_RECTS.forEach((R, id) => { for (let y = R.y; y < R.y + R.h; y++) m.fill(id, y * W + R.x, y * W + R.x + R.w); });
    for (let y = SH; y < CONFIG.ISLE_Y; y++) for (let x = 0; x < W; x++) m[y * W + x] = y >= MY ? (x >= SW ? MAP.SEA : MAP.CANYON) : (x >= SW ? MAP.MAZE : MAP.JUNGLE);
  },

  // 🏘️ 마을 (48x36): 가운데 내 집 + 광장, 십자 길이 네 문으로. 동문 → 🧭 미로, 남문 → 🌼 사냥터, 북문은 🏝️ 섬마을, 서문 → 🎬 영화관.
  // 건물 터는 TOWN 의 at (집 기준 자리), 🏹 망루 3개가 문을 지킨다
  buildVillage(t, W) {
    const R = MAP_RECTS[MAP.VILLAGE], X = R.x, Y = R.y, X1 = X + R.w, Y1 = Y + R.h;
    const set = (x, y, v) => { if (x > X && y > Y && x < X1 - 1 && y < Y1 - 1) t[y * W + x] = v; };
    for (let y = Y; y < Y1; y++) for (let x = X; x < X1; x++) {
      const i = y * W + x;
      this.regions[i] = REGION.VILLAGE;
      t[i] = x === X || y === Y || x === X1 - 1 || y === Y1 - 1 ? TILE.TREE : TILE.GRASS;
    }
    const blob = (type, cx, cy, rx, ry) => {
      for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rng() * 0.3) set(x, y, type);
      }
    };
    // 구석 꾸미기: 왼쪽 위/오른쪽 위 작은 숲, 오른쪽 위 연못, 꽃
    blob(TILE.TREE, X + 4, Y + 4, 2.6, 1.8); blob(TILE.TREE, X + 4, Y + 30, 2.2, 1.6); blob(TILE.TREE, X + 43, Y + 31, 2.4, 1.6);
    blob(TILE.SAND, X + 40, Y + 6, 4.2, 3); blob(TILE.WATER, X + 40, Y + 6, 3, 1.9);
    for (let y = Y + 1; y < Y1 - 1; y++) for (let x = X + 1; x < X1 - 1; x++) if (t[y * W + x] === TILE.GRASS && rng() < 0.05) t[y * W + x] = TILE.FLOWER;
    // 집 (3x3) + 둘레 비우기
    const cx = X + 24, hx = cx - 1, hy = Y + 13, ey = Y + 18;
    for (let y = hy - 2; y <= hy + 4; y++) for (let x = hx - 3; x <= hx + 5; x++) set(x, y, TILE.GRASS);
    for (let y = hy; y < hy + 3; y++) for (let x = hx; x < hx + 3; x++) set(x, y, TILE.HOUSE);
    // 길: 북문 ~ 집 위, 집 문 ~ 남문 (세로), 서문 ~ 동문 (가로)
    for (let y = Y + 1; y < hy; y++) set(cx, y, TILE.PATH);
    for (let y = hy + 3; y < Y1 - 1; y++) set(cx, y, TILE.PATH);
    for (let x = X + 1; x < X1 - 1; x++) set(x, ey, TILE.PATH);
    for (let y = ey - 1; y <= ey + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) set(x, y, TILE.PATH); // 광장
    set(cx, hy + 2, TILE.DOOR);
    this.house = { x: hx, y: hy };
    this.door = { x: cx, y: hy + 2 };
    this.spawn = { x: cx * T + T / 2, y: (hy + 4) * T + T / 2 };
    this.regionCenters[REGION.VILLAGE] = { x: cx, y: hy - 3 };
    // 🏹 망루: 동문, 남문 양옆
    for (const [x, y] of [[X1 - 4, ey - 2], [cx - 3, Y1 - 4], [cx + 3, Y1 - 4]]) set(x, y, TILE.TOWER);
    // 🚧 북문 (등대를 지으면 섬마을로) / 서문 (🎬 영화관)
    for (let d = -1; d <= 1; d++) { t[Y * W + cx + d] = TILE.GATE; t[(ey + d) * W + X] = TILE.GATE; }
    this.closedGates = [{ x: cx, y: Y, side: 'N' }, { x: X, y: ey, side: 'W' }];
    this.villageGates = { S: { x: cx, y: Y1 - 1, side: 'S' }, E: { x: X1 - 1, y: ey, side: 'E' } };
  },

  // 🌼🌲🏞️🍄 사냥터 4개 (남쪽으로 이어진다: 마을 → 초원 → 숲 → 호수 → 늪). 예전 1탄 네 구역을 맵 하나씩으로
  buildHunts(t, W) {
    this.buildWild(t, W, MAP.MEADOW, {
      regionAt: (x, X0) => x < X0 + 40 ? REGION.MEADOW : REGION.CLOVER, regions: [REGION.MEADOW, REGION.CLOVER],
      ponds: [[REGION.MEADOW, 2, 2, 4], [REGION.CLOVER, 2, 2.5, 4]], trees: [[REGION.MEADOW, 10], [REGION.CLOVER, 12]], rocks: [[REGION.MEADOW, 6], [REGION.CLOVER, 5]],
      flowers: { [REGION.MEADOW]: 0.16, [REGION.CLOVER]: 0.05 }, clover: 30, gates: [['N', 40], ['S', 40]],
    });
    this.buildWild(t, W, MAP.FOREST, {
      regions: [REGION.FOREST], ponds: [[REGION.FOREST, 2, 2, 3.5]], trees: [[REGION.FOREST, 95]], rocks: [[REGION.FOREST, 20]],
      flowers: { [REGION.FOREST]: 0.03 }, gates: [['N', 120], ['S', 120]],
    });
    this.buildWild(t, W, MAP.LAKE, {
      regions: [REGION.LAKE], lakes: 20, trees: [[REGION.LAKE, 20]], rocks: [[REGION.LAKE, 14]],
      flowers: { [REGION.LAKE]: 0.05 }, gates: [['N', 200], ['S', 200]],
    });
    this.buildWild(t, W, MAP.SWAMP, {
      regions: [REGION.SWAMP], ponds: [[REGION.SWAMP, 22, 1, 2.5]], trees: [[REGION.SWAMP, 45]], rocks: [[REGION.SWAMP, 40]],
      flowers: { [REGION.SWAMP]: 0.015 }, gates: [['N', 24]],
    });
  },

  // 사냥터 하나: 풀밭에 호수/연못, 나무, 바위, 꽃 (🌼 초원은 오른쪽 반이 🍀 클로버밭). 문에서 가운데까지 흙길
  buildWild(t, W, id, o) {
    const R = MAP_RECTS[id], X0 = R.x, Y0 = R.y, X1 = R.x + R.w, Y1 = R.y + R.h, reg = this.regions;
    const inside = (x, y) => x > X0 && y > Y0 && x < X1 - 1 && y < Y1 - 1;
    const set = (x, y, v) => { if (inside(x, y)) t[y * W + x] = v; };
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      const i = y * W + x;
      reg[i] = o.regionAt ? o.regionAt(x, X0) : o.regions[0];
      t[i] = inside(x, y) ? TILE.GRASS : TILE.TREE;
    }
    // 구역 가운데
    for (const r of o.regions) {
      let sx = 0, sy = 0, n = 0;
      for (let y = Y0 + 1; y < Y1 - 1; y++) for (let x = X0 + 1; x < X1 - 1; x++) if (reg[y * W + x] === r) { sx += x; sy += y; n++; }
      this.regionCenters[r] = { x: Math.round(sx / n), y: Math.round(sy / n) };
    }
    const blob = (type, cx, cy, rx, ry) => {
      for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 + rng() * 0.3) set(x, y, type);
      }
    };
    const pointIn = r => {
      for (let i = 0; i < 200; i++) {
        const x = randInt(X0 + 3, X1 - 4), y = randInt(Y0 + 3, Y1 - 4);
        if (r == null || reg[y * W + x] === r) return { x, y };
      }
      return this.regionCenters[r];
    };
    const exits = o.gates.map(([side, x]) => ({ x, y: side === 'N' ? Y0 + 1 : Y1 - 2 }));
    const nearGate = (x, y, d) => exits.some(e => Math.abs(e.x - x) < d && Math.abs(e.y - y) < d);
    // 🏞️ 큰 호수 (서로 겹치지 않게, 문 앞은 비운다)
    const lakes = [];
    for (let i = 0; i < 300 && lakes.length < (o.lakes || 0); i++) {
      const { x, y } = pointIn(null), rx = randFloat(3.5, 8), ry = randFloat(3, 6.5);
      if (nearGate(x, y, 10)) continue;
      if (lakes.some(l => Math.abs(l.x - x) < l.rx + rx + 3.5 && Math.abs(l.y - y) < l.ry + ry + 3.5)) continue;
      lakes.push({ x, y, rx, ry });
      blob(TILE.SAND, x, y, rx + 1.2, ry + 1.2);
      blob(TILE.WATER, x, y, rx, ry);
    }
    for (const [r, n, a, b] of o.ponds || []) for (let i = 0; i < n; i++) {
      const { x, y } = pointIn(r), rx = randFloat(a, b), ry = randFloat(a * 0.8, b * 0.8);
      if (nearGate(x, y, 6)) continue;
      blob(TILE.SAND, x, y, rx + 1.2, ry + 1.2);
      blob(TILE.WATER, x, y, rx, ry);
    }
    for (const [r, n] of o.trees || []) for (let i = 0; i < n; i++) { const p = pointIn(r); blob(TILE.TREE, p.x, p.y, randFloat(0.8, 3.2), randFloat(0.8, 3.2)); }
    for (const [r, n] of o.rocks || []) for (let i = 0; i < n; i++) { const p = pointIn(r); blob(TILE.ROCK, p.x, p.y, randFloat(0.5, 1.6), randFloat(0.5, 1.6)); }
    // 🍀 클로버밭 (클로버 구역의 풀밭에만)
    for (let i = 0; i < (o.clover || 0); i++) {
      const p = pointIn(REGION.CLOVER), rx = randFloat(1.5, 4.5), ry = randFloat(1.2, 3.5);
      for (let y = Math.floor(p.y - ry - 1); y <= p.y + ry + 1; y++) for (let x = Math.floor(p.x - rx - 1); x <= p.x + rx + 1; x++) {
        if (!inside(x, y) || reg[y * W + x] !== REGION.CLOVER || t[y * W + x] !== TILE.GRASS) continue;
        if (((x - p.x) / rx) ** 2 + ((y - p.y) / ry) ** 2 <= 1 + rng() * 0.3) t[y * W + x] = TILE.CLOVER;
      }
    }
    for (let y = Y0 + 1; y < Y1 - 1; y++) for (let x = X0 + 1; x < X1 - 1; x++) {
      const i = y * W + x;
      if (t[i] === TILE.GRASS && rng() < (o.flowers[reg[i]] || 0)) t[i] = TILE.FLOWER;
    }
    // 길: 문마다 맵 가운데까지 구불구불 (3칸 비우고 가운데 흙길, 물은 다리). 구역 가운데까지도
    const cx = X0 + (R.w >> 1), cy = Y0 + (R.h >> 1);
    const clear = (x, y, mid) => {
      if (!inside(x, y)) return;
      const i = y * W + x;
      if (t[i] === TILE.WATER) t[i] = TILE.BRIDGE;
      else if (mid) t[i] = TILE.PATH;
      else if (t[i] === TILE.TREE || t[i] === TILE.ROCK) t[i] = TILE.GRASS;
    };
    const trail = (a, b) => {
      const wob = randFloat(0, Math.PI * 2), len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      for (let k = 0; k <= 1; k += 0.4 / len) {
        const side = Math.sin(k * Math.PI) * 3, x = Math.round(a.x + (b.x - a.x) * k + Math.sin(k * 7 + wob) * side), y = Math.round(a.y + (b.y - a.y) * k + Math.cos(k * 6 + wob) * side);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) clear(x + dx, y + dy, false);
        clear(x, y, true);
      }
    };
    for (const e of exits) trail(e, { x: cx, y: cy });
    for (const r of o.regions) trail({ x: cx, y: cy }, this.regionCenters[r]);
    // 🍀 네잎클로버
    if (o.clover) {
      this.cloverTiles = [];
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (t[y * W + x] === TILE.CLOVER) this.cloverTiles.push(y * W + x);
      for (let k = 0; k < CONFIG.LUCKY_COUNT && this.cloverTiles.length; k++) t[this.cloverTiles[Math.floor(rng() * this.cloverTiles.length)]] = TILE.LUCKY;
    }
  },

  // 🚪 맵 사이 문: 테두리 3칸 (N/S 는 가로, E/W 는 세로). 밟으면 짝 문 바로 안쪽으로 간다
  linkPortals(t, W) {
    const SH = CONFIG.STAGE_H, V = this.villageGates;
    const pairs = [
      [V.S, { x: 40, y: 0, side: 'N' }], [{ x: 40, y: 63, side: 'S' }, { x: 120, y: 0, side: 'N' }],
      [{ x: 120, y: 63, side: 'S' }, { x: 200, y: 0, side: 'N' }], [{ x: 200, y: 63, side: 'S' }, { x: 24, y: 64, side: 'N' }],
      [V.E, { x: this.stageGates[1].x, y: SH - 1, side: 'N' }],
    ];
    const IN = { N: [0, 1], S: [0, -1], E: [-1, 0], W: [1, 0] };
    const exit = g => ({ x: g.x + IN[g.side][0], y: g.y + IN[g.side][1] });
    const cells = g => [-1, 0, 1].map(d => g.side === 'N' || g.side === 'S' ? [g.x + d, g.y] : [g.x, g.y + d]);
    this.portals = [];
    this.portalAt = new Map();
    for (const [a, b] of pairs) {
      for (const [g, o] of [[a, b], [b, a]]) {
        const me = exit(g), to = exit(o), p = { ...g, map: this.mapIdx[me.y * W + me.x], to, toMap: this.mapIdx[to.y * W + to.x] };
        this.portals.push(p);
        for (const [x, y] of cells(g)) { t[y * W + x] = TILE.PORTAL; this.portalAt.set(y * W + x, p); }
        // 문 안쪽 칸은 늘 비어 있게
        for (const [x, y] of cells({ ...exit(g), side: g.side })) if (BLOCKING.has(t[y * W + x])) t[y * W + x] = TILE.GRASS;
      }
    }
  },

  // 🏝️ 섬마을 (48x36, 맵 맨 아래 줄): 바다 → 얕은 물 → 모래밭 → 풀밭. 서쪽 ⛵ 선착장 (바다 미로 끝), 남쪽 길 (마을 북문).
  // 위쪽 맵 칸은 하나도 바꾸지 않는다 (바뀐 칸 번호 · 기본 맵이 그대로라 WORLD_GEN 을 올리지 않는다)
  buildIsle(t, W) {
    const R = MAP_RECTS[MAP.ISLE], X = R.x, Y = R.y, at = (x, y) => (Y + y) * W + X + x;
    for (let y = CONFIG.ISLE_Y; y < this.h; y++) for (let x = 0; x < W; x++) { t[y * W + x] = TILE.TREE; this.regions[y * W + x] = REGION.ISLE; }
    const cx = 24, cy = 17;
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      const a = Math.atan2(y - cy, x - cx), d = Math.hypot((x - cx) / 19, (y - cy) / 13) + Math.sin(a * 5) * 0.025 + Math.sin(a * 3 + 1) * 0.03;
      const edge = x === 0 || y === 0 || x === R.w - 1 || y === R.h - 1;
      t[at(x, y)] = edge || d > 1.08 ? TILE.SEA : d > 0.98 ? TILE.WATER : d > 0.78 ? TILE.SAND : TILE.GRASS;
    }
    // 야자나무 · 바위 · 꽃 (등대와 낚시집을 섬 안의 것만으로도 지을 수 있게 넉넉히)
    const put = (n, v, on) => {
      for (let k = 0, tries = 0; k < n && tries < 2000; tries++) {
        const x = randInt(3, R.w - 4), y = randInt(3, R.h - 4), i = at(x, y);
        if (!on.includes(t[i]) || Math.abs(x - cx) < 3 || Math.abs(y - cy) < 3) continue;
        if (v !== TILE.FLOWER && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => BLOCKING.has(t[at(x + dx, y + dy)]))) continue; // 길이 막히지 않게 띄엄띄엄
        t[i] = v; k++;
      }
    };
    put(26, TILE.TREE, [TILE.GRASS]); put(14, TILE.ROCK, [TILE.GRASS, TILE.SAND]); put(24, TILE.FLOWER, [TILE.GRASS]);
    // 길 (캐지도 막지도 못한다): 서쪽 선착장 ~ 가운데 ~ 남쪽
    for (let x = 4; x <= cx; x++) t[at(x, cy)] = TILE.PATH;
    for (let y = cy; y <= 32; y++) t[at(cx, y)] = TILE.PATH;
    for (let d = -1; d <= 1; d++) { t[at(cx + d, 32)] = TILE.PATH; t[at(cx + d, 31)] = TILE.PATH; }
    for (const b of ISLE_TOWN) {
      const [x, y] = b.at, n = townSize(b);
      for (let dy = -1; dy <= n; dy++) for (let dx = -1; dx <= n; dx++) t[at(x + dx, y + dy)] = dx >= 0 && dy >= 0 && dx < n && dy < n ? TILE.STATION : TILE.GRASS;
      this.town.push({ id: b.id, def: b, x: X + x, y: Y + y, isle: true });
    }
    // 🐠 한가운데 큰 어항 (5x2 칸, 길 바로 위). 나무 · 바위가 안 나는 자리라 다른 칸은 그대로
    this.tank = { id: 'tank', tank: true, x: X + cx - 2, y: Y + cy - 2, w: 5, h: 2 };
    for (let y = cy - 2; y < cy; y++) for (let x = cx - 2; x <= cx + 2; x++) t[at(x, y)] = TILE.STATION;
    // 🌊 수로: 어항 오른쪽 → 구불구불 → 동쪽 바다. 가운데 다리 하나 (난수를 안 쓴다. 아이가 놓은 것은 그대로 남는다)
    this.canal = [];
    for (const [x0, x1, y] of [[cx + 3, cx + 9, cy - 1], [cx + 9, cx + 15, cy], [cx + 15, cx + 23, cy + 1]]) for (let x = x0; x <= x1; x++) {
      this.canal.push({ x: X + x, y: Y + y });
      if (![TILE.SEA, TILE.WATER].includes(t[at(x, y)])) t[at(x, y)] = x === cx + 12 ? TILE.BRIDGE : TILE.WATER;
    }
    this.regionCenters[REGION.ISLE] = { x: X + cx, y: Y + cy - 5 };
    // ⛵ 바다 미로 보물 섬 (2x2 모래)에서 배를 대는 칸: 옆이 깊은 바다인 칸
    const g = this.mazes.find(m => m.stage === MAP.SEA).goal, free = [[g.x, g.y - 1], [g.x + 1, g.y - 1], [g.x + 1, g.y]];
    let dock = null;
    for (const [x, y] of free) for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
      const to = free.find(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1);
      if (!dock && to && t[(y + dy) * W + x + dx] === TILE.SEA) dock = { x, y, boat: { x: x + dx, y: y + dy }, to: { x: to[0], y: to[1] } };
    }
    const wharf = { x: X + 4, y: Y + cy, boat: { x: X + 3, y: Y + cy }, to: { x: X + 6, y: Y + cy } };
    const N = this.closedGates.find(c => c.side === 'N'), S = { x: X + cx, y: Y + 32, side: 'S' };
    this.isleLinks = {
      boat: [{ x: dock.x, y: dock.y, side: 'W', boat: dock.boat, map: MAP.SEA, to: wharf.to, toMap: MAP.ISLE },
        { x: wharf.x, y: wharf.y, side: 'W', boat: wharf.boat, map: MAP.ISLE, to: dock.to, toMap: MAP.SEA }],
      light: [{ ...N, map: MAP.VILLAGE, to: { x: S.x, y: S.y - 2 }, toMap: MAP.ISLE },
        { ...S, map: MAP.ISLE, to: { x: N.x, y: N.y + 2 }, toMap: MAP.VILLAGE }],
    };
    this.landPortals = { list: this.portals, at: this.portalAt };
    this.isleKey = null;
    this.linkIsle(false);
  },
  // 🎬 영화관 맵 (41x29): 한가운데 영화관, 앞은 광장, 동쪽 🚪 문은 마을 서문과 이어진다. 난수를 쓰지 않는다.
  // 섬마을 줄의 아무도 못 가던 빈 땅이라 다른 맵 칸은 그대로 (WORLD_GEN 을 올리지 않는다)
  buildCine(t, W) {
    const R = MAP_RECTS[MAP.CINE], at = (x, y) => (R.y + y) * W + R.x + x, cx = R.w >> 1, by = 15, ey = 16; // by: 건물 맨 아래 줄, ey: 문에서 오는 길 (바로 앞이라 걸어오면서 건물 간판이 보인다)
    const set = (x0, y0, w, h, v) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) t[at(x, y)] = v; };
    for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) {
      this.regions[at(x, y)] = REGION.CINE;
      const edge = x === 0 || y === 0 || x === R.w - 1 || y === R.h - 1, h = hash(x, y, 77);
      t[at(x, y)] = edge ? TILE.TREE : h < 0.07 ? TILE.FLOWER : TILE.GRASS;
    }
    // 가로수 (띄엄띄엄이라 길이 막히지 않는다)
    for (let x = 4; x < R.w - 4; x += 4) for (const y of [4, 25]) t[at(x, y)] = TILE.TREE;
    for (const y of [9, 13, 20]) for (const x of [5, 9, 31, 35]) t[at(x, y)] = TILE.TREE;
    set(cx - 8, ey, 13, 5, TILE.PATH); // 광장
    set(cx + 5, ey, R.w - 1 - cx - 5, 1, TILE.PATH);
    // 건물 (5칸 폭): 문 3칸만 밟을 수 있다. 상영중 간판 (5칸)은 문 왼쪽 조금 앞: 문 앞에 서면 다 보인다
    set(cx - 2, by - 4, 5, 5, TILE.STATION); set(cx - 1, by, 3, 1, TILE.PATH);
    set(cx - 7, ey + 1, 5, 1, TILE.STATION);
    this.cinema = { x: R.x + cx - 2, y: R.y + by - 4, w: 5, h: 5, door: { x: R.x + cx - 1, y: R.y + by, w: 3 }, board: { x: R.x + cx - 7, y: R.y + ey + 1, w: 5 } };
    this.regionCenters[REGION.CINE] = { x: R.x + cx, y: R.y + ey };
    const V = this.closedGates.find(c => c.side === 'W'), E = { x: R.x + R.w - 1, y: R.y + ey, side: 'E' };
    for (const p of [{ ...V, map: MAP.VILLAGE, to: { x: E.x - 2, y: E.y }, toMap: MAP.CINE }, { ...E, map: MAP.CINE, to: { x: V.x + 2, y: V.y }, toMap: MAP.VILLAGE }]) {
      this.landPortals.list.push(p);
      for (let d = -1; d <= 1; d++) this.landPortals.at.set((p.y + d) * W + p.x, p);
    }
    for (let d = -1; d <= 1; d++) { t[E.x + (E.y + d) * W] = TILE.PORTAL; t[E.x - 1 + (E.y + d) * W] = d ? TILE.GRASS : TILE.PATH; }
    this.isleKey = null;
    this.linkIsle(false);
  },
  // ⛵ 배를 찾았으면 배, 🗼 등대를 지었으면 북문을 🚪 문 목록에 넣는다 (칸은 바꾸지 않는다). 바뀌었을 때만 새로
  linkIsle(refresh = true) {
    if (!this.isleLinks) return;
    const on = [Town.boat() && 'boat', Town.built('light') && 'light'].filter(Boolean), key = on.join();
    if (key === this.isleKey) return;
    this.isleKey = key;
    const add = on.flatMap(k => this.isleLinks[k]);
    this.portals = [...this.landPortals.list, ...add];
    this.portalAt = new Map(this.landPortals.at);
    for (const p of add) for (const d of p.boat ? [0] : [-1, 0, 1]) this.portalAt.set(p.y * this.w + p.x + d, p);
    if (!refresh) return;
    this.floodFill(this.door.x, this.door.y + 2);
    Items.computeSpots();
  },

  // 맵 테두리인지 (캐거나 놓을 수 없다)
  isEdge(tx, ty) {
    if (tx <= 0 || ty <= 0 || tx >= this.w - 1 || ty >= this.h - 1) return true;
    if (ty === CONFIG.ISLE_Y - 1) return true;
    if (ty >= CONFIG.STAGE_H && ty < CONFIG.ISLE_Y) return tx % CONFIG.STAGE_W === CONFIG.STAGE_W - 1 || ty === CONFIG.MAZE_Y - 1;
    if (ty === CONFIG.STAGE_H - 1) return true;
    const m = this.mapIdx[ty * this.w + tx];
    if (m === 255) return true;
    const R = MAP_RECTS[m];
    return tx === R.x || ty === R.y || tx === R.x + R.w - 1 || ty === R.y + R.h - 1;
  },

  // 3탄 🧭 절벽 미로: 2탄 아래 (2탄 아래 테두리의 황금 나무가 입구). 벽은 캘 수 없는 절벽, 길은 3칸 너비.
  // 고리가 없는 미로라서 한쪽 벽(오른쪽 벽)만 손으로 짚고 따라가면 언젠가는 끝의 🎁 보물 상자에 닿는다
  buildStage3(t, W, SH, SW) {
    const X0 = SW, X1 = 2 * SW, Y0 = SH, Y1 = CONFIG.MAZE_Y; // 3탄 칸: X0 ~ X1-1, Y0 ~ Y1-1 (위 테두리는 2탄 아래 테두리 Y0-1)
    for (let y = Y0; y < Y1; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        // 1탄 아래 (아무도 못 가는 곳)는 숲, 3탄은 절벽으로 채운 다음 길을 판다
        if (x < X0) { t[i] = TILE.TREE; this.regions[i] = REGION.FOREST; } else { t[i] = TILE.CLIFF; this.regions[i] = REGION.MAZE; }
      }
    }
    // 방 한 칸 = 길 3x3 + 벽 1줄. 벽 줄: x = MX + 4k, y = Y0 - 1 + 4k (맨 위 벽은 2탄 아래 테두리 나무)
    const MX = X0 + 1, CW = Math.floor((X1 - MX - 1) / 4), CH = Math.floor((Y1 - Y0) / 4);
    const open = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) t[y * W + x] = TILE.GRASS; };
    const cellX = c => MX + 4 * c + 1, cellY = r => Y0 + 4 * r;
    // 입구: 2탄 → 3탄 황금 나무 바로 아래 방
    const gate = this.stageGates[1], c0 = Math.floor((gate.x - MX) / 4), seen = new Uint8Array(CW * CH);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // 길 파기: 이미 판 방 둘레의 벽 중 아무거나 하나씩 튼다 (갈림길과 짧은 막다른 길이 많고, 진짜 길은 너무 길지 않다)
    const edges = [];
    const add = (c, r) => {
      seen[r * CW + c] = 1;
      open(cellX(c), cellY(r), 3, 3);
      for (const [dx, dy] of dirs) {
        const nc = c + dx, nr = r + dy;
        if (nc >= 0 && nr >= 0 && nc < CW && nr < CH && !seen[nr * CW + nc]) edges.push([c, r, nc, nr]);
      }
    };
    add(c0, 0);
    while (edges.length) {
      const k = Math.floor(rng() * edges.length), [c, r, nc, nr] = edges[k];
      edges[k] = edges[edges.length - 1];
      edges.pop();
      if (seen[nr * CW + nc]) continue;
      // 두 방 사이 벽을 튼다
      if (nc !== c) open(cellX(Math.max(c, nc)) - 1, cellY(r), 1, 3);
      else open(cellX(c), cellY(Math.max(r, nr)) - 1, 3, 1);
      add(nc, nr);
    }
    // 보물 상자: 입구에서 가장 먼 방 (막다른 방) 가운데
    const dist = new Int32Array(CW * CH).fill(-1), q = [[c0, 0]];
    dist[c0] = 0;
    let far = [c0, 0];
    for (let qi = 0; qi < q.length; qi++) {
      const [c, r] = q[qi];
      if (dist[r * CW + c] > dist[far[1] * CW + far[0]]) far = [c, r];
      for (const [dx, dy] of dirs) {
        const nc = c + dx, nr = r + dy;
        if (nc < 0 || nr < 0 || nc >= CW || nr >= CH || dist[nr * CW + nc] >= 0) continue;
        // 벽이 트였는지: 두 방 사이 벽 칸 가운데가 길이면
        const wx = dx ? cellX(Math.max(c, nc)) - 1 : cellX(c) + 1, wy = dy ? cellY(Math.max(r, nr)) - 1 : cellY(r) + 1;
        if (t[wy * W + wx] !== TILE.GRASS) continue;
        dist[nr * CW + nc] = dist[r * CW + c] + 1;
        q.push([nc, nr]);
      }
    }
    this.mazeGoal = { x: cellX(far[0]) + 1, y: cellY(far[1]) + 1 };
    t[this.mazeGoal.y * W + this.mazeGoal.x] = TILE.CHEST;
    this.mazeStart = { x: gate.x, y: Y0 + 1 }; // 보물을 찾으면 여기(입구)로 돌아온다
    this.mazeForge = { x: cellX(c0), y: cellY(0) }; // 입구 방 왼쪽 위 구석 (벽에 붙어 있어서 오른쪽 벽 따라가기를 막지 않는다)
  },


  // 미로 하나 (4탄 ~ 6탄): 방(cell x cell) + 벽(1칸) 격자. 끝에서부터 파 들어가는(DFS) 고리 없는 미로라 길이 길고 구불구불하다.
  // straight: 같은 방향으로 계속 갈 확률 (낮을수록 자주 꺾인다). 돌려주는 것: 방 좌표, 방마다 입구에서 떨어진 거리, 이어진 방
  carveMaze(t, W, o) {
    const P = o.cell + 1, CW = Math.floor((o.x1 - o.ox - o.cell) / P) + 1, CH = Math.floor((o.y1 - o.oy - o.cell) / P) + 1;
    const cellX = c => o.ox + P * c, cellY = r => o.oy + P * r;
    const set = (x, y, v) => { t[y * W + x] = v; };
    const room = (c, r) => { for (let y = 0; y < o.cell; y++) for (let x = 0; x < o.cell; x++) set(cellX(c) + x, cellY(r) + y, o.floor); };
    const links = Array.from({ length: CW * CH }, () => []);
    const join = (c, r, nc, nr) => {
      links[r * CW + c].push(nr * CW + nc);
      links[nr * CW + nc].push(r * CW + c);
      if (nc !== c) { const x = cellX(Math.max(c, nc)) - 1; for (let y = 0; y < o.cell; y++) set(x, cellY(r) + y, o.link); }
      else { const y = cellY(Math.max(r, nr)) - 1; for (let x = 0; x < o.cell; x++) set(cellX(c) + x, y, o.link); }
    };
    const seen = new Uint8Array(CW * CH), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const [c0, r0] = o.start;
    const stack = [[c0, r0, -1]];
    seen[r0 * CW + c0] = 1;
    room(c0, r0);
    while (stack.length) {
      const top = stack[stack.length - 1], [c, r, last] = top;
      const next = dirs.map((d, k) => [c + d[0], r + d[1], k]).filter(([nc, nr]) => nc >= 0 && nr >= 0 && nc < CW && nr < CH && !seen[nr * CW + nc]);
      if (!next.length) { stack.pop(); continue; }
      let pick = next.find(n => n[2] === last);
      if (!pick || rng() > o.straight) pick = next[Math.floor(rng() * next.length)];
      const [nc, nr, k] = pick;
      seen[nr * CW + nc] = 1;
      room(nc, nr);
      join(c, r, nc, nr);
      top[2] = k;
      stack.push([nc, nr, k]);
    }
    const dist = new Int32Array(CW * CH).fill(-1), prev = new Int32Array(CW * CH).fill(-1), q = [r0 * CW + c0];
    dist[q[0]] = 0;
    for (let qi = 0; qi < q.length; qi++) for (const n of links[q[qi]]) if (dist[n] < 0) { dist[n] = dist[q[qi]] + 1; prev[n] = q[qi]; q.push(n); }
    return { CW, CH, cellX, cellY, dist, prev, links, P };
  },

  // 4탄 🌴 정글 (3탄 왼쪽) → 5탄 🏔️ 골짜기 (4탄 아래) → 6탄 🌊 바다 (5탄 오른쪽).
  // 탄마다 끝의 🎁 보물 상자를 찾으면 다음 탄 가는 🔒 나무가 ✨ 황금 나무가 된다 (3탄 상자 → 4탄 문)
  buildMazes456(t, W, SH, SW) {
    const MY = CONFIG.MAZE_Y, H = CONFIG.ISLE_Y;
    const fill = (x0, y0, x1, y1, v, region) => {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { t[y * W + x] = v; this.regions[y * W + x] = region; }
    };
    const open = (x, y, v) => { t[y * W + x] = v; };
    const gates = this.stageGates;
    this.mazes = [];
    // 3탄: 보물 상자는 그대로, 다음 탄 문은 왼쪽 벽 맨 아래 줄 (상자를 찾으면 그 앞으로 데려다준다)
    const g3y = SH + 4 * 14 + 1;
    this.mazes.push({ stage: MAP.MAZE, goal: this.mazeGoal, start: this.mazeStart, gate: 2, walkTo: { x: SW + 1, y: g3y } }); // walkTo: 상자에서 멀어서 ✨ 길로 안내할 다음 문 앞

    // ---- 4탄 🌴 정글: 0~118 x 90~148 (오른쪽 119 줄, 아래 149 줄이 테두리). 방 3x3, 3탄보다 길이 길다
    fill(0, SH, SW, MY, TILE.JUNGLE, REGION.JUNGLE);
    const m4 = this.carveMaze(t, W, { ox: 1, oy: SH, x1: SW - 1, y1: MY - 1, cell: 3, floor: TILE.GRASS, link: TILE.GRASS, straight: 0.55, start: [28, 14] });
    for (let x = m4.cellX(28) + 3; x < SW - 1; x++) open(x, g3y, TILE.GRASS); // 끝 방 오른쪽 벽 ~ 테두리 앞
    open(SW, g3y, TILE.GRASS); open(SW + 1, g3y, TILE.GRASS); // 3탄 쪽 벽
    t[g3y * W + SW - 1] = TILE.LOCK_TREE;
    this.regions[g3y * W + SW] = REGION.MAZE;
    gates.push({ x: SW - 1, y: g3y });
    // 4탄 끝: 아래 줄 방 중에 가장 먼 방 (5탄 방 줄과 맞는 곳). 그 아래 테두리가 5탄 문
    let e4 = -1;
    for (let c = 0; c < m4.CW; c++) {
      const gx = m4.cellX(c) + 1, i = (m4.CH - 1) * m4.CW + c;
      if ((gx - 1) % 3 !== 2 && (e4 < 0 || m4.dist[i] > m4.dist[(m4.CH - 1) * m4.CW + e4])) e4 = c;
    }
    const g4 = { x: m4.cellX(e4) + 1, y: MY - 1 }, goal4 = { x: g4.x, y: m4.cellY(m4.CH - 1) + 1 };
    t[goal4.y * W + goal4.x] = TILE.CHEST;
    t[g4.y * W + g4.x] = TILE.LOCK_TREE;
    gates.push(g4);
    const start4 = { x: SW - 2, y: g3y };
    this.mazes.push({ stage: MAP.JUNGLE, goal: goal4, start: start4, gate: 3, forge: { x: m4.cellX(28), y: m4.cellY(14) } });

    // ---- 5탄 🏔️ 골짜기: 0~118 x 150~238. 방 2x2 (좁은 길), 방이 2.5배 이상 많고 자주 꺾인다
    fill(0, MY, SW, H, TILE.CHASM, REGION.CANYON);
    const c5 = Math.floor((g4.x - 1) / 3);
    const m5 = this.carveMaze(t, W, { ox: 1, oy: MY, x1: SW - 1, y1: H - 1, cell: 2, floor: TILE.GRASS, link: TILE.GRASS, straight: 0.3, start: [c5, 0] });
    let e5 = -1;
    for (let r = 0; r < m5.CH; r++) { const i = r * m5.CW + m5.CW - 1; if (e5 < 0 || m5.dist[i] > m5.dist[e5 * m5.CW + m5.CW - 1]) e5 = r; }
    const gy5 = m5.cellY(e5), ex5 = m5.cellX(m5.CW - 1);
    for (let x = ex5 + 2; x < SW - 1; x++) open(x, gy5, TILE.GRASS);
    const goal5 = { x: ex5, y: gy5 + 1 };
    t[goal5.y * W + goal5.x] = TILE.CHEST;
    t[gy5 * W + SW - 1] = TILE.LOCK_TREE;
    gates.push({ x: SW - 1, y: gy5 });
    const f5x = m5.cellX(c5) + (g4.x === m5.cellX(c5) ? 1 : 0);
    this.mazes.push({ stage: MAP.CANYON, goal: goal5, start: { x: g4.x, y: MY }, gate: 4, forge: { x: f5x, y: MY + 1 } });

    // ---- 6탄 🌊 바다: 120~239 x 150~239. 섬(2x2 모래) + 다리. 바다는 못 건너고, 끊어진 곳(얕은 물)에만 🌉 다리를 놓는다
    fill(SW, MY, 2 * SW, H, TILE.SEA, REGION.SEA);
    const r6 = Math.floor((gy5 - MY) / 3);
    const m6 = this.carveMaze(t, W, { ox: SW + 1, oy: MY, x1: 2 * SW - 1, y1: H - 1, cell: 2, floor: TILE.SAND, link: TILE.BRIDGE, straight: 0.3, start: [0, r6] });
    open(SW, gy5, TILE.BRIDGE);
    let far = 0;
    for (let i = 0; i < m6.dist.length; i++) if (m6.dist[i] > m6.dist[far]) far = i;
    const fc = far % m6.CW, fr = Math.floor(far / m6.CW), goal6 = { x: m6.cellX(fc), y: m6.cellY(fr) + 1 };
    t[goal6.y * W + goal6.x] = TILE.CHEST;
    // 보물까지 가는 길 위의 다리 몇 개를 끊는다 (얕은 물). 막다른 길에도 몇 개
    const cut = (a, b) => {
      const ca = a % m6.CW, ra = Math.floor(a / m6.CW), cb = b % m6.CW, rb = Math.floor(b / m6.CW);
      if (ca !== cb) { const x = m6.cellX(Math.max(ca, cb)) - 1; for (let y = 0; y < 2; y++) t[(m6.cellY(ra) + y) * W + x] = TILE.WATER; }
      else { const y = m6.cellY(Math.max(ra, rb)) - 1; for (let x = 0; x < 2; x++) t[y * W + m6.cellX(ca) + x] = TILE.WATER; }
    };
    const path = [];
    for (let i = far; i >= 0; i = m6.prev[i]) path.unshift(i);
    const GAPS = 6;
    for (let k = 1; k <= GAPS; k++) {
      const j = Math.floor(path.length * k / (GAPS + 1));
      if (j > 2 && j < path.length) cut(path[j - 1], path[j]);
    }
    const onPath = new Set(path);
    let extra = 0;
    for (let i = 0; i < m6.links.length && extra < 8; i++) {
      if (onPath.has(i) || m6.links[i].length !== 1 || rng() > 0.25) continue;
      cut(i, m6.links[i][0]);
      extra++;
    }
    this.mazes.push({ stage: MAP.SEA, goal: goal6, start: { x: SW + 1, y: gy5 }, gate: null, forge: { x: SW + 2, y: gy5 + 1 } });
  },

  // 3탄/4탄 미로: 방과 방 사이 벽 토막 중 절반을 부술 수 있는 벽으로 (3탄 금 간 바위, 4탄 얇은 덤불).
  // 벽 토막 = 양옆(또는 위아래)이 다 길인 벽 칸이 이어진 것. 탄 사이 테두리는 그대로
  crackWalls(t, W) {
    const H = CONFIG.ISLE_Y, SW = CONFIG.STAGE_W, floor = v => v === TILE.GRASS || v === TILE.SAND || v === TILE.PATH;
    const kinds = [[TILE.CLIFF, TILE.CRACK, REGION.MAZE], [TILE.JUNGLE, TILE.BUSH, REGION.JUNGLE]];
    const border = (x, y) => this.isEdge(x, y);
    const done = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, kind = kinds.find(k => k[0] === t[i] && k[2] === this.regions[i]);
      if (!kind || done[i] || border(x, y)) continue;
      // 가로로 막은 벽 (위아래가 길) 이면 가로로 이어진 칸, 세로로 막은 벽 (양옆이 길) 이면 세로로 이어진 칸
      const ud = floor(t[i - W]) && floor(t[i + W]), lr = floor(t[i - 1]) && floor(t[i + 1]);
      if (!ud && !lr) continue;
      const [dx, dy] = ud ? [1, 0] : [0, 1], seg = [];
      for (let cx = x, cy = y; ; cx += dx, cy += dy) {
        const k = cy * W + cx;
        if (t[k] !== kind[0] || done[k] || border(cx, cy)) break;
        if (ud ? !(floor(t[k - W]) && floor(t[k + W])) : !(floor(t[k - 1]) && floor(t[k + 1]))) break;
        seg.push(k);
      }
      seg.forEach(k => { done[k] = 1; });
      if (rng() < 0.5) seg.forEach(k => { t[k] = kind[1]; });
    }
  },

  // 탄마다 제작대 하나 (1탄은 집 안): 2탄 ⛺ 클로버 텐트 (들판 가운데 길 옆), 3탄 ⚒️ 대장간 (미로 입구 방 구석).
  // 난수를 쓰지 않는다 (맵 만들기 맨 끝)
  buildStations(t, W) {
    const c = this.regionCenters[REGION.CLOVER], ok = (x, y) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const v = t[(y + dy) * W + x + dx];
        if (BLOCKING.has(v) || v === TILE.LUCKY || v === TILE.BRIDGE) return false;
      }
      return t[y * W + x] === TILE.GRASS;
    };
    let tent = null;
    for (let r = 0; r <= 10 && !tent; r++) {
      for (let dy = -r; dy <= r && !tent; dy++) for (let dx = -r; dx <= r && !tent; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(c.x + 3 + dx, c.y - 2 + dy)) tent = { x: c.x + 3 + dx, y: c.y - 2 + dy };
      }
    }
    this.stations = [];
    // 🏚️ 마을 터: 둘레 한 칸까지 풀밭으로 치우고 2x2 칸을 막는다 (그림은 Render.drawTown)
    this.town = [];
    for (const [ox, oy] of OLD_LOTS) for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) t[(this.house.y + oy + dy) * W + this.house.x + ox + dx] = TILE.GRASS;
    for (const b of TOWN) {
      const x = this.house.x + b.at[0], y = this.house.y + b.at[1];
      const n = townSize(b);
      for (let dy = -1; dy <= n; dy++) for (let dx = -1; dx <= n; dx++) t[(y + dy) * W + x + dx] = TILE.GRASS;
      for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) t[(y + dy) * W + x + dx] = TILE.STATION;
      this.town.push({ id: b.id, def: b, x, y });
    }
    for (const [at, kind] of [[tent, 'tent'], [this.mazeForge, 'forge'], ...(this.mazes || []).filter(m => m.forge).map(m => [m.forge, 'forge'])]) {
      if (!at) continue;
      t[at.y * W + at.x] = TILE.STATION;
      this.stations.push({ ...at, kind });
    }
  },

  // 몇 탄인지 (0 = 1탄, 1 = 2탄 (1탄 오른쪽), 2 = 3탄 (2탄 아래))
  // 0 1탄 | 1 2탄 (위 줄), 3 4탄 | 2 3탄 (가운데 줄), 4 5탄 | 5 6탄 (아래 줄)
  stageAt(tx, ty) {
    return this.mapIdx[clamp(ty, 0, this.h - 1) * this.w + clamp(tx, 0, this.w - 1)];
  },
  // 그 탄의 미로 (3탄 ~ 6탄)
  mazeIn(stage) { return (this.mazes || []).find(m => m.stage === stage) || null; },
  stageAtPx(x, y) { return this.stageAt(Math.floor(x / T), Math.floor(y / T)); },
  // 작은 지도에 보여 줄 그 탄의 칸 범위 (2탄은 왼쪽 테두리, 3탄은 위 테두리도 같이 보여서 네 테두리가 다 보인다)
  stageRect(st) {
    const SW = CONFIG.STAGE_W, SH = CONFIG.STAGE_H;
    const MY = CONFIG.MAZE_Y;
    if (MAP_RECTS[st]) return MAP_RECTS[st];
    if (st === MAP.MAZE) return { x: SW - 1, y: SH - 1, w: SW + 1, h: MY - SH + 1 };
    if (st === MAP.JUNGLE) return { x: 0, y: SH - 1, w: SW + 1, h: MY - SH + 1 };
    if (st === MAP.CANYON) return { x: 0, y: MY - 1, w: SW + 1, h: CONFIG.ISLE_Y - MY + 1 };
    if (st === MAP.SEA) return { x: SW - 1, y: MY - 1, w: SW + 1, h: CONFIG.ISLE_Y - MY + 1 };
    return { x: 0, y: 0, w: this.w, h: this.h };
  },

  // 🖥️ 기본 맵 지문 (모든 칸). 메인 서버의 기본 맵과 같은지 본다
  baseHash() {
    let h = 2166136261;
    for (let i = 0; i < this.base.length; i++) h = Math.imul(h ^ this.base[i], 16777619) >>> 0;
    return h || 1;
  },
  // 기본 맵 → { gen, w, h, hash, data } (같은 칸이 이어지면 [값, 수] 로 줄여서 base64)
  packBase() {
    const out = [], b = this.base;
    for (let i = 0; i < b.length;) { let n = 1; while (n < 255 && b[i + n] === b[i]) n++; out.push(b[i], n); i += n; }
    let str = '';
    for (let i = 0; i < out.length; i += 8192) str += String.fromCharCode(...out.slice(i, i + 8192));
    return { gen: WORLD_GEN, w: this.w, h: this.h, hash: this.baseHash(), data: btoa(str) };
  },
  // 메인 서버의 기본 맵으로 (맵 모양이 같을 때만. 바뀐 칸은 그다음에 얹는다). 됐으면 true
  useBase(base) {
    if (!base || base.gen !== WORLD_GEN || base.w !== this.w || base.h !== this.h || typeof base.data !== 'string') return false;
    if (base.hash === this.baseHash()) return true;
    const raw = atob(base.data), t = new Uint8Array(this.w * this.h);
    let k = 0;
    for (let i = 0; i + 1 < raw.length; i += 2) { const v = raw.charCodeAt(i), n = raw.charCodeAt(i + 1); t.fill(v, k, k + n); k += n; }
    if (k !== t.length) return false;
    this.tiles = t; this.base = t.slice();
    this.findTorches(); this.edited();
    console.warn('[Base] 메인 서버의 기본 맵이 이 코드와 달라서 메인 서버 것을 씀');
    return true;
  },

  // 바뀐 칸만 (base 와 다른 칸): 저장/방에 올리기용 { 칸 번호: 값 }
  edits() {
    const out = {};
    for (let i = 0; i < this.tiles.length; i++) if (this.tiles[i] !== this.base[i]) out[i] = this.tiles[i];
    return out;
  },

  // 예전 넓이(oldW)로 저장한 칸 번호 → 지금 넓이 칸 번호 (탄이 늘어 맵이 넓어져도 1탄의 바뀐 칸은 같은 자리에)
  remapEdits(edits, oldW) {
    if (!edits || oldW === this.w) return edits;
    const out = {};
    for (const [k, v] of Object.entries(edits)) {
      const i = Number(k), x = i % oldW, y = Math.floor(i / oldW);
      if (x < this.w && y < this.h) out[y * this.w + x] = v;
    }
    return out;
  },

  // 저장해 둔 바뀐 칸을 한 번에 (칸마다 setTile 하면 느리다)
  applyEdits(edits) {
    for (const [k, v] of Object.entries(edits || {})) {
      const i = Number(k);
      if (i >= 0 && i < this.tiles.length && Number.isInteger(v) && MINI_COLORS[v]) this.tiles[i] = fixLand(i, v);
    }
    this.edited();
  },

  // 맵이 크게 바뀐 뒤: 갈 수 있는 곳, 횃불 목록, 그림을 새로
  edited() {
    this.floodFill(this.door.x, this.door.y + 2);
    this.findTorches();
    this.chunks.clear();
    this.hdChunks.clear();
    this.renderMini();
  },

  findTorches() {
    this.torches = [];
    this.towers = [];
    for (let i = 0; i < this.tiles.length; i++) if (this.tiles[i] === TILE.TOWER) this.towers.push({ i, x: i % this.w, y: Math.floor(i / this.w) });
    for (let i = 0; i < this.tiles.length; i++) {
      if (this.tiles[i] === TILE.TORCH) this.torches.push({ x: (i % this.w) * T + T / 2, y: Math.floor(i / this.w) * T + T / 2 });
    }
    // ⚒️ 대장간 불도 어두운 미로를 밝힌다
    for (const st of this.stations || []) if (st.kind === 'forge' && this.tile(st.x, st.y) === TILE.STATION) this.torches.push({ x: st.x * T + T / 2, y: st.y * T + T / 2 });
    for (const b of this.town || []) if (Town.built(b.id)) this.torches.push({ x: (b.x + townSize(b) / 2) * T, y: (b.y + townSize(b) / 2) * T });
  },
  // 그 탄의 제작대 (그 칸이 그대로일 때만)
  stationIn(stage) { return (this.stations || []).find(st => this.stageAt(st.x, st.y) === stage && this.tile(st.x, st.y) === TILE.STATION); },

  // 맵 한 칸이 바뀜 (캐기/놓기, 다른 사람이 바꾼 것 포함): 그 칸의 그림, 작은 지도, 갈 수 있는 곳을 새로
  setTile(i, v) {
    if (!(i >= 0 && i < this.tiles.length) || !Number.isInteger(v) || this.tiles[i] === v) return;
    const now = performance.now();
    this.recent.push({ i, from: this.tiles[i], to: v, at: now, mine: now - (this.mine.get(i) || -1e9) < 5000 });
    if (this.recent.length > 40) this.recent.shift();
    Farm.pop(i, this.tiles[i], v);
    this.tiles[i] = v;
    const x = i % this.w, y = Math.floor(i / this.w);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) this.chunks.delete(`${Math.floor((x + dx) / CHUNK)},${Math.floor((y + dy) / CHUNK)}`);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) this.hdChunks.delete(`${Math.floor((x + dx) / HD_CHUNK)},${Math.floor((y + dy) / HD_CHUNK)}`);
    this.miniPixel(x, y);
    this.floodFill(this.door.x, this.door.y + 2);
    this.findTorches();
    Items.computeSpots();
    if (v === TILE.GOLD_TREE) Game.onGateGold(x, y);
    if (this.recent[this.recent.length - 1].from === TILE.GOLD_TREE) Game.onGateOpen(x, y);
  },

  // 캘 수 있는 칸 (맵 테두리 나무는 안 된다)
  diggable(tx, ty) {
    if (this.isEdge(tx, ty) && this.tile(tx, ty) !== TILE.GOLD_TREE) return false; // 맵 테두리 (미로 사이 황금 나무만)
    return !!DIG[this.tile(tx, ty)];
  },

  floodFill(sx, sy) {
    const r = this.reachable = new Uint8Array(this.w * this.h);
    const stack = [[sx, sy], ...(this.portals || []).map(p => [p.to.x, p.to.y])];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      const i = y * this.w + x;
      // 🔒/금 나무(다음 탄으로 가는 문)는 열 수 있으니 지나간다고 본다 (2탄, 3탄에도 하트와 아이템이 생기게)
      if (r[i] || (BLOCKING.has(this.tiles[i]) && this.tiles[i] !== TILE.GOLD_TREE && this.tiles[i] !== TILE.LOCK_TREE)) continue;
      r[i] = 1;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
  },

  tile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return TILE.TREE;
    return this.tiles[ty * this.w + tx];
  },
  tileAtPx(x, y) { return this.tile(Math.floor(x / T), Math.floor(y / T)); },
  region(tx, ty) { return this.regions[clamp(ty, 0, this.h - 1) * this.w + clamp(tx, 0, this.w - 1)]; },
  regionAtPx(x, y) { return this.region(Math.floor(x / T), Math.floor(y / T)); },

  // 물고기가 있을 수 있는 곳: 몸이 모두 물(또는 다리 밑)
  canSwim(x, y, r) {
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const tt = this.tileAtPx(x + dx, y + dy);
      if (tt !== TILE.WATER && tt !== TILE.BRIDGE && tt !== TILE.SEA) return false;
    }
    return true;
  },

  canStand(x, y, r = CONFIG.PLAYER_RADIUS * T, blocking = BLOCKING) {
    for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      if (blocking.has(this.tileAtPx(x + dx, y + dy))) return false;
    }
    return true;
  },

  // ---------- 픽셀 그림 (조각마다 한 번 그려서 저장. 칸이 바뀌면 그 조각만 다시) ----------
  chunk(cx, cy) {
    const key = `${cx},${cy}`;
    let c = this.chunks.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = CHUNK * T;
    const g = c.getContext('2d');
    g.translate(-cx * CHUNK * T, -cy * CHUNK * T);
    for (let y = cy * CHUNK; y < Math.min(this.h, (cy + 1) * CHUNK); y++) {
      for (let x = cx * CHUNK; x < Math.min(this.w, (cx + 1) * CHUNK); x++) this.drawTile(g, x, y, this.tile(x, y), this.region(x, y));
    }
    // 그림자: 바로 왼쪽 위 조각의 칸이 드리우는 것까지 (칸 하나 밖부터)
    for (let y = Math.max(0, cy * CHUNK - 1); y < Math.min(this.h, (cy + 1) * CHUNK); y++) {
      for (let x = Math.max(0, cx * CHUNK - 1); x < Math.min(this.w, (cx + 1) * CHUNK); x++) this.drawCastShadow(g, x, y);
    }
    this.drawHouse(g); // 조각 밖은 잘린다
    this.chunks.set(key, c);
    return c;
  },

  // 키 큰 칸의 그림자를 오른쪽 / 아래 / 오른쪽 아래 칸의 땅에만 (그 칸이 키 큰 것이면 그리지 않는다)
  drawCastShadow(g, x, y) {
    const t = this.tile(x, y), round = ROUND_CASTERS.has(t);
    if (!round && !WALL_CASTERS.has(t)) return;
    const X = x * T, Y = y * T;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= this.w || ny >= this.h || NO_SHADOW_ON.has(this.tile(nx, ny))) continue;
      g.save();
      g.beginPath();
      g.rect(nx * T, ny * T, T, T);
      g.clip();
      g.fillStyle = round ? 'rgba(16,32,24,.16)' : 'rgba(16,32,24,.24)';
      if (round) {
        // 줄기 밑에서 오른쪽 아래로 길게 누운 타원
        g.beginPath();
        g.ellipse(X + T * 0.86, Y + T * 0.97, T * 0.42, T * 0.16, 0.3, 0, Math.PI * 2);
        g.fill();
      } else {
        // 벽: 오른쪽 칸 왼쪽 띠 + 아래 칸 위쪽 띠 (계단처럼 2픽셀씩 엷어진다)
        g.fillRect(X + T, Y + 4, 6, T);
        g.fillRect(X + 4, Y + T, T, 5);
        g.fillStyle = 'rgba(16,32,24,.12)';
        g.fillRect(X + T + 6, Y + 6, 3, T);
        g.fillRect(X + 6, Y + T + 5, T, 3);
      }
      g.restore();
    }
  },

  // 작은 지도 (한 칸 = 1px)
  renderMini() {
    const c = this.mini = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.miniPixel(x, y);
  },

  miniPixel(x, y) {
    if (!this.mini) return;
    const g = this.mini.getContext('2d'), tt = this.tile(x, y), gr = GROUND[this.region(x, y)];
    // 풀/나무/물/모래는 구역 색으로 (작은 지도에서 네 구역이 보이게)
    const own = { [TILE.GRASS]: gr.grass[0], [TILE.FLOWER]: gr.grass[2], [TILE.TREE]: gr.leaf[0], [TILE.LOCK_TREE]: gr.leaf[0], [TILE.WATER]: gr.water[0], [TILE.SAND]: gr.sand[0] }[tt];
    g.fillStyle = (tt === TILE.GRASS && Farm.field(x, y) ? '#b07f56' : (tt === TILE.GRASS || tt === TILE.FLOWER) && Crew.yard(x, y) ? '#a9cf83' : own) || MINI_COLORS[tt] || '#5cb85c';
    g.fillRect(x, y, 1, 1);
  },

  // region: 구역 땅 색 (없으면 기본 색. 블록 그림)
  // 맵 칸 그림: 32 x 32 픽셀 (1 칸 = 1 px). 칸마다 hash 로 무늬가 조금씩 달라서 반복돼 보이지 않는다
  // bare: 땅(풀/물) 없이 그 위의 것만 (블록 아이템 그림)
  drawTile(g, x, y, type, region, bare = false) {
    const gr = GROUND[region] || GROUND.DEFAULT;
    const X = x * T, Y = y * T;
    const p = (gx, gy, color, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(X + gx, Y + gy, w, h); };
    const px8 = (gx, gy, color, w = 1, h = 1) => p(gx * 4, gy * 4, color, w * 4, h * 4); // 예전 8칸 좌표 (클로버, 자물쇠)
    const fill = color => p(0, 0, color, T, T);
    const r = k => hash(x, y, k);
    const ri = (k, n) => Math.floor(hash(x, y, k) * n);
    const nz = (i, j, k) => hash(x * 37 + i, y * 41 + j, k); // 픽셀마다 다른 값
    const specks = (n, colors, seed, w = 1, h = 1) => {
      for (let i = 0; i < n; i++) p(ri(seed + i, T - w + 1), ri(seed + i + 50, T - h + 1), colors[ri(seed + i + 99, colors.length)], w, h);
    };
    // 둥근 덩어리 (나무 잎, 바위, 덤불): f(dx, dy, d, i, j) 가 색을 돌려주면 칠한다
    const blob = (cx, cy, rx, ry, rough, f, pow = 2) => {
      for (let j = Math.max(0, Math.floor(cy - ry)); j < Math.min(T, Math.ceil(cy + ry)); j++) {
        for (let i = Math.max(0, Math.floor(cx - rx)); i < Math.min(T, Math.ceil(cx + rx)); i++) {
          const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry;
          const d = Math.abs(dx) ** pow + Math.abs(dy) ** pow + (nz(i, j, 3) - 0.5) * rough;
          if (d < 1) { const col = f(dx, dy, d, i, j); if (col) p(i, j, col); }
        }
      }
    };
    const grass = () => {
      if (bare) return;
      const [g0, g1, g2] = gr.grass, dark = shade(g0, 0.84);
      fill(g0);
      specks(34, [g1, g2, g1], 1);
      // 풀잎: 짙은 세로 줄 + 밝은 끝
      for (let k = 0; k < 5; k++) {
        const bx = ri(200 + k, 30) + 1, by = ri(210 + k, 26) + 3;
        p(bx, by, dark, 1, 3); p(bx + 1, by + 1, dark, 1, 2); p(bx, by - 1, g2);
      }
    };
    const waterBase = () => {
      if (bare) return;
      const [w0, w1] = gr.water;
      fill(w0);
      specks(14, [shade(w0, 0.9)], 140, 2, 1);
      // 물결 (⌒ 모양 밝은 줄)
      for (let k = 0; k < 3; k++) {
        const wx = ri(150 + k, 24), wy = 3 + k * 10 + ri(160 + k, 5);
        p(wx, wy + 1, w1); p(wx + 1, wy, w1, 4, 1); p(wx + 5, wy + 1, w1);
      }
      if (r(170) < 0.5) p(ri(171, 30), ri(172, 30), '#ffffff');
    };

    switch (type) {
      case TILE.GRASS: grass(); break;
      case TILE.FLOWER: {
        grass();
        const fx = 9 + ri(7, 13), fy = 8 + ri(8, 10);
        const color = r(9) > 0.5 ? '#e74c3c' : '#f1c40f', dark = shade(color, 0.75);
        p(fx + 1, fy + 3, '#2e7d32', 1, 7); p(fx + 2, fy + 7, '#43a047', 2, 1); p(fx - 1, fy + 6, '#43a047', 2, 1);
        p(fx - 2, fy, color, 2, 2); p(fx + 2, fy, dark, 2, 2); p(fx, fy - 2, color, 2, 2); p(fx, fy + 2, dark, 2, 2);
        p(fx, fy - 2, shade(color, 1.4)); p(fx, fy, '#fff59d', 2, 2); p(fx + 1, fy + 1, '#fbc02d');
        break;
      }
      case TILE.TREE:
      case TILE.LOCK_TREE: // 잠긴 나무는 다른 테두리 나무와 똑같이 보인다
      case TILE.GOLD_TREE: {
        const leaf = type === TILE.GOLD_TREE ? ['#f9a825', '#ffd54f', '#fff59d'] : gr.leaf;
        const deep = shade(leaf[0], 0.74), edge = shade(leaf[0], 0.6);
        grass();
        p(6, 28, 'rgba(0,0,0,.16)', 20, 3); p(9, 27, 'rgba(0,0,0,.12)', 14, 1);
        // 줄기 (나뭇결)
        p(13, 18, '#795548', 6, 11); p(13, 18, '#5d4037', 1, 11); p(18, 18, '#8d6e63', 1, 11);
        p(12, 28, '#5d4037', 8, 1); p(15, 21 + ri(5, 4), '#5d4037', 1, 3);
        // 잎: 위 왼쪽이 밝고 아래 오른쪽이 어둡다. 가장자리는 울퉁불퉁
        blob(16, 11.5, 15.5, 11.5, 0.22, (dx, dy, d, i, j) => {
          const v = dx * 0.55 + dy * 0.85 + (nz(i, j, 5) - 0.5) * 0.3;
          if (d > 0.84 && dy > -0.2) return edge;
          return v > 0.45 ? deep : v < -0.55 ? leaf[2] : v < -0.1 ? leaf[1] : leaf[0];
        });
        // 잎 뭉치 무늬
        for (let k = 0; k < 6; k++) {
          const lx = 5 + ri(20 + k, 22), ly = 4 + ri(30 + k, 13);
          p(lx, ly, deep, 3, 1); p(lx + 1, ly - 1, leaf[1], 2, 1);
        }
        if (type === TILE.GOLD_TREE) { p(24, 2, '#fff'); p(5, 12, '#fff'); p(20, 13, '#fffde7'); p(11, 5, '#fff', 2, 2); }
        if (type === TILE.LOCK_TREE) {
          // 자물쇠 (용을 잡으면 열린다): 회색 고리 + 노란 몸통 + 열쇠 구멍
          px8(2.5, 3, '#424242', 3, 0.5); px8(2.5, 3, '#424242', 0.5, 2); px8(5, 3, '#424242', 0.5, 2);
          px8(2, 4.5, '#5d4037', 4, 3.5); px8(2.5, 5, '#fbc02d', 3, 2.5); px8(2.5, 5, '#fff59d', 3, 0.5);
          px8(3.75, 5.75, '#3e2723', 0.5, 1.25);
        }
        break;
      }
      case TILE.CLOVER:
      case TILE.LUCKY: {
        // 클로버밭: 풀 위에 작은 세잎이 깔리고, 가운데 큰 클로버 하나 (세잎 ♣ / 네잎 은 잎이 넷).
        // 잎은 하트 모양 (바깥 끝이 오목, 밝은 점 하나), 반 칸(0.5) 픽셀. 잎 아래 가장자리는 진하게 (그림자)
        grass();
        const clover = (cx, cy, leaf, dirs, gap, mid, dark, light) => {
          const cells = new Map(), h = leaf.length - 1, w = (leaf[0].length - 1) / 2;
          for (const [ux, uy] of dirs) {
            leaf.forEach((row, r) => [...row].forEach((ch, c) => {
              if (ch === '.') return;
              const ax = c - w, ay = r - h - gap; // 위로 향한 잎 기준 (끝이 가운데 쪽)
              const rx = uy ? ax * -uy : -ay * ux, ry = uy ? ay * -uy : ax * ux;
              cells.set(`${rx},${ry}`, ch);
            }));
          }
          for (const [k, ch] of cells) {
            const [rx, ry] = k.split(',').map(Number);
            const color = ch === 'l' ? light : cells.has(`${rx},${ry + 1}`) ? mid : dark;
            px8(cx + rx * 0.5, cy + ry * 0.5, color, 0.5, 0.5);
          }
          px8(cx, cy, dark, 0.5, 0.5);
        };
        const UP = [0, -1], DOWN = [0, 1], LEFT = [-1, 0], RIGHT = [1, 0];
        // 밭처럼: 구석에 작은 세잎 하나
        const sx = hash(x, y, 13) > 0.5 ? 1 : 6.5, sy = hash(x, y, 15) > 0.5 ? 1 : 7;
        clover(sx, sy, ['m.m', '.m.'], [UP, LEFT, RIGHT], 0, '#5cb860', '#43a047', '#81c784');
        // 가운데 큰 클로버: 세잎과 네잎은 크기/색이 똑같고 잎 수만 다르다 (잘 봐야 찾는다). 하트 잎 + 가운데 연한 무늬
        const cx = 3.5 + Math.round(hash(x, y, 11)) * 0.5, cy = 3.5 + Math.round(hash(x, y, 12)) * 0.5;
        const LEAF = ['.mm.mm.', 'mlmmmmm', 'mmmmmmm', '.mmmmm.', '..mmm..', '...m...'];
        const lucky = type === TILE.LUCKY;
        // 줄기: 세잎은 아래로, 네잎은 아래 잎에 가려서 옆으로 비스듬히
        if (lucky) { px8(cx + 1.5, cy + 1.5, '#2e7d32', 0.5, 0.5); px8(cx + 2, cy + 2, '#2e7d32', 0.5, 0.5); }
        else { px8(cx, cy + 0.5, '#2e7d32', 0.5, 1.5); px8(cx + 0.5, cy + 2, '#2e7d32', 0.5, 1.5); }
        clover(cx, cy, LEAF, lucky ? [UP, RIGHT, DOWN, LEFT] : [UP, LEFT, RIGHT], 1, '#43a047', '#2e7d32', '#a5d6a7');
        // 가끔 흰 토끼풀 꽃 (세잎클로버 칸에만)
        if (!lucky && hash(x, y, 21) < 0.15) {
          const fx = hash(x, y, 22) > 0.5 ? 6.5 : 0.5, fy = 6;
          px8(fx - 0.5, fy, '#f5f5f5', 1.5, 1); px8(fx, fy - 0.5, '#f5f5f5', 0.5, 2); px8(fx, fy + 0.5, '#f8bbd0', 0.5, 0.5);
        }
        break;
      }
      case TILE.WATER:
        waterBase();
        // 6탄 바다의 얕은 물 = 끊어진 다리: 양쪽에 다리 기둥 (여기에 🌉 다리를 놓아요)
        if (region === REGION.SEA && !bare) {
          const horiz = this.tile(x - 1, y) === TILE.SAND || this.tile(x + 1, y) === TILE.SAND;
          for (const [gx, gy] of horiz ? [[1, 3], [27, 3], [1, 25], [27, 25]] : [[3, 1], [25, 1], [3, 27], [25, 27]]) { p(gx, gy, '#5d4037', 4, 4); p(gx, gy, '#8d6e63', 4, 1); }
        }
        break;
      case TILE.SAND: {
        const [s0, s1, s2] = gr.sand;
        fill(s0);
        specks(40, [s1, s2, s1], 60);
        specks(3, [shade(s0, 0.8)], 64, 2, 1);
        break;
      }
      case TILE.ROCK: {
        grass();
        p(3, 28, 'rgba(0,0,0,.18)', 26, 3);
        blob(16, 17, 15, 13, 0.12, (dx, dy, d) => {
          const v = dx * 0.5 + dy * 0.85;
          if (d > 0.78 && dy > 0.1) return '#5a6068';
          return v < -0.5 ? '#bcc2c9' : v < -0.05 ? '#a2a8b0' : v < 0.5 ? '#8d939b' : '#737981';
        }, 4);
        // 금
        const cx = 8 + ri(70, 10), cy = 10 + ri(71, 6);
        for (let k = 0; k < 5; k++) p(cx + k, cy + Math.floor(k / 2), '#62686f');
        for (let k = 0; k < 8; k++) {
          const sx = 4 + ri(72 + k, 24), sy = 8 + ri(82 + k, 18);
          p(sx, sy, k % 2 ? '#7d838b' : '#9aa0a8');
        }
        break;
      }
      case TILE.PORTAL:
      case TILE.PATH:
        fill('#c8a06a');
        specks(40, ['#b48a55', '#d6b07c', '#bf955f'], 80);
        for (let k = 0; k < 3; k++) { const sx = ri(185 + k, 29), sy = ri(188 + k, 29); p(sx, sy, '#a8865a', 3, 2); p(sx, sy, '#e0c08f'); }
        break;
      case TILE.BRICK: {
        fill('#d9c5a0');
        for (let row = 0; row < 4; row++) {
          const by = row * 8, off = row % 2 ? 0 : 8;
          for (let bx = off - 16; bx < T; bx += 16) {
            const base = shade('#b5523b', 0.9 + hash(x * 7 + bx, y * 5 + row, 91) * 0.2);
            const x0 = Math.max(0, bx + 1), x1 = Math.min(T, bx + 16);
            if (x1 <= x0) continue;
            p(x0, by, base, x1 - x0, 7);
            p(x0, by, shade(base, 1.18), x1 - x0, 1);
            p(x0, by + 6, shade(base, 0.8), x1 - x0, 1);
          }
        }
        specks(6, ['#a1452f', '#c4644a'], 90);
        break;
      }
      case TILE.GATE:
        grass();
        p(4, 0, '#5d3a1a', 24, 32);
        for (const [gx, w] of [[5, 7], [13, 7], [21, 6]]) {
          p(gx, 1, '#8d5a2b', w, 30); p(gx, 1, '#a86d36', 1, 30); p(gx + w - 1, 1, '#6d4321', 1, 30);
        }
        for (const by of [5, 23]) { p(5, by, '#6d4321', 22, 3); p(5, by, '#7d4f27', 22, 1); p(7, by + 1, '#bdbdbd'); p(24, by + 1, '#bdbdbd'); }
        p(21, 14, '#f1c40f', 2, 3); p(21, 14, '#fff59d');
        break;
      case TILE.BRIDGE:
        // 5탄 골짜기 다리는 낭떠러지 위, 6탄은 바다 위, 나머지는 물 위
        if (region === REGION.CANYON && !bare) { fill('#2b1a12'); for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) if (nz(i, j, 11) > 0.9) p(i, j, '#3e2a1e'); }
        else if (World.base && World.base[y * this.w + x] === TILE.SEA && !bare) { fill('#1565c0'); specks(18, ['#1976d2', '#0d47a1'], 360, 2, 1); }
        else waterBase();
        for (let k = 0; k < 4; k++) {
          const bx = k * 8;
          p(bx, 5, '#a0703f', 7, 22); p(bx, 5, '#c08a50', 1, 22); p(bx + 6, 5, '#7a5230', 1, 22);
          p(bx + 1, 7, '#3e2723'); p(bx + 5, 7, '#3e2723'); p(bx + 1, 24, '#3e2723'); p(bx + 5, 24, '#3e2723');
        }
        for (const by of [1, 27]) { p(0, by, '#5d4037', 32, 4); p(0, by, '#795548', 32, 1); }
        break;
      case TILE.TOWER:
        grass();
        p(3, 18, '#9e9e9e', 26, 12); p(3, 18, '#bdbdbd', 26, 2); p(3, 29, '#616161', 26, 1);
        break;
      case TILE.SNARE:
        grass();
        p(8, 19, '#9e9e9e', 16, 5); p(11, 20, '#5d4037', 10, 3); for (let k = 0; k < 5; k++) p(9 + k * 3, 17, '#eeeeee', 1, 2);
        break;
      case TILE.TORCH:
        grass();
        p(12, 29, 'rgba(0,0,0,.18)', 8, 2);
        p(14, 14, '#6d4c41', 4, 16); p(14, 14, '#8d6e63', 1, 16);
        p(13, 12, '#5d4037', 6, 4); p(13, 13, '#4e342e', 6, 1);
        p(12, 6, '#ff9800', 8, 7); p(13, 4, '#ff9800', 6, 2); p(14, 2, '#ff9800', 4, 2); p(15, 1, '#ffb74d', 2, 1);
        p(14, 6, '#ffeb3b', 4, 6); p(15, 4, '#ffeb3b', 2, 2);
        p(15, 8, '#fffde7', 2, 3);
        break;
      case TILE.THORN: {
        // 가시 울타리: 나무 받침 위에 뾰족한 가시 (끝이 하얗다)
        grass();
        p(1, 29, 'rgba(0,0,0,.18)', 30, 2);
        for (const [cx, top, hw] of [[5, 11, 4], [12, 4, 4.5], [20, 7, 4.5], [27, 12, 4]]) {
          for (let yy = top; yy < 25; yy++) {
            const w = (yy - top) / (25 - top) * hw, x0 = Math.round(cx - w), x1 = Math.round(cx + w);
            for (let xx = Math.max(0, x0); xx <= Math.min(31, x1); xx++) {
              p(xx, yy, xx === x0 || xx === x1 ? '#4e342e' : xx < cx ? '#a1887f' : xx > cx ? '#6d4c41' : '#8d6e63');
            }
          }
          p(cx, top, '#ffffff'); p(cx, top + 1, '#f5f5f5'); p(cx, top + 2, '#d7ccc8');
        }
        p(1, 24, '#5d4037', 30, 5); p(1, 24, '#8d6e63', 30, 1); p(1, 28, '#3e2723', 30, 1);
        for (const x of [4, 15, 26]) p(x, 26, '#3e2723');
        break;
      }
      case TILE.CRACK:
      case TILE.CLIFF: {
        // 절벽: 위는 울퉁불퉁한 바위 땅, 아래가 길이면 깎아지른 절벽 면 (어두운 줄무늬)
        const cracked = type === TILE.CRACK;
        fill(cracked ? '#a1907f' : '#8d7b6b');
        specks(36, ['#7a6a5b', '#a1907f', '#6f6052'], 41);
        specks(4, ['#7a6a5b'], 46, 3, 1);
        const open = v => v !== TILE.CLIFF && v !== TILE.CRACK && v !== TILE.TREE;
        if (open(this.tile(x, y - 1))) { p(0, 0, '#b3a291', 32, 3); p(0, 3, '#9c8b7a', 32, 1); }
        if (open(this.tile(x, y + 1))) {
          p(0, 20, '#5d4037', 32, 12);
          p(0, 20, '#795548', 32, 2);
          for (let i = 0; i < 6; i++) p(ri(60 + i, 32), 22 + ri(66 + i, 3), '#3e2723', 1, 9);
          for (let i = 0; i < 5; i++) p(ri(172 + i, 32), 22 + ri(178 + i, 10), '#6d4c41');
        }
        if (open(this.tile(x - 1, y))) p(0, 0, '#6f6052', 2, 32);
        if (open(this.tile(x + 1, y))) p(30, 0, '#6f6052', 2, 32);
        if (cracked) {
          // 쩍 갈라진 금 (부술 수 있어요): 어두운 지그재그 + 밝은 테두리
          let cx = 15;
          for (let cy = 3; cy < 29; cy++) {
            cx = clamp(cx + (cy % 4 === 0 ? 2 : cy % 4 === 2 ? -2 : 0), 6, 26);
            p(cx, cy, '#2b2118', 2, 1); p(cx + 2, cy, '#d7c8b6');
            if (cy === 12) for (let k = 1; k < 7; k++) p(cx - k, cy + (k >> 1), '#2b2118');
            if (cy === 20) for (let k = 1; k < 7; k++) p(cx + 2 + k, cy + (k >> 1), '#2b2118');
          }
        }
        break;
      }
      case TILE.BUSH:
      case TILE.JUNGLE: {
        // 정글 덤불: 둥근 잎 덩어리. 옆이 길이면 그쪽 모서리를 둥글게 깎아 동글동글하게 (길 쪽으로 이끼 흙이 보인다)
        // 얇은 덤불(BUSH)은 연두색 + 가는 나뭇가지: 베면 길이 생긴다
        grass();
        const thin = type === TILE.BUSH;
        const wall = (dx, dy) => { const v = this.tile(x + dx, y + dy); return v === TILE.JUNGLE || v === TILE.BUSH; };
        const L = wall(-1, 0), R = wall(1, 0), U = wall(0, -1), D = wall(0, 1);
        const leaf = thin ? ['#7cb342', '#9ccc65', '#c5e1a5'] : gr.leaf, deep = shade(leaf[0], 0.72);
        const rad = 11;
        for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
          // 모서리 둥글게: 두 옆이 다 길이면 그 모서리를 원으로 깎는다
          const cx = i < rad && !L && (j < rad ? !U : j >= T - rad ? !D : false) ? rad : i >= T - rad && !R && (j < rad ? !U : j >= T - rad ? !D : false) ? T - rad : null;
          if (cx !== null) {
            const cy = j < rad ? rad : T - rad;
            if (Math.hypot(i + 0.5 - cx, j + 0.5 - cy) > rad) continue;
          }
          const edge = (!L && i < 2) || (!R && i > T - 3) || (!U && j < 2) || (!D && j > T - 3);
          const v = nz(i, j, 7), bump = Math.sin((x * T + i) * 0.45) + Math.cos((y * T + j) * 0.45);
          p(i, j, edge ? deep : bump > 1.1 ? leaf[2] : bump > 0.2 ? leaf[1] : v > 0.85 ? leaf[2] : leaf[0]);
        }
        // 둥근 잎 뭉치 (밝은 동그라미)
        for (let k = 0; k < 3; k++) {
          const bx = 6 + ri(300 + k, 20), by = 6 + ri(310 + k, 20);
          blob(bx, by, 4, 4, 0, (dx, dy) => (dx + dy < -0.6 ? '#a5d6a7' : dx + dy < 0.2 ? leaf[2] : null));
        }
        if (r(320) < 0.25) { const fx = 6 + ri(321, 20), fy = 6 + ri(322, 20); p(fx, fy, '#ec407a', 2, 2); p(fx, fy, '#f8bbd0'); } // 정글 꽃
        if (thin) for (const [sx, sy, len] of [[6, 22, 9], [16, 9, 8], [20, 20, 7]]) for (let k = 0; k < len; k++) p(sx + k, sy - (k >> 1), '#6d4c41'); // 가는 나뭇가지
        break;
      }
      case TILE.CHASM: {
        // 낭떠러지: 깊은 골짜기 (아래로 갈수록 어둡다). 옆이 길이면 그쪽 가장자리는 깎아지른 바위 끝 (🌉 다리를 놓으면 건넌다)
        const open = (dx, dy) => { const v = this.tile(x + dx, y + dy); return v !== TILE.CHASM && v !== TILE.BRIDGE; };
        fill('#2b1a12');
        for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) if (nz(i, j, 11) > 0.9) p(i, j, '#3e2a1e');
        if (r(330) < 0.3) p(4 + ri(331, 22), 6 + ri(332, 20), '#4e342e', 3, 1); // 저 아래 돌
        const rock = ['#b9825a', '#9c6b47', '#7a4f33'];
        if (open(0, -1)) { p(0, 0, rock[0], T, 4); p(0, 4, rock[1], T, 3); p(0, 7, rock[2], T, 2); for (let k = 0; k < 6; k++) p(ri(340 + k, 30), 9, rock[2], 2, 1 + ri(350 + k, 3)); }
        if (open(0, 1)) { p(0, T - 3, rock[0], T, 3); p(0, T - 4, '#1a0f0a', T, 1); }
        if (open(-1, 0)) { p(0, 0, rock[1], 3, T); p(3, 0, rock[2], 1, T); }
        if (open(1, 0)) { p(T - 3, 0, rock[1], 3, T); p(T - 4, 0, rock[2], 1, T); }
        break;
      }
      case TILE.SEA: {
        // 깊은 바다: 짙은 파랑 + 흰 물결 (다리를 못 놓는다. 얕은 물(청록)에만 놓는다)
        fill('#1565c0');
        specks(18, ['#1976d2', '#0d47a1'], 360, 2, 1);
        for (let k = 0; k < 2; k++) {
          const wx = ri(370 + k, 24), wy = 6 + k * 14 + ri(380 + k, 5);
          p(wx, wy + 1, '#90caf9'); p(wx + 1, wy, '#e3f2fd', 4, 1); p(wx + 5, wy + 1, '#90caf9');
        }
        break;
      }
      case TILE.STATION: grass(); break; // 텐트/대장간 그림은 Render.drawStation (칸 위로 크게)
      case TILE.CARROT_PLANT: case TILE.APPLE_PLANT: case TILE.CARROT_RIPE: case TILE.APPLE_RIPE:
        grass();
        blob(16, 25, 8, 4, 0, () => '#6d4c41'); blob(16, 16, 6, 7, 0, () => '#43a047');
        break;
      case TILE.SAPLING: {
        // 묘목: 흙 둔덕 + 가는 줄기 + 잎 두 장
        grass();
        blob(16, 27, 8, 3.5, 0, (dx, dy) => (dy < -0.3 ? '#8d6e63' : '#6d4c41'));
        p(15, 10, '#558b2f', 2, 16); p(15, 10, '#7cb342', 1, 16);
        blob(11, 12, 4.5, 2.5, 0, (dx, dy) => (dy < -0.2 && dx < 0.3 ? '#a5d6a7' : '#66bb6a'));
        blob(21, 8, 4.5, 2.5, 0, (dx, dy) => (dy < -0.2 && dx > -0.3 ? '#81c784' : '#43a047'));
        break;
      }
      case TILE.CHEST: {
        // 보물 상자: 나무 상자 + 금테 + 자물쇠, 반짝
        grass();
        p(4, 27, 'rgba(0,0,0,.22)', 25, 3);
        p(4, 13, '#8d5a2b', 24, 15); p(5, 13, '#a06a35', 1, 15);
        p(4, 19, '#6d4321', 24, 1); p(4, 24, '#6d4321', 24, 1);
        p(5, 6, '#a86d36', 22, 1); p(4, 7, '#a86d36', 24, 6); p(5, 7, '#c08a50', 22, 1);
        p(4, 12, '#ffca28', 24, 2); p(4, 6, '#ffca28', 2, 22); p(26, 6, '#ffca28', 2, 22);
        p(5, 6, '#fff59d', 1, 22); p(27, 6, '#f9a825', 1, 22);
        p(14, 11, '#f9a825', 5, 7); p(15, 12, '#fff59d', 3, 5); p(16, 14, '#5d4037', 1, 2);
        p(25, 2, '#fff'); p(24, 3, '#fff', 3, 1); p(25, 4, '#fff'); p(2, 6, '#fffde7');
        break;
      }
      default: if (GROWING.has(type)) { grass(); blob(16, 25, 8, 4, 0, () => '#6d4c41'); blob(16, 20, 3, 4, 0, () => '#7cb342'); } break; // HOUSE, DOOR 는 drawHouse 에서 한 번에 그린다
    }
  },

  // ============ 새 그림체 (캐릭터와 같은 매끈한 그림 + 진한 테두리) ============
  // 월드 좌표 (한 칸 32) 로 그린다. 조각 캔버스는 화면 배율만큼 크게 만들어 선명하다
  // bare: 땅 없이 그 위의 것만 (블록 아이템 그림)
  drawTileHD(g, x, y, type, region, bare = false) {
    const gr = GROUND[region] || GROUND.DEFAULT;
    const X = x * T, Y = y * T;
    const OL = '#5a4032';
    const r = k => hash(x, y, k);
    const nb = (dx, dy) => (bare ? null : this.tile(x + dx, y + dy));
    const path = (fill, fn, stroke = 'auto', lw = 0.75) => {
      g.beginPath(); fn();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke === 'auto' ? inkOf(fill) : stroke; g.lineWidth = lw; g.stroke(); }
    };
    const circle = (cx, cy, rr) => () => g.arc(X + cx, Y + cy, rr, 0, Math.PI * 2);
    const oval = (cx, cy, rx, ry, rot = 0) => () => g.ellipse(X + cx, Y + cy, rx, ry, rot, 0, Math.PI * 2);
    const rrect = (x0, y0, w, h, rr) => () => g.roundRect(X + x0, Y + y0, w, h, rr);
    const lin = (y0, y1, c0, c1) => { const gg = g.createLinearGradient(0, Y + y0, 0, Y + y1); gg.addColorStop(0, c0); gg.addColorStop(1, c1); gg._base = c1; return gg; };
    const rad = (cx, cy, r0, c0, c1) => { const gg = g.createRadialGradient(X + cx - r0 * 0.35, Y + cy - r0 * 0.4, r0 * 0.1, X + cx, Y + cy, r0 * 1.1); gg.addColorStop(0, c0); gg.addColorStop(1, c1); gg._base = c1; return gg; };
    g.lineJoin = 'round';
    g.lineCap = 'round';

    // ---------- 땅 ----------
    const ground = (c0) => { g.fillStyle = c0; g.fillRect(X, Y, T, T); };
    // ⚒️ 대장간 땅: 풀밭 위에 은은하게 다져진 흙빛 + 드문드문 납작돌 (배경처럼. 가장자리는 풀밭으로 번진다)
    const yardTint = e => {
      const col = '222,200,150', A = 0.5, soft = 1.5 * T;
      const at = (px, py) => { // 가장자리까지 거리 (모서리는 둥글게) → 진하기
        const dx = Math.max(0, soft - Math.min(e.l * T + px, e.r * T + T - px)), dy = Math.max(0, soft - Math.min(e.t * T + py, e.b * T + T - py));
        const k = clamp(1 - Math.hypot(dx, dy) / soft, 0, 1);
        return A * k * k * (3 - 2 * k);
      };
      if (Math.min(e.l, e.r, e.t, e.b) >= 2) { g.fillStyle = `rgba(${col},${A})`; g.fillRect(X, Y, T, T); }
      else for (let j = 0; j < T; j += 2) for (let i = 0; i < T; i += 2) { const a = at(i + 1, j + 1); if (a > 0.004) { g.fillStyle = `rgba(${col},${a.toFixed(3)})`; g.fillRect(X + i, Y + j, 2, 2); } }
      const k = at(T / 2, T / 2) / A;
      if (k > 0.25 && r(400) < 0.3) { // 납작돌
        g.globalAlpha = 0.5 * k;
        path('#cfc3a6', oval(9 + r(401) * 14, 9 + r(402) * 14, 5 + r(403) * 3, 3.2 + r(404) * 1.6, r(405) - 0.5), '#b5a988', 0.5);
        if (r(406) < 0.5) path('#cfc3a6', oval(6 + r(407) * 20, 23 + r(408) * 4, 2.6, 1.8), '#b5a988', 0.5);
        g.globalAlpha = 1;
      }
    };
    // 🥕 밭: 갈아 놓은 흙 (가장자리는 부드럽게) + 가로 이랑
    const fieldTint = e => {
      const soft = 1.1 * T, at = (px, py) => {
        const dx = Math.max(0, soft - Math.min(e.l * T + px, e.r * T + T - px)), dy = Math.max(0, soft - Math.min(e.t * T + py, e.b * T + T - py));
        const k = clamp(1 - Math.hypot(dx, dy) / soft, 0, 1);
        return k * k * (3 - 2 * k);
      };
      for (let j = 0; j < T; j += 2) for (let i = 0; i < T; i += 2) {
        const a = 0.88 * at(i + 1, j + 1);
        if (a > 0.004) { g.fillStyle = `rgba(158,108,68,${a.toFixed(3)})`; g.fillRect(X + i, Y + j, 2, 2); }
      }
      // 이랑: 칸이 이어지는 물결 줄 (그늘 + 햇빛)
      const wave = (px, k) => k + Math.sin((x * T + px) * 0.05 + (y * 2 + k / 16) * 1.3) * 0.9;
      for (const [off, col, lw] of [[5, '104,66,38', 3.4], [8.4, '203,157,112', 1.8]]) for (let k = off; k < T; k += 16) for (let px = 0; px < T; px += 4) {
        const a = 0.62 * at(px + 2, k);
        if (a < 0.01) continue;
        g.strokeStyle = `rgba(${col},${a.toFixed(3)})`; g.lineWidth = lw; g.lineCap = 'butt';
        g.beginPath(); g.moveTo(X + px, Y + wave(px, k)); g.lineTo(X + px + 4, Y + wave(px + 4, k)); g.stroke();
      }
      if (at(T / 2, T / 2) > 0.6) for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? 'rgba(92,58,34,.5)' : 'rgba(214,172,128,.6)'; g.beginPath(); g.arc(X + 3 + r(410 + k) * 26, Y + 3 + r(420 + k) * 26, 0.9, 0, 7); g.fill(); }
    };
    const grass = () => {
      if (bare) return;
      const [g0, g1, g2] = gr.grass;
      ground(g0);
      // 구역 경계를 둥글게: 두 옆이 같은 다른 구역이면 그 모서리를 그 구역 색으로 둥글게 채운다 (계단 대신 부드러운 곡선)
      if (region != null) {
        for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const a = this.region(x + dx, y), b = this.region(x, y + dy);
          if (a === region || a !== b || !GROUND[a] || x + dx < 0 || x + dx >= this.w || y + dy < 0 || y + dy >= this.h) continue;
          const cx = X + (dx > 0 ? T : 0), cy = Y + (dy > 0 ? T : 0), rr = 14;
          g.beginPath();
          g.moveTo(cx, cy);
          g.lineTo(cx - dx * rr, cy);
          g.arc(cx - dx * rr, cy - dy * rr, rr, dy > 0 ? Math.PI / 2 : -Math.PI / 2, dx > 0 ? 0 : Math.PI, (dx > 0) === (dy > 0));
          g.closePath();
          g.fillStyle = GROUND[a].grass[0];
          g.fill();
        }
      }
      if (!bare) {
        const O = edgeSides(nb, v => v === TILE.SAND);
        if (O) edgeFill(g, X, Y, x, y, O, 2.8, 8, () => gr.sand[0]);
      }
      // 연한 풀밭 무늬 (칸 안쪽에만)
      g.globalAlpha = 0.45;
      path(g2, oval(9 + r(1) * 14, 9 + r(2) * 14, 5 + r(3) * 3, 3 + r(4) * 2), null);
      g.globalAlpha = 0.35;
      path(g1, oval(9 + r(5) * 14, 9 + r(6) * 14, 4 + r(7) * 3, 2.5 + r(8) * 1.5), null);
      g.globalAlpha = 1;
      // 풀잎 (ʌ 모양)
      g.strokeStyle = shade(g0, 0.78);
      g.lineWidth = 0.68;
      for (let k = 0; k < 3; k++) {
        const bx = X + 5 + r(20 + k) * 22, by = Y + 7 + r(30 + k) * 20;
        g.beginPath(); g.moveTo(bx - 1.6, by); g.lineTo(bx - 0.6, by - 3); g.moveTo(bx + 0.4, by); g.lineTo(bx + 1.4, by - 3.4); g.stroke();
      }
      // 아주 작은 꽃 (가끔)
      if (r(40) < 0.12) {
        const fx = X + 6 + r(41) * 20, fy = Y + 6 + r(42) * 20;
        g.fillStyle = r(43) < 0.5 ? '#ffffff' : '#fff59d';
        for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(fx + Math.cos(k * 1.57) * 1.1, fy + Math.sin(k * 1.57) * 1.1, 0.9, 0, 7); g.fill(); }
        g.fillStyle = '#ffb300'; g.beginPath(); g.arc(fx, fy, 0.6, 0, 7); g.fill();
      }
      const yd = Crew.yard(x, y);
      if (yd) yardTint(yd);
      const fd = Farm.field(x, y);
      if (fd) fieldTint(fd);
    };
    const WET = new Set([TILE.WATER, TILE.SEA, TILE.BRIDGE, TILE.CHASM]);
    const water = (c0, c1, foam = true) => {
      if (bare) return;
      // 칸마다 같은 줄무늬가 생기지 않게 한 색 + 월드 위치로 이어지는 큰 얼룩
      g.fillStyle = c0;
      g.fillRect(X, Y, T, T);
      g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip();
      g.globalAlpha = 0.22; g.fillStyle = c1;
      for (const [ox, oy] of [[0, 0], [T, 0], [0, T], [T, T]]) {
        const bx = Math.floor((X + ox) / T), by = Math.floor((Y + oy) / T);
        g.beginPath(); g.ellipse(bx * T + hash(bx, by, 7) * 10, by * T + hash(bx, by, 8) * 10, 12 + hash(bx, by, 9) * 8, 7 + hash(bx, by, 10) * 5, 0, 0, Math.PI * 2); g.fill();
      }
      g.restore();
      // 물결 (⌒⌒)
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = 0.75;
      for (let k = 0; k < 2; k++) {
        const wx = X + 5 + r(150 + k) * 16, wy = Y + 8 + k * 12 + r(160 + k) * 4;
        g.beginPath(); g.arc(wx, wy + 2, 2.2, Math.PI * 1.15, Math.PI * 1.85); g.arc(wx + 4, wy + 2, 2.2, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      }
      if (r(170) < 0.4) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(X + 4 + r(171) * 24, Y + 4 + r(172) * 24, 0.8, 0, 7); g.fill(); }
      shore(c0);
    };
    // 물가: 줄 없이 땅이 구불구불 물 쪽으로 조금 들어오고, 그 앞은 점점 밝아지는 얕은 물 (모서리는 둥글게).
    // 찰랑이는 거품은 Render.drawShore 가 매 장면 그린다
    const landColor = v => (v === TILE.SAND ? gr.sand[0] : v === TILE.PATH ? '#d9b483' : gr.grass[0]);
    const notWet = v => v != null && !WET.has(v) && v !== TILE.HOUSE && v !== TILE.DOOR;
    const shore = c0 => {
      const O = edgeSides(nb, notWet);
      if (!O) return;
      const sh = shade(c0, 1.45), mix = (a) => mixHex(c0, sh, a);
      for (const [d, col] of [[11, mix(0.22)], [7.6, mix(0.45)], [4.9, mix(0.72)]]) edgeFill(g, X, Y, x, y, O, d, 13, () => col);
      edgeFill(g, X, Y, x, y, O, 3.5, 13, v => shade(landColor(v), 0.86));
      edgeFill(g, X, Y, x, y, O, 2.4, 13, v => landColor(v));
    };
    const chasm = () => {
      g.fillStyle = lin(0, T, '#3a2417', '#140b06');
      g.fillRect(X, Y, T, T);
      if (r(330) < 0.3) path('#4e342e', oval(6 + r(331) * 20, 10 + r(332) * 16, 2.5, 1.2), null);
      const open = (dx, dy) => { const v = nb(dx, dy); return v != null && v !== TILE.CHASM && v !== TILE.BRIDGE; };
      // 길 쪽 가장자리: 바위 턱 (둥근 끝)
      if (open(0, -1)) { path(lin(0, 9, '#c8946a', '#8a5a3a'), rrect(-0.5, -3, T + 1, 11, 3)); }
      if (open(0, 1)) path('#b9825a', rrect(-0.5, T - 3, T + 1, 4, 1.5));
      if (open(-1, 0)) path('#a8744f', rrect(-1, -0.5, 4, T + 1, 1.5));
      if (open(1, 0)) path('#a8744f', rrect(T - 3, -0.5, 4, T + 1, 1.5));
    };

    switch (type) {
      case TILE.GRASS: case TILE.STATION: grass(); break;
      case TILE.SAND: {
        if (bare) break;
        const [s0, s1, s2] = gr.sand;
        ground(s0);
        g.fillStyle = s1;
        for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(X + 3 + r(60 + k) * 26, Y + 3 + r(70 + k) * 26, 0.7, 0, 7); g.fill(); }
        if (r(80) < 0.5) path(s2, oval(6 + r(81) * 20, 6 + r(82) * 20, 2.2, 1.5), shade(s0, 0.75), 0.48);
        break;
      }
      case TILE.PORTAL:
      case TILE.PATH: {
        if (bare) break;
        ground('#d9b483');
        for (let k = 0; k < 3; k++) path('#c49a63', oval(6 + r(185 + k) * 20, 6 + r(188 + k) * 20, 2.4, 1.6), null);
        g.fillStyle = '#e8c999';
        for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(X + 3 + r(190 + k) * 26, Y + 3 + r(195 + k) * 26, 0.6, 0, 7); g.fill(); }
        break;
      }
      case TILE.WATER: {
        water(gr.water[0], gr.water[1]);
        // 6탄 바다의 얕은 물 = 끊어진 다리: 양쪽 기둥 (여기에 🌉 다리를 놓아요)
        if (region === REGION.SEA && !bare) {
          const horiz = nb(-1, 0) === TILE.SAND || nb(1, 0) === TILE.SAND;
          for (const [gx, gy] of horiz ? [[3, 5], [29, 5], [3, 27], [29, 27]] : [[5, 3], [27, 3], [5, 29], [27, 29]]) path('#8d6e63', circle(gx, gy, 2.6));
        }
        break;
      }
      case TILE.SEA: if (region === REGION.ISLE) water(gr.water[0], gr.water[1]); else water('#0d47a1', '#1e88e5', false); break; // 🏝️ 섬 둘레는 한 가지 물색
      case TILE.CHASM: chasm(); break;
      case TILE.FLOWER: {
        grass();
        if (TileArt.draw(g, X, Y, ['flower_red', 'flower_yellow', 'flower_pink'][Math.floor(r(9) * 3) % 3], 21, 23, 29)) break;
        const fx = 10 + r(7) * 12, fy = 9 + r(8) * 9, color = r(9) > 0.5 ? '#ef5350' : '#ffca28';
        g.strokeStyle = '#2e7d32'; g.lineWidth = 0.95;
        g.beginPath(); g.moveTo(X + fx, Y + fy + 3); g.quadraticCurveTo(X + fx + 1, Y + fy + 9, X + fx, Y + fy + 13); g.stroke();
        path('#66bb6a', oval(fx + 3, fy + 9, 3, 1.4, -0.5), '#2e7d32', 0.54);
        path('#66bb6a', oval(fx - 3, fy + 11, 3, 1.4, 0.5), '#2e7d32', 0.54);
        for (let k = 0; k < 5; k++) {
          const a = k * Math.PI * 2 / 5 - Math.PI / 2;
          path(color, circle(fx + Math.cos(a) * 3.2, fy + Math.sin(a) * 3.2, 2.7), shade(color, 0.6), 0.54);
        }
        path('#fff59d', circle(fx, fy, 2), '#f9a825', 0.54);
        break;
      }
      case TILE.TREE: case TILE.LOCK_TREE: case TILE.GOLD_TREE: {
        grass();
        if (type === TILE.TREE && region === REGION.ISLE) { // 🌴 섬마을: 야자나무
          path('rgba(0,0,0,.18)', oval(17, 29, 9, 2.4), null);
          for (let k = 0; k < 6; k++) path(k % 2 ? '#a1744a' : '#b98a5c', rrect(14.6 - Math.sin(k * 0.5) * 2, 25 - k * 3, 4.6 - k * 0.25, 3.8, 1.2), '#6d4321', 0.5);
          for (const [a, l] of [[0.35, 11], [2.8, 11], [-0.45, 11.5], [-2.7, 11.5], [-1.2, 9], [-1.95, 9]])
            path(a > 0 ? '#388e3c' : '#4caf50', oval(14.5 + Math.cos(a) * l * 0.55, 9.5 + Math.sin(a) * l * 0.55, l * 0.6, 2.3, a), '#1b5e20', 0.6);
          for (const [x0, y0] of [[12.6, 11.6], [16.4, 11.8]]) path('#795548', circle(x0, y0, 1.7), '#4e342e', 0.5);
          break;
        }
        const gold = type === TILE.GOLD_TREE;
        const leaf = gold ? ['#f9a825', '#ffd54f', '#fff59d'] : gr.leaf;
        path('rgba(0,0,0,.18)', oval(16, 29, 10, 2.6), null);
        if (TileArt.draw(g, X, Y, gold ? 'gold_tree' : type === TILE.LOCK_TREE ? 'lock_tree' : `tree${Math.floor(r(5) * 3) % 3}`, 32, 32, 31.5)) break;
        path(lin(18, 30, '#9c6a40', '#6d4321'), rrect(12.5, 17, 7, 12.5, 2.5));
        // 잎: 동그라미 네 개를 합친 뭉게구름 (바깥 테두리 한 줄)
        const balls = [[16, 11, 10], [8.5, 15, 7], [23.5, 15, 7], [16, 5.5, 7]];
        g.fillStyle = shade(leaf[0], 0.5);
        for (const [cx, cy, rr] of balls) { g.beginPath(); g.arc(X + cx, Y + cy, rr + 0.75, 0, 7); g.fill(); }
        for (const [cx, cy, rr] of balls) { g.fillStyle = rad(cx, cy, rr, leaf[2], leaf[0]); g.beginPath(); g.arc(X + cx, Y + cy, rr, 0, 7); g.fill(); }
        // 아래쪽 그늘 + 반짝 잎
        g.fillStyle = 'rgba(0,40,0,.14)';
        g.beginPath(); g.ellipse(X + 16, Y + 18.5, 13, 3.2, 0, 0, Math.PI); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)';
        g.beginPath(); g.ellipse(X + 11, Y + 6.5, 3, 1.6, -0.5, 0, 7); g.fill();
        if (gold) { g.fillStyle = '#fff'; for (const [sx, sy] of [[24, 4], [7, 12], [20, 13]]) { g.beginPath(); g.arc(X + sx, Y + sy, 0.9, 0, 7); g.fill(); } }
        if (type === TILE.LOCK_TREE) {
          // 자물쇠 (보스를 잡으면 열린다)
          g.strokeStyle = '#424242'; g.lineWidth = 1.09;
          g.beginPath(); g.arc(X + 16, Y + 12, 3, Math.PI, 0); g.stroke();
          path('#fbc02d', rrect(11.5, 12, 9, 7, 1.5));
          path('#3e2723', circle(16, 15, 1), null);
        }
        break;
      }
      case TILE.ROCK: {
        grass();
        path('rgba(0,0,0,.18)', oval(16, 28.5, 12, 2.5), null);
        // 바위 칸은 꽉 채운 돌무더기 무늬 (옆 바위 칸과 이어진다). 바위가 없는 쪽 모서리만 둥글게
        if (TileArt.img.rockfill) {
          const R = t => this.tile(x + t[0], y + t[1]) === TILE.ROCK;
          const u = R([0, -1]), d = R([0, 1]), lf = R([-1, 0]), rt = R([1, 0]), rad = 11;
          g.save(); g.beginPath();
          g.roundRect(X, Y, T, T, [!u && !lf ? rad : 0, !u && !rt ? rad : 0, !d && !rt ? rad : 0, !d && !lf ? rad : 0]);
          g.clip();
          // 그림 한 장 = 2 x 2 칸 (돌이 크게 보인다, 2칸마다 되풀이되어 이어진다)
          const im = TileArt.img.rockfill, hw = im.width / 2, hh = im.height / 2;
          g.drawImage(im, (x & 1) * hw, (y & 1) * hh, hw, hh, X, Y, T, T);
          // 바위가 없는 쪽 가장자리: 아래/오른쪽은 그늘, 위/왼쪽은 밝게 (솟아 보인다)
          const edge = (on, x0, y0, x1, y1, c) => { if (on) return; const gg = g.createLinearGradient(X + x0, Y + y0, X + x1, Y + y1); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(X, Y, T, T); };
          edge(d, 0, T, 0, T - 7, 'rgba(40,30,30,.45)');
          edge(rt, T, 0, T - 5, 0, 'rgba(40,30,30,.3)');
          edge(u, 0, 0, 0, 5, 'rgba(255,255,255,.35)');
          edge(lf, 0, 0, 4, 0, 'rgba(255,255,255,.2)');
          g.restore();
          break;
        }
        if (TileArt.draw(g, X, Y, `rock${Math.floor(r(5) * 3) % 3}`, 30, 27, 30.5)) break;
        g.beginPath();
        g.moveTo(X + 4, Y + 26); g.bezierCurveTo(X + 1, Y + 16, X + 6, Y + 7, X + 14, Y + 7);
        g.bezierCurveTo(X + 22, Y + 5, X + 30, Y + 12, X + 29, Y + 22); g.quadraticCurveTo(X + 29, Y + 28, X + 22, Y + 28); g.lineTo(X + 9, Y + 28); g.quadraticCurveTo(X + 4, Y + 28, X + 4, Y + 26);
        g.fillStyle = rad(14, 14, 15, '#d5dbe1', '#7d8792'); g.fill();
        g.strokeStyle = '#59616b'; g.lineWidth = 0.75; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(X + 12, Y + 11, 4, 2, -0.4, 0, 7); g.fill();
        g.strokeStyle = 'rgba(58,38,24,.55)'; g.lineWidth = 0.61;
        g.beginPath(); g.moveTo(X + 18, Y + 14); g.lineTo(X + 21, Y + 18); g.lineTo(X + 20, Y + 22); g.stroke();
        break;
      }
      case TILE.CLOVER: case TILE.LUCKY: {
        grass();
        const lucky = type === TILE.LUCKY;
        const leafAt = (cx, cy, ang, sz, fill) => {
          g.save(); g.translate(X + cx, Y + cy); g.rotate(ang);
          g.beginPath(); g.moveTo(0, 0);
          g.bezierCurveTo(-sz * 0.95, -sz * 0.25, -sz * 0.8, -sz * 1.25, 0, -sz * 0.85);
          g.bezierCurveTo(sz * 0.8, -sz * 1.25, sz * 0.95, -sz * 0.25, 0, 0);
          g.fillStyle = fill; g.fill(); g.strokeStyle = '#1b5e20'; g.lineWidth = 0.54; g.stroke();
          g.restore();
        };
        // 구석 작은 세잎
        const sx = r(13) > 0.5 ? 7 : 25, sy = r(15) > 0.5 ? 7 : 25;
        for (const a of [0, -2.1, 2.1]) leafAt(sx, sy, a, 3.2, '#66bb6a');
        // 가운데 큰 클로버 (세잎과 네잎은 크기/색이 똑같고 잎 수만 다르다)
        const cx = 15 + r(11) * 2, cy = 15 + r(12) * 2;
        if (TileArt.draw(g, X + cx - 16, Y, `${lucky ? 'lucky' : 'clover'}${Math.floor(r(23) * 2) % 2}`, 19, 19, cy + 9.5)) break;
        g.strokeStyle = '#2e7d32'; g.lineWidth = 0.82;
        g.beginPath(); g.moveTo(X + cx, Y + cy); g.quadraticCurveTo(X + cx + 2, Y + cy + 6, X + cx + 1, Y + cy + 10); g.stroke();
        const angs = lucky ? [0, Math.PI / 2, Math.PI, -Math.PI / 2] : [0, -2.1, 2.1];
        for (const a of angs) leafAt(cx, cy, a, 6.4, '#43a047');
        for (const a of angs) { g.save(); g.translate(X + cx, Y + cy); g.rotate(a); g.fillStyle = 'rgba(200,240,200,.6)'; g.beginPath(); g.ellipse(0, -3.4, 1.4, 0.8, 0, 0, 7); g.fill(); g.restore(); }
        if (!lucky && r(21) < 0.15) { // 흰 토끼풀 꽃
          const fx = r(22) > 0.5 ? 26 : 5, fy = 26;
          for (let k = 0; k < 6; k++) path('#ffffff', circle(fx + Math.cos(k) * 1.6, fy + Math.sin(k) * 1.6, 1.3), null);
          path('#f8bbd0', circle(fx, fy, 0.9), null);
        }
        break;
      }
      case TILE.CLIFF: case TILE.CRACK: {
        const cracked = type === TILE.CRACK;
        const open = v => v != null && v !== TILE.CLIFF && v !== TILE.CRACK && v !== TILE.TREE;
        const U = open(nb(0, -1)), D = open(nb(0, 1)), L = open(nb(-1, 0)), R = open(nb(1, 0));
        // 윗면 (바위 땅). 3D 그림이 있으면 2 x 2 칸마다 되풀이되는 판판한 바위 무늬 (이어진다)
        const top = TileArt.img.clifftop;
        TileArt.start();
        if (top) {
          g.save(); g.beginPath(); g.roundRect(X, Y, T, T, [U && L ? 5 : 0, U && R ? 5 : 0, D && R ? 5 : 0, D && L ? 5 : 0]); g.clip();
          g.drawImage(top, (x & 1) * top.width / 2, (y & 1) * top.height / 2, top.width / 2, top.height / 2, X, Y, T, T);
          if (cracked) { g.fillStyle = 'rgba(255,240,220,.18)'; g.fillRect(X, Y, T, T); }
          g.restore();
        } else {
          g.fillStyle = lin(0, T, cracked ? '#c1ab94' : '#b09a84', cracked ? '#a38c75' : '#937d68');
          g.beginPath(); g.roundRect(X, Y, T, T, [U && L ? 5 : 0, U && R ? 5 : 0, D && R ? 5 : 0, D && L ? 5 : 0]); g.fill();
          g.fillStyle = 'rgba(255,255,255,.18)';
          for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(X + 6 + r(41 + k) * 20, Y + 5 + r(44 + k) * 12, 2.5, 1.2, 0, 0, 7); g.fill(); }
        }
        // 길 쪽 아래: 깎아지른 절벽 면 (3D: 윗면 바위 무늬를 어둡게 + 세로 결, 옆 칸과 이어진다)
        if (D && top) {
          g.save(); g.beginPath(); g.roundRect(X - 0.3, Y + 18, T + 0.6, 14.3, [0, 0, R ? 4 : 0, L ? 4 : 0]); g.clip();
          g.drawImage(top, (x & 1) * top.width / 2, top.height / 2, top.width / 2, top.height / 4, X, Y + 18, T, 14.3);
          const sh = g.createLinearGradient(0, Y + 18, 0, Y + T);
          sh.addColorStop(0, 'rgba(70,35,15,.45)'); sh.addColorStop(1, 'rgba(40,20,8,.72)');
          g.fillStyle = sh; g.fillRect(X - 1, Y + 18, T + 2, 15);
          g.strokeStyle = 'rgba(30,14,6,.35)'; g.lineWidth = 1.1;
          for (let k = 0; k < 4; k++) { const lx = X + 4 + k * 8 + r(60 + k) * 3; g.beginPath(); g.moveTo(lx, Y + 21); g.lineTo(lx + 0.6, Y + 31); g.stroke(); }
          g.fillStyle = 'rgba(255,230,200,.35)'; g.fillRect(X - 1, Y + 18, T + 2, 1.2); // 윗가장자리 밝게
          g.restore();
        } else if (D) {
          g.fillStyle = lin(19, T, '#7a5a43', '#4e3626');
          g.beginPath(); g.roundRect(X - 0.3, Y + 19, T + 0.6, 13.3, [0, 0, R ? 4 : 0, L ? 4 : 0]); g.fill();
          g.strokeStyle = 'rgba(40,24,14,.6)'; g.lineWidth = 0.68;
          for (let k = 0; k < 4; k++) { const lx = X + 4 + k * 8 + r(60 + k) * 3; g.beginPath(); g.moveTo(lx, Y + 22); g.lineTo(lx + 0.5, Y + 30); g.stroke(); }
          g.strokeStyle = '#4e3626'; g.lineWidth = 0.75; g.beginPath(); g.moveTo(X, Y + 19); g.lineTo(X + T, Y + 19); g.stroke();
        }
        g.strokeStyle = '#6b5442'; g.lineWidth = 0.82;
        g.beginPath();
        if (U) { g.moveTo(X, Y + 0.6); g.lineTo(X + T, Y + 0.6); }
        if (D) { g.moveTo(X, Y + T - 0.6); g.lineTo(X + T, Y + T - 0.6); }
        if (L) { g.moveTo(X + 0.6, Y); g.lineTo(X + 0.6, Y + T); }
        if (R) { g.moveTo(X + T - 0.6, Y); g.lineTo(X + T - 0.6, Y + T); }
        g.stroke();
        if (cracked) {
          // 쩍 갈라진 금 (부술 수 있어요)
          g.strokeStyle = '#2b2118'; g.lineWidth = 1.09;
          g.beginPath(); g.moveTo(X + 16, Y + 3); g.lineTo(X + 13, Y + 9); g.lineTo(X + 18, Y + 14); g.lineTo(X + 14, Y + 20); g.lineTo(X + 17, Y + 27);
          g.moveTo(X + 18, Y + 14); g.lineTo(X + 23, Y + 16); g.moveTo(X + 13, Y + 9); g.lineTo(X + 8, Y + 11); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.48;
          g.beginPath(); g.moveTo(X + 17.2, Y + 3); g.lineTo(X + 14.2, Y + 9); g.lineTo(X + 19.2, Y + 14); g.stroke();
        }
        break;
      }
      case TILE.BUSH: case TILE.JUNGLE: {
        grass();
        const thin = type === TILE.BUSH;
        const wall = v => v === TILE.JUNGLE || v === TILE.BUSH;
        const L = wall(nb(-1, 0)), R = wall(nb(1, 0)), U = wall(nb(0, -1)), D = wall(nb(0, 1));
        const leaf = thin ? ['#7cb342', '#9ccc65', '#c5e1a5'] : gr.leaf;
        const rr = 10, ex = 0.4;
        const corner = [!U && !L ? rr : 0, !U && !R ? rr : 0, !D && !R ? rr : 0, !D && !L ? rr : 0];
        const box = (ins) => { const l = L ? -ex : ins, t = U ? -ex : ins, rr2 = R ? -ex : ins, b = D ? -ex : ins; g.beginPath(); g.roundRect(X + l, Y + t, T - l - rr2, T - t - b, corner.map(c => Math.max(0, c - ins))); };
        // 3D 덤불 무늬 (그림 한 장 = 2 x 2 칸, 옆 칸과 이어진다). 얇은 덤불(벨 수 있는 곳)은 밝게 + 잔가지
        const hedge = TileArt.img.hedge;
        TileArt.start();
        if (hedge) {
          box(0.4); g.save(); g.clip();
          g.drawImage(hedge, (x & 1) * hedge.width / 2, (y & 1) * hedge.height / 2, hedge.width / 2, hedge.height / 2, X, Y, T, T);
          if (thin) { g.fillStyle = 'rgba(230,255,160,.32)'; g.fillRect(X, Y, T, T); }
          const edge = (on, x0, y0, x1, y1, c) => { if (on) return; const gg = g.createLinearGradient(X + x0, Y + y0, X + x1, Y + y1); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gg; g.fillRect(X, Y, T, T); };
          edge(D, 0, T, 0, T - 6, 'rgba(10,40,10,.5)');
          edge(R, T, 0, T - 4, 0, 'rgba(10,40,10,.3)');
          edge(U, 0, 0, 0, 4, 'rgba(255,255,220,.3)');
          g.restore();
          if (thin) { g.strokeStyle = '#6d4c41'; g.lineWidth = 0.95; for (const [sx, sy, len] of [[6, 22, 9], [16, 10, 8]]) { g.beginPath(); g.moveTo(X + sx, Y + sy); g.lineTo(X + sx + len, Y + sy - len / 2); g.stroke(); } }
          break;
        }
        box(0.4); g.fillStyle = shade(leaf[0], 0.5); g.fill();
        box(1.2); g.fillStyle = lin(0, T, leaf[1], leaf[0]); g.fill();
        // 둥근 잎 뭉치 + 반짝
        for (let k = 0; k < 4; k++) {
          const bx = 7 + r(300 + k) * 18, by = 7 + r(310 + k) * 18;
          g.fillStyle = shade(leaf[0], 0.82); g.beginPath(); g.arc(X + bx, Y + by + 1, 4.2, 0, Math.PI); g.fill();
          g.fillStyle = leaf[2]; g.beginPath(); g.arc(X + bx, Y + by, 3.6, Math.PI, 0); g.fill();
          g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(X + bx - 1.2, Y + by - 1.2, 1, 0, 7); g.fill();
        }
        if (!thin && r(320) < 0.25) { const fx = 7 + r(321) * 18, fy = 7 + r(322) * 18; for (let k = 0; k < 5; k++) path('#f06292', circle(fx + Math.cos(k * 1.26) * 1.5, fy + Math.sin(k * 1.26) * 1.5, 1.3), null); path('#fff59d', circle(fx, fy, 0.8), null); }
        if (thin) { g.strokeStyle = '#6d4c41'; g.lineWidth = 0.82; for (const [sx, sy, len] of [[6, 22, 9], [16, 10, 8]]) { g.beginPath(); g.moveTo(X + sx, Y + sy); g.lineTo(X + sx + len, Y + sy - len / 2); g.stroke(); } }
        break;
      }
      case TILE.BRICK: {
        if (!bare) grass();
        if (TileArt.fill(g, X, Y, 'brick')) break;
        path('#e8d8b8', rrect(1, 1, 30, 30, 3), 'auto', 0.75);
        for (let row = 0; row < 4; row++) {
          const by = 2 + row * 7, off = row % 2 ? 0 : 7;
          for (let bx = off - 14; bx < 30; bx += 14) {
            const x0 = Math.max(2, bx + 2), x1 = Math.min(30, bx + 14);
            if (x1 - x0 < 3) continue;
            const base = shade('#c0603f', 0.9 + hash(x * 7 + bx, y * 5 + row, 91) * 0.2);
            path(base, rrect(x0, by, x1 - x0 - 0.8, 6, 1.4), '#7a3524', 0.48);
            g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(X + x0 + 1, Y + by + 1, x1 - x0 - 3, 1);
          }
        }
        break;
      }
      case TILE.GATE: {
        if (!bare) grass();
        if (TileArt.fill(g, X, Y, 'gate')) break;
        for (const [gx, w] of [[5, 7.5], [12.8, 7.5], [20.6, 7]]) path(lin(1, 31, '#c08a50', '#8d5a2b'), rrect(gx, 1, w, 30, [3, 3, 1, 1]), 'auto', 0.68);
        for (const by of [6, 22]) { path('#5d4037', rrect(4.5, by, 23.5, 3.4, 1.2), 'auto', 0.61); g.fillStyle = '#e0e0e0'; for (const rx of [7, 25]) { g.beginPath(); g.arc(X + rx, Y + by + 1.7, 0.8, 0, 7); g.fill(); } }
        path('#ffca28', circle(23, 15.5, 1.6), '#8d6e00', 0.48);
        break;
      }
      case TILE.BRIDGE: {
        if (!bare) {
          const base = World.base && World.base[y * this.w + x];
          if (region === REGION.CANYON) chasm();
          else if (base === TILE.SEA) water('#0d47a1', '#1e88e5', false);
          else water(gr.water[0], gr.water[1], false);
        }
        if (TileArt.fill(g, X, Y, 'bridge')) break;
        path('rgba(0,0,0,.25)', rrect(0, 7, T, 21, 2), null);
        for (let k = 0; k < 4; k++) path(lin(5, 27, '#c9925a', '#946238'), rrect(k * 8 + 0.4, 5, 7.2, 22, 1.6), 'auto', 0.61);
        for (const by of [1.5, 26.5]) path('#7a5238', rrect(-0.3, by, T + 0.6, 4, 2), 'auto', 0.68);
        break;
      }
      case TILE.TOWER: {
        // 🏹 망루 돌 받침 (위쪽 나무 망루는 Render.drawTower 가 칸 위로 크게)
        if (!bare) grass();
        path('rgba(0,0,0,.2)', oval(16, 29.5, 14, 2.2), null);
        path(lin(17, 30, '#cfd8dc', '#78909c'), rrect(3, 17, 26, 12.5, 3), 'auto', 0.7);
        for (const [x, y] of [[6, 20], [15, 20], [10, 24.5], [20, 24.5]]) path('rgba(255,255,255,.35)', rrect(x, y, 7, 3, 1), null);
        break;
      }
      case TILE.SNARE: {
        if (!bare) grass();
        if (TileArt.draw(g, X, Y, 'snare', 30, 22, 28)) break;
        path('rgba(0,0,0,.18)', oval(16, 24.5, 11, 2.2), null);
        path(lin(18, 26, '#eeeeee', '#8d8d8d'), oval(16, 21.5, 10, 4.2), 'auto', 0.6);
        path('#5d4037', oval(16, 21.5, 5.5, 1.9), null);
        for (let k = 0; k < 6; k++) { const x = 8.5 + k * 2.9; path('#fafafa', () => { g.moveTo(X + x, Y + 19.5); g.lineTo(X + x + 1.3, Y + 15.8); g.lineTo(X + x + 2.6, Y + 19.5); g.closePath(); }, '#9e9e9e', 0.4); }
        path('#795548', rrect(24, 22, 5, 1.4, 0.7), null);
        break;
      }
      case TILE.TORCH: {
        if (!bare) grass();
        if (TileArt.draw(g, X, Y, 'torch', 26, 31, 31)) break;
        g.fillStyle = 'rgba(255,190,80,.25)'; g.beginPath(); g.arc(X + 16, Y + 8, 9, 0, 7); g.fill();
        path('rgba(0,0,0,.18)', oval(16, 29.5, 4.5, 1.4), null);
        path(lin(14, 30, '#a1887f', '#6d4c41'), rrect(14, 14, 4, 16, 1.5), 'auto', 0.68);
        path('#5d4037', rrect(12.5, 12, 7, 4, 1.5), 'auto', 0.68);
        g.beginPath(); g.moveTo(X + 16, Y + 1.5); g.bezierCurveTo(X + 22, Y + 7, X + 21, Y + 13, X + 16, Y + 13); g.bezierCurveTo(X + 11, Y + 13, X + 10, Y + 7, X + 16, Y + 1.5);
        const fl = g.createLinearGradient(0, Y + 2, 0, Y + 13); fl.addColorStop(0, '#ff7043'); fl.addColorStop(1, '#ffb300');
        g.fillStyle = fl; g.fill(); g.strokeStyle = '#bf360c'; g.lineWidth = 0.61; g.stroke();
        path('#fff59d', () => { g.moveTo(X + 16, Y + 6); g.bezierCurveTo(X + 19, Y + 9, X + 18.5, Y + 12, X + 16, Y + 12); g.bezierCurveTo(X + 13.5, Y + 12, X + 13, Y + 9, X + 16, Y + 6); }, null);
        break;
      }
      case TILE.THORN: {
        if (!bare) grass();
        if (TileArt.fill(g, X, Y, 'thorn')) break;
        path('rgba(0,0,0,.18)', oval(16, 29.5, 14, 1.8), null);
        for (const [cx, top, hw] of [[6, 11, 4.2], [12.5, 4, 4.6], [19.5, 7, 4.6], [26, 12, 4.2]]) {
          g.beginPath(); g.moveTo(X + cx - hw, Y + 25); g.quadraticCurveTo(X + cx - hw * 0.3, Y + top + 6, X + cx, Y + top); g.quadraticCurveTo(X + cx + hw * 0.3, Y + top + 6, X + cx + hw, Y + 25); g.closePath();
          g.fillStyle = lin(top, 25, '#bcaaa4', '#795548'); g.fill(); g.strokeStyle = '#4e342e'; g.lineWidth = 0.68; g.stroke();
          path('#ffffff', circle(cx, top + 1.6, 1), null);
        }
        path(lin(24, 29, '#a1887f', '#5d4037'), rrect(1, 23.5, 30, 5.5, 2.4), 'auto', 0.75);
        break;
      }
      case TILE.CARROT_PLANT: case TILE.APPLE_PLANT: case TILE.CARROT_RIPE: case TILE.APPLE_RIPE: {
        // 🥕 땅에 심어진 당근 / 작은 사과나무 (그림 없으면 간단히)
        if (!bare) grass();
        const carrot = type === TILE.CARROT_PLANT || type === TILE.CARROT_RIPE;
        if (TileArt.draw(g, X, Y, carrot ? 'plant_carrot' : 'plant_apple', carrot ? 27 : 31, carrot ? 28 : 31.5, 31)) break;
        path('#8d6242', oval(16, 26.5, 11, 4.6), '#4e311f', 0.6);
        path('#4caf50', oval(16, 15, 9, 10), '#1b5e20', 0.7);
        path(carrot ? '#fb8c00' : '#e53935', circle(16, carrot ? 25 : 14, 3), null);
        break;
      }
      case TILE.SAPLING: {
        if (!bare) grass();
        if (TileArt.draw(g, X, Y, 'sapling', 22, 24, 30)) break;
        path(lin(23, 30, '#a1887f', '#6d4c41'), oval(16, 27, 8.5, 3.6), 'auto', 0.68);
        g.strokeStyle = '#558b2f'; g.lineWidth = 1.22; g.beginPath(); g.moveTo(X + 16, Y + 25); g.quadraticCurveTo(X + 15, Y + 17, X + 16.5, Y + 9); g.stroke();
        path(lin(8, 15, '#a5d6a7', '#43a047'), oval(11, 12, 5.2, 2.8, 0.35), '#1b5e20', 0.61);
        path(lin(4, 11, '#c5e1a5', '#558b2f'), oval(21.5, 8, 5.2, 2.8, -0.45), '#1b5e20', 0.61);
        break;
      }
      case TILE.CHEST: {
        grass();
        path('rgba(0,0,0,.22)', oval(16, 28.5, 13, 2.4), null);
        if (TileArt.draw(g, X, Y, 'chest', 29, 27, 30)) break;
        path(lin(14, 28, '#b5763c', '#8a5328'), rrect(4, 13, 24, 15, [1, 1, 3, 3]), 'auto', 0.75);
        path(lin(5, 14, '#c98a4c', '#a0612e'), () => { g.moveTo(X + 4, Y + 14); g.lineTo(X + 4, Y + 10); g.quadraticCurveTo(X + 16, Y + 2, X + 28, Y + 10); g.lineTo(X + 28, Y + 14); g.closePath(); }, 'auto', 0.75);
        g.fillStyle = '#ffca28';
        g.fillRect(X + 4.5, Y + 13, 23, 2); g.fillRect(X + 6.5, Y + 7, 2.2, 20.5); g.fillRect(X + 23.3, Y + 7, 2.2, 20.5);
        path('#ffd54f', rrect(13, 11.5, 6, 7, 1.5), '#8d6e00', 0.54);
        path('#5d4037', circle(16, 15, 0.9), null);
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X + 26, Y + 4, 1.1, 0, 7); g.arc(X + 4, Y + 6, 0.7, 0, 7); g.fill();
        break;
      }
      default: {
        if (!bare) grass(); // HOUSE, DOOR 는 drawHouseHD 에서
        const up = GROWING.get(type), carrot = up && up.food === 'carrot'; // 🌱 자라는 당근 · 사과나무 (다 자란 그림과 같은 크기 틀)
        if (!up || TileArt.draw(g, X, Y, `grow_${up.food}${up.step}`, carrot ? 27 : 31, carrot ? 28 : 31.5, 31)) break;
        path('#8d6242', oval(16, 26.5, 11, 4.6), '#4e311f', 0.6);
        path('#7cb342', oval(16, 25 - up.step * 3, 2 + up.step * 2, 2 + up.step * 3), '#33691e', 0.7);
        break;
      }
    }
  },

  // 집 (3 x 3 칸): 나무 판자 벽 + 빨간 기와 지붕 + 창문 + 문 + 꽃 상자
  drawHouseHD(g) {
    const X = this.house.x * T, Y = this.house.y * T, W3 = 3 * T, OL = '#5a4032';
    // 3D 장난감 집 그림: 3칸 폭(양옆 8px 더), 위로 한 칸까지. 문이 아래 가운데 (문 칸에 맞는다)
    const art = TileArt.img.house;
    TileArt.start();
    if (art) {
      const k = Math.min((W3 + 16) / art.width, (W3 + T - 4) / art.height), w = art.width * k, h = art.height * k;
      g.drawImage(art, X + W3 / 2 - w / 2, Y + W3 + 1 - h, w, h);
      return;
    }
    g.lineJoin = 'round';
    const lin = (y0, y1, c0, c1) => { const gg = g.createLinearGradient(0, Y + y0, 0, Y + y1); gg.addColorStop(0, c0); gg.addColorStop(1, c1); gg._base = c1; return gg; };
    const rr = (x0, y0, w, h, r, fill, lw = 0.8) => { g.beginPath(); g.roundRect(X + x0, Y + y0, w, h, r); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = inkOf(fill); g.lineWidth = lw; g.stroke(); } };
    // 벽
    rr(2, 22, W3 - 4, 74, [0, 0, 3, 3], lin(22, 96, '#e2aa6a', '#b97a3e'));
    g.strokeStyle = 'rgba(110,60,25,.35)'; g.lineWidth = 0.54;
    for (let yy = 30; yy < 96; yy += 8) { g.beginPath(); g.moveTo(X + 3, Y + yy); g.lineTo(X + W3 - 3, Y + yy); g.stroke(); }
    // 지붕
    g.beginPath();
    g.moveTo(X - 5, Y + 27); g.lineTo(X + 6, Y + 1); g.quadraticCurveTo(X + W3 / 2, Y - 5, X + W3 - 6, Y + 1); g.lineTo(X + W3 + 5, Y + 27);
    g.quadraticCurveTo(X + W3 / 2, Y + 31, X - 5, Y + 27);
    g.fillStyle = lin(-4, 30, '#f2705c', '#c0392b'); g.fill(); g.strokeStyle = '#7a2016'; g.lineWidth = 0.88; g.stroke();
    g.strokeStyle = 'rgba(120,20,10,.45)'; g.lineWidth = 0.68;
    for (let row = 0; row < 3; row++) {
      const yy = 8 + row * 7, inset = 6 - row * 3.5;
      for (let xx = X + inset; xx < X + W3 - inset - 6; xx += 8) { g.beginPath(); g.arc(xx + 4 + (row % 2) * 4, Y + yy, 4, 0.15, Math.PI - 0.15); g.stroke(); }
    }
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(X + 22, Y + 6, 10, 2, -0.15, 0, 7); g.fill();
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X + 2, Y + 29, W3 - 4, 4);
    // 굴뚝
    rr(W3 - 22, -9, 9, 12, [2, 2, 0, 0], '#a1887f');
    // 창문 + 꽃 상자
    for (const wx of [7, 2 * T + 5]) {
      rr(wx, 37, 20, 20, 3, '#6d4321');
      g.beginPath(); g.roundRect(X + wx + 2.5, Y + 39.5, 15, 15, 2); g.fillStyle = lin(39, 55, '#d8f2ff', '#8fd0f7'); g.fill();
      g.fillStyle = '#6d4321'; g.fillRect(X + wx + 9, Y + 39, 2, 16); g.fillRect(X + wx + 2, Y + 46, 16, 2);
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(X + wx + 4, Y + 41, 3, 1.5);
      rr(wx - 1, 57, 22, 5, 1.5, '#8d5a2b', 0.68);
      for (const [fx, fc] of [[3, '#f06292'], [10, '#ffeb3b'], [17, '#f06292']]) {
        g.fillStyle = '#43a047'; g.beginPath(); g.arc(X + wx + fx, Y + 57, 1.8, 0, 7); g.fill();
        g.fillStyle = fc; g.beginPath(); g.arc(X + wx + fx, Y + 55.5, 1.5, 0, 7); g.fill();
      }
    }
    // 문 (위가 둥근 판자 문 + 손잡이)
    const dx = T + 4, dy = 54;
    rr(dx, dy, T - 8, 42, [11, 11, 0, 0], lin(dy, 96, '#8d5a2b', '#5d3a1a'), 1.3);
    g.strokeStyle = 'rgba(40,20,10,.45)'; g.lineWidth = 0.61;
    for (const k of [1, 2]) { g.beginPath(); g.moveTo(X + dx + k * 8, Y + dy + 4); g.lineTo(X + dx + k * 8, Y + 96); g.stroke(); }
    g.fillStyle = '#ffca28'; g.beginPath(); g.arc(X + dx + T - 13, Y + dy + 22, 1.8, 0, 7); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.48; g.stroke();
  },

  // 새 그림 조각 (HD_CHUNK x HD_CHUNK 칸, 배율 R). 그림자와 집까지
  chunkHD(cx, cy, R) {
    if (this.hdR !== R) { this.hdChunks.clear(); this.hdR = R; }
    const key = `${cx},${cy}`;
    let c = this.hdChunks.get(key);
    if (c) { this.hdChunks.delete(key); this.hdChunks.set(key, c); return c; } // 최근에 쓴 것을 뒤로 (오래 안 쓴 것부터 지운다)
    const span = HD_CHUNK * T;
    c = document.createElement('canvas');
    c.width = c.height = Math.ceil(span * R);
    const g = c.getContext('2d');
    g.setTransform(R, 0, 0, R, -cx * span * R, -cy * span * R);
    const x0 = cx * HD_CHUNK, y0 = cy * HD_CHUNK;
    for (let y = y0; y < Math.min(this.h, y0 + HD_CHUNK); y++) for (let x = x0; x < Math.min(this.w, x0 + HD_CHUNK); x++) this.drawTileHD(g, x, y, this.tile(x, y), this.region(x, y));
    for (let y = Math.max(0, y0 - 1); y < Math.min(this.h, y0 + HD_CHUNK); y++) for (let x = Math.max(0, x0 - 1); x < Math.min(this.w, x0 + HD_CHUNK); x++) this.drawCastShadow(g, x, y);
    const H = this.house;
    if (H && H.x * T < (x0 + HD_CHUNK) * T + 8 && (H.x + 3) * T > x0 * T - 8 && (H.y - 1) * T < (y0 + HD_CHUNK) * T && (H.y + 3) * T > y0 * T) this.drawHouseHD(g);
    this.hdChunks.set(key, c);
    if (this.hdChunks.size > 160) this.hdChunks.delete(this.hdChunks.keys().next().value);
    return c;
  },

  drawHouse(g) {
    const X = this.house.x * T, Y = this.house.y * T, W3 = 3 * T;
    const p = (gx, gy, color, w = 1, h = 1) => { g.fillStyle = color; g.fillRect(X + gx, Y + gy, w, h); };
    // 벽 (나무 판자: 4px 마다 이음매, 위가 밝고 아래가 어둡다)
    p(0, 22, '#b5793f', W3, 74);
    for (let yy = 22; yy < 96; yy += 4) { p(0, yy, '#c88a4c', W3, 1); p(0, yy + 3, '#8e5a2b', W3, 1); }
    for (let k = 0; k < 14; k++) p(Math.floor(hash(this.house.x, k, 5) * (W3 - 2)), 24 + Math.floor(hash(k, this.house.y, 6) * 18) * 4, '#9a6533', 2, 1);
    p(0, 22, '#7a4a22', 2, 74); p(W3 - 2, 22, '#7a4a22', 2, 74);
    // 지붕 (기와 줄, 처마 그림자)
    p(-4, 0, '#c0392b', W3 + 8, 27);
    for (let row = 0; row < 4; row++) {
      const yy = 2 + row * 6, off = row % 2 ? 0 : 4;
      p(-4, yy + 5, '#962d22', W3 + 8, 1);
      for (let xx = -4 + off; xx < W3 + 4; xx += 8) p(xx, yy, '#a93226', 1, 5);
    }
    p(-4, 0, '#e74c3c', W3 + 8, 2); p(-4, 2, '#d94435', W3 + 8, 1);
    p(-4, 27, '#7b241c', W3 + 8, 2); p(0, 29, 'rgba(0,0,0,.18)', W3, 3);
    // 창문 (나무 틀 + 십자 + 유리 반짝)
    for (const wx of [6, 2 * T + 6]) {
      p(wx, 37, '#5d4037', 20, 20);
      p(wx + 2, 39, '#9ad7ff', 16, 16);
      p(wx + 2, 39, '#c8ecff', 16, 3); p(wx + 3, 43, '#e3f6ff', 2, 3);
      p(wx + 9, 37, '#5d4037', 2, 20); p(wx, 46, '#5d4037', 20, 2);
      p(wx - 1, 57, '#795548', 22, 2);
    }
    // 문 (판자 + 손잡이)
    const dx = T, dy = 2 * T;
    p(dx + 4, dy - 10, '#4e342e', T - 8, 42);
    p(dx + 6, dy - 8, '#6d4321', T - 12, 40);
    for (const k of [0, 1, 2]) p(dx + 6 + k * 7, dy - 8, '#5d3a1a', 1, 40);
    p(dx + 7, dy - 8, '#7d4f27', 1, 40);
    p(dx + T - 11, dy + 10, '#f1c40f', 3, 3); p(dx + T - 11, dy + 10, '#fff59d');
  },
};

// ============================================================
// Items — 맵 위 아이템
// ============================================================
// 🍎 맵마다 아이템 몫 (Items.spawnOne). 없는 맵은 1
const ITEM_SHARE = { [MAP.MEADOW]: 2, [MAP.SEA]: 0.5, [MAP.ISLE]: 0.5 };
const Items = {
  list: [],
  spots: [],
  respawnQueue: [], // { at, heart }
  pending: new Map(), // 여럿이 할 때 손님: 주웠다고 알린 아이템 id → 시각 (답이 올 때까지 숨김)
  version: 0, // 바뀔 때마다 +1 (여럿이 할 때 바뀐 경우에만 보낸다)
  nextId: 1,

  computeSpots() {
    const { house } = World;
    this.spots = [];
    for (let y = 0; y < World.h; y++) {
      for (let x = 0; x < World.w; x++) {
        const tt = World.tile(x, y);
        if (!World.reachable[y * World.w + x]) continue;
        if (![TILE.GRASS, TILE.FLOWER, TILE.SAND].includes(tt)) continue;
        if (Math.abs(x - (house.x + 1)) <= 3 && Math.abs(y - (house.y + 2)) <= 3) continue;
        if ([MAP.VILLAGE, MAP.CINE].includes(World.stageAt(x, y))) continue; // 🏘️ 마을 · 🎬 영화관에는 아이템이 안 생긴다
        this.spots.push({ x, y, stage: this.stageOf(x, y) });
      }
    }
  },

  randomType() {
    const entries = Object.entries(ITEMS).filter(([, d]) => d.weight > 0);
    let r = Math.random() * entries.reduce((sum, [, d]) => sum + d.weight, 0);
    for (const [type, d] of entries) {
      r -= d.weight;
      if (r <= 0) return type;
    }
    return entries[0][0];
  },

  add(type, x, y, extra) {
    this.list.push({ id: this.nextId++, type, tx: Math.floor(x / T), ty: Math.floor(y / T), x, y, phase: Math.random() * Math.PI * 2, ...extra });
    this.version++;
  },

  // 몇 탄 땅인지 (1탄: 숲/호수/늪/초원, 2탄: 클로버 들판, 3탄: 미로)
  stageOf(tx, ty) { return World.stageAt(tx, ty); },

  spawnOne(type, avoidPlayers) {
    if (!this.spots.length) return;
    // 맵마다 고르게 (넓은 곳에 몰리지 않게): 초원 2, 나머지 맵 1, 바다(작다) 0.5 몫. 하트는 하트끼리 센다
    const heart = type === 'heart', count = {};
    for (const it of this.list) if (!it.dropped && (it.type === 'heart') === heart) { const st = this.stageOf(it.tx, it.ty); count[st] = (count[st] || 0) + 1; }
    const stages = [...new Set(this.spots.map(sp => sp.stage))], share = st => ITEM_SHARE[st] ?? 1;
    stages.sort((a, b) => (count[a] || 0) / share(a) - (count[b] || 0) / share(b));
    const want = stages[0];
    const pool = this.spots.filter(sp => sp.stage === want);
    for (let attempt = 0; attempt < 50; attempt++) {
      const s = pool[Math.floor(Math.random() * pool.length)];
      if (this.list.some(it => it.tx === s.x && it.ty === s.y)) continue;
      const x = s.x * T + T / 2, y = s.y * T + T / 2;
      if (avoidPlayers && Multi.nearPlayer(x, y, 4 * T)) continue;
      this.add(type || this.randomType(), x, y);
      return;
    }
  },

  fill() {
    this.computeSpots();
    for (let i = 0; i < CONFIG.ITEM_COUNT; i++) this.spawnOne(null, false);
    for (let i = 0; i < CONFIG.HEART_COUNT; i++) this.spawnOne('heart', false);
  },

  // 내 캐릭터가 아이템 위에 서면 줍는다. 손님 기기는 방장에게 알리고 답을 기다린다
  pickup() {
    const r = CONFIG.PICKUP_RADIUS * T, now = performance.now();
    for (const [id, at] of this.pending) if (now - at > 2000) this.pending.delete(id);
    for (const it of [...this.list]) {
      if (this.pending.has(it.id) || Math.hypot(it.x - Player.x, it.y - Player.y) >= r) continue;
      if (Buddy.on && Buddy.friend() && !Buddy.mayTake(it)) continue; // 🤝 놀아주기: 아이에게 양보
      const lg = Social.lastGive; // 방금 준 선물은 도로 줍지 않는다
      if (lg && it.type === lg.type && now - lg.at < 8000 && Math.hypot(it.x - lg.x, it.y - lg.y) < T) continue;
      if (Multi.isGuest) {
        this.pending.set(it.id, now);
        Multi.send('pick', 'H', it.id);
      } else {
        this.take(it);
        Game.addItem(it.type);
      }
    }
  },

  take(it) {
    Particles.sparkle(it.x, it.y - 6);
    this.list.splice(this.list.indexOf(it), 1);
    this.version++;
    // 몬스터가 떨어뜨린 것은 다시 생기지 않는다
    if (it.dropped) return;
    const heart = it.type === 'heart';
    this.respawnQueue.push({ at: performance.now() + (heart ? CONFIG.HEART_RESPAWN_MS : CONFIG.ITEM_RESPAWN_MS), heart });
  },

  // 주운 만큼 시간이 지나면 다른 곳에 새로 생긴다 (방장/혼자 기기만)
  respawn() {
    const now = performance.now();
    for (const q of this.respawnQueue.filter(q => q.at <= now)) {
      this.respawnQueue.splice(this.respawnQueue.indexOf(q), 1);
      this.spawnOne(q.heart ? 'heart' : null, true);
    }
  },

  // 몬스터가 떨어뜨린 재료 (다시 생기지 않는다)
  drop(type, x, y) {
    // 물속(물고기)이나 막힌 곳이면 주우러 갈 수 있는 가장 가까운 땅으로 (여럿이면 나와 가까운 쪽)
    if (!World.canStand(x, y, 4)) {
      const tx = Math.floor(x / T), ty = Math.floor(y / T);
      for (let r = 1; r <= 8; r++) {
        const spots = [];
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
          const cx = (tx + i) * T + T / 2, cy = (ty + j) * T + T / 2;
          if (World.canStand(cx, cy, 6)) spots.push([cx, cy]);
        }
        if (spots.length) {
          spots.sort((a, b) => Math.hypot(a[0] - Player.x, a[1] - Player.y) - Math.hypot(b[0] - Player.x, b[1] - Player.y));
          [x, y] = spots[0];
          break;
        }
      }
    }
    const dx = randFloat(-10, 10), dy = randFloat(-6, 6);
    if (World.canStand(x + dx, y + dy, 4)) { x += dx; y += dy; }
    this.add(type, x, y, { dropped: true });
  },
};

// ============================================================
// Monsters — 돌아다니다가 가까이 오면 다가온다. 집 주변(안전지대)은 못 들어온다
// ============================================================
const Monsters = {
  list: [],
  arrows: [],
  respawnQueue: [],
  bossSpawned: false,
  nextId: 1,
  kills: 0, // 이 세상에서 잡힌 몬스터 수 (보스 등장 조건)
  nextBossAt: CONFIG.BOSS_AFTER_KILLS,
  luck: 0, // 2탄: 모두가 찾은 🍀 네잎클로버 수 (🦅 독수리 등장 조건)
  nextEagleAt: CONFIG.LUCK_FOR_BOSS,
  topUpT: 0,
  regrowT: 0,

  radius(m) { return (m.def.boss ? 0.55 : 0.3) * T; },
  // 길 막힘 판정용 몸 크기 (용은 맞는 범위보다 작게 해서 한 칸 틈도 지나간다)
  bodyRadius(m) { return (m.def.boss ? 0.42 : 0.3) * T; },

  // 집 주변과 🔥 횃불 둘레
  safeZone(x, y) {
    if (Math.hypot(x - (World.door.x * T + T / 2), y - (World.door.y * T + T / 2)) < CONFIG.SAFE_RADIUS * T) return true;
    return World.torches.some(t => Math.hypot(x - t.x, y - t.y) < CONFIG.TORCH_RADIUS * T);
  },

  // 먹이를 주면 따라오는 동물 (물고기는 물 밖으로 못 나와서 안 된다)
  tameable(m) { return !!m.def.calm && !m.def.swim; },

  // 안전지대 안에 있던 몬스터(옆에 횃불을 놓은 경우)는 빠져나갈 때까지 안전지대를 무시한다.
  // 초식동물은 사람처럼 문도 지나가고 안전지대(집)에도 들어간다. 물고기는 물에서만
  canStand(m, x, y) {
    // 탄마다 동물은 따로: 야생 동물은 다른 탄으로 넘어가지 않는다 (내 동물은 나를 따라 넘어간다)
    if (!m.owner && World.stageAtPx(x, y) !== World.stageAtPx(m.x, m.y)) return false;
    if (m.def.swim) return World.canSwim(x, y, this.bodyRadius(m));
    if (m.def.calm) return World.canStand(x, y, this.bodyRadius(m));
    if (!m.raid && !this.safeZone(m.x, m.y) && this.safeZone(x, y)) return false; // 🌙 습격 몹은 마을 안까지 온다
    return World.canStand(x, y, this.bodyRadius(m), MONSTER_BLOCKING);
  },

  // 집에서 멀고 플레이어와도 먼 곳. region: 그 구역 안만 (-1 이면 어디든, -2 면 1탄 안 어디든), swim: 물 칸
  spots(minFromHome, region = -1, swim = false) {
    let list = Items.spots;
    if (swim) {
      list = [];
      for (let i = 0; i < World.tiles.length; i++) if (World.tiles[i] === TILE.WATER || World.tiles[i] === TILE.SEA) list.push({ x: i % World.w, y: Math.floor(i / World.w) });
    }
    return list.filter(s =>
      (region === -1 || (region === -2 ? World.stageAt(s.x, s.y) === MAP.SWAMP : World.region(s.x, s.y) === region)) &&
      Math.hypot(s.x - World.door.x, s.y - World.door.y) >= minFromHome &&
      !this.safeZone(s.x * T + T / 2, s.y * T + T / 2) &&
      !Multi.nearPlayer(s.x * T, s.y * T, 7 * T));
  },

  spawn(type, spot, extra) {
    const def = type === 'boss' ? BOSS : MONSTERS[type];
    const m = {
      id: this.nextId++, type, def, x: spot.x * T + T / 2, y: spot.y * T + T / 2, hp: mobMaxHp(def, spot.x * T + T / 2, spot.y * T + T / 2),
      maxHp: mobMaxHp(def, spot.x * T + T / 2, spot.y * T + T / 2),
      dirX: 0, dirY: 0, wanderT: 0, hitT: 0, biteT: 0, knock: { x: 0, y: 0, t: 0 },
      phase: Math.random() * Math.PI * 2, faceRight: false,
      home: def.boss ? -1 : def.region, owner: null, col: def.calm && !def.swim && !def.boss ? randomAnimalCol() : 0,
      hopT: 0, emote: '', emoteT: 0, happyT: 0, playT: 0, spot: null, ...extra,
    };
    this.list.push(m);
    return m;
  },

  // 그 동물이 사는 구역에 한 마리
  spawnType(type, extra) {
    const def = MONSTERS[type];
    const spots = this.spots(CONFIG.SAFE_RADIUS + 3, def.region, def.swim);
    if (spots.length) this.spawn(type, spots[Math.floor(Math.random() * spots.length)], extra);
  },

  // 🌙 밤에는 사나운 동물이 두 배 (노을이 반쯤 지나면 나오기 시작). 아침이 되면 밤에 나온 것들은
  // 사람 눈에 안 띄는 곳(7칸 밖)부터 하나씩 사라진다 (보는 앞에서는 안 사라진다)
  nightExtra(type, def) {
    if (def.calm || def.boss || !def.count) return 0;
    return DayNight.state().dark > 0.5 ? def.count : 0;
  },

  fill() {
    for (const [type, def] of Object.entries(MONSTERS)) for (let i = 0; i < def.count; i++) this.spawnType(type);
  },

  // 저장해 둔 내 동물: 집 앞에서 나를 따라온다
  spawnPet(type, col = 0, at = null, sz = 1) {
    if (MONSTERS[type] && this.tameable({ def: MONSTERS[type] })) this.spawn(type, at || { x: World.door.x, y: World.door.y + 2 }, { owner: Multi.sid, col: col | 0, ...szExtra(type, +sz) });
  },

  // 내가 데리고 있는 동물 (저장용)
  myPets() { return this.list.filter(m => m.owner === Multi.sid).map(m => [m.type, m.col | 0]); },

  spawnBoss() {
    this.bossSpawned = true;
    const spots = this.spots(CONFIG.SAFE_RADIUS + 5, -2); // 🐉 용은 🍄 늪에만
    if (!spots.length) return;
    // 집에서 가장 먼 곳
    const far = spots.reduce((a, b) =>
      Math.hypot(b.x - World.door.x, b.y - World.door.y) > Math.hypot(a.x - World.door.x, a.y - World.door.y) ? b : a);
    this.spawn('boss', far);
    const { main } = itemNames(BOSS);
    console.log('[Monsters] 보스 등장');
    if (World.stageAtPx(Player.x, Player.y) !== MAP.SWAMP || Game.quiet()) return; // 🐉 용 알림은 1탄에 있는 사람만 (들어온 직후는 조용히)
    Sfx.boss();
    toast(`${BOSS.emoji} ${main}!`);
    if (Store.settings.lang === 'en') Speech.speak(`A ${BOSS.en}!`, 'en');
    else Speech.speak(`${josa(BOSS.ko, '이', '가')} 나타났어요!`, 'ko');
  },

  get boss() { return this.list.find(m => m.def.boss); },
  // 그 탄의 보스 (stage: 0 = 1탄 용, 1 = 2탄 독수리). 화면 가장자리 화살표와 작은 지도에는 내가 있는 탄의 보스만
  bossIn(stage) { return this.list.find(m => m.def.boss && World.stageAtPx(m.x, m.y) === stage); },

  // 가시 울타리 칸에 붙어 있는지
  nearThorn(m) {
    const r = this.bodyRadius(m) + T * 0.2;
    return [[r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dy]) => World.tile(Math.floor((m.x + dx) / T), Math.floor((m.y + dy) / T)) === TILE.THORN);
  },

  // 2탄: 🍀 네잎클로버를 찾았다 (방장/혼자 기기). 모두 합쳐 LUCK_FOR_BOSS 개마다 🦅 독수리
  addLuck() {
    this.luck++;
    if (this.luck >= this.nextEagleAt && !this.list.some(m => m.type === 'eagle')) this.spawnEagle();
  },

  spawnEagle() {
    const spots = this.spots(CONFIG.SAFE_RADIUS + 5, REGION.CLOVER);
    if (!spots.length) return;
    this.spawn('eagle', spots[Math.floor(Math.random() * spots.length)]);
    console.log('[Monsters] 2탄 보스 독수리 등장');
    this.announceBoss('eagle');
    Multi.send('boss2', '*');
  },

  announceBoss(type) {
    const def = MONSTERS[type] || BOSS;
    if (World.stageAtPx(Player.x, Player.y) !== (def === BOSS ? MAP.SWAMP : MAP.MEADOW) || Game.quiet()) return; // 그 탄에 있는 사람만 (들어온 직후는 조용히)
    Sfx.boss();
    toast(`${def.emoji} ${itemNames(def).main}!`);
    if (Store.settings.lang === 'en') Speech.speak(`A ${def.en}!`, 'en');
    else Speech.speak(`${josa(def.ko, '이', '가')} 나타났어요!`, 'ko');
  },

  // 방장/혼자 기기에서 가끔: 모자란 동물 채우기 (2탄이 열리면 2탄 동물이 생긴다), 네잎클로버 다시 나기
  upkeep(dt) {
    this.topUpT -= dt;
    if (this.topUpT <= 0) {
      this.topUpT = 5;
      for (const [type, def] of Object.entries(MONSTERS)) {
        const have = this.list.filter(m => m.type === type && !m.raid && !m.fam).length + this.respawnQueue.filter(q => q.type === type).length;
        const extra = this.nightExtra(type, def);
        for (let i = have; i < def.count; i++) this.spawnType(type);
        // 밤 몫은 한 번에 한 마리씩 (갑자기 우르르 나오지 않게)
        if (extra && have >= def.count && have < def.count + extra) this.spawnType(type, { night: true });
      }
      // 낮: 원래 수보다 많은 사나운 동물은 사람 눈에 안 띄는 것(7칸 밖)부터 한 마리씩 (밤에 나온 것 먼저)
      if (DayNight.state().dark <= 0.5) {
        for (const [type, def] of Object.entries(MONSTERS)) {
          if (def.calm || def.boss) continue;
          const wild = this.list.filter(m => m.type === type && !m.owner && !m.raid && !Multi.nearPlayer(m.x, m.y, 7 * T));
          if (this.list.filter(m => m.type === type && !m.owner).length <= def.count || !wild.length) continue;
          const gone = wild.find(m => m.night) || wild[0];
          this.list.splice(this.list.indexOf(gone), 1);
        }
      }
    }
    this.regrowT -= dt;
    if (this.regrowT <= 0 && World.cloverTiles && World.cloverTiles.length) {
      this.regrowT = 8;
      const lucky = World.cloverTiles.filter(i => World.tiles[i] === TILE.LUCKY).length;
      if (lucky < CONFIG.LUCKY_COUNT) {
        const i = World.cloverTiles[Math.floor(Math.random() * World.cloverTiles.length)];
        const x = (i % World.w) * T + T / 2, y = Math.floor(i / World.w) * T + T / 2;
        if (World.tiles[i] === TILE.CLOVER && !Multi.nearPlayer(x, y, 5 * T)) Multi.editTile(i, TILE.CLOVER, TILE.LUCKY); // 보는 앞에서는 안 난다
      }
    }
    // 🌱 심은 묘목: 5초마다 하나씩 1/6 로 나무가 된다 (평균 30초쯤)
    this.growT -= dt;
    if (!(this.growT > 0)) {
      this.growT = 5;
      Farm.grow(); Aquarium.feed();
      World.tiles.forEach((tt, i) => {
        if (tt === TILE.SAPLING && Math.random() < 1 / 6) Multi.editTile(i, TILE.SAPLING, TILE.TREE);
      });
    }
  },

  // 가장 가까운 네잎클로버 칸 (r 칸 안) { i, x, y } (px, 칸 가운데)
  nearLucky(x, y, r) {
    const cx = Math.floor(x / T), cy = Math.floor(y / T);
    let best = null, bd = Infinity;
    for (let ty = cy - r; ty <= cy + r; ty++) {
      for (let tx = cx - r; tx <= cx + r; tx++) {
        if (World.tile(tx, ty) !== TILE.LUCKY) continue;
        const d = Math.hypot(tx - cx, ty - cy);
        if (d < bd) { bd = d; best = { i: ty * World.w + tx, x: tx * T + T / 2, y: ty * T + T / 2 }; }
      }
    }
    return best;
  },

  // 🐇 토끼: 네잎클로버를 찾아가서 한 잎 먹는다 (세잎클로버가 된다). 먹은 뒤 잠깐 쉰다
  eatMove(m, dt) {
    m.lookT = (m.lookT || 0) - dt;
    if (m.lookT <= 0) {
      m.lookT = 1;
      m.food = (m.restT || 0) > performance.now() ? null : this.nearLucky(m.x, m.y, 8);
    }
    const f = m.food;
    if (!f || World.tiles[f.i] !== TILE.LUCKY) { m.food = null; return null; }
    const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy);
    if (d < 0.45 * T) {
      Multi.editTile(f.i, TILE.LUCKY, TILE.CLOVER);
      m.food = null;
      m.restT = performance.now() + 6000;
      m.hopT = 0.4;
      this.emote(m, '😋', 1.4);
      Floaters.add(m.x, m.y - 26, '🍀', 16);
      return { x: 0, y: 0 };
    }
    const speed = m.def.speed * T * 0.7;
    return { x: dx / d * speed, y: dy / d * speed };
  },

  // 따라오는 🐇 토끼: 주인 둘레에 네잎클로버가 있으면 그 위에 앉아서 🍀 (먹지 않고 알려 준다)
  sniffMove(m, dt, o) {
    m.lookT = (m.lookT || 0) - dt;
    if (m.lookT <= 0) {
      m.lookT = 1;
      m.sniff = this.nearLucky(o.x, o.y, 6);
    }
    const f = m.sniff;
    if (!f || World.tiles[f.i] !== TILE.LUCKY) { m.sniff = null; return null; }
    const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy);
    if (d < 0.45 * T) {
      m.faceRight = o.x > m.x;
      if (m.hopT <= 0 && Math.random() < dt * 1.2) { m.hopT = 0.4; this.emote(m, '🍀', 1.2); }
      return { x: 0, y: 0 };
    }
    const speed = m.def.speed * T;
    return { x: dx / d * speed, y: dy / d * speed };
  },

  // 몬스터가 노리는 사람: 놀고 있고(카드/제작 중이 아님) 안전지대 밖에 있는 캐릭터
  targets() {
    const list = [];
    if (Game.state === 'play' && !this.safeZone(Player.x, Player.y)) list.push(Player);
    for (const p of Multi.activePeers()) if (!this.safeZone(p.x, p.y)) list.push(p);
    return list;
  },

  // 몬스터 움직임 (방장/혼자 기기만)
  update(dt) {
    const people = this.targets();
    // 육식동물이 노리는 초식동물 (안전지대 안은 못 들어가서 집에 있으면 안전하다)
    const prey = this.list.filter(m => this.tameable(m) && !m.owner && !m.fam && !this.safeZone(m.x, m.y)); // 🐾 따라다니는 동물은 주인이 지켜 준다 (들짐승은 안 노린다)
    const fams = this.list.filter(m => m.fam); // 👪 마을 동물 가족: 🌙 습격 몹만 문다
    // 초식동물/물고기가 무서워하는 것: 놀고 있는 사람 + 육식동물
    const scary = [...(Game.state === 'play' ? [Player] : []), ...Multi.activePeers(), ...this.list.filter(m => m.def.hunts)];
    for (const m of [...this.list]) {
      m.hitT = Math.max(0, m.hitT - dt);
      m.biteT = Math.max(0, m.biteT - dt);
      m.hopT = Math.max(0, m.hopT - dt);
      m.emoteT = Math.max(0, m.emoteT - dt);
      m.happyT = Math.max(0, m.happyT - dt);
      let v;
      if (m.knock.t > 0) {
        m.knock.t -= dt;
        v = m.knock;
      } else {
        v = m.raid ? Raid.move(m, dt) : m.def.calm ? this.calmMove(m, dt, scary) : this.chase(m, dt, m.def.hunts ? [...people, ...prey] : people);
        if (Math.abs(v.x) > 1) m.faceRight = v.x > 0;
      }
      const ox = m.x, oy = m.y;
      const nx = m.x + v.x * dt;
      if (this.canStand(m, nx, m.y)) m.x = nx; else m.wanderT = 0;
      const ny = m.y + v.y * dt;
      if (this.canStand(m, m.x, ny)) m.y = ny; else m.wanderT = 0;
      // 🌙 습격 몹: 막혔으면 벽 · 문 · 울타리 · 망루를 부순다 (아니면 옆으로 돌아간다)
      if (m.raid && m.knock.t <= 0) Raid.blocked(m, v, Math.hypot(m.x - ox, m.y - oy) < Math.hypot(v.x, v.y) * dt * 0.25, dt);
      if (!this.list.includes(m)) continue; // 🌵 가시 울타리를 치다가 쓰러졌다
      // 🪤 덫을 밟은 사나운 동물: 다치고 3초 느려진다 (덫은 없어진다)
      if (!m.def.calm && !m.owner && World.tileAtPx(m.x, m.y) === TILE.SNARE) {
        const i = Math.floor(m.y / T) * World.w + Math.floor(m.x / T);
        m.slowT = 3;
        Multi.editTile(i, TILE.SNARE, TILE.GRASS);
        Particles.hit(m.x, m.y, false);
        if (this.hit(m, 2.5, m.x, m.y - 10, { name: '🪤' })) continue;
      }
      // 🌵 가시 울타리에 닿은 사나운 동물 / 보스는 따끔 (1.5초마다 1). 카드는 안 나온다
      m.thornT = Math.max(0, (m.thornT || 0) - dt);
      if ((m.def.hunts || m.def.boss || m.raid) && !m.owner && !m.thornT && this.nearThorn(m)) {
        m.thornT = 1.5;
        if (this.hit(m, 1, m.x - v.x, m.y - v.y, { name: '🌵' })) continue;
      }
      if (m.raid) this.bite(m, m.def.hunts ? [...prey, ...fams] : fams);
      else if (m.def.hunts) this.bite(m, prey);
    }

    const now = performance.now();
    for (const q of this.respawnQueue.filter(q => q.at <= now)) {
      this.respawnQueue.splice(this.respawnQueue.indexOf(q), 1);
      this.spawnType(q.type);
    }
  },

  // 체력 (가장 약한 것 고르기): 사람은 HP, 동물 · 몬스터는 hp
  hpOf(t) { return t === Player ? Game.hearts : t.isPlayer ? (t.hearts ?? 100) : (t.hp ?? 1); },
  // ⚔️ 모든 적 공통: 닿는 거리(range) 안에서 가장 약한 것 먼저 (같으면 가까운 것) { t, dx, dy, d }
  weakest(m, list, range) {
    let best = null;
    for (const t of list) {
      if (t === m || t.faint || Buddy.otherMapOf(m, t)) continue; // 다른 맵은 못 본다 (울타리 너머 마을 사람을 보고 입구에 몰리지 않게)
      const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy);
      if (d >= range || d <= 1) continue;
      const hp = this.hpOf(t);
      if (!best || hp < best.hp - 0.01 || (Math.abs(hp - best.hp) <= 0.01 && d < best.d)) best = { t, dx, dy, d, hp };
    }
    return best;
  },

  // 가장 가까운 것 { t, dx, dy, d }
  nearest(m, list) {
    let best = null;
    for (const t of list) {
      if (t === m || (m.def && !m.pen && Buddy.otherMapOf(m, t))) continue; // 다른 맵은 못 본다
      const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy);
      if (!best || d < best.d) best = { t, dx, dy, d };
    }
    return best;
  },

  // 몬스터/육식동물: 가까이 오면 쫓아가고, 아니면 돌아다닌다
  chase(m, dt, targets) {
    const n = this.weakest(m, targets, (m.def.boss ? CONFIG.BOSS_AGGRO_RANGE : CONFIG.AGGRO_RANGE) * T), speed = m.def.speed * T;
    if (n) {
      return { x: n.dx / n.d * speed, y: n.dy / n.d * speed };
    }
    return this.wander(m, dt, m.def.boss ? 0.8 : 0.5);
  },

  // 초식동물/물고기: 먹이를 받았으면 주인을 따라가고, 아니면 무서운 게 가까이 오면 도망간다
  calmMove(m, dt, scary) {
    if (m.fam) return Family.move(m, dt); // 👪 마을에 나온 동물 가족
    const speed = m.def.speed * T;
    if (m.owner) {
      const o = m.owner === Multi.sid ? Player : Multi.peers.get(m.owner);
      if (!o || (o !== Player && !o.seen)) m.owner = null; // 주인이 나갔다
      else return (m.def.eats && this.sniffMove(m, dt, o)) || this.petMove(m, dt, o);
    }
    const n = this.nearest(m, scary);
    if (n && n.d < CONFIG.FLEE_RANGE * T && n.d > 1) return { x: -n.dx / n.d * speed, y: -n.dy / n.d * speed };
    return (m.def.eats && this.eatMove(m, dt)) || this.wander(m, dt, 0.4);
  },

  // 따라온 동물: 주인 둘레에 저마다 자리를 잡고, 몇 초마다 자리를 바꾸며 서성인다. 가끔 콩 뛰며 💕 🎵.
  // 주인이 멀어지면 서둘러 따라오고, 다른 동물과 겹치면 서로 비켜 선다
  petMove(m, dt, o) {
    const dx0 = o.x - m.x, dy0 = o.y - m.y, d0 = Math.hypot(dx0, dy0);
    // 🚪 순간이동 없이 (CLAUDE.md 규칙 1): 주인이 다른 맵이면 그쪽 문까지 걸어가 넘어가고, 멀면 길을 찾아 서둘러 온다
    m.portalT = Math.max(0, (m.portalT || 0) - dt);
    const tile = Math.floor(m.y / T) * World.w + Math.floor(m.x / T), gate = World.portalAt && World.portalAt.get(tile);
    if (gate && !m.portalT && Buddy.otherMapOf(m, o)) {
      m.x = gate.to.x * T + T / 2; m.y = gate.to.y * T + T / 2; m.portalT = 1; m.spot = null; m.route = null;
      Particles.poof(m.x, m.y - 8, 10);
      return { x: 0, y: 0 };
    }
    let goal = null;
    if (Buddy.otherMapOf(m, o)) {
      const p = Buddy.portalToward(World.stageAtPx(o.x, o.y), World.stageAtPx(m.x, m.y));
      if (!p) return { x: 0, y: 0 }; // 갈 수 있는 문이 없다: 기다린다
      goal = { x: p.x, y: p.y };
    } else if (d0 > CONFIG.PET_PLAY[1] * T + 2 * T) goal = { x: Math.floor(o.x / T), y: Math.floor(o.y / T) };
    if (goal) return this.petWalk(m, dt, goal);
    m.route = null;
    const pets = this.list.filter(p => p.owner === m.owner), k = pets.indexOf(m);
    const happy = m.happyT > 0;
    m.playT -= dt;
    if (!m.spot || m.playT <= 0) {
      // 저마다 다른 방향 (동물 수만큼 둘레를 나눈다) + 조금씩 흔들기
      m.playT = randFloat(1.5, 3.5);
      const a = (k / pets.length) * Math.PI * 2 + randFloat(-0.7, 0.7);
      const [near, far] = CONFIG.PET_PLAY, r = (happy ? near : randFloat(near, far)) * T;
      m.spot = { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }
    let vx = 0, vy = 0;
    const tx = o.x + m.spot.x - m.x, ty = o.y + m.spot.y - m.y, d = Math.hypot(tx, ty);
    if (d > 6) {
      // 주인과 멀면 서둘러 (사람보다 조금 빠르게까지), 가까우면 어슬렁어슬렁
      const s = d0 > CONFIG.PET_PLAY[1] * T + T
        ? Math.min(CONFIG.PLAYER_SPEED * T * 1.1, Math.max(m.def.speed * T, d0 * 2))
        : m.def.speed * T * 0.55;
      vx = tx / d * Math.min(s, d * 4);
      vy = ty / d * Math.min(s, d * 4);
    } else {
      m.faceRight = o.x > m.x; // 멈춰 있을 때는 주인을 바라본다
      // 애교: 가끔 콩 뛰며 하트/음표. 신났을 때는 계속 콩콩
      if (m.hopT <= 0 && Math.random() < (happy ? 1 : dt * 0.35)) {
        m.hopT = 0.4;
        if (happy || Math.random() < 0.6) this.emote(m, happy ? (Math.random() < 0.5 ? '😍' : '💕') : ['💕', '🎵', '✨', '😊'][Math.floor(Math.random() * 4)]);
      }
    }
    // 다른 동물과 겹치지 않게 서로 밀어낸다
    for (const p of this.list) {
      if (p === m || p.def.swim) continue;
      const ox = m.x - p.x, oy = m.y - p.y, od = Math.hypot(ox, oy), min = 0.75 * T;
      if (od > 0.01 && od < min) { vx += ox / od * (min - od) * 4; vy += oy / od * (min - od) * 4; }
    }
    return { x: vx, y: vy };
  },

  // 따라온 동물이 칸 길을 따라 서둘러 간다 (나무/물/벽을 돌아서). 1초마다 길을 다시 찾는다
  petWalk(m, dt, goal) {
    const key = goal.x + ',' + goal.y;
    m.routeT = (m.routeT || 0) - dt;
    if (!m.route || m.routeKey !== key || m.routeT <= 0) {
      m.routeKey = key; m.routeT = 1;
      const r = this.bodyRadius(m), walk = (x, y) => {
        const tt = World.tile(x, y);
        return !BLOCKING.has(tt) && (!World.portalAt.has(y * World.w + x) || (x === goal.x && y === goal.y) || World.portalAt.get(y * World.w + x) === World.portalAt.get(goal.y * World.w + goal.x)) &&
          World.canStand(x * T + T / 2, y * T + T / 2, r);
      };
      m.route = Buddy.findPath.call({ walkable: walk }, Math.floor(m.x / T), Math.floor(m.y / T), goal.x, goal.y);
    }
    while (m.route.length > 1 && Math.hypot(m.route[0].x * T + T / 2 - m.x, m.route[0].y * T + T / 2 - m.y) < 5) m.route.shift();
    const n = m.route[0] || goal, tx = n.x * T + T / 2 - m.x, ty = n.y * T + T / 2 - m.y, d = Math.hypot(tx, ty) || 1;
    const s = Math.min(CONFIG.PLAYER_SPEED * T * 1.1, Math.max(m.def.speed * T, CONFIG.PLAYER_SPEED * T));
    m.faceRight = tx > 0;
    return { x: tx / d * s, y: ty / d * s };
  },

  // 머리 위에 잠깐 뜨는 그림 (💕 🎵 😍). 손님 기기에도 보이게 몬스터 정보에 실어 보낸다
  emote(m, icon, sec = 1.2) {
    if (m.emoteT > 0.4 && m.emote === icon) return;
    m.emote = icon;
    m.emoteT = sec;
  },

  // 따라오는 동물을 다른 사람에게 준다 (방장/혼자 기기). 받은 사람 기기에 알린다
  give(m, from, to) {
    if (!m || m.owner !== from || !to || to === from) return false;
    m.owner = to;
    m.spot = null;
    this.emote(m, '💕', 1.6);
    if (to === Multi.sid) Game.onPetGift(m.def);
    else Multi.send('gift', to, m.type);
    return true;
  },

  // 내 동물에게 먹이를 또 줌: 체력이 차고 신나서 콩콩 뛴다 (방장/혼자 기기)
  cheer(m) {
    m.hp = m.maxHp || m.def.hp;
    m.happyT = CONFIG.PET_HAPPY_SEC;
    m.hopT = 0;
    m.spot = null;
    this.emote(m, '😍', 1.6);
  },

  // 가끔 방향을 바꿔 돌아다닌다. 사는 구역 밖으로 나왔으면 구역 가운데 쪽으로 돌아간다
  // 가까운 맵 사이 문 (px), r 칸 안. 없으면 null
  nearGate(m, r) {
    if (!World.portalAt) return null;
    if (this.gateCache !== World.portalAt) {
      this.gateCache = World.portalAt;
      this.gates = [...World.portalAt.keys()].map(i => ({ x: (i % World.w + 0.5) * T, y: (Math.floor(i / World.w) + 0.5) * T }));
    }
    let best = null, bd = r * T;
    for (const g of this.gates) { const d = Math.hypot(g.x - m.x, g.y - m.y); if (d < bd) { bd = d; best = g; } }
    return best;
  },
  wander(m, dt, k) {
    m.wanderT -= dt;
    if (m.wanderT <= 0) {
      m.wanderT = randFloat(1.2, 3);
      let a = Math.random() * Math.PI * 2, go = m.def.boss || Math.random() < 0.6;
      const c = m.home >= 0 && World.regionAtPx(m.x, m.y) !== m.home && World.regionCenters[m.home];
      const gate = !m.def.calm && !m.raid && this.nearGate(m, 7);
      if (gate) {
        // 🚪 문 앞에 몰려 있지 않게: 쫓던 사람이 다른 맵으로 가면 문에서 멀어지며 흩어진다
        a = Math.atan2(m.y - gate.y, m.x - gate.x) + randFloat(-0.9, 0.9);
        go = true;
      } else if (c) {
        a = Math.atan2((c.y + 0.5) * T - m.y, (c.x + 0.5) * T - m.x) + randFloat(-0.6, 0.6);
        go = true;
      }
      m.dirX = go ? Math.cos(a) : 0;
      m.dirY = go ? Math.sin(a) : 0;
    }
    const speed = m.def.speed * T * k;
    return { x: m.dirX * speed, y: m.dirY * speed };
  },

  // 육식동물이 초식동물에 닿으면 문다. 따라다니던 동물도 쓰러질 수 있다
  bite(m, prey) {
    if (m.biteT > 0) return;
    const p = prey.find(a => this.list.includes(a) && Math.hypot(a.x - m.x, a.y - m.y) < this.radius(m) + this.radius(a) + 4);
    if (!p) return;
    m.biteT = CONFIG.BITE_SEC;
    p.hp--;
    p.hitT = 0.25;
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
    p.knock = { x: dx / d * 5 * T, y: dy / d * 5 * T, t: 0.15 };
    Floaters.add(p.x, p.y - p.def.size * 0.6, '💥', 16);
    if (Math.hypot(p.x - Player.x, p.y - Player.y) < 8 * T) Sfx.hit();
    // 👪 가족 아기가 물렸다: 엄마 · 아빠가 달려와 지킨다
    if (p.fam && p.kid) for (const o of this.list) if (o.fam === p.fam && !o.kid && !o.lonely) { o.defT = 6; o.foe = m; this.emote(o, '😠', 1.5); }
    if (p.hp > 0) return;
    this.list.splice(this.list.indexOf(p), 1);
    for (let i = 0; i < 3; i++) Floaters.add(p.x + randFloat(-12, 12), p.y - randFloat(0, 16), '💨', 14);
    if (p.fam) Family.onDead(p);
    else this.respawnQueue.push({ at: performance.now() + CONFIG.MONSTER_RESPAWN_MS, type: p.type });
    console.log(`[Monsters] ${m.def.ko}가 ${p.def.ko} 잡음`);
    if (p.owner === Multi.sid) Game.onPetLost(p.def);
    else if (p.owner) Multi.send('petGone', p.owner, p.type);
  },

  // 먹이를 맞은 초식동물이 그 사람을 따라온다 (방장/혼자 기기). 됐으면 true
  tame(m, sid) {
    if (!this.tameable(m) || m.owner) return false;
    if (m.fam) { if (!m.lonely) return false; Family.adopt(m); } // 👪 가족과 노는 동물은 안 따라온다. 혼자 남아 울던 동물만
    m.owner = sid;
    m.hp = m.maxHp || m.def.hp; // 배불러서 기운이 난다
    for (let i = 0; i < 3; i++) Floaters.add(m.x + randFloat(-10, 10), m.y - m.def.size * 0.6 - randFloat(0, 10), '💕', 14);
    return true;
  },

  // 내 캐릭터가 몬스터에 닿으면 다친다 (각자 기기에서 자기 캐릭터만 확인). 초식동물/물고기는 안 다치게 한다
  touch() {
    for (const m of this.list) {
      if (m.def.calm) continue;
      if (Math.hypot(Player.x - m.x, Player.y - m.y) < this.radius(m) + CONFIG.PLAYER_RADIUS * T + 4) {
        Game.hurt(m);
        return;
      }
    }
  },

  // 내 공격: 활은 화살을 쏘고, 나머지는 앞쪽을 휘두른다. 다른 사람 캐릭터도 맞는다
  attack() {
    const w = Game.weapon, cls = CLASSES[Game.cls], off = cls && w !== 'hand' && !cls.weapons.includes(w);
    const power = WEAPONS[w].power * (1 + Game.stats().atk / 100) * (off ? 0.6 : 1);
    // 🧒 아이 모드: 가까운 몹 쪽으로 저절로 돌아본다
    const near = Game.kid && this.nearFoe(Player.x, Player.y, (w === 'bow' || w === 'staff' ? 6 : 2.6) * T);
    if (near) Player.dir = Math.abs(near.x - Player.x) > Math.abs(near.y - Player.y) ? (near.x < Player.x ? 'left' : 'right') : (near.y < Player.y ? 'up' : 'down');
    const [fx, fy] = FACING[Player.dir];
    if (w === 'bow' || w === 'staff') {
      // 🏹 화살 / 🪄 마법 구슬: 둘 다 바라보는 쪽으로 곧게 (구슬은 따라가지 않는다)
      const target = null;
      this.arrows.push({
        x: Player.x + fx * 10, y: Player.y - 8 + fy * 10, fx, fy,
        left: CONFIG.ARROW_RANGE * T * (w === 'staff' ? 1.2 : 1), power, orb: w === 'staff', target,
      });
      return;
    }
    const reach = CONFIG.ATTACK_RANGE * T * (Game.cls === 'knight' ? 1.35 : 1);
    const cx = Player.x + fx * 0.5 * T, cy = Player.y + fy * 0.5 * T;
    for (const m of [...this.list]) {
      if (!m.owner && !m.fam && Math.hypot(m.x - cx, m.y - cy) < reach + this.radius(m)) this.damage(m, power);
    }
    Multi.hitPeers(cx, cy, reach);
  },
  // 가장 가까운 사나운 몹 (r 안, 내 동물 빼고)
  nearFoe(x, y, r) {
    let best = null, bd = r;
    for (const m of this.list) {
      if (m.owner || m.fam) continue;
      const d = Math.hypot(m.x - x, m.y - y) - this.radius(m);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  },
  // r 안의 몹 모두
  foesIn(x, y, r) { return this.list.filter(m => !m.owner && !m.fam && Math.hypot(m.x - x, m.y - y) < r + this.radius(m)); },

  // 앞쪽 휘두르는 곳에 몬스터나 다른 사람이 있는지 (있으면 캐지 않고 때린다)
  anyInFront() {
    const [fx, fy] = FACING[Player.dir];
    const cx = Player.x + fx * 0.5 * T, cy = Player.y + fy * 0.5 * T, r = CONFIG.ATTACK_RANGE * T;
    return this.list.some(m => !m.owner && !m.fam && Math.hypot(m.x - cx, m.y - cy) < r + this.radius(m)) ||
      Multi.activePeers().some(p => Math.hypot(p.x - cx, p.y - cy) < r + CONFIG.PLAYER_RADIUS * T);
  },

  // 손에 든 먹이를 앞으로 던진다 (화살처럼 날아간다)
  // target: 🤝 놀아주기가 던질 때 겨눈 동물 (날아가며 그쪽으로 휜다)
  throwFood(type, target) {
    const [fx, fy] = FACING[Player.dir];
    this.arrows.push({ x: Player.x + fx * 10, y: Player.y - 8 + fy * 10, fx, fy, left: CONFIG.THROW_RANGE * T, food: type, target });
  },

  // 내가 쏜 화살 / 던진 먹이 (각자 기기에서 움직인다)
  updateArrows(dt) {
    for (const a of [...this.arrows]) {
      if (a.target && this.list.includes(a.target)) {
        const dx = a.target.x - a.x, dy = a.target.y - (a.y + 8), d = Math.hypot(dx, dy) || 1;
        a.fx = dx / d;
        a.fy = dy / d;
      }
      const step = CONFIG.ARROW_SPEED * T * dt * (a.food ? 0.6 : a.orb ? 1.25 : 1); // 🪄 구슬은 조금 더 빠르게 슝
      a.x += a.fx * step;
      a.y += a.fy * step;
      a.left -= step;
      const tt = World.tileAtPx(a.x, a.y + 8);
      let done = a.left <= 0 || ARROW_BLOCKING.has(tt);
      if (a.food) {
        // 먹이: 아직 주인 없는 초식동물에 맞으면 따라온다. 못 맞히면 떨어진 자리에 놓인다 (다시 주울 수 있다)
        const target = !done && this.list.find(m => this.tameable(m) && (!m.owner || m.owner === Multi.sid) && !(m.fam && !m.lonely) &&
          Math.hypot(m.x - a.x, m.y - (a.y + 8)) < this.radius(m) + 10);
        if (target) {
          this.arrows.splice(this.arrows.indexOf(a), 1);
          if (this.likes(target, a.food)) this.feed(target);
          else this.refuse(target, a);
        } else if (done) {
          this.arrows.splice(this.arrows.indexOf(a), 1);
          this.dropFood(a);
        }
        continue;
      }
      const target = !done && this.list.find(m => !m.owner && !m.fam && Math.hypot(m.x - a.x, m.y - (a.y + 8)) < this.radius(m) + 8);
      if (target) { this.damage(target, a.power); done = true; }
      else if (!done && Multi.hitPeers(a.x, a.y + 8, 8)) done = true;
      if (done) this.arrows.splice(this.arrows.indexOf(a), 1);
    }
  },

  // 좋아하는 음식인지 (🍬 사탕은 모두 좋아한다)
  likes(m, food) { return food === 'cake' || !m.def.likes || m.def.likes === food; },

  // 좋아하지 않는 음식: 고개를 젓고, 먹이는 그 자리에 떨어진다. 무엇을 좋아하는지 알려 준다
  refuse(m, a) {
    Sfx.soft();
    Floaters.add(m.x, m.y - m.def.size * 0.6, '🙅', 16);
    const like = ITEMS[m.def.likes];
    if (Buddy.on) return this.dropFood(a);
    const ko = `${josa(m.def.ko, '은', '는')} ${josa(like.ko, '을', '를')} 좋아해요`, en = `The ${m.def.en} likes ${like.en}`;
    toast(`${m.def.emoji} ${tr(ko, en)} ${iconHtml(like)}`);
    if (Store.settings.lang === 'en') Speech.speak(en, 'en'); else Speech.speak(ko, 'ko');
    this.dropFood(a);
  },

  // 먹이가 동물에 맞음: 처음이면 따라오고, 내 동물이면 좋아한다. 손님 기기는 방장에게 알리고 답('tamed'/'yum')을 기다린다
  feed(m) {
    if (Multi.isGuest) { Multi.send('feed', 'H', m.id); return; }
    if (m.owner === Multi.sid) { this.cheer(m); Game.onPetHappy(m.def); } else if (this.tame(m, Multi.sid)) Game.onPetTamed(m.def);
  },

  // 못 맞힌 먹이: 날아온 길을 되짚어 설 수 있는 곳에 떨어뜨린다 (물이나 나무 위에 놓이지 않게)
  dropFood(a) {
    let x = a.x, y = a.y + 8;
    for (let i = 0; i < 40 && !World.canStand(x, y, 6); i++) { x -= a.fx * 6; y -= a.fy * 6; }
    if (!World.canStand(x, y, 6)) { x = Player.x; y = Player.y; }
    if (Multi.isGuest) Multi.send('drop', 'H', a.food, Math.round(x), Math.round(y));
    else Items.add(a.food, x, y, { dropped: true });
  },

  // ⚔️ 타격감: 피해는 무기 힘 ± 15%, 가끔(12%) 치명타 두 배. 화면에는 10배 숫자로 보인다 (체력 4 = 40)
  roll(power) {
    const crit = Math.random() < CONFIG.CRIT_CHANCE + Game.stats().crit / 100;
    return { dmg: power * randFloat(0.85, 1.15) * (crit ? 2 : 1), crit };
  },
  // 머리 위로 튀어 오르는 피해 숫자 (치명타는 노랗고 크게)
  dmgText(m, dmg, crit, mine = true) {
    const n = Math.max(1, Math.round(dmg * CONFIG.HP_SHOW));
    Floaters.add(m.x + randFloat(-6, 6), m.y - m.def.size * 0.75, crit ? `${n}!` : `${n}`, crit ? 22 : mine ? 16 : 13,
      { num: true, color: crit ? '#ffd54f' : mine ? '#ffffff' : '#e0e0e0', life: crit ? 1.0 : 0.8, vx: randFloat(-14, 14) });
  },

  // 내가 몬스터를 때림. 손님 기기는 방장에게 알리고, 맞는 모습만 먼저 보여준다
  damage(m, power) {
    const { dmg: raw, crit } = this.roll(power * lvEdge(m)), dmg = raw / toughOf(m);
    this.dmgText(m, raw, crit); // 숫자는 내 공격력대로 보인다
    Game.mp = Math.min(MP_MAX, Game.mp + 3);
    // 멈칫 (치명타는 조금 더) + 화면 살짝 흔들림
    Game.hitStop(crit ? 0.09 : 0.05);
    Render.shake(crit ? 0.16 : 0.08, crit ? 3 : 1.2);
    if (crit) Sfx.crit();
    if (!Multi.isGuest) { this.hit(m, dmg, Player.x, Player.y, null, true); return; }
    Multi.send('hitM', 'H', m.id, dmg, Math.round(Player.x), Math.round(Player.y));
    m.hitT = 0.25;
    Sfx.hit();
    Particles.hit(m.x, m.y - m.def.size * 0.2, m.def.boss || crit);
  },

  // 몬스터 체력을 깎는다 (방장/혼자 기기). byOther: 때린 다른 사람 → 잡았으면 true, 카드는 그 사람 기기에서
  // mine: 내가 때렸다 (숫자는 damage 에서 이미 띄웠다)
  hit(m, dmg, fromX, fromY, byOther = null, mine = false) {
    if (m.fam) return false; // 👪 마을 동물 가족은 사람이 때릴 수 없다 (🌙 습격 몹만 문다)
    m.hp -= dmg;
    m.hitT = 0.25;
    const dx = m.x - fromX, dy = m.y - fromY, d = Math.hypot(dx, dy) || 1;
    const kb = (m.def.boss ? 3 : 6) * T;
    m.knock = { x: dx / d * kb, y: dy / d * kb, t: 0.15 };
    Sfx.hit();
    if (!mine) this.dmgText(m, dmg, false, false); // 다른 사람/가시가 때림: 조금 작은 회색 숫자
    Particles.hit(m.x, m.y - m.def.size * 0.2, m.def.boss);
    if (m.hp > 0) return false;
    this.kill(m, byOther);
    return true;
  },

  kill(m, byOther) {
    this.list.splice(this.list.indexOf(m), 1);
    Sfx.defeat();
    Particles.poof(m.x, m.y - m.def.size * 0.15, m.def.size);
    if (m.def.boss) Render.shake(0.4, 4);
    for (let i = 0; i < 4; i++) Floaters.add(m.x + randFloat(-14, 14), m.y - randFloat(0, 20), '✨', 14);
    for (const [type, n] of Object.entries(m.def.drops)) for (let i = 0; i < n; i++) Items.drop(type, m.x, m.y);
    if (m.type === 'eagle') {
      // 2탄 보스: 네잎클로버를 또 모으면 다시 나온다
      this.nextEagleAt = this.luck + CONFIG.LUCK_FOR_BOSS;
      Game.onStageClear(2);
      Multi.send('clear', '*', 2);
    } else if (m.def.boss) {
      // 보스가 쓰러지면 몇 마리 더 잡은 뒤 다시 나온다
      this.bossSpawned = false;
      this.nextBossAt = this.kills + CONFIG.BOSS_AFTER_KILLS;
      // 1탄 용: 테두리의 잠긴 나무가 ✨ 황금 나무로 (2탄 가는 길). 칸이 바뀌면 모두의 기기에 알림이 뜬다
      const g = World.stageGates && World.stageGates[0];
      if (g && World.tile(g.x, g.y) === TILE.LOCK_TREE) Multi.editTile(g.y * World.w + g.x, TILE.LOCK_TREE, TILE.GOLD_TREE);
    } else if (m.raid) {
      Raid.killed++; // 🌙 습격 몹은 다시 나오지 않는다
    } else {
      if (m.def.region < REGION.CLOVER) this.kills++; // 용은 1탄 동물을 잡은 수로만 나온다
      this.respawnQueue.push({ at: performance.now() + CONFIG.MONSTER_RESPAWN_MS, type: m.type });
    }
    console.log(`[Monsters] ${m.def.ko} 처치${byOther ? ` (${byOther.name})` : ''}`);
    if (!byOther) Game.onMonsterDefeated(m);
  },
};

// ============================================================
// Cloud — 캐릭터 이름별 가방을 Firebase 에 저장한다. 다른 기기에서도 같은 이름으로 들어오면 이어서 한다.
//         연결이 안 되면(인터넷 없음, 보안 규칙 없음) 이 기기 저장만 쓴다
// ============================================================
// 이름 → 저장 칸 이름 (Firebase 가 못 쓰는 . # $ [ ] / 는 _ 로, 영어는 소문자로)
const bagKey = name => (name || '').normalize('NFC').trim().toLowerCase().replace(/[.#$[\]/\u0000-\u001f\u007f]/g, '_');

const Cloud = {
  net: null, // 연결되면 net.js
  key: '',
  sent: '', // 마지막으로 올린 가방 (바뀐 경우에만 올린다)

  async load(name) {
    this.key = bagKey(name);
    try {
      const net = await import(NET_URL);
      const bag = await Promise.race([net.loadBag(ONE_ROOM, this.key), delay(6000).then(() => { throw new Error('timeout'); })]);
      this.net = net;
      console.log(`[Cloud] "${this.key}" 가방 ${bag ? '있음' : '없음'}`);
      return { bag };
    } catch (err) {
      console.warn('[Cloud] 연결 안 됨, 이 기기 저장만 씀', err);
      return null;
    }
  },

  save(bag) {
    if (!this.net) return;
    const json = JSON.stringify(bag);
    if (json === this.sent) return;
    this.sent = json;
    this.net.saveBag(ONE_ROOM, this.key, bag).catch(err => {
      this.sent = '';
      console.warn('[Cloud] 가방 저장 실패', err);
    });
  },
};

// ============================================================
// Floaters — 💥 ✨ 처럼 잠깐 떠올랐다 사라지는 그림
// ============================================================
// ============================================================
// Particles — 도트 효과: 걸을 때 먼지, 때릴 때 불꽃, 잡으면 연기, 캘 때 부스러기, 반딧불/나뭇잎/꽃잎
// ============================================================
const DUST_COLORS = {
  [TILE.SAND]: ['#e9d68f', '#d8c27a'], [TILE.PATH]: ['#b08a5a', '#c9a776'], [TILE.BRIDGE]: ['#a1887f', '#8d6e63'],
  DEFAULT: ['#d7ccc8', '#bcaaa4', '#e8e0d0'],
};
const CHIP_COLORS = {
  [TILE.TREE]: ['#795548', '#5d4037', '#43a047', '#66bb6a'], [TILE.SAPLING]: ['#66bb6a', '#43a047'],
  [TILE.BUSH]: ['#43a047', '#66bb6a', '#8d6e63'], [TILE.JUNGLE]: ['#2e7d32', '#43a047', '#81c784'],
  [TILE.ROCK]: ['#9e9e9e', '#bdbdbd', '#757575'], [TILE.CRACK]: ['#9e9e9e', '#8d6e63', '#bdbdbd'], [TILE.BRICK]: ['#b5533c', '#8d3a28'],
  [TILE.CARROT_PLANT]: ['#8d6242', '#66bb6a'], [TILE.APPLE_PLANT]: ['#8d6242', '#66bb6a'], [TILE.CARROT_RIPE]: ['#fb8c00', '#8d6242', '#66bb6a'], [TILE.APPLE_RIPE]: ['#e53935', '#8d6242', '#66bb6a'],
  [TILE.FLOWER]: ['#e74c3c', '#f1c40f', '#66bb6a'], [TILE.LUCKY]: ['#66bb6a', '#a5d6a7'], [TILE.SAND]: ['#e9d68f', '#d8c27a'],
  DEFAULT: ['#8d6e63', '#a1887f', '#66bb6a'],
};
const Particles = {
  list: [],
  dustT: 0,
  ambT: 0,

  // n 개: speed [최소, 최대], life [최소, 최대], colors, size, gravity, up(처음 위로), angle/spread(방향), glow(빛), sway(흔들흔들)
  add(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = o.angle != null ? o.angle + randFloat(-(o.spread ?? Math.PI), o.spread ?? Math.PI) : randFloat(0, Math.PI * 2);
      const sp = randFloat(o.speed[0], o.speed[1]), j = o.jitter || 0;
      this.list.push({
        x: x + randFloat(-j, j), y: y + randFloat(-j, j), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0),
        g: o.gravity || 0, drag: o.drag ?? 3, t: 0, life: randFloat(o.life[0], o.life[1]), size: o.size || 2,
        color: o.colors[Math.floor(Math.random() * o.colors.length)], glow: !!o.glow, sway: o.sway || 0,
        phase: Math.random() * 6.28, ground: !!o.ground, floor: o.floor ?? null,
      });
    }
    if (this.list.length > 500) this.list.splice(0, this.list.length - 500);
  },

  update(dt) {
    for (const q of this.list) {
      q.t += dt;
      q.vy += q.g * dt;
      const k = Math.max(0, 1 - q.drag * dt);
      q.vx *= k; q.vy *= k;
      q.x += (q.vx + (q.sway ? Math.sin(q.t * 2.6 + q.phase) * q.sway : 0)) * dt;
      q.y += q.vy * dt;
      // 땅에 떨어지면 통 튀고 멈춘다 (부스러기)
      if (q.floor != null && q.y > q.floor) { q.y = q.floor; q.vy *= -0.35; q.vx *= 0.6; }
    }
    this.list = this.list.filter(q => q.t < q.life);
    this.ambient(dt);
  },

  // 도트 한 점씩 (세상 캔버스, 1 월드 px = 1 픽셀). ground: 발밑 먼지는 캐릭터보다 먼저
  draw(ctx, ground) {
    const list = this.list.filter(q => !q.glow && q.ground === ground);
    if (!list.length) return;
    const fn = c => {
      for (const q of list) {
        const f = q.t / q.life, r = Math.max(0.5, q.size * (1 - f * 0.5)) * 0.6;
        c.globalAlpha = Math.min(1, f * 4 + (q.sway ? 0 : 0.6), (1 - f) * 1.6);
        c.fillStyle = q.color;
        c.beginPath(); c.arc(q.x, q.y, r, 0, Math.PI * 2); c.fill();
      }
    };
    if (ctx === Render.ctx) Render.hd(fn); else { ctx.save(); fn(ctx); ctx.restore(); }
  },

  // 빛나는 것 (반딧불, 반짝이): 어둠 위에 화면 해상도로 더해서 어두운 곳에서도 빛난다
  drawGlow(ctx, sx, sy, k) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const q of this.list) {
      if (!q.glow) continue;
      const f = q.t / q.life, tw = 0.55 + 0.45 * Math.sin(q.t * 7 + q.phase);
      const a = Math.min(1, f * 5, (1 - f) * 3) * tw, x = sx(q.x), y = sy(q.y), r = Math.round(q.size * k * 2.2);
      ctx.globalAlpha = a;
      ctx.drawImage(this.glowSprite(q.color, r), x - r, y - r);
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(255,255,230,${(a * 0.9).toFixed(2)})`;
      const d = Math.max(2, Math.round(k * 0.8));
      ctx.fillRect(Math.round(x - d / 2), Math.round(y - d / 2), d, d);
    }
    ctx.restore();
  },

  // 빛 한 덩이 그림 (색, 반지름마다 한 번 그려 두고 다시 쓴다)
  glowSprite(color, r) {
    const key = `${color}|${r}`, cache = this.glowCache || (this.glowCache = new Map());
    if (!cache.has(key)) {
      const c = document.createElement('canvas');
      c.width = c.height = r * 2;
      const g = c.getContext('2d'), grad = g.createRadialGradient(r, r, 0, r, r, r);
      grad.addColorStop(0, color.replace('A', '1'));
      grad.addColorStop(1, color.replace('A', '0'));
      g.fillStyle = grad;
      g.fillRect(0, 0, r * 2, r * 2);
      cache.set(key, c);
    }
    return cache.get(key);
  },

  // ---------- 효과 모음 ----------
  dust(x, y) {
    const tt = World.tile(Math.floor(x / T), Math.floor(y / T));
    if (tt === TILE.WATER || tt === TILE.SEA) return;
    this.add(x, y, 2, { speed: [6, 16], angle: -Math.PI / 2, spread: 1.4, life: [0.35, 0.6], colors: DUST_COLORS[tt] || DUST_COLORS.DEFAULT, size: 2, jitter: 3, drag: 4, ground: true });
  },
  hit(x, y, boss = false) {
    this.add(x, y, boss ? 14 : 9, { speed: [50, 120], life: [0.18, 0.35], colors: ['#ffffff', '#fff59d', '#ffd54f', '#ffb74d'], size: 2, drag: 6 });
    if (boss) Render.shake(0.18, 2.5);
  },
  hurt(x, y) {
    this.add(x, y, 10, { speed: [40, 90], life: [0.25, 0.45], colors: ['#ff5252', '#ff8a80', '#ffffff'], size: 2, drag: 5 });
    Render.shake(0.22, 2);
  },
  poof(x, y, size = 24) {
    const n = Math.round(10 + size / 3);
    this.add(x, y, n, { speed: [20, 55], up: 12, life: [0.45, 0.8], colors: ['#ffffff', '#eeeeee', '#e0e0e0', '#cfd8dc'], size: 4, jitter: size * 0.25, drag: 3.5 });
    this.add(x, y - 6, 8, { speed: [40, 90], up: 30, life: [0.5, 0.9], colors: ['#fff59d', '#ffd54f', '#ffffff'], size: 2, gravity: 90, drag: 1.5 });
  },
  chips(tx, ty, tt, big = false) {
    const x = tx * T + T / 2, y = ty * T + T / 2;
    this.add(x, y, big ? 16 : 7, { speed: [40, 100], up: 50, life: [0.5, 0.9], colors: CHIP_COLORS[tt] || CHIP_COLORS.DEFAULT, size: big ? 3 : 2, gravity: 260, drag: 1.2, jitter: 6, floor: ty * T + T - 2 });
  },
  sparkle(x, y) {
    this.add(x, y, 8, { speed: [20, 50], up: 20, life: [0.4, 0.7], colors: ['#fffde7', '#fff59d', '#ffffff'], size: 2, drag: 3 });
  },

  // 구역마다 떠다니는 것 (화면 안에서): 어두운 곳 반딧불, 숲 나뭇잎, 초원/클로버 꽃잎, 바다 물보라 반짝
  ambient(dt) {
    if (Game.state !== 'play' && Game.state !== 'card') return;
    this.ambT -= dt;
    if (this.ambT > 0) return;
    const r = World.regionAtPx(Player.x, Player.y), vw = Render.cssW / Render.scale, vh = Render.cssH / Render.scale;
    const rx = () => Render.camX + Math.random() * vw, ry = () => Render.camY + Math.random() * vh;
    const glowing = this.list.filter(q => q.glow).length;
    if (DARK_REGIONS.has(r) && r !== REGION.SEA) {
      this.ambT = 0.35;
      if (glowing < 14) this.add(rx(), ry(), 1, { speed: [4, 12], life: [3, 6], colors: ['rgba(210,255,120,A)', 'rgba(255,240,140,A)'], size: 2, drag: 0.2, sway: 10, glow: true });
    } else if (r === REGION.FOREST) {
      this.ambT = 0.45;
      this.add(rx(), ry(), 1, { speed: [0, 4], angle: Math.PI / 2, spread: 0.3, life: [5, 8], colors: ['#66bb6a', '#9ccc65', '#c5a35a', '#8d6e63'], size: 2, gravity: 0, drag: 0, sway: 14, up: -14 });
    } else if (r === REGION.MEADOW || r === REGION.CLOVER) {
      this.ambT = 0.5;
      this.add(rx(), ry(), 1, { speed: [12, 22], angle: 0.2, spread: 0.2, life: [6, 10], colors: ['#ffffff', '#f8bbd0', '#fff59d', '#f48fb1'], size: 2, drag: 0, sway: 10 });
    } else if (r === REGION.SEA || r === REGION.LAKE || r === REGION.ISLE) {
      this.ambT = 0.25;
      const x = rx(), y = ry(), tt = World.tile(Math.floor(x / T), Math.floor(y / T));
      if (tt === TILE.WATER || tt === TILE.SEA) this.add(x, y, 1, { speed: [0, 2], life: [0.5, 0.9], colors: ['rgba(255,255,255,A)'], size: 1.4, drag: 0, glow: true });
    } else this.ambT = 0.5;
  },
};

// ============================================================
// 🏚️ Town — 무너진 마을 되살리기. 넣은 재료 수는 방 모두 같이 (rooms/{방}/town), 혼자 하면 이 기기 저장에
// ============================================================
const Town = {
  prog: {}, // { light: { wood: 3, ... }, ... }
  def(id) { return ALL_TOWN.find(b => b.id === id); },
  boat() { return this.have('boat', 'found') > 0; }, // ⛵ 바다 미로 끝에서 배를 찾았는지 (채널 모두 같이: rooms/{채널}/town/boat)
  have(id, item) { return Math.max(0, (this.prog[id] || {})[item] | 0); },
  left(id, item) { return Math.max(0, this.def(id).needs[item] - this.have(id, item)); },
  built(id) { const d = this.def(id); return !!d && (!!d.open || Object.keys(d.needs).every(k => this.left(id, k) === 0)); },
  // 0 ~ 1
  ratio(id) {
    const d = this.def(id), total = Object.values(d.needs).reduce((a, b) => a + b, 0);
    return Object.keys(d.needs).reduce((a, k) => a + Math.min(d.needs[k], this.have(id, k)), 0) / total;
  },
  count() { return TOWN.filter(b => this.built(b.id)).length; },
  load(v) { this.prog = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : {}; World.linkIsle(); World.findTorches(); },

  // 다른 사람이 넣었다 (방): 새로 다 지어진 건물은 축하
  onRemote(v) {
    const before = new Set(ALL_TOWN.filter(b => this.built(b.id)).map(b => b.id)), lv0 = penLevel(), boat0 = this.boat();
    this.prog = v && typeof v === 'object' ? v : {};
    if (this.synced && penLevel() > lv0 && !Village.upBusy && !SERVER_CH) Village.penGrew(); // 🔨 다른 사람이 우리를 넓혔다
    World.linkIsle();
    World.findTorches();
    if (this.synced && !boat0 && this.boat() && !SERVER_CH && !this.boatMine) toast(tr('⛵ 바다 미로 끝에 배가 나타났어요!', '⛵ A boat appeared at the end of the Sea Maze!'));
    // 방에 처음 붙을 때 받은 것 (이미 지어진 건물)은 축하하지 않는다
    if (this.synced) for (const b of ALL_TOWN) if (this.built(b.id) && !before.has(b.id) && this.justMine !== b.id && this.pending !== b.id) this.celebrate(b.id, false);
    this.synced = true;
    if (this.panel) this.renderPanel();
  },

  // 재료 넣기 (n: 넣을 만큼, 남은 만큼만). 여럿이 하면 방에 동시에 넣어도 넘치지 않게 (transaction)
  async give(id, item, n) {
    n = Math.min(n, Game.inventory[item] | 0, this.left(id, item));
    if (!(n > 0) || this.busy) return 0;
    this.busy = true;
    const was = this.built(id);
    let added = n;
    this.pending = id; // 방에서 바로 돌아오는 값으로 "다른 사람이 지었다" 축하를 하지 않게
    try {
      if (Multi.online && Multi.net && Multi.net.addTown) {
        const r = await Multi.net.addTown(id, item, n, this.def(id).needs[item]);
        added = r.add;
        this.prog[id] = { ...(this.prog[id] || {}), [item]: Math.max(this.have(id, item), r.total) };
      } else this.prog[id] = { ...(this.prog[id] || {}), [item]: this.have(id, item) + n };
    } catch (e) { console.warn('[Town] 넣기 실패', e); added = 0; }
    this.busy = false;
    this.pending = null;
    if (!(added > 0)) { Sfx.soft(); if (this.panel) this.renderPanel(); return 0; }
    Game.inventory[item] -= added;
    Game.renderInventory();
    Game.gainXp(added * 2);
    Sfx.pickup();
    Floaters.add(Player.x, Player.y - 40, `${ITEMS[item].emoji} -${added}`, 14, { num: true, color: '#ffcc80', life: 0.9, vx: 0 });
    if (!was && this.built(id)) { this.justMine = id; World.linkIsle(); World.findTorches(); this.celebrate(id, true); setTimeout(() => { this.justMine = null; }, 3000); }
    if (this.panel) this.renderPanel();
    Game.writeSave();
    return added;
  },
  async giveAll(id) {
    for (const item of Object.keys(this.def(id).needs)) await this.give(id, item, 999);
  },

  // ⛵ 바다 미로 보물을 찾았다: 배가 나타난다 (채널에 남는다)
  async findBoat() {
    if (this.boat() || this.boatMine) return;
    this.boatMine = true;
    try {
      if (Multi.online && Multi.net && Multi.net.addTown) await Multi.net.addTown('boat', 'found', 1, 1);
      this.prog.boat = { found: 1 };
      World.linkIsle();
      Game.writeSave();
    } catch (e) { console.warn('[Town] 배 저장 실패', e); }
    this.boatMine = false;
  },

  celebrate(id, mine) {
    const d = this.def(id), group = ISLE_TOWN.includes(d) ? ISLE_TOWN : TOWN, b = World.town.find(t => t.id === id);
    Sfx.success();
    burst();
    Render.shake(0.3, 2);
    if (b) for (let i = 0; i < 14; i++) Floaters.add((b.x + townSize(b) / 2) * T + randFloat(-30, 30), (b.y + townSize(b) / 2) * T - randFloat(0, 40), i % 2 ? '✨' : '🎉', 18);
    toast(`${d.emoji} ${tr(d.ko, d.en)} ${tr('다시 지었어요!', 'rebuilt!')} (${group.filter(t => this.built(t.id)).length}/${group.length})`);
    if (id === 'light') setTimeout(() => toast(tr('🚪 마을 북문이 열렸어요! 섬까지 바로 오가요', '🚪 The village north gate is open!')), 2600);
    if (Store.settings.lang === 'en') Speech.speak(`The ${d.en} is rebuilt!`, 'en');
    else Speech.speak(`${josa(d.ko, '이', '가')} 다시 생겼어요!`, 'ko');
    if (mine) Game.gainXp(150);
  },

  // 건물 자리 (칸) + 마을 사람 서 있는 곳 (px). 동물 우리는 넓어진 만큼 (사람도 넓어진 우리 오른쪽 앞에 선다)
  area(b) {
    const n = townSize(b), r = b.id === 'pen' ? penRect(b) : { x: b.x, y: b.y, w: n, h: n };
    const npc = this.npcAt(b.id);
    if (npc && b.id === 'farm') return { ...r, nx: FarmDog.x, ny: FarmDog.y - 8 }; // 🐶 돌아다니는 농부
    return { ...r, nx: npc ? (r.x + r.w) * T + T * 0.45 : null, ny: npc ? (r.y + r.h) * T - 12 : null };
  },
  // 터 옆에 서면: 다 못 지었으면 재료 넣는 창, 다 지은 대장간/화덕은 제작대. 마을 사람 옆이어도 (npc: 사람까지 거리)
  nearest() {
    let best = null;
    for (const b of World.town || []) {
      if (World.tile(b.x, b.y) !== TILE.STATION) continue;
      const a = this.area(b), cx = (a.x + a.w / 2) * T, cy = (a.y + a.h / 2) * T;
      const box = Math.max(Math.abs(Player.x - cx) - (a.w / 2 - 1) * T, Math.abs(Player.y - cy) - (a.h / 2 - 1) * T);
      const npc = a.nx == null ? Infinity : Math.hypot(Player.x - a.nx, Player.y - a.ny);
      const d = Math.min(box, npc - T * 0.5);
      if (!best || d < best.d) best = { b, d, box, npc, cx, cy, a };
    }
    return best;
  },
  // 건물/마을 사람 앞에 서서 그쪽을 보고 있으면 this.near (✋ / Space 로 열린다. 머리 위에 안내)
  check() {
    const n = this.nearest();
    this.near = null; FarmDog.talk = false;
    if (!n || Buddy.on) return;
    // 👴 마을 사람이 있는 건물: 사람 바로 옆 (1.3칸 안, 울타리 한 칸 너머 정도)에서만 말 걸기 (어느 쪽을 봐도)
    for (const b of World.town || []) {
      if (World.tile(b.x, b.y) !== TILE.STATION) continue;
      const a = this.area(b);
      if (a.nx == null || Math.hypot(Player.x - a.nx, Player.y - a.ny) >= T * 1.3) continue;
      if (b.id === 'farm') { // 심거나 거두는 중이면 말 걸기보다 농사가 먼저
        const f = Game.frontTile();
        if (Game.planting || Game.seedTile() || CROP_TILES.has(World.tile(f.x, f.y)) || GROWING.has(World.tile(f.x, f.y))) continue;
        FarmDog.talk = true;
      }
      this.near = b; return;
    }
    const w = Crew.list().map(e => [Crew.dist(e), e]).sort((a, b) => a[0] - b[0])[0]; // ⚒️ 앞마당 일꾼
    if (w && w[0] < T * 1.4) { this.near = w[1]; return; }
    if (Aquarium.near()) { this.near = World.tank; return; } // 🐠 섬마을 어항
    const barn = n.b.id === 'farm'; // 헛간은 농부가 밭에 나가 있어도 열린다
    if (n.a.nx != null && !barn) return;
    if ((barn ? n.box : n.d) > T * 1.8) return;
    const [fx, fy] = FACING[Player.dir];
    const dx = n.cx - Player.x, dy = n.cy - Player.y, d = Math.hypot(dx, dy) || 1;
    // 바로 옆 (반 칸 안)이면 어느 쪽을 봐도, 아니면 그쪽을 보고 있을 때만
    if ((barn ? n.box : n.d) < T * 0.7 || (dx * fx + dy * fy) / d > 0.35) this.near = n.b;
  },
  // 마우스/손가락으로 건물이나 마을 사람을 눌렀다 (가까우면 열기). 눌렀으면 true
  tap(wx, wy) {
    for (const w of Crew.list()) {
      if (Math.abs(wx - w.x) > T * 1.2 || wy < w.y - T * 2.3 || wy > w.y + 6) continue;
      if (Crew.dist(w) > T * 3.2) { Sfx.soft(); toast(`${w.def.emoji} ${tr('가까이 가서 눌러요', 'Walk closer first')}`); return true; }
      Crew.open(w);
      return true;
    }
    const tk = World.tank;
    if (tk && wx > tk.x * T && wx < (tk.x + tk.w) * T && wy > (tk.y + tk.h) * T - 118 && wy < (tk.y + tk.h) * T + 6) {
      if (Aquarium.dist() > T * 3.2) { Sfx.soft(); toast(`🐠 ${tr('가까이 가서 눌러요', 'Walk closer first')}`); } else this.open(tk);
      return true;
    }
    for (const b of World.town || []) {
      if (World.tile(b.x, b.y) !== TILE.STATION) continue;
      const a = this.area(b), x0 = a.x * T, y0 = a.y * T;
      const onNpc = a.nx != null && Math.abs(wx - a.nx) < T * 0.6 && wy > a.ny - T * 1.1 && wy < a.ny + T * 0.5;
      if (!onNpc && (wx < x0 - 4 || wx > x0 + a.w * T + T * 0.95 || wy < y0 - T * 0.9 || wy > y0 + a.h * T + 6)) continue;
      const cx = (a.x + a.w / 2) * T, cy = (a.y + a.h / 2) * T;
      const d = Math.min(Math.max(Math.abs(Player.x - cx) - (a.w / 2 - 1) * T, Math.abs(Player.y - cy) - (a.h / 2 - 1) * T),
        a.nx == null ? Infinity : Math.hypot(Player.x - a.nx, Player.y - a.ny) - T * 0.5);
      if (d > T * 3.2) { Sfx.soft(); toast(`${b.def.emoji} ${tr('가까이 가서 눌러요', 'Walk closer first')}`); return true; }
      this.open(b);
      return true;
    }
    return false;
  },
  async open(b, panel) {
    if (b.crew) return Crew.open(b);
    if (b.tank) return Aquarium.open();
    const npc0 = this.npcAt(b.id);
    if (b.id === 'pen' && Town.built('pen')) {
      Game.state = 'card';
      Input.reset();
      Sfx.door();
      await PenView.run();
      Game.state = 'play';
      return;
    }
    if (CRAFT_AT[b.id] && b.id !== 'forge' && !panel) { // 대장간 건물은 대장장이 부탁만
      Game.state = 'craft';
      Input.reset();
      Sfx.door();
      if (npc0) this.say(npc0);
      const q = npc0 && Quests.marker(npc0) === '❗' ? ' ❗' : npc0 && Quests.marker(npc0) === '✅' ? ' ✅' : '';
      const act = await Forge.show(b.id, { face: npc0 && NPC_ART.includes(npc0) ? npc0 : null, emoji: npc0 ? NPCS[npc0].emoji : b.def.emoji, title: `${b.def.emoji} ${tr(b.def.ko, b.def.en)}`, more: npc0 ? `📜 ${tr('부탁', 'Requests')}${q}` : '' });
      Game.state = 'play';
      if (act === 'more') this.open(b, true);
      return;
    }
    Game.state = 'card';
    Input.reset();
    Sfx.door();
    const ov = document.createElement('div');
    ov.className = 'overlay town-panel';
    document.body.appendChild(ov);
    this.panel = { ov, b };
    ov.addEventListener('pointerdown', e => {
      const t = e.target.closest('[data-act]');
      if (!t && e.target !== ov) return;
      e.preventDefault(); e.stopPropagation();
      if (!t) { this.close(); return; }
      if (t.disabled) return;
      this.act(b, t.dataset.act);
    });
    this.renderPanel();
    const npc = this.npcAt(b.id), d = b.def;
    if (panel) return;
    if (npc) this.say(npc);
    else if (Store.settings.lang === 'en') Speech.speak(`Let's rebuild the ${d.en}!`, 'en');
    else Speech.speak(`${josa(d.ko, '을', '를')} 다시 지어요!`, 'ko');
  },
  // 그 건물에 사는 사람
  npcAt(id) { const k = NPC_OF[id]; return k && this.built(id) ? k : null; },
  say(npc) {
    const n = NPCS[npc], q = Quests.active(npc), o = !q && Quests.offer(npc);
    const line = q && Quests.done(q) ? tr('고마워! 정말 잘했어!', 'Thank you! Great job!') : o ? tr(`부탁이 있어. ${Quests.text(o).ko}`, `Can you help? ${Quests.text(o).en}`) : tr(...n.hi);
    if (Store.settings.lang === 'en') Speech.speak(line.replace(/[^\w\s!?.,']/g, ''), 'en'); else Speech.speak(line.replace(/[^\p{L}\p{N}\s!?.,]/gu, ''), 'ko');
  },
  close() {
    if (!this.panel) return;
    this.panel.ov.remove();
    this.panel = null;
    Sfx.click();
    if (Game.state === 'card') Game.state = 'play';
  },
  async act(b, a) {
    const [k, x, y] = a.split(':');
    if (k === 'close') { this.close(); return; }
    if (k === 'give') await this.give(b.id, x, 999);
    else if (k === 'all') await this.giveAll(b.id);
    else if (k === 'qtake') Quests.take(x);
    else if (k === 'qdone') Quests.finish(x);
    else if (k === 'penin') Village.penIn(+x);
    else if (k === 'penout') Village.penOut(+x);
    else if (k === 'collect') Village.collect();
    if (this.panel) this.renderPanel();
  },
  renderPanel() {
    const { ov, b } = this.panel, d = b.def, built = this.built(b.id), npc = this.npcAt(b.id);
    let html = `<div class="tw-box"><button class="tw-x" data-act="close">✕</button>`;
    html += `<h2>${built ? '' : '<span>🏚️</span> '}${d.emoji} ${tr(d.ko, d.en)}</h2><p class="tw-desc">${tr(...d.desc)}</p>`;
    if (npc) html += Quests.panelHtml(npc);
    if (!built) {
      const pct = Math.round(this.ratio(b.id) * 100);
      html += `<div class="tw-total"><b style="width:${pct}%"></b><span>${pct}%</span></div>`;
      html += Object.entries(d.needs).map(([k, need]) => {
        const got = this.have(b.id, k), mine = Game.inventory[k] | 0, left = this.left(b.id, k), it = ITEMS[k];
        return `<div class="tw-row${left ? '' : ' done'}">${iconHtml(it)}<i>${itemNames(it).main}</i>` +
          `<div class="tw-bar"><b style="width:${Math.round(Math.min(1, got / need) * 100)}%"></b><span>${got}/${need}</span></div>` +
          (left ? `<button data-act="give:${k}"${mine ? '' : ' disabled'}>🎒${mine} ➜</button>` : '<em>✅</em>') + '</div>';
      }).join('');
      const can = Object.keys(d.needs).some(k => this.left(b.id, k) && (Game.inventory[k] | 0));
      html += `<button class="tw-all" data-act="all"${can ? '' : ' disabled'}>${tr('🎒 있는 것 모두 넣기', '🎒 Give everything')}</button>` +
        `<small>${Multi.online ? tr('👥 방 모두가 같이 지어요', '👥 Everyone in the room builds together') : tr('재료를 모아서 다시 와요', 'Gather materials and come back')}</small>`;
    } else html += Village.html(b.id);
    const top = ov.querySelector('.tw-box') ? ov.querySelector('.tw-box').scrollTop : 0;
    ov.innerHTML = html + '</div>';
    ov.querySelector('.tw-box').scrollTop = top;
  },

};

// ============================================================
// 🏘️ Village — 다시 지은 건물의 쓸모 (3-3): ⚒️ 강화, 🥕 밭, 🐾 우리
// ============================================================
const Village = {
  needHtml(needs) {
    return Object.entries(needs).map(([k, n]) => `<span class="${(Game.inventory[k] | 0) >= n ? 'ok' : 'no'}">${iconHtml(ITEMS[k])}${Game.inventory[k] | 0}/${n}</span>`).join('');
  },
  hasAll(needs) { return Object.entries(needs).every(([k, n]) => (Game.inventory[k] | 0) >= n); },
  pay(needs) { for (const [k, n] of Object.entries(needs)) Game.inventory[k] -= n; Game.renderInventory(); },
  min(ms) { return Math.max(0, Math.ceil(ms / 60000)); },

  html(id) {
    if (id === 'light') return `<div class="vg-sec"><div class="vg-now">🚪 ${tr('마을 북문이 열려 있어요. 남쪽 길로 가면 마을이에요', 'The north gate is open. Take the south path to the village')}</div></div>`;
    if (id === 'fishing') {
      return `<div class="vg-sec"><b>🎣 ${tr('낚시하는 법', 'How to fish')}</b><div class="vg-now">${tr('바다를 보고 ✋ → 기다리기 → ❗ 가 뜨면 바로 ✋', 'Face the sea and press ✋ → wait → press ✋ when ❗ appears')}</div>` +
        `<small>${tr('🐟 생선 · 🐚 조개 · 가끔 💎 보석. 조개 5개와 실 1개로 ⚒️ 대장간에서 조개 목걸이를 만들어요', '🐟 fish · 🐚 shell · sometimes 💎. Make a shell necklace at the ⚒️ forge with 5 shells and 1 string')}</small></div>`;
    }
    // ⚒️ 대장간 · 🍲 화덕 · 🧱 블럭공방: 만드는 것은 모두 Forge 창 (여기는 부탁만)
    if (id === 'farm') return `<div class="vg-sec"><b>🥕 ${tr('밭에서 기르기', 'Growing in the field')}</b><div class="vg-now">${tr('🥕 당근이나 🍎 사과를 들고 밭에서 ✋ → 앞에 심어요', 'Hold a 🥕 or 🍎 in the field and press ✋ to plant')}</div>` +
      `<small>${tr('🌱 싹이 트고 2~3분 자라면 거둘 수 있어요. 다 자란 것 옆 빈 땅에는 새싹이 또 나요', '🌱 It sprouts and is ready in 2-3 minutes. New sprouts come up beside grown ones')}</small></div>`;
    if (id === 'pen') {
      const mine = Monsters.list.filter(m => m.owner === Multi.sid && m.def);
      const ready = Game.pen.reduce((a, p) => a + this.penReady(p), 0);
      return `<div class="vg-sec"><b>🐾 ${tr('우리', 'Pen')} ${Game.pen.length}/${penCap()}</b><div class="vg-plots">${Game.pen.map((p, i) => {
        const def = MONSTERS[p.t], drop = Object.keys(def.drops)[0], g = penGrow(p);
        if (g < 1) {
          const size = Math.floor(penSize(p) * 100), days = Math.ceil((1 - g) * GROW_MS / GAME_DAY_MS);
          return `<div class="vg-plot"><span style="${animalCss(p.c)};font-size:${Math.round(28 * penSize(p))}px">${def.emoji}</span><small>🍼 ${size}% · ${tr(`${days}일 남음`, `${days} days`)}</small><div class="vg-grow"><b style="width:${size}%"></b></div></div>`;
        }
        return `<div class="vg-plot"><span style="${animalCss(p.c)}">${def.emoji}</span><small>${ITEMS[drop].emoji} ${this.penReady(p)}/${PEN_CAP}</small><button data-act="penout:${i}">${tr('데려가기', 'Take')}</button></div>`;
      }).join('') || `<small>${tr('비어 있어요', 'Empty')}</small>`}</div><small>${tr('💞 같은 동물 두 마리가 짝이 되면 아기를 차례로 둘 낳아요 (엄마·아빠 색을 섞어서). 아기 둘이 다 크면 온 가족이 우리 문을 열고 마을로 나들이 가요. 동물을 누르거나 마우스를 올리면 🍼 아기 · 💕 엄마·아빠가 보여요 (엄마·아빠가 아무도 없는 아기는 어른으로 자라서 새 짝을 만나요)', '💞 A pair of the same animal has two babies, one after another. When both grow up, the whole family goes out to play in the village. 🍼 baby · 💕 parent (a baby with no parent grows into an adult)')}</small>` +
        `<button class="tw-all" data-act="collect"${ready ? '' : ' disabled'}>🧺 ${tr('모아 둔 것 받기', 'Collect')} (${ready})</button></div>` +
        `<div class="vg-sec"><b>💕 ${tr('따라오는 동물 맡기기', 'Leave a following animal')}</b><div class="vg-plots">${mine.map(m =>
          `<div class="vg-plot"><span style="${animalCss(m.col)}">${m.def.emoji}</span><button data-act="penin:${m.id}"${Game.pen.length < penCap() ? '' : ' disabled'}>${tr('맡기기', 'Leave')}</button></div>`).join('') ||
          `<small>${tr('먹이를 던져서 동물을 길들여 와요', 'Throw food to tame an animal first')}</small>`}</div><small>${tr('10분마다 그 동물 재료 하나 (5개까지)', 'Each makes 1 material per 10 min (up to 5)')}</small></div>`;
    }
    return '';
  },

  // ⚒️ 강화 · 분해 (화면은 Forge)
  // 한꺼번에 분해할 것: 입지 않은 보통 장비 (강화한 것, 1번에 넣은 무기는 남긴다)
  salvEasy() { return Game.salvable().filter(g => g.r === 0 && !g.e); },
  enhance(u) {
    const g = Game.gear.find(x => x.u === u);
    if (!g || (g.e | 0) >= ENH_MAX) return;
    const e = g.e | 0, cost = enhCost(e);
    if (!this.hasAll(cost)) { Sfx.soft(); return; }
    this.pay(cost);
    Game.markStats();
    Quests.onAct('enhance');
    if (Math.random() < ENH_CHANCE[e]) {
      g.e = e + 1;
      Sfx.success(); burst(); Render.shake(0.2, 2);
      for (let i = 0; i < 8; i++) Floaters.add(Player.x + randFloat(-20, 20), Player.y - randFloat(10, 40), '✨', 16);
      toast(`⚒️ ${iconHtml(gearDef(`g:${u}`))} ${itemNames(gearDef(`g:${u}`)).main}! ${Game.statDiffText(Game.statFlash.before)}`);
      if (Store.settings.lang === 'en') Speech.speak(`Plus ${g.e}! Success!`, 'en'); else Speech.speak(`${g.e}강 성공!`, 'ko');
      Game.renderInventory();
    } else {
      Sfx.hurt();
      toast(tr('💨 아쉬워요! 다시 해 봐요 (장비는 그대로)', '💨 So close! Try again (gear is safe)'));
      if (Store.settings.lang === 'en') Speech.speak('Oh no! Try again!', 'en'); else Speech.speak('아쉬워요! 다시 해 봐요!', 'ko');
    }
    Game.writeSave();
  },
  // 🐾 우리
  penReady(p) { return penGrow(p) < 1 ? 0 : Math.min(PEN_CAP, Math.floor((Date.now() - p.at) / PEN_MS)); },
  // 🐾 공동 우리 (Firebase). 연결이 안 됐으면 null (그때는 맡기기 · 데려가기를 못 한다)
  penNet() { return Multi.online && Multi.net && Multi.net.penPut ? Multi.net : null; },
  // 우리가 바뀌었다 (누가 맡기거나 데려가거나, 서버가 아기 · 자람을 적었다). 처음 온 것이 아니면 아기 · 다 큼 알림
  onPen(val) {
    const list = Object.entries(val || {}).map(([id, v]) => penNorm(id, v)).filter(Boolean)
      .sort((a, b) => (a.in - b.in) || (a.id < b.id ? -1 : 1)).slice(0, PEN_MAX * 2);
    if (this.penSeen && !SERVER_CH && Town.built('pen')) {
      const old = new Map(Game.pen.map(p => [p.id, p]));
      for (const p of list) {
        const o = old.get(p.id);
        if (!o && p.b && Date.now() - p.b < 60000) {
          Sfx.success();
          toast(`🍼 ${MONSTERS[p.t].emoji} ${tr('아기가 태어났어요!', 'A baby was born!')}`);
          for (const x of Pen.animals) if ((p.p || []).some(id => x.k === `pen:${id}`)) Pen.emote(x, '💕', 2);
        } else if (o && p.b && !o.grown && p.grown) toast(`🎉 ${MONSTERS[p.t].emoji} ${tr('아기가 다 컸어요!', 'The baby grew up!')}`);
      }
    }
    Game.pen = list;
    this.penSeen = true;
    if (Town.panel) Town.renderPanel();
  },
  // 예전 (v173 까지) 내 가방 우리 → 공동 우리로 한 번 옮긴다. 자리가 모자라면 남는 동물은 나를 따라 나온다
  migratePen() {
    const net = this.penNet();
    if (!net || !this.penSeen || !Game.oldPen.length || Game.state !== 'play') return;
    const have = new Set(Game.pen.map(p => p.id)), out = [];
    let room = penCap() - Game.pen.length, moved = 0;
    const put = {};
    for (const p of Game.oldPen) {
      if (room <= 0) { out.push(p); continue; }
      const id = have.has(p.id) ? penId() : p.id;
      have.add(id); room--; moved++;
      put[id] = penStore(p);
    }
    Game.oldPen = [];
    if (moved) net.penSet(put).catch(err => console.warn('[Pen] 공동 우리로 옮기기 실패', err));
    for (const p of out) this.spawnTaken(p);
    console.log(`[Pen] 내 우리 → 공동 우리 ${moved}마리, 따라 나옴 ${out.length}마리`);
    if (moved) toast(`🐾 ${tr('내 우리 동물이 모두의 우리로 옮겨 갔어요', 'Your pen animals moved to the shared pen')}`);
    Game.writeSave();
  },
  // 데려간 동물이 내 옆에 나와서 나를 따라온다
  spawnTaken(p) {
    const at = { x: Math.floor(Player.x / T), y: Math.floor(Player.y / T) };
    if (Multi.isGuest) Multi.send('penOut', 'H', p.t, p.c | 0, at.x, at.y, p.sz || 1); else Monsters.spawnPet(p.t, p.c, at, p.sz);
  },
  // 🍼 아기 낳기 · 다 자람 · 👪 가족 나들이 (5초마다, 🖥️ 서버만: 공동 우리라 한 곳에서). 꺼 둔 동안의 시간도 친다
  // 짝 없는 같은 동물 어른 둘 (엄마·아빠 · 자식 사이 빼고) → 짝이 되어 PAIR_MS 뒤 첫째, KID_GAP_MS 뒤 둘째. 둘 다 다 크면 온 가족이 마을로
  breedTick() {
    const net = this.penNet();
    if (!SERVER_CH || !net || !Town.built('pen') || !Game.pen.length) return;
    const now = Date.now(), put = {}, byId = new Map(Game.pen.map(p => [p.id, p]));
    const whole = (id, v) => { for (const k of Object.keys(put)) if (k.startsWith(id + '/')) delete put[k]; put[id] = v; }; // 한 마리 통째로 (부분 칸과 겹치면 안 써진다)
    for (const p of Game.pen) if (p.b && !p.grown && penGrow(p) >= 1) { put[`${p.id}/grown`] = 1; put[`${p.id}/at`] = now; p.grown = 1; }
    // 🍼 엄마·아빠가 아무도 우리에 없는 아기: 어른 크기까지 자라서 (100%) 어른이 되고 새 짝을 만난다
    const groups = new Map(), gone = new Set(), fams = {};
    const parsOf = p => (p.p || []).map(id => byId.get(id)).filter(q => q && !q.b);
    for (const p of Game.pen) {
      if (!p.b || parsOf(p).length) continue;
      if (!p.o) { put[`${p.id}/o`] = 1; p.o = 1; }
      if (penGrow(p) >= 1) { whole(p.id, penStore({ ...p, b: 0, o: 0, p: [], m: '', k: 0, sz: 0 })); console.log(`[Pen] 🍼→ 어른 ${MONSTERS[p.t].ko} (엄마·아빠 없이 다 컸다)`); }
    }
    // 어른은 다 같은 크기 (예전에 85% 로 어른이 된 동물도)
    for (const p of Game.pen) if (!p.b && p.sz && p.sz < 1) { put[`${p.id}/sz`] = null; p.sz = 0; }
    // 👪 엄마·아빠 중 하나라도 있는 아기들: 가족 그대로 (아기는 85% 에서 멈춘다). 다 컸으면 온 가족 나들이
    for (const p of Game.pen) if (p.b && parsOf(p).length) { const k = [...p.p].sort().join('+'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
    // 🚪 온 가족이 우리 문을 열고 마을로 (아기는 85% 크기로 멈춘다)
    const release = (pars, kids, why) => {
      const fid = penId(), m = {};
      for (const p of pars) { m[p.id] = { t: p.t, c: p.c | 0, sz: 1, r: 'p' }; whole(p.id, null); gone.add(p.id); }
      for (const k of kids) { m[k.id] = { t: k.t, c: k.c | 0, sz: k.sz || KID_SIZE, r: 'k' }; whole(k.id, null); gone.add(k.id); }
      fams[fid] = { m };
      console.log(`[Pen] 🚪 가족 ${why} ${MONSTERS[pars[0].t].ko} (엄마·아빠 ${pars.length} + 아기 ${kids.length})`);
    };
    for (const [key, kids] of groups) {
      if (!kids.every(k => penGrow(k) >= 1)) continue;
      const pars = key.split('+').map(id => byId.get(id)).filter(p => p && !p.b);
      if (kids.length < FAMILY_KIDS && pars.length >= 2 && !pars.some(p => (p.k | 0) >= FAMILY_KIDS)) continue; // 아직 둘째가 남았다
      release(pars, kids, '나들이');
    }
    // 🏡 우리가 꽉 차서 아무도 아기를 못 낳는다: 한 가족이 마을로 나가 산다 (아기 둘 → 아기 하나 → 짝만 있는 부부 순서, 같으면 먼저 온 가족)
    if (Game.pen.length - gone.size >= penCap()) {
      const seen = new Set(), cand = [];
      for (const a of Game.pen) {
        if (a.b || gone.has(a.id) || seen.has(a.id)) continue;
        const mate = a.m && byId.get(a.m), pars = mate && !mate.b && !gone.has(mate.id) ? [a, mate] : [a];
        const ids = pars.map(x => x.id), kids = Game.pen.filter(q => q.b && !gone.has(q.id) && (q.p || []).some(id => ids.includes(id)));
        if (pars.length < 2 && !kids.length) continue; // 혼자인 어른은 가족이 아니다
        ids.forEach(id => seen.add(id));
        cand.push({ pars, kids, n: Math.min(kids.length, FAMILY_KIDS), at: Math.min(...pars.map(x => x.in || x.at)) });
      }
      cand.sort((x, y) => y.n - x.n || x.at - y.at);
      if (cand[0]) release(cand[0].pars, cand[0].kids, '이사 (우리가 꽉 찼다)');
    }
    const adults = Game.pen.filter(p => !gone.has(p.id) && !p.b);
    // 짝이 우리에 없다 (누가 데려갔다): 짝을 푼다 (다시 새 짝을 만날 수 있게)
    for (const a of adults) if (a.m && (!byId.has(a.m) || gone.has(a.m))) { put[`${a.id}/m`] = null; put[`${a.id}/k`] = null; a.m = ''; a.k = 0; }
    if (Game.pen.length - gone.size < penCap()) {
      let born = false;
      for (const a of adults) {
        const b = a.m && byId.get(a.m);
        if (!b || a.id > b.id || (a.k | 0) >= FAMILY_KIDS || now - Math.max(a.bt || 0, b.bt || 0) < KID_GAP_MS) continue;
        born = this.birth(a, b, put, now);
        break;
      }
      if (!born) outer: for (const a of adults) for (const b of adults) {
        if (a === b || a.m || b.m || kinOf(a.t) !== kinOf(b.t)) continue;
        if (penHasKid(a.id) || penHasKid(b.id)) continue; // 아기를 돌보는 엄마·아빠는 (짝이 없어도) 새 짝을 만나지 않는다
        if ((a.p || []).includes(b.id) || (b.p || []).includes(a.id)) continue; // 엄마·아빠와 자식은 짝이 되지 않는다
        if (now - (a.in || a.at) < PAIR_MS || now - (b.in || b.at) < PAIR_MS) continue;
        const had = Game.pen.filter(p => p.b && p.p.includes(a.id) && p.p.includes(b.id)).length; // 예전 (v173 까지) 우리에서 낳은 아기
        a.m = b.id; b.m = a.id; a.k = b.k = had;
        put[`${a.id}/m`] = b.id; put[`${b.id}/m`] = a.id;
        if (had < FAMILY_KIDS) this.birth(a, b, put, now); else { put[`${a.id}/k`] = had; put[`${b.id}/k`] = had; }
        break outer;
      }
    }
    if (Object.keys(fams).length) net.famSet(fams).catch(err => console.warn('[Pen] 가족 쓰기 실패', err));
    if (Object.keys(put).length) net.penSet(put).catch(err => console.warn('[Pen] 아기 · 자람 쓰기 실패', err));
  },
  birth(a, b, put, now) {
    const baby = { id: penId(), t: Math.random() < 0.5 ? a.t : b.t, at: now, in: now, c: mixAnimalCol(a.c | 0, b.c | 0), b: now, grown: 0, p: [a.id, b.id], bt: 0 };
    const k = (a.k | 0) + 1;
    put[baby.id] = penStore(baby);
    for (const x of [a, b]) { put[`${x.id}/bt`] = now; put[`${x.id}/k`] = k; x.bt = now; x.k = k; }
    console.log(`[Pen] 아기 ${MONSTERS[baby.t].ko} (${k}째)`);
    return true;
  },
  // 🔨 우리 넓히기: 가진 나무 · 돌 (· 보석) 을 다음 단계 몫만큼 넣는다. 넣었으면 true
  async penUpgrade() {
    const L = penLevel(), net = this.penNet();
    if (L >= PEN_UP.length || this.upBusy) return false;
    if (!net || !net.addTown) { Sfx.soft(); toast(`📴 ${tr('서버에 연결되면 넓힐 수 있어요', 'Connect to the server to expand')}`); return false; }
    this.upBusy = true;
    const need = penUpCum(L + 1);
    let gave = 0;
    try {
      for (const [k, v] of Object.entries(need)) {
        const have = ((Town.prog.penup || {})[k]) | 0, n = Math.min(Game.inventory[k] | 0, v - have);
        if (n <= 0) continue;
        const r = await net.addTown('penup', k, n, v).catch(() => ({ add: 0, total: have }));
        if (!(r.add > 0)) continue;
        Game.inventory[k] -= r.add; gave += r.add;
        Town.prog.penup = { ...(Town.prog.penup || {}), [k]: Math.max(((Town.prog.penup || {})[k]) | 0, r.total) };
        Floaters.add(Player.x, Player.y - 40, `${ITEMS[k].emoji} -${r.add}`, 14, { num: true, color: '#ffcc80', life: 0.9, vx: 0 });
      }
    } finally { this.upBusy = false; }
    if (!gave) { Sfx.soft(); return false; }
    Game.renderInventory(); Game.gainXp(gave * 2); Sfx.pickup(); Game.writeSave();
    if (penLevel() > L) this.penGrew();
    return true;
  },
  penGrew() {
    Sfx.success(); burst();
    toast(`🐾 ${tr(`우리가 넓어졌어요! ${penCap()}마리까지`, `The pen got bigger! Up to ${penCap()}`)}`);
    if (Store.settings.lang === 'en') Speech.speak('The pen got bigger!', 'en'); else Speech.speak('우리가 넓어졌어요!', 'ko');
  },
  // 🐾 우리 넓히기: 동물이 많으면 (또는 종류가 많으면) 다음 크기로. 칸 바꾸기로 해서 방의 모든 기기가 같다. 막힌 칸이나 사람이 서 있으면 다음에
  growPen() {
    if (SERVER_CH || !Town.built('pen')) return;
    const b = (World.town || []).find(t => t.id === 'pen');
    if (!b) return;
    const n = Pen.animals.length, G = new Set(Pen.animals.map(a => kinOf(a.type))).size;
    let need = n <= 3 ? 0 : n <= 6 ? 1 : n <= 9 ? 2 : n <= 14 ? 3 : 4;
    if (n >= 4) need = Math.max(need, G >= 6 ? 3 : G >= 4 ? 2 : 1);
    if (n) need = Math.max(need, [0, 2, 3, 4][penLevel()]); // 🔨 모두 같이 넓힌 만큼은 마을 우리도 크게
    const cur = penRect(b);
    const people = [Player, ...Multi.activePeers()];
    const free = t => t === TILE.GRASS || t === TILE.FLOWER;
    // 큰 것부터 안 되면 한 단계씩 작게 (지금보다 커질 때만)
    for (let lv = need; lv >= 0; lv--) {
      const [tw, th] = PEN_DIMS[lv], W = Math.max(tw, cur.w), H = Math.max(th, cur.h);
      if (W <= cur.w && H <= cur.h) return;
      let best = null;
      for (let x = cur.x + cur.w - W; x <= cur.x; x++) for (let y = cur.y + cur.h - H; y <= cur.y; y++) {
        let ok = true, shut = 0;
        for (let yy = y - 1; yy <= y + H && ok; yy++) for (let xx = x - 1; xx <= x + W && ok; xx++) {
          const t = World.tile(xx, yy), inside = xx >= x && xx < x + W && yy >= y && yy < y + H;
          if (t === TILE.STATION) { if (!inside && !(xx >= cur.x && xx < cur.x + cur.w && yy >= cur.y && yy < cur.y + cur.h)) ok = false; continue; }
          if (inside) { if (!free(t)) ok = false; } // 우리가 될 칸: 풀밭 · 꽃만 (아이가 놓은 울타리 · 횃불 · 블록은 그대로 둔다)
          else if (!(free(t) || t === TILE.PATH || t === TILE.CLOVER)) shut++; // 둘레: 막힌 칸이 적은 자리일수록 (지나다닐 길이 남게)
        }
        if (!ok) continue;
        const d = Math.abs(x + W / 2 - (cur.x + cur.w / 2)) + Math.abs(y + H / 2 - (cur.y + cur.h / 2)) + shut * 0.5;
        if (!best || d < best.d) best = { x, y, d };
      }
      if (!best) continue;
      const cells = [];
      for (let y = best.y; y < best.y + H; y++) for (let x = best.x; x < best.x + W; x++) {
        const t = World.tile(x, y);
        if (t === TILE.STATION) continue;
        const busy = q => Math.abs(q.x - (x + 0.5) * T) < T * 0.9 && Math.abs(q.y - (y + 0.5) * T) < T * 0.9;
        if (people.some(busy) || Monsters.list.some(busy)) return; // 누가 서 있으면 다음에
        cells.push([x, y, t]);
      }
      for (const [x, y, t] of cells) Multi.editTile(y * World.w + x, t, TILE.STATION);
      penRectCache = null;
      toast(tr('🐾 동물 우리가 넓어졌어요!', '🐾 The pen got bigger!'));
      return;
    }
  },
  // 💕 따라오는 내 동물을 공동 우리에 맡긴다
  penIn(id) {
    const m = Monsters.list.find(x => x.id === id && x.owner === Multi.sid), net = this.penNet();
    if (!m || Game.pen.length >= penCap()) return;
    if (!net) { Sfx.soft(); toast(`📴 ${tr('서버에 연결되면 맡길 수 있어요', 'Connect to the server to leave animals')}`); return; }
    const p = { id: penId(), t: m.type, at: Date.now(), in: Date.now(), c: m.col | 0, p: [], bt: 0, ...(m.sz < 1 ? { sz: m.sz } : {}) };
    net.penPut(p.id, penStore(p)).catch(err => console.warn('[Pen] 맡기기 실패', err));
    if (!Game.pen.some(x => x.id === p.id)) Game.pen.push(p); // 답이 오기 전에도 바로 보이게
    if (Multi.isGuest) Multi.send('penIn', 'H', m.id);
    Monsters.list.splice(Monsters.list.indexOf(m), 1);
    Quests.onAct('pen');
    Sfx.pickup();
    toast(`🐾 ${m.def.emoji} ${itemNames(m.def).main}`);
    Game.writeSave();
  },
  // 공동 우리에서 아무 동물이나 데려간다 (맡긴 사람이 아니어도). 데려간 사람을 따라오고, 모인 재료도 같이 받는다
  async penOut(i) {
    const p = Game.pen[i], net = this.penNet();
    if (!p || penGrow(p) < 1) return; // 🍼 아기는 우리에서 자란다
    if (!net) { Sfx.soft(); toast(`📴 ${tr('서버에 연결되면 데려갈 수 있어요', 'Connect to the server to take animals')}`); return; }
    Game.pen.splice(i, 1); // 답이 오기 전에도 바로 빠지게
    const got = penNorm(p.id, await net.penTake(p.id).catch(() => null));
    if (!got) { Sfx.soft(); toast(tr('다른 친구가 먼저 데려갔어요', 'Someone else took it first')); return; }
    const n = this.penReady(got);
    if (n) { const k = Object.keys(MONSTERS[got.t].drops)[0]; Game.inventory[k] = (Game.inventory[k] | 0) + n; Game.renderInventory(); }
    this.spawnTaken(got);
    Sfx.pickup();
    Game.writeSave();
  },
  // 한 마리 재료 받기 (두 사람이 같이 눌러도 한 번만). 받은 수
  async takeDrops(p) {
    const net = this.penNet();
    if (!net) return 0;
    let n = 0;
    const res = await net.penTx(p.id, cur => {
      n = 0;
      const q = cur && penNorm(p.id, cur);
      if (!q) return cur;
      n = this.penReady(q);
      if (!n) return;
      return { ...cur, at: n >= PEN_CAP ? Date.now() : q.at + n * PEN_MS };
    }).catch(() => null);
    return res && res.committed ? n : 0;
  },
  async collect(quiet) {
    const got = {};
    await Promise.all(Game.pen.filter(p => this.penReady(p)).map(async p => {
      const n = await this.takeDrops(p), k = Object.keys(MONSTERS[p.t].drops)[0];
      if (n) got[k] = (got[k] || 0) + n;
    }));
    const keys = Object.keys(got);
    if (!keys.length) return;
    for (const k of keys) Game.inventory[k] = (Game.inventory[k] | 0) + got[k];
    Game.renderInventory();
    if (!quiet) { Sfx.gain(); toast(keys.map(k => `${iconHtml(ITEMS[k])}+${got[k]}`).join(' ')); }
    Game.writeSave();
  },
  async collectOne(i) {
    const p = Game.pen[i];
    if (!p || !this.penReady(p)) return;
    const n = await this.takeDrops(p);
    if (!n) return;
    const k = Object.keys(MONSTERS[p.t].drops)[0];
    Game.inventory[k] = (Game.inventory[k] | 0) + n;
    Game.renderInventory();
    Sfx.gain();
    Game.writeSave();
  },
  // 머리 위 표시: 우리에 모인 것
  badge(id) {
    if (id === 'pen' && Game.pen.some(p => this.penReady(p) > 0)) return '🧺';
    return '';
  },
};

// ============================================================
// 🌙 Raid — 밤 습격 (4-1). v193 부터 꺼 두었다 (RAIDS_ON). 방장/혼자 기기가 돌리고 손님에게는 상태만 보낸다.
// 마을 건물을 하나라도 다시 지었으면, 밤마다 몹 무리가 3번 (웨이브) 마을로 온다. 🏠 마을 체력이 0 이 되면 실패 (잃는 것은 없다).
// 다 막으면 마을에 있던 사람 모두 경험치 + 장비. 새벽이 오면 남은 몹은 도망간다
// ============================================================
const RAID_WAVES = 3;
const RAID_POOL = [['wolf', 'fox', 'spider', 'bat', 'ant'], ['wolf', 'fox', 'scorpion', 'spider', 'bear'], ['bear', 'tiger', 'wolf', 'scorpion']];
const WALL_HP = { [TILE.BRICK]: 6, [TILE.GATE]: 4, [TILE.THORN]: 3, [TILE.TOWER]: 8, [TILE.TORCH]: 2 };
const THORN_BACK = 1; // 🌵 가시 울타리를 한 대 칠 때마다 몹이 받는 피해 (레벨 1 기준. 울타리 하나 = 3대 + 닿아서 따끔)
const RAID_ST = ['none', 'warn', 'wave', 'break', 'win', 'lose', 'dawn'];
// ============================================================
// 👪 Family — 우리에서 아기 둘이 다 크면 온 가족이 마을로 나들이 (v174). 🖥️ 서버가 움직이고 기기는 그리기만
// rooms/{채널}/fam/{가족 id} = { m: { 동물 id: { t, c, sz, r: 'p' 엄마·아빠 | 'k' 아기 } } }
// 엄마·아빠는 같이 마을을 거닐고, 아기는 엄마·아빠를 따라다니다 다른 집 아기를 만나면 같이 논다.
// 🌙 습격 몹에게 물리면 쓰러진다 (우리 동물과 달리). 혼자 남은 동물은 마을 구석 연못가에서 울고, 좋아하는 먹이로 꼬시면 따라온다
// 걸음은 다른 동물과 같다: 위치는 Monsters.update 가 canStand 로, 먼 길은 Monsters.petWalk (CLAUDE.md 규칙 1)
// ============================================================
const Family = {
  data: {}, seen: false,
  net() { return Village.penNet(); },
  onFam(v) {
    const data = v && typeof v === 'object' ? v : {};
    if (this.seen && !SERVER_CH) for (const [fid, f] of Object.entries(data)) {
      if (this.data[fid] || !f || !f.m) continue;
      const one = Object.values(f.m)[0], def = one && MONSTERS[one.t];
      if (!def) continue;
      Sfx.success();
      toast(`🚪 ${def.emoji} ${tr('가족이 우리 문을 열고 마을로 나들이 가요!', 'A family opened the pen gate and went out to the village!')}`);
    }
    this.data = data;
    this.seen = true;
    if (SERVER_CH) this.syncMobs();
  },
  // 🖥️ 서버: 가족 동물이 마을에 다 있게 (켜질 때 / 바뀌었을 때). 가족에서 빠진 동물은 마을에서도 뺀다
  syncMobs() {
    if (!SERVER_CH || !World.tiles || !World.tiles.length || !World.door) return;
    const want = new Map();
    for (const [fid, f] of Object.entries(this.data)) {
      const ms = Object.entries((f && f.m) || {}).filter(([, a]) => a && MONSTERS[a.t]);
      for (const [pid, a] of ms) want.set(pid, { fid, pid, ...a, n: ms.length });
    }
    for (const m of [...Monsters.list]) if (m.fam && !want.has(m.pid)) Monsters.list.splice(Monsters.list.indexOf(m), 1);
    for (const w of want.values()) {
      const m = Monsters.list.find(x => x.fam && x.pid === w.pid) || this.spawn(w, w.n === 1 ? this.pond() : this.gate());
      if (w.n === 1 && !m.lonely) { m.lonely = true; m.route = null; }
    }
  },
  spawn(w, at) {
    const def = MONSTERS[w.t], sz = clamp(+w.sz || 1, BABY_SIZE, 1), hp = Math.max(0.5, Math.round(def.hp * sz * 10) / 10);
    return Monsters.spawn(w.t, at, { fam: w.fid, pid: w.pid, kid: w.r === 'k', col: w.c | 0, home: REGION.VILLAGE, hp, maxHp: hp, ...szExtra(w.t, sz) });
  },
  // 🚪 우리 문 바로 밖 (설 수 있는 칸)
  gate() {
    const b = Pen.building(), r = Monsters.bodyRadius({ def: {} });
    if (b) {
      const R = penRect(b), c = [];
      for (let x = R.x; x < R.x + R.w; x++) c.push([x, R.y + R.h], [x, R.y - 1]);
      for (let y = R.y; y < R.y + R.h; y++) c.push([R.x - 1, y], [R.x + R.w, y]);
      const ok = c.find(([x, y]) => World.stageAt(x, y) === MAP.VILLAGE && World.canStand(x * T + T / 2, y * T + T / 2, r));
      if (ok) return { x: ok[0], y: ok[1] };
    }
    return { x: World.door.x, y: World.door.y + 2 };
  },
  // 😢 마을 구석 연못가: 마을 물 칸 옆 설 수 있는 칸 중 집에서 가장 먼 곳 (물이 없으면 마을에서 가장 먼 칸)
  pond() {
    if (this.pondAt) return this.pondAt;
    let best = null, bd = -1, far = null, fd = -1;
    const r = Monsters.bodyRadius({ def: {} });
    for (let i = 0; i < World.tiles.length; i++) {
      const x = i % World.w, y = Math.floor(i / World.w);
      if (World.stageAt(x, y) !== MAP.VILLAGE) continue;
      if (World.tiles[i] !== TILE.WATER) {
        const d = Math.hypot(x - World.door.x, y - World.door.y);
        if (d > fd && World.region(x, y) === REGION.VILLAGE && World.canStand(x * T + T / 2, y * T + T / 2, r)) { fd = d; far = { x, y }; }
        continue;
      }
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const sx = x + dx, sy = y + dy;
        if (World.stageAt(sx, sy) !== MAP.VILLAGE || !World.canStand(sx * T + T / 2, sy * T + T / 2, r)) continue;
        const d = Math.hypot(sx - World.door.x, sy - World.door.y);
        if (d > bd) { bd = d; best = { x: sx, y: sy, wx: x, wy: y }; }
      }
    }
    this.pondAt = best || far || { x: World.door.x, y: World.door.y + 2 };
    console.log('[Family] 연못가', JSON.stringify(this.pondAt));
    return this.pondAt;
  },
  // 움직임 + 다른 동물과 겹치지 않게 서로 비켜 선다 (따라온 동물처럼)
  move(m, dt) {
    m.eat = false;
    const v = this.walk(m, dt);
    if (!m.eat) m.eatAt = 0;
    if (m.lonely || m.eat) return v; // 먹는 동안은 밀리지 않는다
    for (const p of Monsters.list) {
      if (p === m || p.def.swim) continue;
      const ox = m.x - p.x, oy = m.y - p.y, od = Math.hypot(ox, oy), min = 0.7 * T;
      if (od > 0.01 && od < min) { v.x += ox / od * (min - od) * 3; v.y += oy / od * (min - od) * 3; }
    }
    return v;
  },
  walk(m, dt) {
    const sp = m.def.speed * T;
    // 😢 혼자 남았다: 연못가로 가서 운다 (좋아하는 먹이로 꼬시면 따라온다)
    if (m.lonely) {
      const g = this.pond();
      if (Math.hypot(g.x * T + T / 2 - m.x, g.y * T + T / 2 - m.y) > T * 0.6) { const v = Monsters.petWalk(m, dt, g); return { x: v.x * 0.5, y: v.y * 0.5 }; }
      m.route = null;
      if (g.wx != null) m.faceRight = g.wx > g.x;
      m.cryT = (m.cryT || 0) - dt;
      if (m.cryT <= 0) { m.cryT = randFloat(2.5, 4.5); Monsters.emote(m, Math.random() < 0.65 ? '😢' : '💧', 2.2); }
      return { x: 0, y: 0 };
    }
    const fam = Monsters.list.filter(o => o.fam === m.fam && o !== m);
    // 😠 아기가 물렸다: 엄마 · 아빠가 달려와 지킨다 (초식동물이라 거의 안 아프다)
    if (m.defT > 0) {
      m.defT -= dt;
      const f = m.foe;
      if (f && Monsters.list.includes(f)) {
        const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy) || 1;
        if (d < Monsters.radius(m) + Monsters.radius(f) + 6) {
          m.pokeT = (m.pokeT || 0) - dt;
          if (m.pokeT <= 0) { m.pokeT = 1; m.hopT = 0.3; Monsters.hit(f, 0.15, m.x, m.y, { name: m.def.emoji }); }
          return { x: 0, y: 0 };
        }
        return { x: dx / d * sp * 1.1, y: dy / d * sp * 1.1 };
      }
      m.defT = 0;
    }
    // 🌙 습격 몹이 가까우면 도망
    const foe = Monsters.nearest(m, Monsters.list.filter(o => o.raid));
    if (foe && foe.d < CONFIG.FLEE_RANGE * T && foe.d > 1) { m.route = null; return { x: -foe.dx / foe.d * sp, y: -foe.dy / foe.d * sp }; }
    const bite = this.munch(m, dt);
    if (bite) return bite;
    if (m.kid) {
      // 🍼 다른 집 아기를 만나면 잠깐 술래잡기
      m.playCd = Math.max(0, (m.playCd || 0) - dt);
      if (m.pal && (m.palT -= dt) > 0 && Monsters.list.includes(m.pal)) {
        const p = m.pal, dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
        if (Math.random() < dt * 0.8) { m.hopT = 0.4; Monsters.emote(m, ['😆', '🎵', '✨'][Math.floor(Math.random() * 3)], 1); }
        if (m.tag && d < T * 0.7) { m.tag = false; p.tag = true; Monsters.emote(m, '😝', 1); } // 잡았다! 이번엔 네가 술래
        m.route = null;
        if (!m.tag && d > T * 2.5) return { x: dx / d * sp * 0.4, y: dy / d * sp * 0.4 }; // 너무 멀리 도망가지 않게
        const k = m.tag ? 0.9 : -0.8;
        return { x: k * dx / d * sp, y: k * dy / d * sp };
      }
      m.pal = null;
      if (!m.playCd) {
        const o = Monsters.list.find(x => x.fam && x.kid && x.fam !== m.fam && !x.lonely && !x.pal && Math.hypot(x.x - m.x, x.y - m.y) < 3 * T);
        if (o) {
          m.pal = o; o.pal = m; m.palT = o.palT = randFloat(5, 8); m.tag = true; o.tag = false; m.playCd = o.playCd = 25;
          Monsters.emote(m, '😆', 1.2); Monsters.emote(o, '😝', 1.2);
        }
      }
      // 엄마 · 아빠를 따라다닌다 (없으면 먼저 난 형제를)
      const lead = fam.find(o => !o.kid) || fam.find(o => o.kid && o.pid < m.pid);
      if (lead) return this.follow(m, dt, lead, 1.1, 1.8);
    } else {
      // 엄마 · 아빠: 한 마리가 앞장서 마을을 거닐고, 다른 한 마리는 곁에서. 가끔 💕
      const mate = fam.find(o => !o.kid);
      if (mate && mate.pid < m.pid) {
        if (Math.random() < dt * 0.12) { Monsters.emote(m, '💕', 1.4); m.hopT = 0.4; }
        return this.follow(m, dt, mate, 0.9, 1.6);
      }
      // 앞장: 아기가 뒤처지면 기다린다
      if (fam.some(o => o.kid && Math.hypot(o.x - m.x, o.y - m.y) > 4 * T)) { m.route = null; return { x: 0, y: 0 }; }
      if (Math.random() < dt * 0.06) Monsters.emote(m, ['🎵', '🌼', '😊'][Math.floor(Math.random() * 3)], 1.2);
      // 🗺️ 마을 여기저기로 나들이: 가고 싶은 곳을 골라 길을 찾아 걷고, 도착하면 잠깐 놀다가 또 다른 곳으로
      if ((m.stayT = (m.stayT || 0) - dt) > 0) { m.route = null; return Monsters.wander(m, dt, 0.25); }
      if (!m.trip || (m.tripT = (m.tripT || 0) - dt) <= 0) { m.trip = this.spot(m); m.tripT = 60; m.route = null; }
      if (m.trip) {
        if (Math.hypot((m.trip.x + 0.5) * T - m.x, (m.trip.y + 0.5) * T - m.y) < T * 1.2) { m.stayT = m.trip.farm ? randFloat(25, 40) : randFloat(5, 12); m.trip = null; m.route = null; return { x: 0, y: 0 }; }
        const v = Monsters.petWalk(m, dt, m.trip);
        return { x: v.x * 0.45, y: v.y * 0.45 }; // 천천히 (아기가 따라오게)
      }
    }
    m.route = null;
    return Monsters.wander(m, dt, 0.35);
  },
  // 🥕 밭이 가까우면 저절로 난 작물을 하나 골라 걸어가서 오물오물 먹는다. 많을수록 자주 먹고, CROP_KEEP 포기는 남긴다
  munch(m, dt) {
    const now = performance.now();
    if (m.crop) {
      const g = m.crop, tt = World.tile(g.x, g.y), dx = (g.x + 0.5) * T - m.x, dy = (g.y + 0.6) * T - m.y;
      if (!RIPE.has(tt) || (m.cropT -= dt) <= 0) { m.crop = null; m.chew = 0; m.route = null; m.fullT = now + 4000; return null; } // 누가 거뒀거나 못 가는 곳: 그만
      if (!m.chew) {
        // 작물 바로 옆 (머리가 닿는 자리)에 걸어가 선다
        const off = m.def.size * 0.5 + CHEW.gap, cx = (g.x + 0.5) * T, y = (g.y + 0.94) * T - m.def.size * 0.35;
        if (!m.cropS) { m.cropS = m.x < cx ? -1 : 1; if (!Monsters.canStand(m, cx + m.cropS * off, y)) m.cropS *= -1; }
        const ex = cx + m.cropS * off - m.x, ey = y - m.y, d = Math.hypot(ex, ey);
        if (Math.hypot(dx, dy) > T * 1.6) { const v = Monsters.petWalk(m, dt, g); return { x: v.x * 0.45, y: v.y * 0.45 }; }
        if (d > 2.5) { const v = Math.min(m.def.speed * T * 0.45, d / Math.max(dt, 0.016)); return { x: ex / d * v, y: ey / d * v }; }
        m.chew = CHEW.sec; m.route = null;
      }
      m.eat = true; m.eatAt = m.eatAt || now; m.faceRight = dx > 0;
      if ((m.chew -= dt) <= 0) {
        const n = Farm.ripe().length;
        m.crop = null; m.chew = 0;
        m.fullT = now + (n > 60 ? 7 : n > 40 ? 14 : 40) * 1000;
        if (n > CROP_KEEP) { Farm.rest.set(g.i, Date.now() + CROP_REST * 1000); Multi.editTile(g.i, tt, TILE.GRASS); Monsters.emote(m, '😋', 1.4); }
      }
      return { x: 0, y: 0 };
    }
    if (now < (m.fullT || 0) || (m.lookT = (m.lookT || 0) - dt) > 0) return null;
    m.lookT = 1;
    const R = Farm.ripe();
    if (R.length <= CROP_KEEP) return null;
    const d = g => Math.hypot((g.x + 0.5) * T - m.x, (g.y + 0.6) * T - m.y);
    const g = R.filter(g => d(g) < 7 * T && !Monsters.list.some(o => o !== m && o.crop && o.crop.i === g.i)).sort((a, b) => d(a) - d(b))[0];
    if (!g) return null;
    m.crop = g; m.cropT = 20; m.cropS = 0; m.chew = 0; m.route = null; m.pal = null;
    return { x: 0, y: 0 };
  },
  // 🗺️ 마을에서 갈 곳 하나 (설 수 있는 마을 칸, 지금 자리에서 8칸 넘게 떨어진 곳)
  spot(m) {
    if (!this.spots) {
      const r = Monsters.bodyRadius({ def: {} });
      this.spots = [];
      for (let i = 0; i < World.tiles.length; i += 2) {
        const x = i % World.w, y = Math.floor(i / World.w);
        if (World.stageAt(x, y) === MAP.VILLAGE && World.region(x, y) === REGION.VILLAGE && World.canStand(x * T + T / 2, y * T + T / 2, r)) this.spots.push({ x, y });
      }
    }
    // 🥕 밭이 무성하면 밭으로 자주 간다
    const R = Farm.ripe();
    if (R.length > CROP_KEEP && Math.random() < (R.length > 40 ? 0.75 : 0.4)) { const g = R[Math.floor(Math.random() * R.length)]; return { x: g.x, y: g.y, farm: true }; }
    const mx = m.x / T, my = m.y / T;
    for (let n = 0; n < 20 && this.spots.length; n++) {
      const c = this.spots[Math.floor(Math.random() * this.spots.length)];
      if (Math.hypot(c.x - mx, c.y - my) > 8 && World.canStand(c.x * T + T / 2, c.y * T + T / 2, Monsters.bodyRadius(m))) return c;
    }
    return null;
  },
  // o 를 따라간다: near 칸 안이면 서성이고, 멀면 다가가고, 아주 멀면 길을 찾아 서둘러
  follow(m, dt, o, near, far) {
    const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy) || 1, sp = m.def.speed * T;
    if (d > far * T * 3) return Monsters.petWalk(m, dt, { x: Math.floor(o.x / T), y: Math.floor(o.y / T) });
    m.route = null;
    if (d > far * T) return { x: dx / d * sp * 0.8, y: dy / d * sp * 0.8 };
    if (d < near * T) { if (Math.random() < dt * 0.2) m.hopT = 0.4; return Monsters.wander(m, dt, 0.15); }
    return { x: dx / d * sp * 0.4, y: dy / d * sp * 0.4 };
  },
  // 🖥️ 서버: 가족 동물이 쓰러졌다 (🌙 습격). 하나만 남으면 그 동물은 연못가로 가서 운다
  onDead(m) {
    const f = this.data[m.fam], net = this.net();
    if (!f || !f.m) return;
    const left = Object.keys(f.m).filter(id => id !== m.pid);
    if (left.length === 1) { const o = Monsters.list.find(x => x.fam === m.fam && x.pid === left[0]); if (o) { o.lonely = true; o.route = null; o.defT = 0; } }
    if (net) net.famSet(left.length ? { [`${m.fam}/m/${m.pid}`]: null } : { [m.fam]: null }).catch(err => console.warn('[Family] 쓰기 실패', err));
    console.log(`[Family] ${m.def.ko} 쓰러짐 (남은 가족 ${left.length})`);
  },
  // 혼자 남은 동물이 좋아하는 먹이를 받았다: 가족에서 빠져서 그 사람을 따라간다 (우리에 넣으면 다시 가족을 만들 수 있다)
  adopt(m) {
    const net = this.net(), fid = m.fam;
    m.fam = null; m.lonely = false; m.kid = false; m.route = null; m.pal = null; // 먼저 가족에서 뺀다 (지우자마자 오는 소식에 마을에서 지워지지 않게)
    delete this.data[fid];
    if (net && fid) net.famSet({ [fid]: null }).catch(err => console.warn('[Family] 쓰기 실패', err));
    Monsters.emote(m, '😊', 1.6);
  },
};

const Raid = {
  st: 'none', wave: 0, hp: 0, maxHp: 0, t: 0, alive: 0, killed: 0, lastNight: -1, wall: {},
  nightId() { return Math.floor(Date.now() / DayNight.CYCLE); },
  isNight() { const d = DayNight.state(); return d.moon && d.dark > 0.85; },
  people() { return [...(Game.state === 'play' && !SERVER_CH ? [Player] : []), ...Multi.activePeers()]; },
  inVillage(p) { return World.stageAtPx(p.x, p.y) === 0 && Math.hypot(p.x - World.door.x * T, p.y - World.door.y * T) < 16 * T; },
  avgLv() {
    const lv = [...(Game.state === 'play' && !SERVER_CH ? [Game.level] : []), ...Multi.activePeers().map(p => p.lv || 1)];
    return lv.length ? lv.reduce((a, b) => a + b, 0) / lv.length : 1;
  },
  bossDef(def) { return { ...def, ko: `대장 ${def.ko}`, en: `big ${def.en}`, size: Math.round(def.size * 1.45) }; },
  // 마을 (집 문 + 다시 지은 건물): 몹이 노리는 곳
  goals() {
    const list = [{ x: World.door.x * T + T / 2, y: World.door.y * T + T / 2, r: 1.6 * T }];
    for (const b of World.town || []) if (!b.isle && Town.built(b.id)) { const h = townSize(b) / 2; list.push({ x: (b.x + h) * T, y: (b.y + h) * T, r: (h + 0.75) * T, b }); }
    return list;
  },
  setSt(st) { const prev = this.st; this.st = st; if (prev !== st) this.changed(prev, st); },

  // ---- 방장/혼자 ----
  update(dt) {
    if (Multi.isGuest || !RAIDS_ON) return;
    const people = this.people();
    this.t -= dt;
    if (this.st === 'none') {
      if (this.isNight() && this.lastNight !== this.nightId() && Town.count() >= 1 && people.some(p => this.inVillage(p))) {
        this.lastNight = this.nightId();
        this.wave = 0; this.killed = 0; this.wall = {};
        this.maxHp = this.hp = 100 + 25 * Town.count();
        this.t = 12;
        this.setSt('warn');
      }
      return;
    }
    const raiders = Monsters.list.filter(m => m.raid);
    this.alive = raiders.length;
    if (['warn', 'wave', 'break'].includes(this.st)) {
      if (!this.isNight() && !DayNight.state().moon) { this.clear(); this.setSt('dawn'); this.t = 6; return; }
      if (this.hp <= 0) { this.clear(); this.setSt('lose'); this.t = 7; return; }
    }
    if (this.st === 'warn' && this.t <= 0) this.nextWave();
    else if (this.st === 'wave' && !this.alive) {
      if (this.wave >= RAID_WAVES) { this.setSt('win'); this.t = 7; } else { this.setSt('break'); this.t = 8; }
    } else if (this.st === 'break' && this.t <= 0) this.nextWave();
    else if (['win', 'lose', 'dawn'].includes(this.st) && this.t <= 0) this.setSt('none');
  },
  nextWave() {
    this.wave++;
    const lv = this.avgLv(), n = Math.min(14, 3 + this.wave * 2 + Math.max(0, this.people().length - 1) * 2);
    const pool = RAID_POOL[Math.min(RAID_POOL.length - 1, this.wave - 1)];
    for (let i = 0; i < n; i++) {
      const spot = this.spot();
      if (!spot) continue;
      const type = pool[Math.floor(Math.random() * pool.length)], hp = Math.max(1, Math.round(MONSTERS[type].hp * (1 + 0.1 * lv) * 10) / 10);
      Monsters.spawn(type, spot, { raid: 1, home: -1, hp, maxHp: hp });
    }
    if (this.wave === RAID_WAVES) {
      // 마지막: 대장 (크고 튼튼하다)
      const spot = this.spot(), type = lv >= 8 ? 'tiger' : 'bear';
      if (spot) { const hp = Math.round(MONSTERS[type].hp * (1 + 0.1 * lv) * 4); Monsters.spawn(type, spot, { raid: 2, home: -1, hp, maxHp: hp, def: this.bossDef(MONSTERS[type]) }); }
    }
    this.setSt('wave');
  },
  // 마을 둘레 11~14칸, 1탄 안 설 수 있는 곳 (칸 좌표)
  spot() {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = randFloat(11, 14);
      const tx = Math.round(World.door.x + Math.cos(a) * r), ty = Math.round(World.door.y + Math.sin(a) * r);
      const x = tx * T + T / 2, y = ty * T + T / 2;
      if (World.stageAt(tx, ty) === 0 && World.canStand(x, y, 10, MONSTER_BLOCKING) && !Multi.nearPlayer(x, y, 5 * T)) return { x: tx, y: ty };
    }
    return null;
  },
  clear() { Monsters.list = Monsters.list.filter(m => !m.raid); this.alive = 0; },

  // 습격 몹 움직임: 가까운 사람은 쫓고, 아니면 마을 (가장 가까운 건물 / 집 문) 로. 닿으면 🏠 마을 체력을 깎는다
  move(m, dt) {
    const speed = m.def.speed * T * (m.raid === 2 ? 0.75 : 0.9);
    // 가까운 사람 · 초식동물 중 가장 약한 것 먼저
    const prey = Monsters.list.filter(o => Monsters.tameable(o) && World.stageAtPx(o.x, o.y) === World.stageAtPx(m.x, m.y));
    const n = Monsters.weakest(m, [...this.people(), ...prey], 4.5 * T);
    // 🐾 우리 동물도 같이 견준다: 더 약하면 (보통 그렇다) 우리 동물 먼저
    const pv = !n || this.penMinHp(m) < n.hp ? this.penMove(m, dt, speed) : null;
    if (pv) return pv;
    if (n) return { x: n.dx / n.d * speed, y: n.dy / n.d * speed };
    if (m.sideT > 0) { m.sideT -= dt; return { x: m.side.x * speed, y: m.side.y * speed }; }
    let g = null, gd = Infinity;
    for (const o of this.goals()) { const d = Math.hypot(o.x - m.x, o.y - m.y) - o.r; if (d < gd) { gd = d; g = o; } }
    if (!g) return { x: 0, y: 0 };
    const dx = g.x - m.x, dy = g.y - m.y, d = Math.hypot(dx, dy) || 1;
    if (gd < 4) {
      m.faceRight = dx > 0;
      m.atkT = (m.atkT || 0) - dt;
      if (m.atkT <= 0) {
        m.atkT = 1.4;
        this.hp = Math.max(0, this.hp - (m.raid === 2 ? 5 : 1));
        m.hopT = 0.3;
        Monsters.emote(m, '💢', 0.6);
        Particles.hit(m.x + dx / d * 14, m.y + dy / d * 14 - 10, false);
      }
      return { x: 0, y: 0 };
    }
    return { x: dx / d * speed, y: dy / d * speed };
  },
  // 🐾 동물 우리 5칸 안: 우리 안 가장 약한 동물을 노린다. 울타리 밖에서 그 동물 가까운 곳으로 가서 울타리 너머로 문다
  penMinHp(m) {
    const pb = Pen.building();
    if (!pb || !Town.built('pen')) return Infinity;
    const R = penRect(pb), d = Math.hypot(m.x - clamp(m.x, R.x * T, (R.x + R.w) * T), m.y - clamp(m.y, R.y * T, (R.y + R.h) * T));
    if (d > 5 * T) return Infinity;
    return Pen.animals.reduce((a, o) => (o.faint ? a : Math.min(a, o.hp)), Infinity);
  },
  penMove(m, dt, speed) {
    const pb = Pen.building();
    if (!pb || !Town.built('pen')) return null;
    const awake = Pen.animals.filter(a => !a.faint);
    if (!awake.length) return null;
    const R = penRect(pb), L = R.x * T, Rr = (R.x + R.w) * T, Tp = R.y * T, B = (R.y + R.h) * T;
    if (Math.hypot(m.x - clamp(m.x, L, Rr), m.y - clamp(m.y, Tp, B)) > 5 * T) return null;
    // 닿는 동물이 있으면 그중 가장 약한 것을 문다
    const reach = Monsters.weakest(m, awake, 1.5 * T + m.def.size * 0.3);
    if (reach) {
      m.faceRight = reach.dx > 0;
      m.atkT = (m.atkT || 0) - dt;
      if (m.atkT <= 0) { m.atkT = 1.2; m.hopT = 0.3; Monsters.emote(m, '💢', 0.6); Pen.hurt(reach.t, m.raid === 2 ? 2 : 1, m); }
      return { x: 0, y: 0 };
    }
    // 가장 약한 동물 쪽 울타리 바깥 (우리 칸 밖 반 칸)
    const w = awake.reduce((b, a) => (a.hp < b.hp || (a.hp === b.hp && Math.hypot(a.x - m.x, a.y - m.y) < Math.hypot(b.x - m.x, b.y - m.y)) ? a : b));
    const side = [[w.x - L, L - T * 0.55, w.y], [Rr - w.x, Rr + T * 0.55, w.y], [w.y - Tp, w.x, Tp - T * 0.55], [B - w.y, w.x, B + T * 0.55]];
    const s = side.reduce((a, b) => (b[0] < a[0] ? b : a));
    const [, gx, gy] = s;
    const dx = gx - m.x, dy = gy - m.y, d = Math.hypot(dx, dy) || 1;
    if (d < 4) return { x: 0, y: 0 };
    return { x: dx / d * speed, y: dy / d * speed };
  },
  // 막혔다: 앞 칸이 벽/문/울타리/망루/횃불이면 1초마다 한 대 (다 깎이면 부서진다), 나무·바위면 옆으로 돌아간다
  blocked(m, v, stuck, dt) {
    if (!stuck || Math.hypot(v.x, v.y) < 1) { m.stuckT = 0; return; }
    m.stuckT = (m.stuckT || 0) + dt;
    if (m.stuckT < 0.5) return;
    const r = Monsters.bodyRadius(m) + 6, sx = Math.sign(v.x), sy = Math.sign(v.y);
    const probes = Math.abs(v.x) > Math.abs(v.y) ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]];
    for (const [dx, dy] of probes) {
      if (!dx && !dy) continue;
      const tx = Math.floor((m.x + dx * r) / T), ty = Math.floor((m.y + dy * r) / T), tt = World.tile(tx, ty);
      if (WALL_HP[tt] == null) continue;
      m.chipT = (m.chipT || 0) - dt;
      if (m.chipT > 0) return;
      m.chipT = 1;
      this.chip(ty * World.w + tx, tt, m);
      return;
    }
    const s = Math.random() < 0.5 ? 1 : -1, l = Math.hypot(v.x, v.y);
    m.side = { x: -v.y / l * s, y: v.x / l * s }; m.sideT = 0.7; m.stuckT = 0;
  },
  chip(i, tt, m) {
    const left = (this.wall[i] ?? WALL_HP[tt]) - (m.raid === 2 ? 2 : 1);
    const x = (i % World.w) * T + T / 2, y = Math.floor(i / World.w) * T + T / 2;
    m.hopT = 0.3;
    Particles.hit(x, y - 6, false);
    Floaters.add(x + randFloat(-6, 6), y - 18, '💥', 13);
    // 🌵 가시 울타리: 친 만큼 찔린다 (몹 체력처럼 레벨에 맞춰서)
    if (tt === TILE.THORN && Monsters.hit(m, THORN_BACK * (1 + 0.1 * this.avgLv()), x, y, { name: '🌵' })) {
      if (left > 0) this.wall[i] = left; else { delete this.wall[i]; Particles.poof(x, y - 6, 26); Multi.editTile(i, tt, TILE.GRASS); }
      return;
    }
    if (left > 0) { this.wall[i] = left; return; }
    delete this.wall[i];
    Particles.poof(x, y - 6, 26);
    Multi.editTile(i, tt, TILE.GRASS);
  },
  packet() { return [RAID_ST.indexOf(this.st), this.wave, Math.round(this.hp), this.maxHp, this.alive, Math.max(0, Math.ceil(this.t))]; },

  // ---- 손님 ----
  onRemote(a) {
    if (!Array.isArray(a)) return;
    const [st, wave, hp, maxHp, alive, t] = a;
    this.wave = wave | 0; this.hp = +hp || 0; this.maxHp = +maxHp || 0; this.alive = alive | 0; this.t = +t || 0;
    this.setSt(RAID_ST[st] || 'none');
  },

  // ---- 모든 기기: 알림 / 보상 ----
  changed(prev, st) {
    const say = (ko, en) => { if (Store.settings.lang === 'en') Speech.speak(en, 'en'); else Speech.speak(ko, 'ko'); };
    if (st === 'warn') {
      Sfx.boss(); Render.shake(0.4, 3);
      toast(tr('🌙 몬스터 무리가 마을로 와요! 모두 마을을 지켜요!', '🌙 Monsters are coming to the village! Defend it!'));
      say('몬스터가 마을로 와요! 마을을 지켜요!', 'Monsters are coming! Defend the village!');
    } else if (st === 'wave') {
      Sfx.boss();
      toast(`⚔️ ${tr('습격', 'Raid')} ${this.wave}/${RAID_WAVES}${this.wave === RAID_WAVES ? tr(' · 대장이 와요!', ' · The boss is coming!') : ''}`);
    } else if (st === 'break') {
      Sfx.gain(); toast(tr(`✨ ${this.wave}번째 무리를 막았어요! 잠깐 쉬어요`, `✨ Wave ${this.wave} cleared! Take a breath`));
    } else if (st === 'win') {
      Sfx.success(); burst(); Render.shake(0.3, 2);
      toast(tr('🎉 마을을 지켜 냈어요!', '🎉 You saved the village!'));
      say('마을을 지켜 냈어요! 최고예요!', 'You saved the village! Amazing!');
      // 마을에 있던 사람: 경험치 + 장비 둘 + 의뢰
      if (Game.state === 'play' && !SERVER_CH && this.inVillage(Player)) {
        Game.gainXp(60 + Game.level * 12);
        for (let i = 0; i < 2; i++) Loot.drop(Player.x, Player.y + 8, Loot.roll(1, 10 + Game.level));
        Quests.onAct('raid');
      }
    } else if (st === 'lose') {
      Sfx.soft(); toast(tr('😢 마을이 지쳤어요… 몬스터가 돌아갔어요. 다음 밤에 다시!', '😢 The village is worn out… The monsters left. Try again next night!'));
    } else if (st === 'dawn') {
      Sfx.soft(); toast(tr('🌅 날이 밝아서 몬스터가 도망갔어요', '🌅 Dawn came and the monsters ran away'));
    }
  },
  // 위쪽 가운데 습격 판
  paint() {
    let el = $('#raid');
    const on = this.st !== 'none';
    if (!el) { if (!on) return; el = document.createElement('div'); el.id = 'raid'; document.body.appendChild(el); }
    el.classList.toggle('hidden', !on || Game.state === 'title');
    if (!on) return;
    const key = `${this.st}|${this.wave}|${Math.round(this.hp)}|${this.alive}|${Math.ceil(this.t)}`;
    if (key === this.painted) return;
    this.painted = key;
    const pct = this.maxHp ? Math.round(this.hp / this.maxHp * 100) : 0;
    const head = this.st === 'warn' ? `🌙 ${tr('습격까지', 'Raid in')} ${Math.max(0, Math.ceil(this.t))}` : this.st === 'break' ? `✨ ${tr('다음 무리', 'Next wave')} ${Math.max(0, Math.ceil(this.t))}`
      : this.st === 'win' ? `🎉 ${tr('마을을 지켰어요!', 'Village saved!')}` : this.st === 'lose' ? `😢 ${tr('다음 밤에 다시', 'Next night')}` : this.st === 'dawn' ? '🌅'
      : `⚔️ ${tr('습격', 'Raid')} ${this.wave}/${RAID_WAVES} · 👹 ${this.alive}`;
    el.innerHTML = `<b>${head}</b><div class="raid-hp"><i style="width:${pct}%"></i><span>🏠 ${Math.round(this.hp)}/${this.maxHp}</span></div>`;
  },
};

// 🏹 망루: 5.5칸 안 가장 가까운 사나운 동물에게 1.3초마다 화살 (모든 기기가 그리고, 맞히는 것은 방장/혼자 기기만)
const TOWER_RANGE = 5.5, TOWER_CD = 1.3;
const Towers = {
  cd: new Map(), aim: new Map(), shots: [],
  power() { return 1.2 * (1 + 0.06 * Raid.avgLv()); },
  update(dt) {
    for (const tw of World.towers || []) {
      let cd = (this.cd.get(tw.i) ?? Math.random()) - dt;
      if (cd <= 0) {
        const x = tw.x * T + T / 2, y = tw.y * T + 18 - T * 1.55;
        let best = null, bd = TOWER_RANGE * T;
        for (const m of Monsters.list) {
          if (m.owner || m.def.calm || !m.def.hp) continue;
          const d = Math.hypot(m.x - x, m.y - (tw.y * T + T));
          if (d < bd) { bd = d; best = m; }
        }
        if (best) { cd = TOWER_CD; this.shots.push({ x, y, m: best, t: 0 }); this.aim.set(tw.i, Math.atan2(best.y - 10 - y, best.x - x)); }
        else cd = 0.4;
      }
      this.cd.set(tw.i, cd);
    }
    for (const s of [...this.shots]) {
      s.t += dt;
      const m = s.m, tx = m.x, ty = m.y - m.def.size * 0.3, dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
      if (!Monsters.list.includes(m) || s.t > 2) { this.shots.splice(this.shots.indexOf(s), 1); continue; }
      const st = 10 * T * dt;
      if (d <= st + 4) {
        this.shots.splice(this.shots.indexOf(s), 1);
        if (!Multi.isGuest) Monsters.hit(m, this.power(), s.x, s.y, { name: '🏹' });
        continue;
      }
      s.fx = dx / d; s.fy = dy / d; s.x += s.fx * st; s.y += s.fy * st;
    }
  },
  draw(c) {
    if (!this.shots.length) return;
    c.save();
    c.lineCap = 'round';
    for (const s of this.shots) {
      if (s.fx == null) continue;
      c.strokeStyle = '#5d4037'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(s.x - s.fx * 11, s.y - s.fy * 11); c.lineTo(s.x, s.y); c.stroke();
      c.strokeStyle = '#eeeeee'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(s.x - s.fx * 11, s.y - s.fy * 11); c.lineTo(s.x - s.fx * 8, s.y - s.fy * 8); c.stroke();
    }
    c.restore();
  },
};

// ============================================================
// 🐾 Pen — 우리 안에서 노는 동물 (그림만, 기기마다 따로 움직인다). 나 + 같이 노는 사람들이 맡긴 동물
// 돌아다니기 · 쉬기 · 낮잠 · 밥 먹기 · 술래잡기 · 같이 놀기 (콩콩 뛰며 💕) · 사람이 오면 쳐다보고 반가워한다
// ============================================================
const Pen = {
  animals: [],
  key: '',
  cells: null, // 4마리부터: 동물 종류마다 칸 [{ x0, x1, y0, y1, hay, water, bowl, g: [왼, 오, 위, 아래] }]
  building() { return (World.town || []).find(t => t.id === 'pen') || null; },
  box() {
    const b = this.building();
    if (!b) return null;
    const r = penRect(b), x0 = r.x * T, w = r.w * T, top = r.y * T + T * 0.45 + 14, by = (r.y + r.h) * T - 10;
    return { x0: x0 + 14, x1: x0 + w - 14, y0: top, y1: by, hay: { x: x0 + 22, y: top - 6 }, water: { x: x0 + w - 23, y: top - 4 }, bowl: { x: x0 + w * 0.5, y: top - 6 } };
  },
  cellBox(a) { return (this.cells && this.cells[a.cell]) || this.box(); },
  // 칸 나누기: 4마리부터 종류마다 한 칸 (우리가 넓으면 여러 줄)
  layout() {
    const b = this.building();
    this.dimKey = b ? penDims(b).join('x') : '';
    if (!b || this.animals.length < 4) { this.cells = null; for (const a of this.animals) a.cell = 0; return; }
    const types = [...new Set(this.animals.map(a => kinOf(a.type)))], G = types.length, R = penRect(b), pw = R.w, ph = R.h;
    const rows = Math.min(G, ph >= 7 ? 3 : ph >= 5 ? 2 : 1), cols = Math.ceil(G / rows);
    const X0 = R.x * T + 4, X1 = (R.x + pw) * T - 4, Y0 = R.y * T + T * 0.45, Y1 = (R.y + ph) * T - 6;
    this.cells = types.map((type, i) => {
      const r = Math.floor(i / cols), c = i % cols, rowCols = r === rows - 1 ? G - cols * (rows - 1) : cols; // 마지막 줄은 남은 만큼 넓게
      const cx0 = X0 + (X1 - X0) * c / rowCols, cx1 = X0 + (X1 - X0) * (c + 1) / rowCols, cy0 = Y0 + (Y1 - Y0) * r / rows, cy1 = Y0 + (Y1 - Y0) * (r + 1) / rows;
      const mid = (p, q) => (p + q) / 2, x0 = Math.min(cx0 + 12, mid(cx0, cx1)), x1 = Math.max(cx1 - 12, mid(cx0, cx1)), y0 = Math.min(cy0 + 16, mid(cy0, cy1)), y1 = Math.max(cy1 - 10, mid(cy0, cy1));
      return { type, x0, x1, y0, y1, hay: { x: cx0 + 14, y: cy0 + 6 }, water: { x: cx1 - 14, y: cy0 + 6 }, bowl: { x: mid(cx0, cx1), y: cy0 + 6 }, g: [cx0, cx1, cy0, cy1] };
    });
    for (const a of this.animals) a.cell = types.indexOf(kinOf(a.type));
  },
  // 우리에 있어야 할 동물 (공동 우리). 바뀌었을 때만 다시 만든다 (있던 동물은 그 자리 그대로)
  sync() {
    const want = [];
    if (Town.built('pen')) {
      Game.pen.forEach(p => want.push({ k: `pen:${p.id}`, o: 'pen', id: p.id, par: p.p || [], t: p.t, c: p.c | 0, g: penGrow(p), s: penSize(p), ic: p.b ? '🍼' : penLove(p) ? '💕' : '' })); // 🐾 공동 우리: 모든 기기가 같은 동물
    }
    const b = this.building(), dims = b ? Object.values(penRect(b)).join(',') : '';
    const key = want.map(w => `${w.k}/${w.c}/${Math.round(w.s * 40)}/${w.ic}`).join(',') + '|' + dims;
    if (key === this.key) return;
    this.key = key;
    const bx = this.box(), old = new Map(this.animals.map(a => [a.k, a]));
    this.animals = want.slice(0, 24).map(w => {
      const a = old.get(w.k) || this.make(w, bx);
      a.col = w.c; a.g = w.g; a.o = w.o; a.pid = w.id; a.par = w.par; a.ic = w.ic;
      const mh = Math.max(0.5, Math.round(MONSTERS[w.t].hp * w.s * 10) / 10);
      a.hp = a.maxHp ? a.hp / a.maxHp * mh : mh; a.maxHp = mh;
      a.def.size = Math.max(4, Math.round(MONSTERS[w.t].size * 0.82 * w.s)); // 🍼 아기는 아주 작게 → 자라면서 커진다
      return a;
    });
    this.layout();
  },
  make(w, bx) {
    const def = MONSTERS[w.t];
    return {
      k: w.k, type: w.t, def: { ...def, size: Math.round(def.size * 0.82) }, pen: true, col: w.c | 0, hp: 0, maxHp: 0,
      x: randFloat(bx.x0, bx.x1), y: randFloat(bx.y0, bx.y1), tx: null, ty: null,
      state: 'idle', t: randFloat(0.5, 2), mate: null, faceRight: Math.random() < 0.5, phase: Math.random() * 6,
      hopT: 0, hitT: 0, emote: '', emoteT: 0, happyT: 0,
    };
  },
  emote(a, e, t = 1.2) { a.emote = e; a.emoteT = t; },
  // 🍼 · 💕 를 볼 동물: 마우스를 올리거나 (0.3초) 누른 (2초) 우리 동물
  peekAt(e, ms) {
    const c = Render.canvas;
    if (!c || !this.animals.length) return;
    const b = this.cvRect || (this.cvRect = c.getBoundingClientRect()); // 화면 자리는 마우스가 들어올 때 · 창 크기가 바뀔 때만 잰다 (장면마다 재면 버벅인다)
    const x = Render.camX + (e.clientX - b.left) / Render.scale, y = Render.camY + (e.clientY - b.top) / Render.scale;
    let best = null, bd = 1e9;
    for (const a of this.animals) { const d = Math.hypot(a.x - x, a.y - a.def.size * 0.4 - y); if (d < Math.max(14, a.def.size * 0.7) && d < bd) { bd = d; best = a; } }
    if (best) this.peek = { k: best.k, t: performance.now() + ms };
  },
  // 🐾 습격 몹에게 물렸다 (서버/혼자 기기). 0 이 되면 기절 (45초 뒤 깨어난다. 우리 동물은 없어지지 않는다)
  hurt(a, dmg, foe) {
    if (a.faint) return;
    a.hp = Math.max(0, a.hp - dmg);
    a.hitT = 0.25; a.hopT = 0.3;
    Floaters.add(a.x, a.y - a.def.size * 0.6, '💥', 14);
    Particles.hit(a.x, a.y - 8, false);
    if (a.hp <= 0) { a.faint = 45; a.state = 'faint'; a.mate = null; this.emote(a, '😵', 3); }
    else this.emote(a, '😣', 0.8);
    // 🍼 아기를 물었다: 엄마 · 아빠가 달려와 싸운다 (초식동물이라 거의 안 아프다)
    if (a.g < 1) for (const o of this.animals) {
      if (o === a || o.o !== a.o || !(a.par || []).includes(o.pid) || o.faint) continue;
      o.state = 'defend'; o.foe = foe; o.t = 10; o.mate = null;
      this.emote(o, '😠', 1.5);
    }
  },
  // 🖥️ 서버 → 손님: 우리 동물 자리 · 체력 · 기절 (모든 기기에서 같게)
  packet() {
    const r = Math.round;
    return this.animals.map(a => [a.k, r(a.x), r(a.y), r(a.hp * 10), r(a.maxHp * 10), a.faceRight ? 1 : 0, a.faint ? 1 : a.state === 'defend' ? 2 : 0, a.emoteT > 0 ? a.emote : 0, a.hopT > 0 ? 1 : 0]);
  },
  onRemote(list) {
    if (!Array.isArray(list)) return;
    this.remote = new Map(list.filter(Array.isArray).map(x => [x[0], x]));
    this.remoteT = performance.now();
  },
  // 다음에 할 것 고르기
  choose(a, bx) {
    const others = this.animals.filter(o => o !== a && !o.mate && (o.cell | 0) === (a.cell | 0));
    const r = Math.random();
    a.mate = null;
    if (others.length && r < 0.22) {
      // 🏃 술래잡기: 내가 술래, 상대는 도망
      const o = others[Math.floor(Math.random() * others.length)];
      a.state = 'chase'; a.mate = o; a.t = randFloat(2.5, 4);
      o.state = 'flee'; o.mate = a; o.t = a.t;
      this.emote(a, '😆'); this.emote(o, '😝');
    } else if (others.length && r < 0.42) {
      // 💕 같이 놀기: 다가가서 마주 보고 콩콩
      const o = others[Math.floor(Math.random() * others.length)];
      a.state = 'meet'; a.mate = o; a.t = 4;
      o.state = 'wait'; o.mate = a; o.t = 4;
    } else if (r < 0.52) { a.state = 'eat'; const f = Math.random() < 0.5 ? bx.hay : Math.random() < 0.5 ? bx.water : bx.bowl; a.tx = clamp(f.x, bx.x0, bx.x1); a.ty = bx.y0; a.t = randFloat(3, 5); }
    else if (r < 0.6) { a.state = 'nap'; a.t = randFloat(3, 6); this.emote(a, '💤', 2); }
    else if (r < 0.85) { a.state = 'walk'; a.tx = randFloat(bx.x0, bx.x1); a.ty = randFloat(bx.y0, bx.y1); a.t = randFloat(2, 4); }
    else { a.state = 'idle'; a.t = randFloat(1, 2.5); if (Math.random() < 0.4) this.emote(a, ['🎵', '✨', '🌼'][Math.floor(Math.random() * 3)]); }
  },
  moveTo(a, x, y, speed, dt) {
    const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
    if (d < 1) return true;
    const st = Math.min(d, speed * dt);
    a.x += dx / d * st; a.y += dy / d * st;
    if (Math.abs(dx) > 0.5) a.faceRight = dx > 0;
    return d < 3;
  },
  update(dt) {
    if (Game.oldPen.length && (this.migT = (this.migT || 0) - dt) <= 0) { this.migT = 3; Village.migratePen(); }
    if (this.hoverE && (this.hoverT = (this.hoverT || 0) - dt) <= 0) { this.hoverT = 0.1; this.peekAt(this.hoverE, 250); } // 마우스가 머문 우리 동물: 🍼 · 💕 (0.1초마다)
    if (SERVER_CH && Family.seen && (this.famT = (this.famT || 0) - dt) <= 0) { this.famT = 5; Family.syncMobs(); }
    if (!Town.built('pen')) { if (this.animals.length) { this.animals = []; this.key = ''; } return; }
    if ((this.syncT = (this.syncT || 0) - dt) <= 0) { this.syncT = 0.5; this.sync(); }
    if ((this.breedT = (this.breedT || 0) - dt) <= 0) { this.breedT = 5; Village.breedTick(); Village.growPen(); }
    if (!this.animals.length) return;
    const all = this.box(), sp = (a, k) => Math.min(2.4, a.def.speed || 1.6) * T * k;
    for (const a of this.animals) a.remoteOk = false;
    if (Multi.isGuest && this.remote && performance.now() - this.remoteT < 1500) {
      for (const a of this.animals) {
        const r = this.remote.get(a.k);
        if (!r) continue;
        const k = Math.min(1, dt * 10), [, x, y, hp, mh, face, st, em, hop] = r;
        if (Math.hypot(x - a.x, y - a.y) > T * 3) { a.x = x; a.y = y; } else { a.x += (x - a.x) * k; a.y += (y - a.y) * k; }
        a.faceRight = !!face; a.maxHp = mh / 10 || a.maxHp; a.hp = hp / 10;
        if (st === 1 && !a.faint) toast(`😵 ${a.def.emoji} ${tr('우리 동물이 기절했어요!', 'A pen animal fainted!')}`);
        a.faint = st === 1 ? 1 : 0;
        if (em && a.emote !== em) this.emote(a, String(em).slice(0, 4), 1);
        if (hop && !(a.hopT > 0)) a.hopT = 0.3;
        a.hopT = Math.max(0, a.hopT - dt); a.emoteT = Math.max(0, a.emoteT - dt); a.hitT = Math.max(0, (a.hitT || 0) - dt);
        a.remoteOk = true;
      }
      if (this.animals.every(a => a.remoteOk)) return;
    }
    const raiders = Monsters.list.filter(m => m.raid);
    // 내가 우리 옆에 오면 가까운 동물이 쳐다보고 반가워한다
    const near = Math.hypot(Player.x - (all.x0 + all.x1) / 2, Player.y - (all.y0 + all.y1) / 2) < T * 3;
    for (const a of this.animals) {
      if (a.remoteOk) continue;
      const bx = this.cellBox(a);
      a.hitT = Math.max(0, (a.hitT || 0) - dt);
      // 😵 기절: 가만히 있다가 깨어난다
      if (a.faint) {
        a.faint = Math.max(0, a.faint - dt);
        a.emoteT = Math.max(0, a.emoteT - dt);
        if (Math.random() < dt * 0.5) this.emote(a, '💫', 1.2);
        if (!a.faint) { a.hp = a.maxHp; a.state = 'idle'; a.t = 1; this.emote(a, '😊', 1.2); }
        continue;
      }
      // 😠 엄마 · 아빠: 아기를 문 몹에게 달려가 들이받는다 (거의 안 아프다)
      if (a.state === 'defend') {
        const f = a.foe;
        a.t -= dt; a.hopT = Math.max(0, a.hopT - dt); a.emoteT = Math.max(0, a.emoteT - dt);
        if (!f || !Monsters.list.includes(f) || a.t <= 0) { a.state = 'idle'; a.foe = null; a.t = 0.5; continue; }
        this.moveTo(a, clamp(f.x, bx.x0, bx.x1), clamp(f.y, bx.y0, bx.y1), sp(a, 0.9), dt);
        a.faceRight = f.x > a.x;
        a.atkT = (a.atkT || 0) - dt;
        if (Math.hypot(f.x - a.x, f.y - a.y) < 1.6 * T && a.atkT <= 0) {
          a.atkT = 1.2; a.hopT = 0.35; this.emote(a, '💢', 0.6);
          Monsters.hit(f, 0.15, a.x, a.y, { name: a.def.emoji });
        }
        a.x = clamp(a.x, bx.x0, bx.x1); a.y = clamp(a.y, bx.y0, bx.y1);
        continue;
      }
      // 😨 습격 몹이 울타리 가까이 오면 반대쪽으로 도망
      const foe = raiders.length && Monsters.nearest(a, raiders);
      if (foe && foe.d < 2.6 * T) {
        a.hopT = Math.max(0, a.hopT - dt); a.emoteT = Math.max(0, a.emoteT - dt);
        if (a.emoteT <= 0) this.emote(a, '😨', 0.8);
        a.x = clamp(a.x - foe.dx / foe.d * sp(a, 0.8) * dt, bx.x0, bx.x1);
        a.y = clamp(a.y - foe.dy / foe.d * sp(a, 0.8) * dt, bx.y0, bx.y1);
        a.faceRight = foe.dx < 0;
        continue;
      }
      a.t -= dt;
      a.hopT = Math.max(0, a.hopT - dt);
      a.emoteT = Math.max(0, a.emoteT - dt);
      if (a.mate && !this.animals.includes(a.mate)) { a.mate = null; a.t = 0; }
      if (near && !a.greeted && Math.random() < dt * 0.8) { a.greeted = true; a.faceRight = Player.x > a.x; a.hopT = 0.4; this.emote(a, '💕'); }
      if (!near) a.greeted = false;
      switch (a.state) {
        case 'walk': if (this.moveTo(a, a.tx, a.ty, sp(a, 0.35), dt)) a.t = Math.min(a.t, 0.3); break;
        case 'eat': if (this.moveTo(a, a.tx, a.ty, sp(a, 0.35), dt) && Math.random() < dt * 0.8) { this.emote(a, '😋', 0.8); a.hopT = 0.25; } break;
        case 'chase': {
          const o = a.mate;
          if (o && this.moveTo(a, o.x, o.y, sp(a, 0.75), dt)) {
            // 잡았다! 역할을 바꾼다
            this.emote(a, '🙌', 0.8); this.emote(o, '😵', 0.8); o.hopT = 0.4; a.hopT = 0.4;
            a.state = 'flee'; o.state = 'chase'; a.t = o.t = randFloat(1.5, 3);
          }
          break;
        }
        case 'flee': {
          const o = a.mate;
          if (o) {
            const dx = a.x - o.x, dy = a.y - o.y, d = Math.hypot(dx, dy) || 1;
            let nx = a.x + dx / d * sp(a, 0.7) * dt, ny = a.y + dy / d * sp(a, 0.7) * dt;
            // 벽에 몰리면 옆으로 빠져나간다
            if (nx < bx.x0 || nx > bx.x1) { nx = clamp(nx, bx.x0, bx.x1); ny += (dy >= 0 ? 1 : -1) * sp(a, 0.7) * dt; }
            if (ny < bx.y0 || ny > bx.y1) { ny = clamp(ny, bx.y0, bx.y1); nx += (dx >= 0 ? 1 : -1) * sp(a, 0.7) * dt; }
            a.faceRight = nx > a.x; a.x = nx; a.y = ny;
            if (Math.random() < dt * 1.5) a.hopT = 0.3;
          }
          break;
        }
        case 'meet': {
          const o = a.mate;
          if (!o) break;
          const side = a.x < o.x ? -1 : 1;
          if (this.moveTo(a, o.x + side * (a.def.size * 0.5 + o.def.size * 0.5), o.y, sp(a, 0.45), dt)) {
            // 마주 보고 콩콩 + 💕
            a.faceRight = o.x > a.x; o.faceRight = a.x > o.x;
            if (!a.met) { a.met = true; this.emote(a, '💕', 1.4); this.emote(o, Math.random() < 0.5 ? '💕' : '😊', 1.4); }
            if (a.hopT <= 0 && Math.random() < dt * 3) a.hopT = 0.4;
            if (o.hopT <= 0 && Math.random() < dt * 3) o.hopT = 0.4;
          }
          break;
        }
        default: break; // idle / nap / wait
      }
      if (a.t <= 0) {
        if (a.mate) { const o = a.mate; o.mate = null; o.t = 0; }
        a.met = false;
        this.choose(a, bx);
      }
      a.x = clamp(a.x, bx.x0, bx.x1); a.y = clamp(a.y, bx.y0, bx.y1);
    }
    // 서로 겹치지 않게 살짝 밀어낸다 (놀고 있는 짝은 조금 가까워도 된다)
    for (let i = 0; i < this.animals.length; i++) for (let j = i + 1; j < this.animals.length; j++) {
      const a = this.animals[i], o = this.animals[j], dx = o.x - a.x, dy = (o.y - a.y) * 1.6, d = Math.hypot(dx, dy) || 1;
      if ((a.cell | 0) !== (o.cell | 0)) continue;
      const min = (a.def.size + o.def.size) * (a.mate === o ? 0.38 : 0.42);
      if (d < min) {
        const push = (min - d) * 0.5;
        a.x -= dx / d * push; o.x += dx / d * push; a.y -= dy / d * push * 0.6; o.y += dy / d * push * 0.6;
        // 부딪치면 가끔 놀란다
        if (a.mate !== o && Math.random() < 0.02) { this.emote(o, '❗', 0.6); o.hopT = 0.3; }
      }
    }
  },
};

// ============================================================
// 📜 Quests — 마을 사람 의뢰 (3-2). 이름마다 (가방에 저장), 동시에 3개까지
// ============================================================
const Quests = {
  offers: {},
  active(npc) { return Game.quests.find(q => q.npc === npc); },
  make(npc) {
    const lv = Game.level, pick = a => a[Math.floor(Math.random() * a.length)], r = Math.random();
    const kidN = n => (Game.kid ? Math.max(1, Math.ceil(n * 0.6)) : n);
    const bring = list => { const [t, n] = pick(list); return { k: 'bring', t, n: kidN(n + Math.floor(lv / 5)) }; };
    let q;
    if (npc === 'smith') q = r < 0.3 ? { k: 'act', t: 'enhance', n: 1 } : bring([['stone', 8], ['wood', 8], ['leather', 3]]);
    else if (npc === 'cook') q = r < 0.3 ? { k: 'act', t: 'cook', n: 1 } : bring([['meat', 3], ['fish', 2], ['honey', 2], ['apple', 3]]);
    else if (npc === 'farmer') q = r < 0.4 ? { k: 'act', t: 'harvest', n: 1 } : bring([['carrot', 4], ['apple', 3], ['flower', 3]]);
    else if (npc === 'carpenter') q = r < 0.4 ? { k: 'act', t: 'block', n: kidN(4) } : bring([['wood', 8], ['stone', 8], ['thorn', 3]]);
    else if (npc === 'fisher') q = r < 0.5 ? { k: 'act', t: 'fish', n: kidN(3) } : bring([['fish', 3], ['shell', 3]]);
    else q = r < 0.4 ? { k: 'act', t: 'tame', n: 1 } : r < 0.65 ? { k: 'act', t: 'pen', n: 1 } : bring([['meat', 2], ['carrot', 3], ['string', 3]]);
    q.npc = npc; q.c = 0;
    q.xp = Math.round((30 + lv * 10) * (q.k === 'kill' || q.t === 'chest' ? 1.3 : 1));
    return q;
  },
  offer(npc) {
    if (npc === 'granny') return null; // 👵 펫 할머니는 동물만 돌본다
    if (this.active(npc) || Game.quests.length >= QUEST_MAX) return null;
    return (this.offers[npc] ||= this.make(npc));
  },
  progress(q) {
    if (q.k === 'bring') return Math.min(q.n, Game.inventory[q.t] | 0);
    if (q.k === 'build') return Town.built(q.t) ? 1 : 0;
    return Math.min(q.n, q.c);
  },
  done(q) { return this.progress(q) >= q.n; },
  text(q) {
    if (q.k === 'kill') { const d = MONSTERS[q.t]; return { ko: `${d.emoji} ${d.ko} ${q.n}마리 잡기`, en: `Defeat ${q.n} ${d.emoji} ${d.en}`, icon: d.emoji }; }
    if (q.k === 'bring') { const d = ITEMS[q.t]; return { ko: `${d.emoji} ${d.ko} ${q.n}개 가져오기`, en: `Bring ${q.n} ${d.emoji} ${d.en}`, icon: d.emoji }; }
    if (q.k === 'build') { const d = Town.def(q.t); return { ko: `${d.emoji} ${d.ko} 다시 짓기`, en: `Rebuild the ${d.emoji} ${d.en}`, icon: d.emoji }; }
    const A = { fish: ['🎣', '섬에서 낚시하기', 'Catch something at the island'], chest: ['🎁', '미로 보물 상자 열기', 'Open a maze chest'], enhance: ['✨', '장비 강화 해 보기', 'Upgrade gear once'], cook: ['🍲', '화덕에서 하나 만들기', 'Make something at the kitchen'],
      harvest: ['🥕', '밭에서 거두기', 'Harvest the farm'], block: ['🧱', '블록 만들기', 'Make blocks'], fix: ['🔨', '습격 때 마을 고치기', 'Repair the village in a raid'], raid: ['🌙', '밤 습격 막아 내기', 'Defend a night raid'], tame: ['💕', '동물 길들이기', 'Tame an animal'], pen: ['🐾', '우리에 동물 맡기기', 'Leave an animal in the pen'] }[q.t];
    return { ko: `${A[0]} ${A[1]}`, en: `${A[0]} ${A[2]}`, icon: A[0] };
  },
  take(npc) {
    const o = this.offer(npc);
    if (!o) return;
    Game.quests.push(o);
    delete this.offers[npc];
    Sfx.click();
    toast(`📜 ${tr(this.text(o).ko, this.text(o).en)}`);
    this.render();
    Game.writeSave();
  },
  finish(npc) {
    const q = this.active(npc);
    if (!q || !this.done(q)) return;
    if (q.k === 'bring') { Game.inventory[q.t] -= q.n; Game.renderInventory(); }
    Game.quests.splice(Game.quests.indexOf(q), 1);
    Sfx.success(); burst();
    toast(`✅ ${tr(this.text(q).ko, this.text(q).en)} · +${q.xp} XP`);
    if (Store.settings.lang === 'en') Speech.speak('Thank you! Great job!', 'en'); else Speech.speak('고마워! 정말 잘했어!', 'ko');
    Game.gainXp(q.xp);
    if (Math.random() < 0.5) Loot.drop(Player.x, Player.y + 10, Loot.roll(1, Game.level));
    this.render();
    Game.writeSave();
  },
  onKill(type) { let ch = false; for (const q of Game.quests) if (q.k === 'kill' && q.t === type && q.c < q.n) { q.c++; ch = true; if (q.c === q.n) this.ready(q); } if (ch) this.render(); },
  onAct(t, n = 1) { let ch = false; for (const q of Game.quests) if (q.k === 'act' && q.t === t && q.c < q.n) { q.c = Math.min(q.n, q.c + n); ch = true; if (q.c >= q.n) this.ready(q); } if (ch) this.render(); },
  ready(q) { Sfx.gain(); toast(`✅ ${tr(this.text(q).ko, this.text(q).en)} → ${NPCS[q.npc].emoji} ${tr(NPCS[q.npc].ko, NPCS[q.npc].en)}`); },
  // 머리 위: ❗ 새 의뢰 / ✅ 다 했어요 / … 하는 중
  marker(npc) {
    if (npc === 'granny') return '';
    const q = this.active(npc);
    if (q) return this.done(q) ? '✅' : '💬';
    return Game.quests.length < QUEST_MAX ? '❗' : '';
  },
  panelHtml(npc) {
    const n = NPCS[npc], q = this.active(npc), o = !q && this.offer(npc);
    let h = `<div class="vg-npc"><span class="vg-face">${NPC_ART.includes(npc) ? `<img src="sprites/npc/${npc}.png?v=${ART_V}" alt="${n.emoji}">` : n.emoji}</span><div><b>${tr(n.ko, n.en)}</b><p>${tr(...n.hi)}</p></div></div>`;
    if (q) {
      const t = this.text(q), p = this.progress(q);
      h += `<div class="vg-quest${this.done(q) ? ' ok' : ''}"><i>📜 ${tr(t.ko, t.en)}</i><span>${p}/${q.n}</span>` +
        (this.done(q) ? `<button data-act="qdone:${npc}">✅ ${tr('완료', 'Done')} +${q.xp}XP</button>` : '') + '</div>';
    } else if (o) {
      const t = this.text(o);
      h += `<div class="vg-quest new"><i>❗ ${tr(t.ko, t.en)}</i><span>+${o.xp}XP 🎁</span><button data-act="qtake:${npc}">${tr('할게요!', 'Accept')}</button></div>`;
    } else h += `<div class="vg-quest"><i>📜 ${tr('의뢰가 꽉 찼어요 (3개)', 'Quest log is full (3)')}</i></div>`;
    return h;
  },
  // 위쪽 알림판: 받은 의뢰
  render() {
    let el = $('#quests');
    if (!el) { el = document.createElement('div'); el.id = 'quests'; $('#hud').appendChild(el); }
    el.innerHTML = Game.quests.map(q => {
      const t = this.text(q), p = this.progress(q), ok = p >= q.n;
      return `<div class="qrow${ok ? ' ok' : ''}">${NPCS[q.npc].emoji} <span>${tr(t.ko, t.en)}</span> <b>${ok ? '✅' : `${p}/${q.n}`}</b></div>`;
    }).join('');
  },
};

// ============================================================
// ✨ Skills — 직업 스킬 (내 기기에서만 돌리고, 때리는 것은 Monsters.damage 로: 손님이면 방장에게 간다)
// ============================================================
const Skills = {
  cd: {}, fx: [], fields: [], traps: [],
  list() { return SKILLS[Game.cls] || []; },
  cost(k) { return k.mp; },
  // 스킬 힘: 든 무기 힘 x 공격% x 배수 (스킬을 연 뒤 레벨이 오를수록 +3%씩)
  power(k, mult) {
    const w = Game.weapon;
    return WEAPONS[w].power * (1 + Game.stats().atk / 100) * mult * (1 + 0.03 * Math.max(0, Game.level - k.lv));
  },
  use(i) {
    const k = this.list()[i];
    if (!k || Game.state !== 'play') return;
    if (Game.level < k.lv) return; // 아직 안 생긴 스킬
    const now = performance.now() / 1000;
    if ((this.cd[k.id] || 0) > now) { Sfx.soft(); return; }
    if (Game.mp < this.cost(k)) { Sfx.soft(); toast(tr('💧 마나가 모자라요', '💧 Not enough mana')); return; }
    if (this[k.id](k) === false) { Sfx.soft(); return; }
    Game.mp -= this.cost(k);
    this.cd[k.id] = now + k.cd;
    Player.swingT = 0.25;
    Floaters.add(Player.x, Player.y - 46, `${k.icon} ${tr(k.ko, k.en)}`, 13, { num: true, color: '#fff59d', life: 0.9, vx: 0 });
    this.paint(true);
  },
  facing() { const [fx, fy] = FACING[Player.dir]; return { fx, fy }; },
  // 아이 모드 / 범위 스킬이 노릴 곳: 가까운 몹, 없으면 앞쪽
  aimAt(r, ahead) {
    const m = Monsters.nearFoe(Player.x, Player.y, r * T);
    if (m) return { x: m.x, y: m.y, m };
    const { fx, fy } = this.facing();
    return { x: Player.x + fx * ahead * T, y: Player.y + fy * ahead * T, m: null };
  },
  hitAll(list, p) { for (const m of [...list]) if (Monsters.list.includes(m)) Monsters.damage(m, p); },
  ring(x, y, r, color, life = 0.4) { this.fx.push({ kind: 'ring', x, y, r, color, t: 0, life }); },

  // ---- 🛡️ 기사 ----
  dash(k) {
    const { fx, fy } = this.facing();
    Player.dash = { t: 0.24, fx, fy, hit: new Set(), p: this.power(k, 1.5) };
    Sfx.jump();
  },
  dashStep(dt) {
    const d = Player.dash, sp = 15 * T * dt;
    d.t -= dt;
    Player.invulnT = Math.max(Player.invulnT, 0.12);
    Player.moving = true;
    Player.walkT += dt;
    const nx = Player.x + d.fx * sp, ny = Player.y + d.fy * sp;
    if (Player.canStand(nx, Player.y)) Player.x = nx;
    if (Player.canStand(Player.x, ny)) Player.y = ny;
    Particles.dust(Player.x, Player.y + 6);
    for (const m of Monsters.foesIn(Player.x, Player.y, 0.8 * T)) if (!d.hit.has(m)) { d.hit.add(m); Monsters.damage(m, d.p); }
    if (d.t <= 0) Player.dash = null;
  },
  whirl(k) {
    this.hitAll(Monsters.foesIn(Player.x, Player.y, 1.9 * T), this.power(k, 1.6));
    this.fx.push({ kind: 'whirl', x: Player.x, y: Player.y, r: 1.9 * T, t: 0, life: 0.35 });
    Sfx.swing();
  },
  wall() { Game.buffs.wall = performance.now() + 6000; Sfx.door(); },
  aegis() { Player.invulnT = Math.max(Player.invulnT, 3); Game.buffs.aegis = performance.now() + 3000; Sfx.success(); },

  // ---- 🏹 사냥꾼 ----
  multi(k) {
    const a = this.aimAt(Game.kid ? 6 : 0, 1), base = a.m ? Math.atan2(a.y - Player.y, a.x - Player.x) : Math.atan2(this.facing().fy, this.facing().fx);
    for (const da of [-0.26, 0, 0.26]) {
      const fx = Math.cos(base + da), fy = Math.sin(base + da);
      Monsters.arrows.push({ x: Player.x + fx * 10, y: Player.y - 8 + fy * 10, fx, fy, left: CONFIG.ARROW_RANGE * T, power: this.power(k, 1) });
    }
    Sfx.swing();
  },
  trap(k) {
    if (this.traps.length >= 3) this.traps.shift();
    this.traps.push({ x: Player.x, y: Player.y + 6, t: 0, life: 15, p: this.power(k, 3) });
    Sfx.click();
  },
  hawk() { Game.buffs.hawk = performance.now() + 8000; Sfx.gain(); },
  rain(k) {
    const a = this.aimAt(7, 3);
    this.fields.push({ kind: 'rain', x: a.x, y: a.y, r: 2 * T, t: 0, life: 1.6, tick: 0, every: 0.12, p: this.power(k, 0.9) });
    Sfx.swing();
  },

  // ---- 🔮 마법사 ----
  fire(k) {
    const a = this.aimAt(5, 2);
    this.fields.push({ kind: 'fire', x: a.x, y: a.y, r: 1.5 * T, t: 0, life: 3, tick: 0, every: 0.5, p: this.power(k, 0.7) });
    Sfx.hurt();
  },
  frost(k) {
    const list = Monsters.foesIn(Player.x, Player.y, 2.6 * T);
    for (const m of list) m.slowT = 3; // 방장/혼자 기기에서만 느려진다
    this.hitAll(list, this.power(k, 1.2));
    this.ring(Player.x, Player.y, 2.6 * T, '#81d4fa', 0.5);
    for (let i = 0; i < 10; i++) Floaters.add(Player.x + randFloat(-2.4, 2.4) * T, Player.y + randFloat(-2, 1.5) * T, '❄️', 14);
    Sfx.click();
  },
  blink() {
    const { fx, fy } = this.facing(), x0 = Player.x, y0 = Player.y;
    let x = x0, y = y0;
    for (let d = 0.25; d <= 4; d += 0.25) {
      const nx = x0 + fx * d * T, ny = y0 + fy * d * T;
      if (!Player.canStand(nx, ny)) break;
      x = nx; y = ny;
    }
    if (Math.hypot(x - x0, y - y0) < T) return false;
    Particles.poof(x0, y0 - 8, 20);
    Player.x = x; Player.y = y;
    Particles.poof(x, y - 8, 20);
    Player.invulnT = Math.max(Player.invulnT, 0.5);
    Sfx.jump();
  },
  bolt(k) {
    let cur = Monsters.nearFoe(Player.x, Player.y, 7 * T);
    if (!cur) return false;
    const pts = [[Player.x, Player.y - 14]], hit = [];
    while (cur && hit.length < 5) {
      hit.push(cur);
      pts.push([cur.x, cur.y - cur.def.size * 0.3]);
      const last = cur;
      cur = Monsters.list.filter(m => !m.owner && !hit.includes(m)).map(m => [m, Math.hypot(m.x - last.x, m.y - last.y)]).filter(([, d]) => d < 3.2 * T).sort((a, b) => a[1] - b[1]).map(([m]) => m)[0];
    }
    this.fx.push({ kind: 'bolt', pts, t: 0, life: 0.4, seed: Math.random() * 100 });
    this.hitAll(hit, this.power(k, 2));
    Render.shake(0.2, 2.5);
    Sfx.crit();
  },

  update(dt) {
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter(f => f.t < f.life);
    for (const f of this.fields) {
      f.t += dt;
      f.tick -= dt;
      if (f.tick > 0) continue;
      f.tick = f.every;
      if (f.kind === 'fire') this.hitAll(Monsters.foesIn(f.x, f.y, f.r), f.p);
      else {
        // 🌧️ 화살비: 둘레 아무 곳에 하나씩
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * f.r, x = f.x + Math.cos(a) * d, y = f.y + Math.sin(a) * d * 0.7;
        this.fx.push({ kind: 'drop', x, y, t: 0, life: 0.25 });
        this.hitAll(Monsters.foesIn(x, y, 0.8 * T), f.p);
      }
    }
    this.fields = this.fields.filter(f => f.t < f.life);
    for (const tr of [...this.traps]) {
      tr.t += dt;
      const m = Monsters.nearFoe(tr.x, tr.y, 0.5 * T);
      if (m || tr.t > tr.life) {
        this.traps.splice(this.traps.indexOf(tr), 1);
        if (m) { this.hitAll(Monsters.foesIn(tr.x, tr.y, 1.2 * T), tr.p); this.ring(tr.x, tr.y, 1.2 * T, '#ffcc80'); Sfx.hit(); }
      }
    }
    Game.mp = Math.min(MP_MAX, Game.mp + dt * 5);
    this.paint(false);
  },
  // 단추: 남은 시간(어둡게 돌아가는 원) / 마나 모자라면 흐리게
  paint(force) {
    const now = performance.now() / 1000;
    if (!force && now - (this.paintT || 0) < 0.1) return;
    this.paintT = now;
    Game.renderMp();
    document.querySelectorAll('#skills [data-sk]').forEach(b => {
      const k = this.list()[Number(b.dataset.sk)];
      if (!k) return;
      const left = Math.max(0, (this.cd[k.id] || 0) - now);
      b.style.setProperty('--cd', left > 0 ? `${left / k.cd * 360}deg` : '0deg');
      b.classList.toggle('cool', left > 0);
      b.classList.toggle('low', Game.level >= k.lv && Game.mp < this.cost(k));
    });
  },
  drawUnder(c, time) {
    for (const f of this.fields) {
      const a = Math.min(1, f.t / 0.2, (f.life - f.t) / 0.3);
      c.save();
      c.globalAlpha = a;
      if (f.kind === 'fire') {
        const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, 'rgba(255,235,59,.75)'); g.addColorStop(0.55, 'rgba(255,112,67,.55)'); g.addColorStop(1, 'rgba(229,57,53,0)');
        c.fillStyle = g;
        c.beginPath(); c.ellipse(f.x, f.y, f.r, f.r * 0.7, 0, 0, Math.PI * 2); c.fill();
        c.font = `14px ${FONT_EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let i = 0; i < 6; i++) {
          const an = i / 6 * Math.PI * 2 + time * 0.8, rr = f.r * (0.35 + 0.3 * ((i * 37) % 10) / 10);
          c.globalAlpha = a * (0.6 + 0.4 * Math.sin(time * 9 + i));
          c.fillText('🔥', f.x + Math.cos(an) * rr, f.y + Math.sin(an) * rr * 0.7 - 4);
        }
      } else {
        c.strokeStyle = 'rgba(144,202,249,.9)'; c.lineWidth = 2; c.setLineDash([5, 4]);
        c.beginPath(); c.ellipse(f.x, f.y, f.r, f.r * 0.7, 0, 0, Math.PI * 2); c.stroke();
      }
      c.restore();
    }
    c.save();
    c.font = `16px ${FONT_EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const tr of this.traps) { c.globalAlpha = 0.8 + 0.2 * Math.sin(time * 5); c.fillText('🕸️', tr.x, tr.y); }
    c.restore();
    for (const f of this.fx) {
      if (f.kind !== 'ring' && f.kind !== 'whirl') continue;
      const p = f.t / f.life;
      c.save();
      c.globalAlpha = 1 - p;
      c.strokeStyle = f.kind === 'whirl' ? '#ffffff' : f.color;
      c.lineWidth = f.kind === 'whirl' ? 5 : 3;
      c.beginPath(); c.ellipse(f.x, f.y, f.r * (0.4 + 0.6 * p), f.r * (0.4 + 0.6 * p) * 0.7, 0, 0, Math.PI * 2); c.stroke();
      if (f.kind === 'whirl') {
        c.strokeStyle = '#90caf9'; c.lineWidth = 3;
        c.beginPath(); c.ellipse(f.x, f.y, f.r * 0.9, f.r * 0.63, 0, p * 6, p * 6 + 2.4); c.stroke();
      }
      c.restore();
    }
  },
  drawOver(c, time) {
    const now = performance.now();
    // 🌟 무적 / 🧱 철벽: 내 둘레 빛
    if ((Game.buffs.aegis || 0) > now || (Game.buffs.wall || 0) > now) {
      const gold = (Game.buffs.aegis || 0) > now;
      c.save();
      c.globalAlpha = 0.35 + 0.15 * Math.sin(time * 8);
      c.strokeStyle = gold ? '#ffd54f' : '#90a4ae';
      c.fillStyle = gold ? 'rgba(255,213,79,.18)' : 'rgba(144,164,174,.15)';
      c.lineWidth = 3;
      c.beginPath(); c.ellipse(Player.x, Player.y - 12, 17, 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    }
    for (const f of this.fx) {
      const p = f.t / f.life;
      if (f.kind === 'bolt') {
        c.save();
        c.globalAlpha = 1 - p * 0.8;
        for (const [w, col] of [[6, 'rgba(129,212,250,.5)'], [2.2, '#ffffff']]) {
          c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round';
          c.beginPath();
          f.pts.forEach(([x, y], i) => {
            if (!i) { c.moveTo(x, y); return; }
            const [px, py] = f.pts[i - 1];
            for (let s = 1; s <= 4; s++) {
              const q = s / 4, j = s < 4 ? Math.sin(f.seed + i * 7 + s * 3 + time * 40) * 5 : 0;
              c.lineTo(px + (x - px) * q + j, py + (y - py) * q - j);
            }
          });
          c.stroke();
        }
        c.restore();
      } else if (f.kind === 'drop') {
        // 하늘에서 떨어지는 화살
        c.save();
        c.globalAlpha = 1 - p * 0.5;
        c.strokeStyle = '#5d4037'; c.lineWidth = 2;
        const yy = f.y - 40 * (1 - p);
        c.beginPath(); c.moveTo(f.x, yy - 12); c.lineTo(f.x, yy); c.stroke();
        c.restore();
      }
    }
  },
};

// ============================================================
// 💎 Loot — 내 화면에만 떨어지는 전리품 장비 (여럿이 할 때도 각자 따로). 걸어가면 줍는다
// ============================================================
const Loot = {
  list: [],
  // 등급 고르기: min 이상, boost 클수록 좋은 등급
  roll(min = 0, boost = 0) {
    const w = [55, 30, 12 + boost, 3 + boost * 0.6];
    for (let i = 0; i < min; i++) w[i] = 0;
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 4; i++) if ((r -= w[i]) <= 0) return i;
    return 3;
  },
  drop(x, y, rar) {
    const g = makeGear(rar), a = Math.random() * Math.PI * 2, d = randFloat(10, 26);
    let tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.7;
    if (!World.canStand(tx, ty, 6)) { tx = x; ty = y; }
    this.list.push({ g, x0: x, y0: y, x: tx, y: ty, t: 0, phase: Math.random() * 6 });
    if (this.list.length > 40) this.list.shift();
    if (rar >= 2) Floaters.add(tx, ty - 30, rar === 3 ? '🌟' : '✨', 20);
    if (rar === 3) { Sfx.success(); Render.shake(0.2, 2); }
  },
  // 동물/보스를 잡았다 (보스는 꼭 희귀 이상 하나)
  onKill(m) {
    if (!m.def.hp) return; // 다른 사람 캐릭터를 쓰러뜨림 (놀이): 없음
    const x = m.x ?? Player.x, y = m.y ?? Player.y, st = World.stageAtPx(x, y);
    if (m.def.boss) { this.drop(x, y, this.roll(2, 10 + st * 1.5)); return; }
    if (Math.random() < CONFIG.LOOT_CHANCE) this.drop(x, y, this.roll(0, m.def.hp * 0.5 + st * 1.5));
  },
  // 🎁 미로 보물 상자: 마법 이상 n개
  chest(x, y, n) { for (let i = 0; i < n; i++) this.drop(x, y, this.roll(1, 10)); },
  update(dt) {
    for (const l of this.list) l.t += dt;
    if (Game.state !== 'play') return;
    for (const l of [...this.list]) {
      if (l.t < 0.6 || Math.hypot(l.x - Player.x, l.y - Player.y) > 18) continue;
      if (!Game.addGear(l.g)) {
        if (!this.fullT || performance.now() - this.fullT > 4000) { this.fullT = performance.now(); Sfx.soft(); toast(tr('🎒 장비가 꽉 찼어요! ⚒️ 대장간 앞 공룡에게 가서 분해해요', '🎒 Gear is full! Visit the dinosaur by the ⚒️ forge')); }
        continue;
      }
      this.list.splice(this.list.indexOf(l), 1);
      const id = `g:${l.g.u}`, def = gearDef(id), R = RARITY[l.g.r], up = Game.better(id);
      if (l.g.r >= 2) Sfx.gain(); else Sfx.pickup();
      Floaters.add(l.x, l.y - 24, itemNames(def).main, 13, { num: true, color: R.c, life: 1.3, vx: 0 });
      toast(`${iconHtml(def)} <b class="rar-name rar${l.g.r}">${itemNames(def).main}</b> ${up ? '⬆️' : ''}`);
      Game.renderInventory();
    }
  },
};

const Floaters = {
  list: [],
  add(x, y, text, size = 16, opt = {}) { this.list.push({ x, y, text, size, t: 0, life: 0.9, ...opt }); },
  update(dt) {
    for (const f of this.list) f.t += dt;
    this.list = this.list.filter(f => f.t < f.life);
  },
};

// ============================================================
// Player
// ============================================================
const Player = {
  x: 0,
  y: 0,
  dir: 'down',
  moving: false,
  walkT: 0,
  stepT: 0,
  stepLeft: false,
  swingT: 0,
  invulnT: 0,
  hitT: 0,
  knock: { x: 0, y: 0, t: 0 },

  reset() {
    this.x = World.spawn.x;
    this.y = World.spawn.y;
    this.dir = 'down';
    this.knock = { x: 0, y: 0, t: 0 };
  },

  canStand(x, y) { return World.canStand(x, y); },

  unstuck() {
    const cx = Math.floor(this.x / T), cy = Math.floor(this.y / T);
    for (let d = 1; d <= 20; d++) {
      let best = null;
      for (let ty = cy - d; ty <= cy + d; ty++) {
        for (let tx = cx - d; tx <= cx + d; tx++) {
          if (Math.max(Math.abs(tx - cx), Math.abs(ty - cy)) !== d) continue;
          const x = tx * T + T / 2, y = ty * T + T / 2;
          if (!this.canStand(x, y)) continue;
          const dist = Math.hypot(x - this.x, y - this.y);
          if (!best || dist < best.dist) best = { x, y, dist };
        }
      }
      if (best) { this.x = best.x; this.y = best.y; this.knock.t = 0; return; }
    }
  },

  emote: '',
  emoteT: 0,
  happyT: 0, // 기쁜 얼굴 남은 시간
  hurtT: 0,  // 아픈 얼굴 남은 시간
  jumpT: 0,
  sayText: '',
  sayT: 0,
  saySeq: 0,

  update(dt) {
    this.invulnT = Math.max(0, this.invulnT - dt);
    this.hitT = Math.max(0, this.hitT - dt);
    this.emoteT = Math.max(0, this.emoteT - dt);
    this.happyT = Math.max(0, this.happyT - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.jumpT = Math.max(0, this.jumpT - dt);
    this.sayT = Math.max(0, this.sayT - dt);
    // 설 수 없는 곳에 갇혔으면 (다른 사람이 발밑 다리를 캔 경우 등) 가장 가까운 땅으로
    if (!this.canStand(this.x, this.y)) this.unstuck();
    if (Game.planting && this.knock.t <= 0) { this.moving = false; return; } // 🥕 심는 동안은 제자리
    if (this.knock.t > 0) {
      this.knock.t -= dt;
      const kx = this.x + this.knock.x * dt, ky = this.y + this.knock.y * dt;
      if (this.canStand(kx, this.y)) this.x = kx;
      if (this.canStand(this.x, ky)) this.y = ky;
    }
    if (this.dash) { Skills.dashStep(dt); return; }
    const v = Input.vector();
    this.moving = v.x !== 0 || v.y !== 0;
    this.swingT = Math.max(0, this.swingT - dt);
    if (!this.moving) { this.stepT = 0; return; }
    this.walkT += dt;
    // 걸을 때 발밑 먼지 (점프 중에는 없다)
    if ((Particles.dustT -= dt) <= 0 && !(this.jumpT > 0)) { Particles.dustT = 0.16; Particles.dust(this.x, this.y + 6); }
    if (Math.abs(v.x) > Math.abs(v.y)) this.dir = v.x < 0 ? 'left' : 'right';
    else this.dir = v.y < 0 ? 'up' : 'down';
    const speed = CONFIG.PLAYER_SPEED * T * (Game.buffLeft('speed') > 0 ? 1.5 : 1) * (1 + Game.stats().spd / 100); // 🏃 달리기 물약, 👟 장비
    const nx = this.x + v.x * speed * dt;
    if (this.canStand(nx, this.y)) this.x = nx;
    const ny = this.y + v.y * speed * dt;
    if (this.canStand(this.x, ny)) this.y = ny;
    this.stepT -= dt;
    if (this.stepT <= 0) {
      this.stepT = CONFIG.STEP_SEC;
      this.stepLeft = !this.stepLeft;
      Sfx.step(this.stepLeft);
    }
  },
};

// ============================================================
// Multi — 원격 여럿이 하기. 모두 같은 규칙으로 논다 (체력, 가방, 무기, 단어 카드는 각자 기기에).
//         방을 만든 기기(host)가 세상(아이템, 몬스터, 보스)을 돌리고, 들어온 기기(guest)는
//         줍기/때리기를 이벤트로 알린다. 캐고 놓은 맵 칸은 누구나 방에 바로 기록한다. 통신은 net.js (Firebase)
// ============================================================
const DIRS = ['up', 'down', 'left', 'right'];
// 캐릭터 모양 (기기마다 하나를 고른다. 시작 화면 🎨 로 바꾸기)
const LOOKS = [
  { shirt: '#2fb5c8', hair: '#5a3a1e', pants: '#3949ab', hat: null },
  { shirt: '#e53935', hair: '#212121', pants: '#37474f', hat: { type: 'cap', color: '#1e88e5' } },
  { shirt: '#43a047', hair: '#8d5524', pants: '#5d4037', hat: { type: 'band', color: '#fdd835' } },
  { shirt: '#8e24aa', hair: '#f4c542', pants: '#283593', hat: { type: 'crown' }, style: 'long' },
  { shirt: '#fb8c00', hair: '#3e2723', pants: '#455a64', hat: { type: 'beanie', color: '#c62828' } },
  { shirt: '#f06292', hair: '#6d4c41', pants: '#4527a0', hat: null, style: 'pigtail' },
  { shirt: '#fdd835', hair: '#212121', pants: '#2e7d32', hat: null },
  { shirt: '#1e88e5', hair: '#bf360c', pants: '#212121', hat: { type: 'band', color: '#e53935' } },
  { shirt: '#ec407a', hair: '#4e342e', pants: '#5c6bc0', hat: null, style: 'long' },
  { shirt: '#26a69a', hair: '#212121', pants: '#6d4c41', hat: { type: 'wreath' }, style: 'bob' },
  { shirt: '#ffb74d', hair: '#8d6e63', pants: '#3949ab', hat: { type: 'band', color: '#f06292' }, style: 'long' },
];
// 그림 캐릭터 (이미지 생성으로 만든 머리/몸/다리 부품, sprites/chars/<id>). h: 게임 속 키 (월드 px)
// hair: 머리색 고정 (지율), fixed: 색 안 바꿈 (공주 드레스)
// 그림을 받는 동안에는 그리지 않는다 (예전 코드 캐릭터 drawChibi 는 그림을 끝내 못 받았을 때만)
// torso / arm: 옆모습 몸 그림에서 몸통 [왼쪽, 위, 오른쪽, 아래] 과 팔 (0~1). 옆에서 본 갑옷은 몸통에만 입히고 팔은 그 위로
const HERO_SETS = {
  jiyul: { h: 34, hair: '#212121', torso: [0.06, 0.04, 0.95, 0.95], arm: [0.45, 0.3, 0.8, 1] },
  princess: { h: 32, fixed: true, torso: [0.25, 0, 0.73, 0.6], arm: [0.375, 0.04, 0.635, 0.72] },
  boy: { h: 38, torso: [0.09, 0.05, 1, 0.94], arm: [0.47, 0.32, 0.87, 1] },
  girl: { h: 38, torso: [0, 0, 0.56, 0.82], arm: [0.235, 0.2, 0.475, 1] },
};
function heroSetFor(name, gender) {
  const n = String(name || '').trim();
  if (gender === 'f') return n === '해인' ? 'princess' : 'girl';
  if (gender !== 'm' && n === '해인') return 'princess';
  return n === '지율' ? 'jiyul' : 'boy'; // 아직 안 골랐어도 그림 캐릭터로
}
const Hero = {
  sets: {},
  // 다 받았으면 그 세트, 아니면 null (처음 부르면 받기 시작)
  get(id) {
    let s = this.sets[id];
    if (!s) {
      s = this.sets[id] = { ok: false, bad: false, info: null, cache: new Map() };
      this.load(id, s);
    }
    return s.ok ? s : null;
  },
  // 받는 중이면 true: 몸을 그리지 않고 기다린다
  waiting(id) { return !!(id && HERO_SETS[id]) && !this.get(id) && !this.sets[id].bad; },
  load(id, s) {
    {
      const dir = `sprites/chars/${id}/`;
      const load = f => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = `${dir}${f}?v=${ART_V}`; });
      fetch(`${dir}hero.json?v=${ART_V}`).then(r => r.json()).then(async info => {
        const jobs = [], parts = [];
        for (const v of Object.values(info)) {
          for (const p of Object.values(v)) if (p && p.img) parts.push(p);
          if (v.faces) parts.push(...Object.values(v.faces)); // 표정 머리 (기쁨/아픔)
        }
        for (const p of parts) {
          p.lay = {};
          jobs.push(load(p.img).then(i => { p.im = i; }));
          for (const [k, f] of Object.entries(p.layers)) jobs.push(load(f).then(i => { p.lay[k] = i; }));
        }
        await Promise.all(jobs);
        s.info = info;
        s.ok = true;
        if (Game.state === 'title') Render.drawLookPreview();
      }).catch(err => { console.warn('[Hero] 그림을 못 받음, 8초 뒤 다시', id, err); s.bad = true; setTimeout(() => this.load(id, s), 8000); });
    }
  },
  // 부품 하나를 옷 색으로 칠해서 담아 둔다. fx: '' | 'dark' (옆모습 뒤쪽 다리) | 'red' (맞음)
  part(s, p, col, fx) {
    const key = p.img + (col ? col.shirt + col.pants + col.hair : '') + fx;
    let cv = s.cache.get(key);
    if (cv) return cv;
    const W = p.im.width, H = p.im.height;
    cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    if (col) for (const [k, im] of Object.entries(p.lay)) {
      const t = document.createElement('canvas');
      t.width = W; t.height = H;
      const g = t.getContext('2d');
      g.drawImage(im, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = col[k]; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
      c.drawImage(t, 0, 0);
    }
    else for (const im of Object.values(p.lay)) c.drawImage(im, 0, 0);
    c.drawImage(p.im, 0, 0);
    if (fx) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = fx === 'red' ? 'rgba(255,60,60,.55)' : 'rgba(40,20,10,.16)';
      c.fillRect(0, 0, W, H);
    }
    s.cache.set(key, cv);
    return cv;
  },
  // 옆모습 몸 + 갑옷: 몸통 모양 안에만 갑옷을 입히고, 소매와 팔은 그 위에 다시 그린다
  vested(s, p, col, fx, cfg) {
    const base = this.part(s, p, col, fx), pic = itemPic('VEST_BACK');
    if (!pic.ok) return base;
    const key = 'vest|' + p.img + (col ? col.shirt + col.pants + col.hair : '') + fx;
    let cv = s.cache.get(key);
    if (cv) return cv;
    const W = base.width, H = base.height, [l, t, rt, b] = cfg.torso, [al, at, ar, ab] = cfg.arm;
    cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.drawImage(base, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.drawImage(fx === 'red' ? this.red('VEST_BACK', pic) : pic.canvas, l * W, t * H, (rt - l) * W, (b - t) * H);
    g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.roundRect(al * W, at * H, (ar - al) * W, (ab - at) * H + 2, [(ar - al) * W * 0.4, (ar - al) * W * 0.4, 0, 0]); g.clip();
    g.drawImage(base, 0, 0);
    s.cache.set(key, cv);
    return cv;
  },
  // 맞았을 때 빨개진 옷 그림
  red(name, p) {
    this.reds = this.reds || {};
    if (this.reds[name]) return this.reds[name];
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = p.canvas.width; cv.height = p.canvas.height;
    g.drawImage(p.canvas, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,60,60,.55)'; g.fillRect(0, 0, cv.width, cv.height);
    return (this.reds[name] = cv);
  },
  // 월드 좌표 (gy = 발바닥). 그림이 아직 없으면 false (예전 캐릭터로)
  draw(c, x, gy, dir, e, look, wear, hat, flash, id) {
    const s = id && HERO_SETS[id] && this.get(id);
    if (!s) return false;
    const cfg = HERO_SETS[id], view = dir === 'up' ? 'back' : dir === 'down' ? 'front' : 'side';
    const V = s.info[view], k = cfg.h / -s.info.front.head.y;
    const vest = wear.includes('vest'), boots = wear.includes('boots'), acc = wear.find(id => ITEMS[id]?.slot === 'acc');
    const col = cfg.fixed ? null : { shirt: look.shirt, pants: look.pants, hair: cfg.hair || look.hair };
    const fx = flash ? 'red' : '';
    const mv = e.moving, w = mv ? Math.sin((e.walkT || 0) * 12) : 0;
    const now = performance.now() / 1000;
    const bob = mv ? Math.abs(w) * 4 : Math.sin(now * 1.7) * 1.2;
    c.save();
    c.translate(x, gy);
    if (dir === 'right') c.scale(-1, 1); // 옆모습은 왼쪽 보기 그림, 오른쪽은 거울로
    c.scale(k, k);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    // 👕 입은 것: 가방 그림과 같은 그림을 몸에 맞춰 그린다 (가운데 x, 위 y, 폭, 높이)
    const put = (name, cx, top, gw, gh) => { const p = itemPic(name); if (p.ok) c.drawImage(flash ? this.red(name, p) : p.canvas, cx - gw / 2, top, gw, gh); };
    const boot = (cx, bottom, bw, flip) => { c.save(); c.translate(cx, 0); if (flip) c.scale(-1, 1); put('BOOT', 0, bottom - 46, bw, 46); c.restore(); }; // 왼쪽을 보는 한 짝
    // 다리: 앞/뒤는 왼다리 오른다리를 번갈아 들고, 옆은 엉덩이를 축으로 앞뒤로 흔든다
    const L = V.legs;
    if (view === 'side') {
      const hx = L.x + L.w / 2, hy = L.y + 6, a = w * 0.22;
      for (const [ang, f] of [[a, 'dark'], [-a, '']]) {
        c.save();
        c.translate(hx, hy); c.rotate(ang); c.translate(-hx, -hy);
        c.drawImage(this.part(s, L, col, fx || f), L.x, L.y, L.w, L.h);
        if (boots) boot(L.x + L.w * 0.45, L.y + L.h + 3, 52);
        c.restore();
      }
    } else {
      const img = this.part(s, L, col, fx);
      for (const sd of [-1, 1]) {
        const lift = Math.max(0, w * sd) * 8;
        c.save();
        c.beginPath();
        if (sd < 0) c.rect(L.x - 2, L.y - 15, -L.x + 2, L.h + 18); else c.rect(0, L.y - 15, L.x + L.w + 2, L.h + 18);
        c.clip();
        c.drawImage(img, L.x, L.y - lift, L.w, L.h - lift * 0.3);
        c.restore();
        if (boots) boot(L.x + L.w / 2 + sd * L.w * 0.25, L.y + L.h + 3 - lift * 1.3, 44, sd > 0);
      }
    }
    const B = V.body;
    const side = view === 'side', bx = B.x + B.w * (side ? cfg.torso[0] * 0.7 + cfg.torso[2] * 0.3 : 0.5);
    c.drawImage(side && vest ? this.vested(s, B, col, fx, cfg) : this.part(s, B, col, fx), B.x, B.y - bob, B.w, B.h);
    if (vest && !side) put(view === 'back' ? 'VEST_BACK' : 'VEST', bx, B.y + 2 - bob, B.w * 0.72, B.h * 1.06);
    if (acc && acc !== 'ring' && view !== 'back') { // 📿 목걸이: 줄 위쪽은 턱에 가려진다
      put(ITEMS[acc].icon, bx, B.y - 13 - bob, side ? 34 : 50, 54);
    }
    if (acc === 'ring' && view === 'front') put('RING', B.x + 7, B.y + B.h * 0.72 - bob, 27, 27); // 💍 손에
    // 머리: 목을 축으로 살짝 까딱. 아프면/기쁘면 그 표정 머리로 (뒷모습은 그대로)
    const face = heroFace(e), Hd = (face && V.faces && V.faces[face]) || V.head, tilt = mv ? w * 0.035 : Math.sin(now * 1.3) * 0.02;
    c.translate(0, V.neck - bob * 1.1); c.rotate(tilt); c.translate(0, -V.neck);
    c.drawImage(this.part(s, Hd, col, fx), Hd.x, Hd.y, Hd.w, Hd.h);
    // 쓴 모자/왕관: 머리 꼭대기에 (예전 캐릭터 모자 그림을 머리 크기에 맞게 키워서)
    if (hat) {
      c.translate(0, Hd.y + Hd.h * 0.12);
      const hk = (Hd.w / 1.75) / 10.5;
      c.scale(hk, hk);
      c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 0.6;
      const OL = flash ? '#b71c1c' : '#5a4032';
      Render.drawChibiHat(c, hat, 8.4, view === 'side', view === 'back', v => (flash ? '#ff6b6b' : v), OL);
    }
    c.restore();
    return true;
  },
};
// 🌞🌙 밤낮: 시계(Date.now) 로 정해서 모든 기기가 같은 시간이다 (서버 없이도 맞는다)
// 마인크래프트처럼 20분 한 바퀴: 낮 10분 → 노을 1분 30초 → 밤 7분 → 새벽 1분 30초
const DayNight = {
  CYCLE: 20 * 60 * 1000,
  DAY: 0.5, DUSK: 0.075, NIGHT: 0.35, // 나머지 0.075 는 새벽
  phase() { return (Date.now() % this.CYCLE) / this.CYCLE; },
  // { dark: 0 낮 ~ 1 한밤, glow: 노을/새벽 붉은 빛 0~1, moon: 밤 쪽이면 true }
  state() {
    const p = this.phase(), smooth = t => t * t * (3 - 2 * t);
    const a = this.DAY, b = a + this.DUSK, c = b + this.NIGHT;
    if (p < a) return { dark: 0, glow: 0, moon: false };
    if (p < b) { const t = (p - a) / this.DUSK; return { dark: smooth(t), glow: Math.sin(Math.PI * t), moon: t > 0.5 }; }
    if (p < c) return { dark: 1, glow: 0, moon: true };
    const t = (p - c) / (1 - c);
    return { dark: 1 - smooth(t), glow: Math.sin(Math.PI * t), moon: t < 0.5 };
  },
  // 내가 있는 맵의 밤낮 (화면용): 🏘️ 마을 · 🏝️ 섬마을 · 🎬 영화관은 늘 낮. 시계와 다른 맵의 밤 (밤 몬스터) 은 그대로
  here() { return [MAP.VILLAGE, MAP.ISLE, MAP.CINE].includes(World.stageAtPx(Player.x, Player.y)) ? { dark: 0, glow: 0, moon: false } : this.state(); },
};

// ============================================================
// 🏨 Inn — 집 안: 위에서 본 여관. 복도 + 방 4개 (방마다 침대). 걸어서 (또는 방을 눌러서) 빈 방 침대에 들어가면
// 이불을 덮고 쿨쿨 (SLEEP_SEC 초) → HP · MP 가득. 다른 사람이 자는 방은 문이 닫혀 있고 이름이 붙는다
// ============================================================
const Inn = {
  W: 560, H: 380, SC: 1.35, // 캐릭터 크기 (장면 안)
  ROOM_COL: ['#90caf9', '#f48fb1', '#a5d6a7', '#ffcc80'], // 방마다 이불 색
  FLOOR_COL: ['#e3f2fd', '#fce4ec', '#e8f5e9', '#fff3e0'],
  rooms() {
    return [0, 1, 2, 3].map(i => {
      const x = 20 + i * 130;
      return { i, x, y: 20, w: 130, h: 200, dx: x + 65, bed: { x: x + 30, y: 34, w: 70, h: 104 } };
    });
  },
  // 막힌 곳 (네모 [x, y, w, h]): 벽, 문 닫힌 방, 침대
  walls(beds) {
    const t = 10, L = [[10, 10, 540, t], [10, 10, t, 360], [540, 10, t, 360], [10, 360, 240, t], [310, 360, 240, t]];
    for (const r of this.rooms()) {
      L.push([r.x, 214, r.w / 2 - 24, t], [r.dx + 24, 214, r.w / 2 - 24, t]);
      if (beds[r.i]) L.push([r.dx - 24, 214, 48, t]); // 누가 자고 있다: 문 닫힘
      L.push([r.bed.x, r.bed.y, r.bed.w, r.bed.h]);
      if (r.i) L.push([r.x - 5, 10, 10, 214]); // 방 사이 벽
    }
    return L;
  },
  hit(x, y, L) { return L.some(([wx, wy, ww, wh]) => x + 9 > wx && x - 9 < wx + ww && y + 2 > wy && y - 10 < wy + wh); },
  run() {
    return new Promise(done => {
      const ov = document.createElement('div');
      ov.className = 'overlay inn-overlay';
      ov.innerHTML = `<div class="inn-box"><h2>🏨 ${tr('우리 집 여관', 'Our house inn')} <small>${tr('빈 방 침대로 걸어가거나 방을 눌러요 · 1~4', 'Walk to an empty bed or tap a room · 1-4')}</small></h2>` +
        `<canvas class="inn-cv"></canvas><p class="inn-msg"></p><button class="inn-out" data-out="1">🚪 ${tr('나가기', 'Leave')} (Esc)</button></div>`;
      document.body.appendChild(ov);
      const cv = ov.querySelector('canvas'), dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext('2d');
      cv.width = this.W * dpr; cv.height = this.H * dpr;
      const me = { x: 280, y: 345, dir: 'up', moving: false, walkT: 0 };
      const keys = new Set();
      let route = [], sleepAt = 0, raf = 0, last = performance.now(), msg = '';
      const finish = slept => {
        cancelAnimationFrame(raf);
        removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true);
        ov.remove();
        done(slept);
      };
      // 방으로 가는 길: 복도 → 그 방 문 → 침대 앞
      const goRoom = i => {
        if (sleepAt) return;
        const r = this.rooms()[i], beds = Game.bedsNow();
        if (beds[i]) { Sfx.soft(); msg = `🔒 ${i + 1}${tr('호실은', '')} ${beds[i].name} ${tr('이(가) 자고 있어요', 'is sleeping there')}`; return; }
        const inRoom = me.y < 214 ? this.rooms().find(q => me.x > q.x && me.x < q.x + q.w) : null;
        route = [];
        if (inRoom && inRoom.i !== i) route.push({ x: inRoom.dx, y: 200 }, { x: inRoom.dx, y: 280 });
        else if (!inRoom) route.push({ x: me.x, y: 280 });
        route.push({ x: r.dx, y: 280 }, { x: r.dx, y: 190 }, { x: r.bed.x + r.bed.w / 2, y: r.bed.y + r.bed.h + 14 });
        msg = '';
      };
      const kd = e => {
        e.stopImmediatePropagation();
        if (['Escape', 'KeyQ'].includes(e.code)) { e.preventDefault(); if (!sleepAt) finish(false); return; }
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0 && !e.repeat) { goRoom(n); return; }
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { const f = Game.bedsNow().findIndex(o => !o); if (f >= 0) goRoom(f); e.preventDefault(); return; }
        if (KEYMAP[e.code]) { keys.add(e.code); route = []; e.preventDefault(); }
      };
      const ku = e => { keys.delete(e.code); };
      addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
      ov.addEventListener('pointerdown', e => {
        if (e.target.closest('[data-out]')) { e.preventDefault(); if (!sleepAt) finish(false); return; }
        if (e.target !== cv) return;
        e.preventDefault();
        const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * this.W / b.width, y = (e.clientY - b.top) * this.H / b.height;
        const r = this.rooms().find(q => x > q.x && x < q.x + q.w && y > q.y && y < 222);
        if (r) goRoom(r.i);
        else if (y > 320 && Math.abs(x - 280) < 50) route = [{ x: 280, y: 380 }];
        else route = [{ x: clamp(x, 30, 530), y: clamp(y, 240, 350) }];
      });
      const frame = now => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const beds = Game.bedsNow(), L = this.walls(beds);
        // 움직이기: 키보드 / 갈 길
        let vx = 0, vy = 0;
        if (!sleepAt) {
          for (const k of keys) { const m = KEYMAP[k]; if (m) { vx += m[0]; vy += m[1]; } }
          if (!vx && !vy && route.length) {
            const g = route[0], dx = g.x - me.x, dy = g.y - me.y, d = Math.hypot(dx, dy);
            if (d < 4) route.shift(); else { vx = dx / d; vy = dy / d; }
          }
        }
        const d = Math.hypot(vx, vy);
        me.moving = d > 0;
        if (d) {
          const sp = 150 * dt / d, nx = me.x + vx * sp, ny = me.y + vy * sp;
          if (!this.hit(nx, me.y, L)) me.x = nx;
          if (!this.hit(me.x, ny, L)) me.y = ny;
          me.walkT += dt;
          me.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up';
        }
        // 침대에 닿았다: 빈 방이면 이불 덮고 쿨쿨
        if (!sleepAt) for (const r of this.rooms()) {
          const bd = r.bed;
          if (me.x > bd.x - 6 && me.x < bd.x + bd.w + 6 && me.y > bd.y && me.y < bd.y + bd.h + 18 && !beds[r.i]) {
            Game.bed = r.i; sleepAt = now; route = []; keys.clear();
            Sfx.click();
            if (Store.settings.lang !== 'en') Speech.speak('쿨쿨, 잘 자요!', 'ko');
          }
        }
        // 문 밖으로 나가면 끝
        if (!sleepAt && me.y > 368) { finish(false); return; }
        if (sleepAt && now - sleepAt >= SLEEP_SEC * 1000) { finish(true); return; }
        this.draw(c, dpr, Game.bedsNow(), me, sleepAt ? (now - sleepAt) / 1000 / SLEEP_SEC : 0, now / 1000);
        ov.querySelector('.inn-msg').textContent = sleepAt ? `💤 ${tr('쿨쿨... 자고 일어나면 HP · MP 가 가득!', 'Zzz... wake up with full HP · MP!')}` : msg;
        ov.querySelector('.inn-out').disabled = !!sleepAt;
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    });
  },
  // 사람 그리기 (장면 안, 조금 크게)
  person(c, x, y, look, wear, e, sc = this.SC) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    const hat = { crown: { type: 'crown' }, hat: { type: 'leather' } }[wear.find(id => ITEMS[id]?.slot === 'head')] || look.hat;
    if (!Hero.waiting(look.hero) && !Hero.draw(c, 0, 0, e.dir, e, look, wear, hat, false, look.hero)) Render.drawChibi(c, 0, 0, e.dir, e, look, wear, hat, false);
    c.restore();
  },
  draw(c, dpr, beds, me, sleepK, t) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, this.W, this.H);
    const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const round = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    // 복도 마루
    rect(10, 10, 540, 360, '#d7b98e');
    c.strokeStyle = 'rgba(120,80,40,.25)'; c.lineWidth = 1;
    for (let y = 230; y < 360; y += 16) { c.beginPath(); c.moveTo(20, y); c.lineTo(540, y); c.stroke(); }
    // 복도 카펫 + 입구 매트
    round(40, 262, 480, 40, 10, '#c62828'); round(46, 268, 468, 28, 8, '#e57373');
    round(250, 330, 60, 26, 6, '#8d6e63');
    // 방
    for (const r of this.rooms()) {
      const o = beds[r.i], bd = r.bed;
      rect(r.x, r.y, r.w, 200, this.FLOOR_COL[r.i]);
      round(r.x + 14, 150, r.w - 28, 46, 14, shade(this.FLOOR_COL[r.i], 0.88)); // 러그
      rect(r.x + 50, 12, 30, 8, '#81d4fa'); // 창문
      // 작은 탁자 + 등
      round(r.x + 104, 44, 18, 18, 3, '#a1887f');
      c.fillStyle = `rgba(255,236,150,${0.35 + 0.15 * Math.sin(t * 2 + r.i)})`; c.beginPath(); c.arc(r.x + 113, 50, 12, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe082'; c.beginPath(); c.arc(r.x + 113, 50, 5, 0, Math.PI * 2); c.fill();
      // 침대: 머리판 · 요 · 베개
      round(bd.x - 4, bd.y - 6, bd.w + 8, 14, 5, '#795548');
      round(bd.x, bd.y, bd.w, bd.h, 8, '#8d6e63');
      round(bd.x + 4, bd.y + 4, bd.w - 8, bd.h - 8, 6, '#fafafa');
      round(bd.x + 12, bd.y + 8, bd.w - 24, 20, 8, '#fffde7');
      const sleeper = o ? o : null, mine = o && o.me;
      if (sleeper) {
        // 이불 덮고 자는 사람: 머리는 베개에, 몸은 이불 속
        c.save(); c.beginPath(); c.rect(bd.x, bd.y - 40, bd.w, 86); c.clip();
        this.person(c, bd.x + bd.w / 2, bd.y + 70 + Math.sin(t * 2) * 0.8, sleeper.look, sleeper.wear, { dir: 'down', moving: false, walkT: 0 });
        c.restore();
      }
      // 이불 (자면 덮고, 아니면 개어 둔 것처럼 아래쪽에)
      const top = sleeper ? bd.y + 44 + Math.sin(t * 2) * 1.2 : bd.y + 70;
      round(bd.x + 2, top, bd.w - 4, bd.y + bd.h - 2 - top, 8, this.ROOM_COL[r.i]);
      c.strokeStyle = shade(this.ROOM_COL[r.i], 0.8); c.lineWidth = 2;
      c.beginPath(); c.moveTo(bd.x + 6, top + 8); c.lineTo(bd.x + bd.w - 6, top + 8); c.stroke();
      if (sleeper) {
        c.font = `${14 + 3 * Math.sin(t * 3)}px ${FONT_EMOJI}`; c.textAlign = 'center';
        c.fillText('💤', bd.x + bd.w + 6, bd.y + 10 - ((t * 12) % 10));
        c.font = `900 11px ${FONT_UI}`; c.lineWidth = 3; c.strokeStyle = '#fff'; c.fillStyle = mine ? '#1565c0' : '#6a1b9a';
        c.strokeText(sleeper.name, r.dx, bd.y + bd.h + 24); c.fillText(sleeper.name, r.dx, bd.y + bd.h + 24);
        if (mine) { round(r.x + 20, bd.y + bd.h + 32, r.w - 40, 7, 3, 'rgba(0,0,0,.15)'); round(r.x + 20, bd.y + bd.h + 32, (r.w - 40) * Math.min(1, sleepK), 7, 3, '#66bb6a'); }
      }
      // 방 번호 팻말 (복도 쪽)
      round(r.dx - 22, 228, 44, 18, 6, o ? '#7e57c2' : '#fff8e1');
      c.font = `900 11px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o ? '#fff' : '#5d4037';
      c.fillText(o ? `${r.i + 1} 💤` : `${r.i + 1}${tr('호실', '')}`, r.dx, 237.5);
      c.textBaseline = 'alphabetic';
    }
    // 벽 (나무 벽 + 윗면 밝게), 닫힌 문
    for (const [x, y, w, h] of this.walls(beds)) {
      if (h > 60 && w > 50) continue; // 침대는 벽이 아니다
      if (h === 104) continue;
      rect(x, y, w, h, '#6d4c41'); rect(x, y, w, Math.min(3, h), '#a1887f');
    }
    for (const r of this.rooms()) if (beds[r.i]) { rect(r.dx - 24, 214, 48, 10, '#a1887f'); c.fillStyle = '#ffd54f'; c.beginPath(); c.arc(r.dx + 16, 219, 2, 0, Math.PI * 2); c.fill(); }
    // 입구
    c.font = `900 11px ${FONT_UI}`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(`🚪 ${tr('나가기', 'Exit')}`, 280, 348);
    // 나 (자는 중이면 침대에 그렸다)
    if (Game.bed < 0) this.person(c, me.x, me.y, Multi.myLook(), wornList(Game.equip), me);
  },
};

// ============================================================
// 🎬 Cinema — 마을 서문 밖 영화관 맵 (MAP.CINE) 한가운데 건물. 문으로 들어가면 안이 나오고 (여관처럼 따로 그린 장면), 자리에 앉으면 유튜브 영상이 크게 나온다.
// 영상은 게임 그림 속에 그리지 않고 진짜 재생기(iframe)를 화면 위에 올린다: 원래 화질 그대로. 양옆 커튼 · 아래 의자는 영상을 가리지 않는다.
// 영상 목록: movies.txt (부모가 고른 것만). 같이 보기: 저마다 "무엇을 몇 초째 보는지"를 소식(cn)에 실어 보내고, 늦게 앉으면 그 장면부터
// 상영 영상은 MOVIE_MIN 분마다 차례로 바뀐다 (시계로 정하니 모든 기기가 같다). 이미 보던 영상은 끝까지 나온다
// ============================================================
const MOVIE_MIN = 10;
const SEATS = [0, 1].flatMap(row => [-225, -150, -75, 75, 150, 225].map(x => ({ x, y: row ? 474 : 386, row })));
const CINE_SIGN = [0, 0.36]; // 건물 그림에서 간판 가운데 (가운데에서 옆으로, 위에서 아래로)
const Cinema = {
  on: false, list: [], seat: -1, me: null, vid: null, playing: false, pos: 0, wasIn: true, out: null, cost: 3,

  // movies.txt: 한 줄에 하나 "유튜브주소 제목". 빈 줄과 # 줄은 건너뛴다
  async load() {
    try {
      const res = await fetch('movies.txt', { cache: 'no-cache' });
      if (!res.ok) return;
      this.list = (await res.text()).split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => {
        const m = l.match(/^(\S*(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})\S*)\s*(.*)$/);
        return m && { id: m[2], ko: m[3] || '🎬' };
      }).filter(Boolean);
    } catch (err) { console.log('[Cinema] movies.txt 못 읽음', err); }
  },
  movie(id) { return this.list.find(m => m.id === id) || null; },
  now() { return this.list.length ? this.list[Math.floor(Date.now() / (MOVIE_MIN * 60000)) % this.list.length] : null; }, // 지금 상영하는 영상
  thumbs: {},
  thumb(id) { let i = this.thumbs[id]; if (!i) { i = this.thumbs[id] = new Image(); i.src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`; } return i.complete && i.naturalWidth ? i : null; },

  // ---------- 건물 (World.cinema). 문 칸을 밟으면 들어간다 ----------
  inSite(tx, ty) { const d = World.cinema && World.cinema.door; return !!d && ty === d.y && tx >= d.x && tx < d.x + d.w; },
  check() {
    const inside = this.inSite(Math.floor(Player.x / T), Math.floor(Player.y / T));
    if (inside && !this.wasIn && !Buddy.on) { this.enter(); return; }
    this.wasIn = inside;
    if (!inside) this.out = { x: Player.x, y: Player.y };
  },
  async enter() {
    Game.state = 'craft';
    Input.reset();
    Sfx.door();
    await this.run();
    // 들어올 때 서 있던 문 앞으로 나온다 (집 드나들기와 같은 규칙)
    if (this.out) { Player.x = this.out.x; Player.y = this.out.y; }
    Player.dir = 'down';
    this.wasIn = false;
    Game.lastInputT = Date.now(); Game.quizT = 0; // 영화 본 시간은 "오래 쉬었다" 로 치지 않는다
    Sfx.door();
    Game.state = 'play';
  },

  // ---------- 같이 보기 ----------
  // 내 소식: [자리(-1 = 걷는 중), x, y, 방향, 움직임, 영상 id 또는 0, 몇 초째]
  packet() { return this.on && this.me ? [this.seat, Math.round(this.me.x), Math.round(this.me.y), DIRS.indexOf(this.me.dir), this.me.moving ? 1 : 0, this.playing ? this.vid : 0, Math.round(this.pos * 10) / 10] : 0; },
  read(p, d) {
    if (!Array.isArray(d)) { p.cn = null; return; }
    const num = (v, a, b) => clamp(Number(v) || 0, a, b), old = p.cn;
    const cn = { seat: Number.isInteger(d[0]) && d[0] >= 0 && d[0] < SEATS.length ? d[0] : -1, x: num(d[1], -900, 900), y: num(d[2], 0, 900), dir: DIRS[d[3]] || 'up', moving: !!d[4], vid: this.movie(d[5]) ? d[5] : null, pos: num(d[6], 0, 36000), at: performance.now(), walkT: old ? old.walkT : 0 };
    cn.sx = old ? old.sx : cn.x; cn.sy = old ? old.sy : cn.y; // 화면에 보이는 자리 (부드럽게 따라간다)
    if (old && old.pos === cn.pos) cn.at = old.at;
    p.cn = cn;
  },
  friends() { return Multi.visiblePeers().filter(p => p.cn); },
  // 지금 보고 있는 사람 (번호가 가장 앞선 사람의 장면에 맞춘다)
  leader(vid) { return this.friends().filter(p => p.cn.seat >= 0 && p.cn.vid && (!vid || p.cn.vid === vid)).sort((a, b) => (a.sid < b.sid ? -1 : 1))[0] || null; },
  posOf(p) { return p.cn.pos + (performance.now() - p.cn.at) / 1000; },
  // 자리 → 앉은 사람
  seated() {
    const out = {};
    for (const p of this.friends()) if (p.cn.seat >= 0 && !out[p.cn.seat]) out[p.cn.seat] = { name: p.name, look: Multi.peerLook(p), wear: p.wear || [] };
    if (this.seat >= 0) out[this.seat] = { name: Game.playerName, me: true, look: Multi.myLook(), wear: wornList(Game.equip) };
    return out;
  },

  // ---------- 유튜브 재생기 ----------
  api() {
    if (window.YT && YT.Player) return Promise.resolve();
    return this.apiP || (this.apiP = new Promise((res, rej) => {
      window.onYouTubeIframeAPIReady = () => res();
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      const fail = () => { this.apiP = null; s.remove(); rej(new Error('youtube')); };
      s.onerror = fail; setTimeout(() => { if (!(window.YT && YT.Player)) fail(); }, 12000);
      document.head.appendChild(s);
    }));
  },
  async play(id, at = 0) {
    const run = this.runId = (this.runId || 0) + 1, alive = () => this.on && this.seat >= 0 && this.runId === run;
    this.stop(false);
    this.runId = run;
    this.vid = id;
    this.pos = at;
    this.moveAt = performance.now();
    this.menu('');
    this.hint(tr('🎬 곧 시작해요...', '🎬 Starting...'));
    const lateAt = performance.now();
    try { await this.api(); } catch { if (alive()) this.fail(tr('인터넷이 안 돼서 영상을 못 불러왔어요', 'Could not load the video')); return; }
    if (!alive()) return;
    const f = document.createElement('iframe'), start = at ? Math.floor(at + (performance.now() - lateAt) / 1000 + this.cost) : 0;
    f.allow = 'autoplay; encrypted-media';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation'); // 눌러도 유튜브 사이트가 새 창으로 열리지 않게
    f.src = `https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1&autoplay=1&controls=0&rel=0&playsinline=1&fs=0&disablekb=1&iv_load_policy=3&cc_load_policy=0&hl=${Store.settings.lang === 'en' ? 'en' : 'ko'}&start=${start}&origin=${encodeURIComponent(location.origin)}`;
    this.el.querySelector('.cine-yt').replaceChildren(f);
    // 저절로 시작이 막힌 기기 (아이패드 등): 커튼을 열고 재생기의 ▶ 를 누르게
    clearTimeout(this.slowT);
    this.seekT = at ? performance.now() : 0;
    const slow = () => {
      if (!alive() || this.playing) return;
      if (this.yt && this.yt.getPlayerState && this.yt.getPlayerState() === 3 && performance.now() - lateAt < 15000) { this.slowT = setTimeout(slow, 2000); return; } // 아직 불러오는 중
      this.curtain(true); this.hint(tr('가운데 ▶ 를 눌러요', 'Tap ▶ in the middle'));
    };
    this.slowT = setTimeout(slow, 6000);
    this.yt = new YT.Player(f, { events: {
      onReady: e => { if (alive()) e.target.playVideo(); },
      onStateChange: e => {
        if (!alive()) return;
        this.playing = e.data === 1 || (e.data === 3 && this.playing);
        if (e.data === 1) {
          this.moveAt = performance.now();
          if (this.seekT) { this.cost = clamp((this.moveAt - this.seekT) / 1000, 0.3, 8); this.seekT = 0; this.syncAt = this.moveAt - 14000; } // 중간부터 트는 데 걸린 시간: 다음에는 그만큼 앞에서
          try { e.target.unloadModule('captions'); } catch { /* 자막 끄기 (가사를 가린다) */ } clearTimeout(this.slowT); this.curtain(true); this.hint(''); }
        if (e.data === 0) this.ended();
      },
      onError: e => { console.warn('[Cinema] 유튜브 오류', e.data); if (alive()) this.fail(tr('이 영상은 여기서 볼 수 없어요', 'This video cannot play here')); },
    } });
  },
  stop(clear = true) {
    clearTimeout(this.slowT);
    this.runId = (this.runId || 0) + 1;
    try { this.yt && this.yt.destroy(); } catch { /* 이미 없어짐 */ }
    this.yt = null; this.playing = false;
    if (this.el) this.el.querySelector('.cine-yt').replaceChildren();
    if (clear) { this.vid = null; this.pos = 0; }
    this.curtain(false);
  },
  fail(text) { this.stop(); this.hint(''); this.menu(`😢 ${text}`); },
  ended() { this.stand(); Sfx.success(); }, // 다 보면 저절로 일어나 좌석 고르는 화면으로
  curtain(open) { if (this.el) this.el.classList.toggle('open', open); },
  hint(text) { if (this.el) this.el.querySelector('.cine-hint').textContent = text; },
  // 커튼 앞 안내 + 지금 상영하는 영상 포스터 (못 틀었을 때 다시 누르게)
  menu(title) {
    const m = this.el.querySelector('.cine-menu');
    m.classList.toggle('hidden', !title);
    if (!title) return;
    const list = [this.now()].filter(Boolean);
    m.innerHTML = `<b></b><div>${list.map(v => `<button class="cine-poster" data-v="${v.id}"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt=""><i>▶</i><span></span></button>`).join('')}</div>`;
    m.querySelector('b').textContent = title;
    m.querySelectorAll('.cine-poster span').forEach((s, i) => { s.textContent = list[i].ko; });
  },
  // 1초마다: 보고 있는 사람들과 3초 넘게 어긋나면 맞춘다 (한 번 맞추면 20초는 그대로: 자꾸 끊기지 않게)
  sync(now) {
    if (this.yt && this.yt.getCurrentTime && this.playing) {
      const pos = this.yt.getCurrentTime() || 0;
      if (Math.abs(pos - this.pos) > 0.05) this.moveAt = now;
      this.pos = pos;
      // 불러오다 멈췄다 (8초 동안 그대로): 그 장면부터 재생기를 새로 튼다
      if (now - this.moveAt > 8000) { this.moveAt = now; console.log('[Cinema] 멈춤 → 다시 틀기', Math.round(pos)); this.play(this.vid, pos); return; }
    }
    if (!this.playing) { if (this.seat >= 0 && !this.vid) { const p = this.leader(); if (p) this.play(p.cn.vid, this.posOf(p)); } return; } // 친구가 틀면 같이 시작
    const p = this.leader(this.vid);
    if (!p || p.sid > Multi.sid || now - (this.syncAt || 0) < 20000) return;
    const at = this.posOf(p);
    if (Math.abs(at - this.pos) > 3) { this.syncAt = now; this.seekT = now; this.yt.seekTo(at + this.cost, true); }
  },

  // ---------- 앉기 / 일어나기 ----------
  sit(i) {
    if (this.seat >= 0 || this.seated()[i]) { Sfx.soft(); return; }
    this.seat = i;
    this.route = [];
    this.keys.clear();
    Object.assign(this.me, { x: SEATS[i].x, y: SEATS[i].y, dir: 'up', moving: false });
    Sfx.click();
    this.syncAt = 0;
    this.watchT = setTimeout(() => {
      if (!this.on || this.seat < 0) return;
      this.el.classList.add('watch');
      this.layout();
      const p = this.leader();
      if (p) this.play(p.cn.vid, this.posOf(p));
      else if (this.now()) this.play(this.now().id);
      else this.menu(tr('아직 볼 영상이 없어요', 'No movies yet'));
    }, 700);
  },
  stand() {
    if (this.seat < 0) return;
    clearTimeout(this.watchT);
    this.stop();
    this.menu(''); this.hint('');
    this.el.classList.remove('watch');
    this.me.y = SEATS[this.seat].y + 24; // 의자 뒤로 나온다
    this.seat = -1;
    Sfx.click();
    this.layout();
  },
  // 화면 자리: 걸을 때는 앞 벽의 스크린, 앉으면 될 수 있는 대로 크게.
  // 양옆이 52px 넘게 남으면 (긴 휴대폰) 몇 초 뒤 의자가 내려가고 화면 높이를 꽉 채운다. 아니면 아래에 의자 줄을 늘 조금 남긴다
  layout() {
    const vw = innerWidth, vh = innerHeight, watch = this.el.classList.contains('watch');
    const wide = vw - vh * 16 / 9 >= 104;
    let w, x, y;
    if (watch) {
      const strip = Math.max(46, Math.min(vh * 0.13, 90)); // 관중석은 어느 화면에서나 늘 보인다
      w = Math.floor(Math.min(vw - (wide ? 104 : 0), (vh - strip) * 16 / 9));
      const h = w * 9 / 16;
      x = (vw - w) / 2; y = Math.max(0, Math.min((vh - strip - h) / 2, vh * 0.06));
    } else { const s = this.scene(); w = s.screen.w * s.k; x = vw / 2 - w / 2; y = s.screen.y * s.k; }
    this.box = { x, y, w, h: w * 9 / 16 };
    Object.assign(this.el.querySelector('.cine-screen').style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${w * 9 / 16}px` });
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (this.cv.width !== Math.round(vw * dpr) || this.cv.height !== Math.round(vh * dpr)) { this.cv.width = Math.round(vw * dpr); this.cv.height = Math.round(vh * dpr); }
    this.dpr = dpr;
    this.drawAt = 0;
  },
  // 걷는 장면의 크기: 높이 540 이 화면에 들게, 폭은 화면만큼 (x 는 가운데가 0)
  scene() {
    const k = Math.min(innerHeight / 540, innerWidth / 760), half = innerWidth / k / 2, H = innerHeight / k;
    return { k, H, half, wall: Math.min(half - 8, 640), screen: { w: 416, h: 234, y: 20 } };
  },

  // ---------- 들어와서 나갈 때까지 ----------
  run() {
    return new Promise(done => {
      const el = this.el = document.createElement('div');
      el.className = 'cine';
      el.innerHTML = `<canvas></canvas><div class="cine-screen"><div class="cine-yt"></div><i class="cine-cur l"></i><i class="cine-cur r"></i><div class="cine-menu hidden"></div><p class="cine-hint"></p></div><canvas class="cine-front"></canvas>
        <button class="cine-out" aria-label="exit"><i>🚪</i><span></span></button>`;
      document.body.appendChild(el);
      document.body.classList.add('in-cine');
      this.cv = el.querySelector('canvas');
      this.keys = new Set(); this.route = []; this.seat = -1; this.vid = null; this.playing = false; this.pos = 0;
      const s0 = this.scene();
      this.me = { x: s0.wall - 34, y: 506, dir: 'left', moving: false, walkT: 0 };
      this.on = true;
      this.api().catch(() => {}); // 앉기 전에 미리
      this.layout();
      let raf = 0, last = performance.now(), secT = 0;
      const finish = () => {
        if (!this.on) return;
        clearTimeout(this.watchT);
        this.stop();
        cancelAnimationFrame(raf);
        removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('resize', rs); removeEventListener('blur', bl);
        el.remove();
        document.body.classList.remove('in-cine');
        this.on = false; this.seat = -1; this.me = null; this.el = null;
        done();
      };
      const kd = e => {
        e.stopImmediatePropagation();
        if (['Escape', 'KeyQ'].includes(e.code)) { e.preventDefault(); if (this.seat >= 0) this.stand(); else finish(); return; }
        if (['Space', 'Enter'].includes(e.code)) {
          e.preventDefault();
          if (e.repeat) return;
          if (this.seat >= 0) { const v = !this.vid && el.querySelector('.cine-poster'); if (v) this.play(v.dataset.v); return; }
          const i = this.near(); if (i >= 0) this.sit(i); else this.goSeat(this.freeSeat());
          return;
        }
        if (KEYMAP[e.code]) {
          e.preventDefault();
          if (this.seat >= 0) { if (!e.repeat) { hush(e.code); finish(); } return; } // 앉아서 방향키: 상영을 끝내고 마을로 나간다
          this.keys.add(e.code); this.route = [];
        }
      };
      // 나갈 때 누른 방향키는 뗄 때까지 못 들은 척한다 (꾹 누르고 있어서 도로 들어오지 않게)
      const hush = code => {
        const no = e => { if (e.code === code && e.repeat) { e.stopImmediatePropagation(); e.preventDefault(); } else if (e.code === code) off(); };
        const off = () => { removeEventListener('keydown', no, true); removeEventListener('keyup', off1, true); };
        const off1 = e => { if (e.code === code) off(); };
        addEventListener('keydown', no, true); addEventListener('keyup', off1, true);
      };
      const ku = e => { this.keys.delete(e.code); };
      const rs = () => this.layout();
      const bl = () => setTimeout(() => { if (this.on && document.activeElement && document.activeElement.tagName === 'IFRAME') { document.activeElement.blur(); focus(); } }, 0); // 영상을 눌러도 Esc 가 듣게
      addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('resize', rs); addEventListener('blur', bl);
      el.addEventListener('click', e => {
        const v = e.target.closest('.cine-poster');
        if (v) this.play(v.dataset.v);
        else if (e.target.closest('.cine-out')) { if (this.seat >= 0) this.stand(); else finish(); }
      });
      this.cv.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (this.seat >= 0) return;
        const s = this.scene(), x = (e.clientX - innerWidth / 2) / s.k, y = e.clientY / s.k;
        const i = SEATS.findIndex(q => Math.abs(x - q.x) < 36 && y > q.y - 74 && y < q.y + 10);
        if (i >= 0) this.goSeat(i);
        else if (x > s.wall - 60 && y > 400) this.walkTo(s.wall + 20, 506);
        else this.route = [{ x: clamp(x, -s.wall + 20, s.wall - 24), y: clamp(y, 312, s.H - 14) }];
      });
      const frame = now => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        try {
          if (this.seat < 0 && this.walk(dt)) { finish(); return; }
          for (const p of this.friends()) { const c = p.cn, k = Math.min(1, dt * 10); c.sx += (c.x - c.sx) * k; c.sy += (c.y - c.sy) * k; if (c.moving) c.walkT += dt; }
          secT += dt;
          if (secT >= 1) { secT = 0; this.sync(now); }
          const watch = el.classList.contains('watch');
          // 앉아서 볼 때는 1초에 12번만 그린다 (영상이 끊기지 않게)
          if (!watch || now - (this.drawAt || 0) > 80) { this.drawAt = now; watch ? this.drawWatch(now / 1000) : this.drawHall(now / 1000); }
          const out = el.querySelector('.cine-out span'), say = this.seat >= 0 ? tr('일어나기', 'Stand up') : tr('나가기', 'Leave');
          if (out.textContent !== say) out.textContent = say;
        } catch (err) { if (!this.err) { this.err = true; console.error('[Cinema]', err); } }
      };
      raf = requestAnimationFrame(frame);
    });
  },
  freeSeat() { const on = this.seated(), n = SEATS.map((q, i) => i).filter(i => !on[i]); return n.length ? n.sort((a, b) => Math.hypot(SEATS[a].x - this.me.x, SEATS[a].y - this.me.y) - Math.hypot(SEATS[b].x - this.me.x, SEATS[b].y - this.me.y))[0] : -1; },
  near() { const on = this.seated(); return SEATS.findIndex((q, i) => !on[i] && Math.abs(this.me.x - q.x) < 34 && Math.abs(this.me.y - q.y - 14) < 34); },
  // 의자 줄 사이로 걸어간다: 의자 뒤 통로 → 가장 가까운 세로 통로 → 그 자리 뒤
  walkTo(x, y) {
    const lane = v => (v < 356 ? 0 : v < 446 ? 1 : 2), a = lane(this.me.y), b = lane(y), LY = [332, 412, 506];
    this.route = [];
    if (a !== b) { const ax = [-296, 0, 296].sort((p, q) => Math.abs(p - this.me.x) + Math.abs(p - x) - Math.abs(q - this.me.x) - Math.abs(q - x))[0]; this.route.push({ x: this.me.x, y: LY[a] }, { x: ax, y: LY[a] }, { x: ax, y: LY[b] }); }
    this.route.push({ x, y });
  },
  goSeat(i) {
    if (i < 0) { Sfx.soft(); return; }
    if (this.seated()[i]) { Sfx.soft(); return; }
    this.walkTo(SEATS[i].x, SEATS[i].y + 26);
    this.route[this.route.length - 1].sit = i;
  },
  // 걷기. 문으로 나가면 true
  walk(dt) {
    const me = this.me, s = this.scene();
    let vx = 0, vy = 0;
    for (const k of this.keys) { const m = KEYMAP[k]; if (m) { vx += m[0]; vy += m[1]; } }
    if (!vx && !vy && this.route.length) {
      const g = this.route[0], dx = g.x - me.x, dy = g.y - me.y, d = Math.hypot(dx, dy);
      if (d < 5) { this.route.shift(); if (g.sit != null) { this.sit(g.sit); return false; } } else { vx = dx / d; vy = dy / d; }
    }
    const d = Math.hypot(vx, vy);
    me.moving = d > 0;
    if (!d) return false;
    const step = 190 * dt / d, hit = (x, y) => y < 308 || y > s.H - 8 || x < -s.wall + 16 || (x > s.wall - 18 && !(y > 470 && y < 540)) || SEATS.some(q => Math.abs(x - q.x) < 36 && y > q.y - 12 && y < q.y + 8);
    const nx = me.x + vx * step, ny = me.y + vy * step;
    if (!hit(nx, me.y)) me.x = nx; else if (this.route.length && !vy) this.route = [];
    if (!hit(me.x, ny)) me.y = ny;
    me.walkT += dt;
    me.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up';
    return me.x > s.wall + 2;
  },

  // ---------- 그리기 ----------
  drape(c, x, y, w, h, t, folds = Math.max(2, Math.round(w / 16))) {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < folds; i++) {
      const fw = w / folds, fx = x + i * fw, g = c.createLinearGradient(fx, 0, fx + fw, 0), d = Math.sin(t * 0.8 + i) * 0.04;
      g.addColorStop(0, '#5e0d14'); g.addColorStop(0.45 + d, '#c62828'); g.addColorStop(1, '#6d0f17');
      c.fillStyle = g; c.fillRect(fx, y, fw + 1, h);
    }
    c.restore();
  },
  chair(c, x, y, w) {
    const im = TileArt.img.cine_seat, h = w * (im ? im.height / im.width : 1);
    if (im) c.drawImage(im, x - w / 2, y - h, w, h);
    else { c.fillStyle = '#c62828'; c.beginPath(); c.roundRect(x - w * 0.36, y - h, w * 0.72, h * 0.85, 8); c.fill(); }
  },
  name(c, text, x, y, mine) {
    c.font = `900 11px ${FONT_UI}`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.fillStyle = mine ? '#ffe082' : '#fff';
    c.strokeText(text, x, y); c.fillText(text, x, y);
  },
  drawHall(t) {
    const c = this.cv.getContext('2d'), s = this.scene(), m = this.dpr * s.k, W = s.half, R = s.wall, sc = s.screen, on = this.seated();
    c.setTransform(m, 0, 0, m, W * m, 0);
    c.fillStyle = '#1a0d12'; c.fillRect(-W, 0, W * 2, s.H);
    // 앞 벽
    let g = c.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, '#3a1a24'); g.addColorStop(1, '#56242f');
    c.fillStyle = g; c.fillRect(-R, 0, R * 2, 290);
    // 바닥: 짙은 카펫 + 가운데 · 옆 통로
    g = c.createLinearGradient(0, 290, 0, s.H); g.addColorStop(0, '#7a3540'); g.addColorStop(1, '#4a2029');
    c.fillStyle = g; c.fillRect(-R, 290, R * 2, s.H - 290);
    c.fillStyle = 'rgba(255,205,120,.16)';
    for (const x of [-296, 0, 296]) c.fillRect(x - 24, 300, 48, 230);
    c.fillRect(-R, 484, R * 2, 46);
    c.fillStyle = 'rgba(255,224,130,.75)'; // 통로 작은 불
    for (const x of [-296, 0, 296]) for (let y = 316; y < 520; y += 34) for (const d of [-22, 22]) { c.beginPath(); c.arc(x + d, y, 1.7, 0, 7); c.fill(); }
    // 무대 + 커튼 + 스크린 테두리
    c.fillStyle = '#2b1218'; c.fillRect(-R, 276, R * 2, 16); c.fillStyle = '#c69045'; c.fillRect(-R, 276, R * 2, 3);
    const sx = -sc.w / 2;
    c.fillStyle = '#120a0d'; c.beginPath(); c.roundRect(sx - 10, sc.y - 10, sc.w + 20, sc.h + 20, 8); c.fill();
    c.strokeStyle = '#d9a441'; c.lineWidth = 3; c.stroke();
    this.drape(c, -R, 0, R + sx - 12, 276, t); this.drape(c, sx + sc.w + 12, 0, R - (sx + sc.w) - 12, 276, t + 2);
    // 스크린: 친구가 보는 영상의 그림, 아니면 안내
    const lead = this.leader(), v = lead ? lead.cn.vid : this.now() && this.now().id, im = v && this.thumb(v);
    c.save(); c.beginPath(); c.rect(sx, sc.y, sc.w, sc.h); c.clip();
    c.fillStyle = '#f7f1e3'; c.fillRect(sx, sc.y, sc.w, sc.h);
    if (im) c.drawImage(im, sx, sc.y, sc.w, sc.h);
    c.fillStyle = `rgba(20,10,20,${lead ? 0.12 + 0.05 * Math.sin(t * 7) : 0.42})`; c.fillRect(sx, sc.y, sc.w, sc.h);
    c.fillStyle = 'rgba(20,8,14,.72)'; c.fillRect(sx, sc.y + sc.h - 46, sc.w, 46);
    c.font = `900 21px ${FONT_UI}`; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.65)'; c.fillStyle = '#fff';
    const say = lead ? tr('🍿 지금 보고 있어요! 같이 앉아요', '🍿 Now showing! Take a seat') : tr('🍿 자리에 앉으면 시작해요', '🍿 Take a seat to start');
    c.strokeText(say, 0, sc.y + sc.h - 16); c.fillText(say, 0, sc.y + sc.h - 16);
    c.restore();
    g = c.createRadialGradient(0, 280, 20, 0, 300, 360); g.addColorStop(0, 'rgba(255,240,210,.20)'); g.addColorStop(1, 'rgba(255,240,210,0)'); // 스크린 빛
    c.fillStyle = g; c.fillRect(-R, 280, R * 2, s.H - 280);
    // 나가는 문 (오른쪽)
    c.fillStyle = '#ffe9b0'; c.fillRect(R - 8, 462, 14, 74); c.fillStyle = '#8d5a2b'; c.fillRect(R - 8, 456, 14, 7); c.fillRect(R - 8, 535, 14, 7);
    g = c.createRadialGradient(R, 500, 4, R, 500, 90); g.addColorStop(0, 'rgba(255,225,150,.55)'); g.addColorStop(1, 'rgba(255,225,150,0)');
    c.fillStyle = g; c.fillRect(R - 90, 410, 90, 180);
    this.name(c, `🚪 ${tr('나가기', 'Exit')}`, R - 34, 452);
    // 의자 · 사람: 아래에 있는 것이 앞
    const D = [], near = this.seat < 0 ? this.near() : -1;
    SEATS.forEach((q, i) => {
      const o = on[i];
      if (o) D.push({ y: q.y - 1, f: () => Inn.person(c, q.x, q.y - 34, o.look, o.wear, { dir: 'up', moving: false, walkT: 0 }, 1.5) });
      D.push({ y: q.y, f: () => {
        if (i === near) { c.fillStyle = `rgba(255,235,59,${0.35 + 0.15 * Math.sin(t * 5)})`; c.beginPath(); c.ellipse(q.x, q.y - 2, 38, 12, 0, 0, 7); c.fill(); }
        this.chair(c, q.x, q.y, 70);
        if (o) this.name(c, o.name, q.x, q.y + 12, o.me);
      } });
    });
    for (const p of this.friends()) if (p.cn.seat < 0) D.push({ y: p.cn.sy, f: () => { Inn.person(c, p.cn.sx, p.cn.sy, Multi.peerLook(p), p.wear || [], p.cn, 1.5); this.name(c, p.name, p.cn.sx, p.cn.sy + 12); } });
    if (this.seat < 0) D.push({ y: this.me.y, f: () => { Inn.person(c, this.me.x, this.me.y, Multi.myLook(), wornList(Game.equip), this.me, 1.5); this.name(c, Game.playerName, this.me.x, this.me.y + 12, true); } });
    D.sort((a, b) => a.y - b.y).forEach(d => d.f());
    if (near >= 0) this.name(c, document.body.classList.contains('touch') ? tr('👆 의자를 눌러 앉기', '👆 Tap the seat') : tr('Space 앉기', 'Space to sit'), SEATS[near].x, SEATS[near].y - 40, true);
  },
  // 앉아서 보는 화면: 어두운 극장 + 양옆 커튼 + 아래에 의자 줄 (같이 보는 사람들 뒷머리)
  drawWatch(t) {
    const c = this.cv.getContext('2d'), vw = innerWidth, vh = innerHeight, b = this.box;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = '#0d0709'; c.fillRect(0, 0, vw, vh);
    if (b.x > 3) { this.drape(c, 0, 0, b.x - 3, vh, t); this.drape(c, b.x + b.w + 3, 0, vw - b.x - b.w - 3, vh, t + 2); c.fillStyle = 'rgba(8,3,6,.45)'; c.fillRect(0, 0, b.x, vh); c.fillRect(b.x + b.w, 0, vw, vh); }
    if (b.y > 6) this.drape(c, 0, 0, vw, b.y - 3, t, Math.round(vw / 26));
    const top = b.y + b.h, room = vh - top;
    if (room < 20) return;
    c.fillStyle = '#0d0709'; c.fillRect(b.x > 3 ? b.x : 0, top, b.x > 3 ? b.w : vw, room);
    const g = c.createLinearGradient(0, top, 0, vh); g.addColorStop(0, 'rgba(255,240,215,.22)'); g.addColorStop(1, 'rgba(255,240,215,0)');
    c.fillStyle = g; c.fillRect(b.x, top, b.w, room);
    // 모두 한 줄로: 내 줄 자리 그대로, 다른 줄 사람은 빈 의자에
    const on = this.seated(), row = Array(6).fill(null);
    if (this.seat >= 0) row[this.seat % 6] = on[this.seat];
    for (const [i, o] of Object.entries(on)) if (!o.me) { let k = i % 6; for (let n = 0; n < 6 && row[k]; n++) k = (k + 1) % 6; if (!row[k]) row[k] = o; }
    const cw = Math.min(b.w / 6.6, room * 1.9, 150), head = Math.min(room * 0.42, cw * 0.36), y0 = top + head + 2;
    // 사람과 의자는 영상보다 앞에 있는 캔버스에: 머리가 영상 아래쪽을 살짝 가린다 (극장처럼)
    const fv = this.el.querySelector('.cine-front'), ft = Math.max(0, Math.floor(top - cw * 1.1)), fw = Math.round(vw * this.dpr), fh = Math.round((vh - ft) * this.dpr);
    if (fv.width !== fw || fv.height !== fh) { fv.width = fw; fv.height = fh; }
    fv.style.top = `${ft}px`; fv.style.height = `${vh - ft}px`;
    const f = fv.getContext('2d');
    f.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); f.clearRect(0, 0, vw, vh - ft);
    f.save(); f.translate(0, -ft);
    row.forEach((o, i) => {
      const x = vw / 2 + (i - 2.5) * b.w / 6.2;
      if (o) { const k = cw / 52; Inn.person(f, x, y0 + cw * 0.42, o.look, o.wear, { dir: 'up', moving: false, walkT: 0 }, k); }
      f.filter = 'brightness(.72)'; this.chair(f, x, y0 + cw, cw); f.filter = 'none';
      if (o) this.name(f, o.name, x, Math.min(vh - 6, y0 + cw * 0.45), o.me);
    });
    f.restore();
  },
};

// ============================================================
// 🐠 Aquarium — 섬마을 가운데 큰 어항 (World.tank). 잡아 온 🐟 생선 · 🐚 조개를 넣으면 그 수만큼 헤엄친다.
// 넣은 수는 채널 모두 같이 (rooms/{채널}/town/tank), 혼자 하면 이 기기 저장에. 밖에서는 아이템 그림으로, ✋ 를 누르면 진짜 수족관처럼 (WebGL) 크게.
// 물고기 자리는 번호와 시계로만 정한다 (swim): 밖 · 안 · 다른 기기에서 마리 수도 자리도 같다. 안에서는 영화관처럼 걸어 다닌다
// ============================================================
const TANK_MAX = { fish: 50, shell: 30 };
const FREE = { keep: 20, sec: 20, gone: 2.4, speed: 2.1 }; // 🌊 가득 차면 keep 마리가 될 때까지 sec 초마다 한 마리씩 수로로 바다에 보낸다 (gone: 수조를 빠져나가는 초, speed: 수로에서 초당 칸)
const MEAL_SEC = { near: 90, far: 180, first: 8, gap: 60 }; // 물고기가 조개를 하나 먹는 간격 (초): 수족관 안에 누가 있으면 near, 없으면 far. 들어오면 first 초 뒤에 바로 한 번 (앞 끼니와 gap 은 띄운다)
const MEAL = { go: 2.6, end: 6.4, back: 9.2, left: [1, 0.86, 0.7, 0.52, 0.3] }; // 다가간다 → 다 먹는다 → 제자리로 (초), 한 입마다 남은 크기
const AQ_KINDS = { fish: 12, shell: 8 }; // 그림 종류. 물고기 0~7: sprites/aqua/fish.webp (4x2 칸, 왼쪽을 본다), 8 도미 · 9 우럭 · 10 줄돔 · 11 광어 (위에서 본 그림): fish2.webp 윗줄, 아랫줄은 🐍 곰치
const AQ_ORDER = [0, 11, 1, 8, 2, 10, 3, 9, 4, 5, 6, 7]; // 넣는 차례대로 어떤 물고기가 되는지
const AQ = { SNAPPER: 8, ROCK: 9, BEAK: 10, FLAT: 11 };
const AQ_SIZE = [0.15, 0.2, 0.18, 0.18, 0.21, 0.23, 0.13, 0.25, 0.27, 0.22, 0.21, 0.27]; // 종류마다 몸길이 (수조 높이의 몇 배)
const MORAY = { len: 0.78, fat: 0.092, leg: 64, seg: 36 }; // 🐍 곰치: 몸길이 · 그림 높이 (수조 높이의 몇 배), 한 굴에서 다음 굴까지 (초), 몸 마디 수
// 🦈 사냥: 우럭 · 광어 · 곰치가 제 입보다 작은 물고기 (bite: 몸길이) 를 노린다. 수족관 안에 누가 있을 때만, keep 마리보다 많을 때만.
// first 초 뒤 처음, 그다음 every 초마다. win: 잡을 확률 (나머지는 도망친다). 장면 (초): stalk 살금살금 → go 덮치기 → hit 꿀꺽 → end 제자리
const HUNT = { keep: 10, first: 35, every: 150, win: 0.6, stalk: 2.3, go: 2.72, hit: 3, end: 7, eel: 99, bite: { [AQ.ROCK]: 0.185, [AQ.FLAT]: 0.185, eel: 0.205 } };
const Aquarium = {
  on: false, img: {}, born: {}, last: {}, river: [], fins: {}, me: null, say: '', sayT: 0,
  count(k) { return clamp(Town.have('tank', k), 0, TANK_MAX[k]); },
  rnd(i, k) { const v = Math.sin(i * 91.7 + k * 47.3 + 3.1) * 43758.5453; return v - Math.floor(v); },
  now() { return Date.now() / 1000 % 86400; },

  // i 번째 물고기가 t 초에 있는 곳 (0~1: x 왼쪽→오른쪽, y 위→아래, z 앞→뒤). 같은 종류는 앞 친구를 조금 늦게 따라간다
  kind(i) { return AQ_ORDER[i % AQ_ORDER.length]; },
  // 원근: z 는 유리에서 뒤로 간 거리. 멀수록 작아지고 (persp) 바닥은 지평선 (0.62) 쪽으로 올라간다. 자리 계산은 모두 유리 앞 높이 (바닥 0.965) 로 하고 그릴 때 (things) 바꾼다
  persp(z) { return 1 / (1 + 0.72 * Math.max(0, z)); },
  floorY(z) { return 0.62 + 0.345 * this.persp(z); },
  toY(y, z) { return this.floorY(z) - (0.965 - y) * this.persp(z) ** 0.55; },
  fromY(y, z) { return 0.965 - (this.floorY(z) - y) / this.persp(z) ** 0.55; },
  // i 번째 물고기가 갈 수 있는 가장 먼 곳: 물고기가 많을수록 수조가 뒤로 길어진다 (이미 있던 물고기 자리는 안 바뀐다)
  far(i) { return 0.8 + i * 0.066; },
  fog(z) { return Math.min(0.62, 0.34 * z / (1 + 0.26 * z)); },
  // 살아 있는 물고기 번호들. 먹힌 번호는 빈자리 (goneA: 0~25, goneB: 26~51 번 비트) 로 남아서, 줄어도 다른 물고기는 그대로다
  slots(raw) {
    const h = this.hunt;
    if (h && !raw) return h.hit && this.mealAge(h) > HUNT.hit + 0.15 ? h.ids.filter(i => i !== h.prey) : h.ids;
    const n = this.count('fish'), A = Town.have('tank', 'goneA'), B = Town.have('tank', 'goneB'), key = n + '|' + A + '|' + B;
    if (this.slotKey !== key) { this.slotKey = key; this.slotL = []; for (let i = 0; this.slotL.length < n; i++) if (!(i < 26 ? A >> i & 1 : i < 52 ? B >> (i - 26) & 1 : 0)) this.slotL.push(i); }
    return this.slotL;
  },
  asp: 2.3, // 수조 폭 / 높이 (drawWater 가 적는다)
  // 배경 사진의 가로 자리 (0~1) → 화면 자리. 양옆 산호는 넓은 화면에서도 안 늘어난다
  reefX(b) { const e = Math.min(0.5, 0.56 / this.asp); return b < 0.31 ? b / 0.31 * e : b > 0.69 ? 1 - (1 - b) / 0.31 * e : e + (b - 0.31) / 0.38 * (1 - 2 * e); },
  // 한곳에 머물다가 다음 자리로 가는 물고기: P 초마다 한 번. n 번째 자리는 spot(n)
  // → { a, b: 떠난 자리 · 갈 자리, f: 간 만큼 0~1 (부드럽게), e: 떠난 뒤 초, go: 가는 데 걸리는 초 }
  tour(u, P, spot, speed) {
    const n = Math.floor(u / P), e = u - n * P, a = spot(n), b = spot(n + 1), d = Math.hypot((b.x - a.x) * this.asp, b.y - a.y, (b.z - a.z) * 0.3), go = clamp(d / speed, 0.8, P * 0.6), f = clamp(e / go, 0, 1);
    return { a, b, n, e, go, f: f * f * (3 - 2 * f) };
  },
  // 🐟 우럭: 바위 옆 낮은 곳에 거의 가만히 떠 있다가 (가슴지느러미만 살살) 가끔 옆 바위로 휙
  atRock(i, t) {
    const r = k => this.rnd(i, k), P = 17 + r(1) * 12, h = (n, k) => this.rnd(i * 37 + n % 9973, k), home = r(2) < 0.5 ? 0 : 1;
    const o = this.tour(t + r(3) * 90, P, n => { const far = h(n, 50) < 0.22, side = far ? 1 - home : home; return { x: this.reefX(side ? 0.735 - h(n, 51) * 0.07 : 0.265 + h(n, 51) * 0.07), y: 0.6 + h(n, 52) * 0.23, z: 0.3 + h(n, 53) * 0.36, side }; }, 0.24);
    const { a, b, f, e, go } = o, still = clamp((e - go) / 1.5, 0, 1);
    // 머물 때는 가운데 쪽을 보고 살짝 고개를 든다
    const yaw = f > 0.985 ? (b.side ? 0 : Math.PI) : b.x < a.x ? 0 : Math.PI;
    return { x: a.x + (b.x - a.x) * f + 0.004 * Math.sin(t * 0.5 + i), y: a.y + (b.y - a.y) * f + 0.006 * Math.sin(t * 0.7 + i * 2), z: a.z + (b.z - a.z) * f, yaw, lean: -0.1 * still, dig: 0 };
  },
  // 🦓 줄돔: 호기심 많고 바쁘다. 산호 · 조개를 톡톡 쪼다가 휙 옮겨 가고, 가끔 유리 앞까지 와서 우리를 구경한다
  atBeak(i, t) {
    const n0 = Math.floor(i / AQ_KINDS.fish), pal = n0 % 2, r = k => this.rnd(n0 - pal + 7, k), h = (n, k) => this.rnd((n0 >> 1) * 41 + n % 9973, k), P = 8 + r(1) * 4;
    const o = this.tour(t - pal * 0.9 + r(3) * 60, P, n => {
      const w = h(n, 60), q = (this.rnd(i, 8) - 0.5) * 0.09;
      if (w < 0.24) return { x: 0.34 + h(n, 61) * 0.32 + q, y: 0.4 + h(n, 62) * 0.2 + q, z: 0, look: 1 }; // 유리 앞
      if (w < 0.42) return { x: 0.3 + h(n, 61) * 0.4 + q, y: 0.875, z: 0.35 + h(n, 62) * 0.3, floor: 1 }; // 모래 위 조개
      return h(n, 63) < 0.5 ? { x: this.reefX(0.285 + h(n, 61) * 0.02) + 0.05 + q * 0.4, y: 0.34 + h(n, 62) * 0.42, z: 0.45, side: -1 } : { x: this.reefX(0.715 - h(n, 61) * 0.02) - 0.05 + q * 0.4, y: 0.34 + h(n, 62) * 0.42, z: 0.45, side: 1 };
    }, 0.36);
    const { a, b, f, e, go } = o, there = clamp((e - go) / 0.6, 0, 1) * clamp((P - e) / 0.6, 0, 1), beat = (t * 1.15 + r(4)) % 3, hit = b.look ? 0 : there * (beat < 2 ? Math.max(0, Math.sin(beat * Math.PI * 2)) ** 6 : 0); // 톡톡 두 번, 쉬고
    const face = b.side || (r(5) < 0.5 ? -1 : 1), yaw = f < 0.97 ? (b.x < a.x ? 0 : Math.PI) : b.look ? (Math.sin(t * 0.6 + i) > 0 ? 0.9 : Math.PI - 0.9) : face < 0 ? 0 : Math.PI;
    return { x: a.x + (b.x - a.x) * f + (b.side ? face * hit * 0.012 : 0) + 0.003 * Math.sin(t * 1.3 + i), y: a.y + (b.y - a.y) * f + (b.floor ? hit * 0.016 : 0) + 0.008 * Math.sin(t * 1.1 + i), z: a.z + (b.z - a.z) * f, yaw, lean: (b.floor ? 0.55 : 0.08) * there + hit * 0.14, dig: 0 };
  },
  // 🫓 광어: 모래를 덮고 눈만 내놓고 있다가 (b 1), 모래를 확 날리며 떠올라 (b 0) 바닥 위를 너울너울 간 다음 내려앉아 몸을 떨며 모래를 덮는다
  atFlat(i, t) {
    const r = k => this.rnd(i, k), P = 19 + r(1) * 13, h = (n, k) => this.rnd(i * 53 + n % 9973, k), lane = Math.floor(i / AQ_KINDS.fish) % 4, deep = 1 + 0.35 * lane;
    const o = this.tour(t + r(3) * 120, P, n => ({ x: 0.27 + h(n, 70) * 0.46, y: 0, z: 0.06 + ((lane * 0.23 + h(n, 71) * 0.2) % 0.72) * deep }), 0.17);
    const { a, b, n, e, go, f } = o, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, up = Math.min(clamp(e / 0.7, 0, 1), clamp((go - e) / 1.1, 0, 1)), lift = 0.075 * up * up * (3 - 2 * up);
    const set = e - go; // 내려앉은 뒤 초
    const bury = e < go ? 1 - clamp(e / 0.32, 0, 1) : clamp((set - 0.35) / 2.1, 0, 1), wig = set > 0.2 && set < 2.3 ? Math.sin((set - 0.2) / 2.1 * Math.PI) : 0;
    const way = m => { const A = { x: 0.27 + h(m, 70) * 0.46, z: 0.06 + ((lane * 0.23 + h(m, 71) * 0.2) % 0.72) * deep }, B = { x: 0.27 + h(m + 1, 70) * 0.46, z: 0.06 + ((lane * 0.23 + h(m + 1, 71) * 0.2) % 0.72) * deep }; return Math.atan2((B.z - A.z) * 0.36, -(B.x - A.x) * this.asp); };
    let w0 = way(n - 1), w1 = way(n), dw = Math.atan2(Math.sin(w1 - w0), Math.cos(w1 - w0));
    const floor = 0.962, sp = e < go ? 6 * (e / go) * (1 - e / go) / go : 0;
    return { flat: 1, x, z, floor, y: floor - lift, yaw: w0 + dw * clamp(e / 0.8, 0, 1), bury, wig, lift, e, go, set, sx: a.x, sz: a.z, id: n, run: up, sp, dig: 0, wait: P - e };
  },
  EEL: [8 / 2048, 520 / 1024, 2032 / 2048, 224 / 1024], // 곰치 몸 그림 자리, 아래턱 (경첩 px, py)
  JAW: { U: [8 / 2048, 790 / 1024, 350 / 2048, 130 / 1024], w: 350 / 2816, h: 130 / 310, px: 262 / 350, py: 12 / 130, x: 262 / 2816, y: 192 / 310, open: 0.36 },
  // 🐍 곰치: 산호 바위 굴에 산다. 머리만 내밀고 입을 뻐끔거리며 흔들흔들, 놀라면 쏙, 먹이다 싶으면 덥석.
  // 한참 뒤 온몸으로 구불구불 헤엄쳐 건너편 굴로 간다. 몸은 머리가 지나간 길을 그대로 따라간다 (길 P 위의 자리)
  HOLES: [[0.245, 0.8, 0.34], [0.72, 0.78, -0.3], [0.25, 0.55, 0.1], [0.735, 0.6, -0.1]], // 배경 사진 속 굴 [x, y, 나오는 쪽 기울기]
  morayWay(n) {
    const a = this.asp, key = n + '|' + a.toFixed(3);
    if (this.wayKey === key) return this.way;
    const h = (m, k) => this.rnd(m % 9973 + 211, k), pick = m => (m % 2 + 2) % 2 + (h(m, 90) < 0.4 ? 2 : 0), A = this.HOLES[pick(n)], B = this.HOLES[pick(n + 1)], d = A[0] < 0.5 ? 1 : -1;
    const ax = this.reefX(A[0]) * a, bx = this.reefX(B[0]) * a, low = 0.74 + h(n, 91) * 0.1, L = MORAY.len;
    // 굴 속 (안 보이는 곳) → 굴 → 모래 위 → 건너편 굴 → 그 속
    const K = [[ax - d * L * 1.15, A[1] + 0.1], [ax - d * L * 0.5, A[1] + 0.06], [ax, A[1]], [ax + d * 0.2, A[1] + A[2] * d * 0.12 - 0.02], [ax + (bx - ax) * 0.36, low], [ax + (bx - ax) * 0.64, low - 0.07 + h(n, 92) * 0.1], [bx - d * 0.2, B[1] + 0.03], [bx, B[1]], [bx + d * L * 0.5, B[1] + 0.06], [bx + d * L * 1.3, B[1] + 0.1]];
    const pts = [];
    for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < 14; j++) {
      const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)], f = j / 14, g = c => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * f + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * f * f + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * f ** 3);
      pts.push([g(0), g(1)]);
    }
    let len = 0, start = 0, end = 0;
    pts.forEach((p, i) => { if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); p[2] = len; if (i === 28) start = len; if (i === 98) end = len; });
    this.wayKey = key;
    return this.way = { pts, start, end, len, d };
  },
  onWay(w, q) { q = clamp(q, 0, w.len); let lo = 0, hi = w.pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (w.pts[m][2] <= q) lo = m; else hi = m; } const A = w.pts[lo], B = w.pts[hi], k = (q - A[2]) / Math.max(1e-6, B[2] - A[2]); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; },
  moray(t) {
    const T0 = MORAY.leg, n = Math.floor(t / T0), e = t - n * T0, w = this.morayWay(n), L = MORAY.len, h = k => this.rnd(n % 9973 + 77, k), ez = (f) => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); };
    const swim = 40, go = 13; // 이때부터 헤엄 (초), 걸리는 초
    let out = L * (0.13 + 0.1 * h(1)) * ez((e - 1.5) / 3.5) + L * 0.17 * ez((e - 12 - h(2) * 4) / 4); // 천천히 나온다
    const s1 = 8 + h(3) * 2, s2 = 24 + h(4) * 3, b1 = 31 + h(5) * 4;
    const shy = s => ez((e - s) / 0.28) * (1 - ez((e - s - 2.2) / 3)); // 놀라서 쏙 → 천천히 다시
    out *= 1 - 0.92 * Math.max(shy(s1), shy(s2));
    let bite = ez((e - b1) / 0.16) * (1 - ez((e - b1 - 0.3) / 1.3)); // 덥석
    out += bite * L * 0.2;
    if (this.hunt && this.hunt.by === HUNT.eel) { const H = this.mealAge(this.hunt), g = ez(H / 1.6) * (1 - ez((H - 5.2) / 1.8)); bite = ez((H - HUNT.go) / 0.24) * (1 - ez((H - HUNT.hit - 0.1) / 1.4)); out = out * (1 - g) + (L * 0.24 + bite * L * 0.28) * g; }
    const f = clamp((e - swim) / go, 0, 1), all = w.end + L * 1.12 - w.start, move = f * f * (3 - 2 * f), run = Math.min(1, f * 6, (1 - f) * 6);
    const head = w.start + out * (1 - move) + all * move, P = [], side = w.d; // 머리가 길의 어디까지 왔는지
    const on = q => this.onWay(w, q);
    const S = MORAY.seg;
    for (let k = 0; k <= S; k++) {
      const u = k / S, q = head - u * L, [x, y] = on(q), [x2, y2] = on(q + 0.01), [x1, y1] = on(q - 0.01), dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
      // 헤엄칠 때: 머리에서 꼬리로 가는 물결 (뒤로 갈수록 크게). 굴에서는 내민 몸만 느리게 흔들린다
      const free = clamp((q - w.start) / 0.1, 0, 1), off = run * (0.008 + 0.034 * u) * Math.sin(u * 11 - e * 7.5) + (1 - run) * free * 0.012 * Math.sin(e * 1.1 + u * 5) * (1 - u);
      P.push([x + dy / l * off, y - dx / l * off]);
    }
    return { P, side, run, gape: clamp(0.38 + 0.3 * Math.sin(t * 2.3) + bite * 1.2 - (this.hunt && this.hunt.by === HUNT.eel && this.hunt.hit && this.mealAge(this.hunt) > HUNT.hit + 0.08 ? 1.5 * (1 - ez((this.mealAge(this.hunt) - 4) / 1)) : 0), 0.05, 1.25), out: head - w.start, headX: P[0][0] / this.asp, headY: P[0][1], bite };
  },
  at(i, t) {
    const s = this.kind(i);
    if (s === AQ.FLAT) return this.atFlat(i, t);
    if (s === AQ.ROCK) return this.atRock(i, t);
    if (s === AQ.BEAK) return this.atBeak(i, t);
    const n = Math.floor(i / AQ_KINDS.fish), sn = s === AQ.SNAPPER, r = k => this.rnd(s, k), q = k => this.rnd(i, k + 20) - 0.5, u = t - (sn ? n * 1.7 : (n % 2) * 2.6 + (n >> 1) * 23), far = sn ? 1.9 : this.far((n >> 1) * 24 + i % 12 + 6); // 둘씩 짝지어 다닌다
    // W: 헤엄친 만큼 가는 시간. 꼬리를 치고 스르르 미끄러지다 (빠름) 잠깐 멈춰 떠 있고 (느림), 가끔 휙 달아난다
    const o = 0.5 + r(6) * 0.35, gap = 19 + r(7) * 15, n0 = Math.floor(u / gap), e = clamp((u - n0 * gap) / 1.5, 0, 1);
    const W = u + 0.6 / o * Math.sin(u * o + r(8) * 6.28) + 0.3 / (o * 1.9) * Math.sin(u * o * 1.9 + r(9) * 6.28) + 2.4 * (n0 + e * e * (3 - 2 * e));
    const w = (0.1 + r(1) * 0.09) / (1 + 0.16 * (far - 1)), z = clamp(far * (0.5 + 0.48 * Math.sin(W * w * 0.8 + r(5) * 6.28 + (n >> 1) * 2.4)) + q(3) * 0.4, 0, far);
    // 가운데는 고르게 지나가고 끝에서 돈다. 맨 뒤 (산호 뒤)에 있을 때는 끝까지 안 가서, 산호에 다 가려지는 일이 없다 (세면 늘 그 수)
    const x = 0.29 * Math.asin(0.97 * Math.sin(W * w * 1.3 + r(2) * 6.28 + 0.6 * Math.sin(W * w * 0.43 + r(3) * 6.28))) + q(1) * 0.06, back = clamp((z - 0.5) / 0.22, 0, 1), deep = clamp((z - 1.2) / 1.5, 0, 1);
    // 가끔 바닥으로 내려가 모래를 콕콕 뒤진다 (dig 0~1). 떠 있을 때도 살짝 오르내린다
    const dig = Math.max(0, Math.sin(u * (0.07 + r(10) * 0.04) + r(11) * 6.28)) ** (sn ? 5 : 12), y = clamp((sn ? 0.5 : 0.14 + ((s * 5) % 8) / 8 * 0.52) + 0.08 * Math.sin(W * w * 1.7 + r(4) * 6.28) + 0.009 * Math.sin(u * 0.9 + i) + q(2) * 0.26, 0.09, 0.76);
    return { x: 0.5 + x * (1 - 0.42 * back * back * (3 - 2 * back)) * (1 - 0.2 * deep), z, y: y + (0.89 - y) * 0.9 * dig + 0.006 * dig * Math.sin(u * 5), dig };
  },
  swim(i, t) {
    const a = this.at(i, t - 0.05), b = this.at(i, t + 0.05), p = this.at(i, t), vx = (b.x - a.x) * 25, vz = (b.z - a.z) * 6, vy = (b.y - a.y) * 10;
    const k = this.drop('fish', i, 2.4), m = this.meal;
    if (k < 1) p.z *= k; // 물 앞쪽에 퐁당, 그다음 제 깊이로
    if (p.flat) return this.swimFlat(i, p, k);
    const o = { ...p, y: p.y * k - 0.12 * (1 - k), yaw: p.yaw ?? Math.atan2(vz, -vx), v: Math.hypot(vx, vz), tilt: clamp(vy * 0.7, -0.38, 0.38) + 0.32 * p.dig + (p.lean || 0) };
    if (this.leave && this.leave.fish === i) return this.toExit(o, this.leave);
    if (this.hunt) return this.toHunt(o, this.hunt, i);
    return m && m.fish === i ? this.toMeal(o, m, i) : o;
  },
  // 광어: 새로 넣으면 팔랑팔랑 내려앉고, 바다로 갈 때는 모래에서 떠올라 나간다
  swimFlat(i, p, k) {
    const o = { ...p, v: 0.3, tilt: 0 };
    if (k < 1) { o.y = p.floor * k - 0.12 * (1 - k); o.lift = p.floor - o.y; o.bury = 0; o.run = 1; o.wig = 0; o.x += Math.sin(k * 14) * 0.02 * (1 - k); o.dust = 0; }
    const l = this.leave;
    if (this.hunt && this.hunt.by === i) return this.pounce(o, this.hunt);
    if (l && l.fish === i) { const e = this.mealAge(l), f = clamp(e / 1.5, 0, 1), q = f * f * (3 - 2 * f); o.x += (0.88 + 0.3 * clamp((e - 1.1) / (FREE.gone - 1.1), 0, 1) ** 1.4 - o.x) * q; o.y += (0.72 - o.y) * q; o.lift = Math.max(0, o.floor - o.y); o.bury = Math.min(o.bury, 1 - clamp(e / 0.3, 0, 1)); o.run = q; o.yaw += Math.atan2(Math.sin(Math.PI - o.yaw), Math.cos(Math.PI - o.yaw)) * q; }
    return o;
  },
  // 🐚 조개 먹는 물고기: 헤엄치던 자리 → 조개 옆 (고개를 숙이고 콕콕) → 다시 제자리
  toMeal(o, m, i) {
    const e = this.mealAge(m), q = this.rest(m.shell), sz = AQ_SIZE[this.kind(i)], g = this.on ? this.scene().glass : null, asp = g ? g.w / g.h : 2.3;
    if (!m.side) m.side = o.x < q.x ? -1 : 1;
    const ease = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); }, k = e < MEAL.go ? ease(e / MEAL.go) : e < MEAL.end ? 1 : 1 - ease((e - MEAL.end) / (MEAL.back - MEAL.end));
    const eat = e >= MEAL.go && e < MEAL.end, f = eat ? ((e - MEAL.go) / (MEAL.end - MEAL.go) * MEAL.left.length) % 1 : 0, peck = eat ? Math.sin(f * Math.PI) ** 4 * 0.022 : 0;
    const x = q.x + m.side * (sz * 0.5 * this.persp(q.z) / asp + 0.012 * this.mealLeft(m) - peck), y = 0.965 - 0.03 - 0.02 * this.mealLeft(m) - sz * 0.18 + peck * 0.8, z = q.z, yaw = m.side > 0 ? 0 : Math.PI;
    let d = yaw - o.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    return { x: o.x + (x - o.x) * k, y: o.y + (y - o.y) * k, z: o.z + (z - o.z) * k, yaw: o.yaw + d * Math.min(1, k * 1.6), v: o.v + (1.1 - o.v) * k, tilt: o.tilt + ((eat ? 0.42 + peck * 9 : 0.3) - o.tilt) * k };
  },
  // 🌊 바다로 가는 물고기: 오른쪽 수로 입구로 헤엄쳐 나간다
  toExit(o, l) {
    const e = this.mealAge(l), f = clamp(e / 1.5, 0, 1), k = f * f * (3 - 2 * f), x = 0.88 + 0.3 * clamp((e - 1.1) / (FREE.gone - 1.1), 0, 1) ** 1.4;
    let d = Math.PI - o.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    return { x: o.x + (x - o.x) * k, y: o.y + (0.72 - o.y) * k, z: o.z + (0.25 - o.z) * k, yaw: o.yaw + d * Math.min(1, k * 1.8), v: 1.6, tilt: o.tilt * (1 - k) };
  },
  // 🦈 사냥 준비: 만나는 자리 q (유리 앞 높이로), 덮치는 쪽 dir
  meet(h, t) {
    const a = this.asp, prey = this.at(h.prey, t + HUNT.hit);
    if (h.by === HUNT.eel) { const w = this.morayWay(Math.floor(t / MORAY.leg)), [x, y] = this.onWay(w, w.start + MORAY.len * 0.52); h.dir = w.d; h.q = { x: (x + w.d * 0.02) / a, y: this.fromY(y, 0.6), z: 0.6 }; return; }
    const p = this.at(h.by, t);
    if (p.flat) { const L = AQ_SIZE[AQ.FLAT] * 1.4 * this.persp(p.z), c = Math.cos(p.yaw); h.dir = c > 0 ? -1 : 1; h.q = { x: p.x - (c * L * 0.5 + Math.sign(c) * 0.05) / a, y: 0.875, z: clamp(p.z - 0.1, 0, 2) }; return; }
    h.q = { x: clamp(prey.x, 0.34, 0.66), y: clamp(prey.y, 0.35, 0.8), z: clamp(prey.z, 0.1, 0.6) }; h.dir = p.x < h.q.x ? 1 : -1;
  },
  toHunt(o, h, i) {
    const e = this.mealAge(h), q = h.q, a = this.asp, ease = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); }, way = h.dir > 0 ? Math.PI : 0;
    const go = (x, y, z, k, v, tilt, yk = k) => { let d = way - o.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return { ...o, dig: 0, x: o.x + (x - o.x) * k, y: o.y + (y - o.y) * k, z: o.z + (z - o.z) * k, yaw: o.yaw + d * Math.min(1, yk * 1.6), v: o.v + (v - o.v) * k, tilt: o.tilt + (tilt - o.tilt) * k }; };
    if (i === h.prey) { // 아무것도 모르고 다가오다가, 들키면 휙 달아난다
      const dash = h.hit ? 0 : 1 - (1 - clamp((e - HUNT.go - 0.06) / 0.7, 0, 1)) ** 3, k = e < 4 ? ease(e / 2.2) : 1 - ease((e - 4) / 2.8);
      const p = go(q.x + h.dir * dash * 0.34 / a, q.y - dash * 0.16 + 0.006 * Math.sin(e * 3), q.z, k, 0.25 + (dash > 0 && dash < 0.98 ? 2.2 : 0), -0.3 * h.dir * h.dir * (dash > 0 && dash < 0.95 ? 1 : 0));
      p.gulp = h.hit ? 1 - clamp((e - HUNT.hit + 0.02) / 0.14, 0, 1) : 1;
      return p;
    }
    const s = AQ_SIZE[this.kind(i)] * 1.25 * this.persp(q.z);
    if (i === h.by) { // 뒤에서 살금살금 → 확 덮친다 → 꿀꺽 → 바위로
      const pl = AQ_SIZE[this.kind(h.prey)] * 1.25 * this.persp(q.z), lunge = ease((e - HUNT.go) / (HUNT.hit - HUNT.go)), k = e < 4.3 ? ease(e / HUNT.stalk) : 1 - ease((e - 4.3) / 2.6), chew = e > HUNT.hit && e < 4.3 && h.hit ? Math.sin((e - HUNT.hit) * 14) * 0.06 : 0;
      return go(q.x - h.dir * (s * 0.42 + (pl * 0.4 + 0.17) * (1 - lunge)) / a, q.y + 0.012, q.z, k, e > HUNT.go && e < HUNT.hit ? 2.6 : 0.12, chew);
    }
    // 다른 물고기들은 깜짝 놀라 흩어졌다 돌아온다
    const f = e - HUNT.go; if (f < 0 || f > 3.4) return o;
    const dx = (o.x - q.x) * a, dy = o.y - q.y, dd = Math.hypot(dx, dy, (o.z - q.z) * 0.5) || 1, away = 0.17 * Math.exp(-((dd / 0.5) ** 2)) * ease(f / 0.35) * (1 - ease((f - 0.9) / 2.5));
    return { ...o, x: o.x + dx / dd * away / a, y: Math.min(0.9, o.y + dy / dd * away), v: o.v + (f < 0.5 ? 9 * away : 0) };
  },
  // 광어: 모래 속에서 기다리다가 확 솟아올라 문다. 그 자리에 내려앉아 다시 모래를 덮는다
  pounce(o, h) {
    const e = this.mealAge(h), f = e - HUNT.go, ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    if (f < 0) return { ...o, bury: 1, lift: 0, wig: 0, run: 0, e: 99, set: 99, y: o.floor };
    const up = ease(f / 0.26) * (1 - ease((f - 0.7) / 0.9)), lift = 0.085 * up, set = f - 1.6;
    return { ...o, x: o.x - Math.cos(o.yaw) * 0.05 * up / this.asp, lift, y: o.floor - lift, e: f, set, sx: o.x, sz: o.z, run: up, wig: set > 0 && set < 2.1 ? Math.sin(set / 2.1 * Math.PI) : 0, bury: set < 0.2 ? 1 - clamp(f / 0.2, 0, 1) : clamp((set - 0.2) / 1.8, 0, 1) };
  },
  // 🖥️ 누가 누구를 노릴지: 준비된 사냥꾼 중에서, 가장 가까이 있는 작은 물고기를 → 알릴 숫자 (번째 · 먹이 · 사냥꾼)
  pickHunt() {
    const t = this.now(), ids = this.slots(true).filter(i => i < 52), e = t % MORAY.leg, H = ids.filter(i => { const k = this.kind(i); return k === AQ.ROCK || (k === AQ.FLAT && (p => p.set > 2.6 && p.wait > HUNT.end + 1 && p.z < 1.3)(this.atFlat(i, t))); });
    if (e > 6 && e < 30) H.push(HUNT.eel, HUNT.eel);
    for (; H.length;) {
      const by = H.splice(Math.floor(Math.random() * H.length), 1)[0], eel = by === HUNT.eel, max = HUNT.bite[eel ? 'eel' : this.kind(by)], me = eel ? (w => ({ x: w.d > 0 ? 0.25 : 0.75, y: 0.7, z: 0.6 }))(this.morayWay(Math.floor(t / MORAY.leg))) : this.at(by, t);
      const L = ids.filter(i => i !== by && AQ_SIZE[this.kind(i)] <= max).map(i => { const p = this.at(i, t); return { i, d: Math.hypot((p.x - me.x) * this.asp, p.y - me.y, p.z - me.z) }; }).sort((a, b) => a.d - b.d);
      if (L.length) return (Math.floor(Town.have('tank', 'hunt') / 10000) % 2e5 + 1) * 10000 + L[0].i * 100 + by;
    }
    return 0;
  },
  mealAge(m) { return (performance.now() - m.t0) / 1000; },
  // 먹히는 조개의 남은 크기 (0 = 다 먹었다)
  mealLeft(m) { const e = this.mealAge(m); return e < MEAL.go ? 1 : e >= MEAL.end ? 0 : MEAL.left[Math.floor((e - MEAL.go) / (MEAL.end - MEAL.go) * MEAL.left.length)]; },
  // 🖥️ 서버 · 혼자 (5초마다): 🐚 먹기와 🌊 바다로 보내기. 먼저 알리고 (모든 기기가 같은 장면을 보여 준다) 끝나는 때에 하나 줄인다. 채널에 사람이 있을 때만
  feed() {
    const now = Date.now(), nf = this.count('fish'), ns = this.count('shell'), on = Multi.online && Multi.net && Multi.net.addTown;
    if (!this.ateT) this.ateT = now;
    if (on && !Multi.visiblePeers().length) return;
    const seen = this.on || this.friends().length > 0;
    if (seen && !this.seen) this.firstT = Math.max(now + MEAL_SEC.first * 1000, (this.fedT || 0) + MEAL_SEC.gap * 1000);
    if (seen && !this.seen) this.huntT = Math.max(now + HUNT.first * 1000, (this.huntedT || 0) + HUNT.every * 1000);
    if (!seen) this.firstT = 0;
    this.seen = seen;
    const bad = e => console.warn('[Aquarium] 쓰기 실패', e), local = (k, d) => { Town.prog.tank = { ...(Town.prog.tank || {}), [k]: Math.max(0, Town.have('tank', k) + d) }; };
    const up = (k, max) => { if (on) Multi.net.addTown('tank', k, 1, max).catch(bad); else local(k, 1); }, down = k => { if (on) Multi.net.subTown('tank', k).catch(bad); else local(k, -1); };
    const show = (k, what, sec) => { this.sceneT = now + sec * 1000 + 3500; up(k, 1e9); setTimeout(() => down(what), sec * 1000); };
    const free = Town.have('tank', 'free') > 0; // 바다로 보내는 중인지 (서버가 다시 켜져도 이어진다)
    if (!free && nf >= TANK_MAX.fish) { up('free', 1); this.outT = now + 5000; }
    else if (free && nf <= FREE.keep) down('free');
    if (now < (this.sceneT || 0)) return; // 앞 장면이 끝난 다음에
    if (nf && ns && (now >= this.ateT + (seen ? MEAL_SEC.near : MEAL_SEC.far) * 1000 || (this.firstT && now >= this.firstT))) { this.ateT = this.fedT = now; this.firstT = 0; show('eat', 'shell', MEAL.end); }
    else if (seen && nf > HUNT.keep && now >= this.huntT && this.slots(true)[nf - 1] < 52) {
      const v = this.pickHunt();
      this.huntT = now + (v ? HUNT.every : 5) * 1000;
      if (v) {
        const add = (k, d) => { if (on) Multi.net.addTown('tank', k, d, 2e9).catch(bad); else local(k, d); }, p = Math.floor(v / 100) % 100;
        this.huntedT = now; this.sceneT = now + HUNT.end * 1000 + 3500;
        add('hunt', v - Town.have('tank', 'hunt'));
        if (this.caught(v)) setTimeout(() => { add(p < 26 ? 'goneA' : 'goneB', 2 ** (p % 26)); down('fish'); }, HUNT.hit * 1000 + 400);
        console.log(`[Aquarium] 사냥: ${v % 100 === HUNT.eel ? '곰치' : v % 100}번이 ${p}번을 ${this.caught(v) ? '꿀꺽' : '놓침'} (${nf}마리)`);
      }
    }
    // 빈자리가 많이 쌓이면 아무도 없을 때 번호를 다시 매긴다
    else if (!seen && nf && this.slots(true)[nf - 1] - nf > 10) { for (const k of ['goneA', 'goneB']) if (Town.have('tank', k)) { if (on) Multi.net.setTown('tank', k, 0).catch(bad); else local(k, -Town.have('tank', k)); } this.sceneT = now + 5000; }
    else if (free && nf > FREE.keep && now >= (this.outT || 0)) { this.outT = now + FREE.sec * 1000 - 500; show('out', 'fish', FREE.gone); }
  },
  caught(v) { return this.rnd(Math.floor(v / 10000), 88) < HUNT.win; },
  // 이번에 먹을 물고기: 쪼아 먹는 줄돔 · 도미가 있으면 자주 그 물고기가, 납작한 광어는 빼고
  eater(id) {
    const all = this.slots(), best = all.filter(i => [AQ.BEAK, AQ.SNAPPER].includes(this.kind(i))), rest = all.filter(i => this.kind(i) !== AQ.FLAT), L = best.length && this.rnd(id, 71) < 0.7 ? best : rest.length ? rest : all;
    return L[Math.floor(this.rnd(id, 70) * L.length)];
  },
  // i 번째 조개 자리: 모래 위에 골고루
  rest(i) { const k = this.drop('shell', i, 1.8); return { x: 0.2 + 0.6 * ((i * 0.618034 + 0.31) % 1), z: (this.rnd(i, 60) * 0.5 + ((i * 0.7548777) % 1) * 0.5), k }; },
  // 새로 넣은 것은 물 위에서 퐁당 (0 → 1)
  drop(k, i, sec) { const b = this.born[k + i]; if (!b) return 1; const f = (performance.now() - b) / 1000 / sec; if (f >= 1) { delete this.born[k + i]; return 1; } return 1 - (1 - f) ** 3; },
  track() {
    const now = performance.now(), id = Town.have('tank', 'eat'), fresh = now - (this.trackT || -1e9) < 2000; // 오래 안 보다가 돌아왔으면 지난 일은 안 보여 준다
    this.trackT = now;
    if (this.meal && this.on) { const l = this.mealLeft(this.meal); if (l < (this.bite ?? 1)) Sfx.munch(); this.bite = l; } else this.bite = 1;
    if (this.meal && this.mealAge(this.meal) > MEAL.back) this.meal = null;
    if (fresh && id !== this.mealId && this.count('fish') && this.count('shell')) {
      this.meal = { t0: now, shell: this.count('shell') - 1, fish: this.eater(id) }; // 줄어들면 맨 뒤 조개가 없어지니 그것을 먹는다
      if (this.on) this.tell(tr('🐟 물고기가 배고픈가 봐요!', '🐟 A fish looks hungry!'));
    }
    this.mealId = id;
    const out = Town.have('tank', 'out');
    if (this.leave && this.mealAge(this.leave) > FREE.gone + 4) this.leave = null;
    if (fresh && out !== this.outId && this.count('fish')) {
      const i = this.slots().slice(-1)[0]; // 줄어들면 맨 뒤 물고기가 없어지니 그 물고기가 간다
      this.leave = { t0: now, fish: i };
      this.river.push({ t0: now + FREE.gone * 850, s: this.kind(i) });
      if (this.on) this.tell(tr('🌊 물고기가 바다로 돌아가요. 안녕! 👋', '🌊 A fish is going home to the sea. Bye! 👋'));
    }
    this.outId = out;
    const hv = Town.have('tank', 'hunt'), H = this.hunt;
    if (H && this.on) {
      const e = this.mealAge(H);
      if (!H.snd && e > HUNT.go) { H.snd = 1; Sfx.plop(); }
      if (!H.told && e > HUNT.hit + 0.1) {
        H.told = 1; if (H.hit) Sfx.munch(); else Sfx.soft();
        const eel = H.by === HUNT.eel, flat = !eel && this.kind(H.by) === AQ.FLAT;
        this.tell(H.hit ? tr(`😮 ${eel ? '곰치가' : flat ? '광어가' : '우럭이'} 작은 물고기를 꿀꺽!`, `😮 The ${eel ? 'moray eel' : flat ? 'flounder' : 'rockfish'} gulped a little fish!`) : tr('💨 휴! 작은 물고기가 도망쳤어요!', '💨 Phew! The little fish got away!'));
      }
    }
    if (H && this.mealAge(H) > HUNT.end) this.hunt = null;
    if (fresh && hv !== this.huntId && hv) {
      const prey = Math.floor(hv / 100) % 100, by = hv % 100, ids = this.slots(true).slice();
      if (ids.includes(prey) && (by === HUNT.eel || ids.includes(by))) { const h = { t0: now, prey, by, ids, hit: this.caught(hv) }; this.meet(h, this.now()); this.meal = null; this.hunt = h; }
    }
    this.huntId = hv;
    for (const k of ['fish', 'shell']) {
      const n = this.count(k), l = this.last[k];
      if (k === 'shell' && l != null && n < l && this.meal) this.meal.done = true; // 서버가 줄였다
      if (k === 'fish' && l != null && n < l && this.leave) this.leave.done = true;
      if (l != null && n > l && n - l < 4) for (let i = l; i < n; i++) this.born[k + (k === 'fish' ? this.slots(true)[i] : i)] = performance.now();
      this.last[k] = n;
    }
  },

  // 어항 옆 (칸 밖까지 거리)
  dist() { const k = World.tank; return k ? Math.hypot(Math.max(k.x * T - Player.x, 0, Player.x - (k.x + k.w) * T), Math.max(k.y * T - Player.y, 0, Player.y - (k.y + k.h) * T)) : Infinity; },
  near() {
    const d = this.dist(), k = World.tank;
    if (d > T * 1.3) return false;
    const [fx, fy] = FACING[Player.dir], dx = clamp(Player.x, k.x * T, (k.x + k.w) * T) - Player.x, dy = clamp(Player.y, k.y * T, (k.y + k.h) * T) - Player.y;
    return d < T * 0.5 || dx * fx + dy * fy > 0;
  },

  // 하나 넣기 (여럿이 같이 넣어도 최대를 넘지 않게)
  async put(k) {
    if (this.busy) return;
    const it = ITEMS[k], full = this.count(k) >= TANK_MAX[k];
    if (full || !((Game.inventory[k] | 0) > 0)) {
      Sfx.soft();
      this.tell(full ? tr(`${it.emoji} 가득 찼어요!`, `${it.emoji} It is full!`) : tr(`${it.emoji} ${it.ko === '생선' ? '물고기가' : '조개가'} 없어요. 섬 바닷가에서 낚시해 와요 🎣`, `No ${it.en} yet. Go fishing on the island shore 🎣`));
      return;
    }
    this.busy = true;
    let added = 1;
    try {
      const prog = Town.prog.tank || {};
      if (Multi.online && Multi.net && Multi.net.addTown) {
        const r = await Multi.net.addTown('tank', k, 1, TANK_MAX[k]);
        added = r.add;
        Town.prog.tank = { ...(Town.prog.tank || prog), [k]: Math.max(Town.have('tank', k), r.total) };
      } else Town.prog.tank = { ...prog, [k]: Town.have('tank', k) + 1 };
    } catch (e) { console.warn('[Aquarium] 넣기 실패', e); added = 0; }
    this.busy = false;
    if (!(added > 0)) { Sfx.soft(); this.tell(tr('다시 해 봐요', 'Try again')); return; }
    Game.inventory[k] -= added;
    Game.renderInventory();
    Game.gainXp(2);
    Sfx.pickup();
    this.tell(tr(`${it.emoji} 퐁당! ${this.count(k)}${k === 'fish' ? '마리' : '개'}`, `${it.emoji} Splash! ${this.count(k)}`));
    Game.writeSave();
    this.buttons();
  },
  tell(text) { this.say = text; this.sayT = performance.now() + 2600; if (this.el) { const e = this.el.querySelector('.aq-say'); e.textContent = text; e.classList.add('on'); } },
  // Space 로 넣을 것: 마지막에 고른 것. 없거나 가득 찼으면 다른 것
  choice() {
    const ok = k => (Game.inventory[k] | 0) > 0 && this.count(k) < TANK_MAX[k], a = this.pick || 'fish', b = a === 'fish' ? 'shell' : 'fish';
    return !ok(a) && ok(b) ? b : a;
  },
  buttons() {
    if (!this.el) return;
    const sel = this.choice(), keys = !document.body.classList.contains('touch');
    const h = ['fish', 'shell'].map((k, n) => { const full = this.count(k) >= TANK_MAX[k]; return `<button data-k="${k}" class="${(Game.inventory[k] | 0) > 0 && !full ? '' : 'no'}${keys && k === sel ? ' sel' : ''}">${keys ? `<kbd>${n + 1}</kbd>` : ''}${iconHtml(ITEMS[k])}<span>${full ? tr('가득', 'Full') : tr('넣기', 'Put in')}</span><b>${Game.inventory[k] | 0}</b></button>`; }).join('');
    if (h !== this.btnHtml) { this.btnHtml = h; this.el.querySelector('.aq-put').innerHTML = h; }
  },

  // ---------- 같이 보기 ----------
  packet() { return this.on && this.me ? [Math.round(this.me.x / this.scene().wall * 1000), Math.round(this.me.y), DIRS.indexOf(this.me.dir), this.me.moving ? 1 : 0] : 0; },
  read(p, d) {
    if (!Array.isArray(d)) { p.aq = null; return; }
    const old = p.aq, q = { x: clamp(Number(d[0]) || 0, -1400, 1400) / 1000, y: clamp(Number(d[1]) || 0, 0, 900), dir: DIRS[d[2]] || 'up', moving: !!d[3], walkT: old ? old.walkT : 0 };
    q.sx = old ? old.sx : q.x; q.sy = old ? old.sy : q.y;
    p.aq = q;
  },
  friends() { return Multi.visiblePeers().filter(p => p.aq); },

  // ---------- 그림 불러오기 ----------
  load() {
    return this.loading || (this.loading = Promise.all([['bg', 'bg.jpg'], ['fish', 'fish.webp'], ['fish2', 'fish2.webp'], ['shell', 'shell.webp'], ['reef', 'reef.png']].map(([n, f]) => new Promise(res => {
      const i = new Image();
      i.onload = () => { this.img[n] = i; res(); };
      i.onerror = () => { this.loading = null; res(); };
      i.src = `sprites/aqua/${f}?v=${ART_V}`;
    }))));
  },

  // ---------- 물속 (WebGL) ----------
  VS: `attribute vec2 a; uniform vec4 R, F, G; uniform vec2 S; uniform float M, N; uniform vec4 C[37]; varying vec2 v; varying float L; varying vec2 P;
    void main(){ v = a; L = 1.; vec2 p;
      if (M < .5) { p = a; }
      else if (M > 6.5 && M < 7.5) { vec2 q = (a - F.zw) * R.zw; q = vec2(q.x * F.x - q.y * F.y, (q.x * F.y + q.y * F.x)); p = vec2((R.x + q.x * G.x) / G.w, R.y + q.y); } // 곰치 턱: 경첩에서 돈다
      else if (M > 5.5 && M < 6.5) { vec4 b = C[int(a.x * 36. + .5)]; float h = (a.y - .5) * F.x; p = vec2((b.x + b.z * h) / F.y, b.y + b.w * h); L = 1. + .1 * b.w; } // 곰치 몸: 등뼈를 따라
      else if (M > 4.5 && M < 5.2) { // 광어: 바닥에 납작하게. F: cos, sin, 물결 박자, 물결 세기 / G.w 폭÷높이
        vec2 q = a - .5; float wv = F.w * (.35 + a.x) * sin(a.x * 7. - F.z); q.y *= 1. - abs(wv) * .8;
        p = vec2(R.x + (q.x * F.x - q.y * F.y) * R.z / G.w, R.y + (q.x * F.y + q.y * F.x) * R.z * .42 - wv * R.z * .16); L = 1. + wv * 1.1; }
      else if (M < 1.5) { // 물고기: 몸을 옆으로 물결치며 (머리는 조금, 꼬리는 많이) 가는 쪽으로 돌린다
        float s = a.x, w = 5.2 * s - F.y, A = F.z * (.12 + s * s), d = A * sin(w) + G.w * s * s, X = (s - .42) * (1. - F.z * .5 * s);
        float c = F.x, n = F.w, z = X * n + d, k = 1. / (1. + z * .42);
        vec2 q = vec2((X * c - d * n) , (a.y - .5)) * k;
        L = 1. + .3 * A * cos(w) * 5.2 * sign(c) + .1 * n;
        float tc = cos(G.x), ts = sin(G.x); q = vec2(q.x * tc - q.y * ts, q.x * ts + q.y * tc);
        p = R.xy + q * R.zw; }
      else { float b = 1. - a.y; p = R.xy + (a - .5) * R.zw; p.x += b * b * F.x * sin(F.y + b * 1.6); }
      P = p; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`,
  FS: `precision highp float; float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
    varying vec2 v; varying float L; varying vec2 P; uniform sampler2D X, Y; uniform float M, N, t; uniform vec4 U, G; uniform vec2 S;
    float ca(vec2 q){ q = mod(q, 6.2832) - 250.; vec2 i = q; float c = 1.; for (int n = 0; n < 4; n++) { float w = t * .55 * (1. - 3.5 / float(n + 1)); i = q + vec2(cos(w - i.x) + sin(w + i.y), sin(w - i.y) + cos(w + i.x)); c += 1. / length(vec2(q.x / (sin(i.x + w) / .005), q.y / (cos(i.y + w) / .005))); } c = 1.17 - pow(c / 4., 1.4); return min(1., pow(abs(c), 8.)); }
    void main(){
      if (M < .5) { // 뒤 (M 0) · 산호만 다시 (M .3: 물고기가 산호 뒤로 지나가게): 산호와 모래 사진 + 물결 · 햇살 · 바닥의 물빛. 넓은 화면에서는 가운데 빈 물만 늘인다
        float e = min(.5, S.y / S.x * .56), x = v.x < e ? v.x / e * .31 : v.x > 1. - e ? 1. - (1. - v.x) / e * .31 : .31 + (v.x - e) / max(.001, 1. - 2. * e) * .38;
        if (M > .1 && M < .25) { // 멀리 있는 산호: U 바깥 끝, 크기, 바닥, 흐림 (G.x 1 이면 왼쪽 오른쪽을 바꿔서)
          float d = (min(v.x, 1. - v.x) - U.x) / (U.y * e) * .31, y = .95 - (U.z - v.y) / U.y; if (d < 0. || d > .31 || y < .01 || y > .99) discard;
          vec2 f = vec2((v.x < .5) == (G.x < .5) ? d : 1. - d, y); f += vec2(sin(y * 22. + t * .8), 0.) * .0013;
          float al = texture2D(Y, f).r * smoothstep(0., .05, d) * smoothstep(.99, .9, y) * N; gl_FragColor = vec4(mix(texture2D(X, f).rgb, vec3(.03, .33, .56), U.w) * al, al); return; }
        vec2 q = vec2(x, v.y); q += vec2(sin(v.y * 22. + t * .9), cos(v.x * 17. + t * .7)) * .0013;
        vec3 c = texture2D(X, clamp(q, .002, .998)).rgb;
        float a = S.x / S.y, sand = smoothstep(.7, .86, v.y), dy = max(.03, v.y - .62);
        c += vec3(.75, .95, 1.) * ca(vec2((v.x - .5) * a * 2.4 / dy * .8, 2.2 / dy) + 9.) * .3 * sand;
        float g = (v.x - .5) * a / (v.y + .55), r = sin(g * 9. + t * .23) * sin(g * 17. - t * .31) + sin(g * 31. + t * .4) * .4;
        c += vec3(.45, .75, .95) * smoothstep(.1, 1.3, r) * (1. - v.y) * .42;
        c += vec3(.35, .6, .7) * (1. - smoothstep(0., .05, v.y)) * .5;
        float al = M > .1 ? texture2D(Y, clamp(q, .002, .998)).r : 1.; gl_FragColor = vec4(c * al, al); return; }
      if (M > 7.5) { float d = length(v - .5) * 2., a = (1. - smoothstep(.1, 1., d + (ns(v * 5. + U.xy) - .5) * .9)) * N; gl_FragColor = vec4(vec3(.74, .8, .8) * a, a); return; } // 모래 먼지
      if (M > 4.5 && M < 5.2) { // 광어: G.x 모래를 덮은 만큼 (눈은 늘 보인다), G.y 흐림
        vec2 q = v; q.y += sin(v.x * 46. - G.z) * .014 * smoothstep(.2, .5, abs(v.y - .5));
        vec4 c = texture2D(X, U.xy + clamp(q, .003, .997) * U.zw, .0); vec2 w = vec2(v.x * .8 + v.y * .28, v.y * .4 - v.x * .6); float n = ns(w * 17. + ns(w * 40.) * .9) * .55 + ns(w.yx * 61. + 7.) * .45;
        // 볼록한 두 눈: 덮였을 때만 조금 크게 그려 모래 위로 내놓는다
        vec2 e1 = (v - vec2(.105, .40)) * vec2(1., .42), e2 = (v - vec2(.075, .53)) * vec2(1., .42); bool one = length(e1) < length(e2); vec2 ed = one ? e1 : e2; float er = length(ed), eye = (1. - smoothstep(.019, .027, er)) * smoothstep(.55, .9, G.x);
        vec4 ec = texture2D(X, U.xy + (vec2(.0705, .4835) + ed * .85) * U.zw, -1.); ec.rgb = mix(ec.rgb * 1.2, vec3(.52, .5, .4), .55 * smoothstep(.011, .024, er)) + .22 * smoothstep(.007, .002, length(ed - vec2(-.005, -.007)));
        float cov = smoothstep(n * .55, n * .55 + .5, G.x * 1.1);
        vec3 k = mix(c.rgb, vec3(.03, .33, .56) * c.a, G.y) * clamp(L, .6, 1.3), sd = vec3(.66, .73, .74) * (.86 + .22 * n);
        float edge = smoothstep(.0, .9, c.a), al = c.a * mix(1., .34, cov); vec4 o = vec4(mix(k, sd * c.a, cov) * mix(1., .34, cov) * edge, al * edge); gl_FragColor = mix(o, vec4(ec.rgb, 1.), eye) * N; return; }
      if (M > 3.5 && M < 4.5) { float d = length(v - .5) * 2.; float a = (1. - smoothstep(.86, 1., d)) * (.2 + .7 * smoothstep(.5, .92, d)) + 1. - smoothstep(0., .22, length(v - vec2(.33, .3))); gl_FragColor = vec4(vec3(.85, .97, 1.) * a, a) * N; return; }
      if (M > 2.5 && M < 3.5) { float a = (1. - smoothstep(0., 1., length(v - .5) * 2.)) * N; gl_FragColor = vec4(0., .05 * a, .09 * a, a); return; }
      vec4 c = texture2D(X, U.xy + v * U.zw, G.z);
      vec3 k = c.rgb * clamp(L, .55, 1.4) * (1.08 - .3 * v.y);
      k += c.a * vec3(.7, .95, 1.) * ca(P * vec2(S.x / S.y, 1.) * 4.5 + 4.) * .1 * (1. - v.y);
      k = mix(k, vec3(.03, .33, .56) * c.a, G.y);
      gl_FragColor = vec4(k, c.a) * N; }`,
  glInit() {
    const cv = this.gc = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: false, antialias: true });
    if (!gl) return null;
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, this.VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, this.FS));
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const pts = [], SEG = MORAY.seg;
    for (let i = 0; i <= SEG; i++) pts.push(i / SEG, 0, i / SEG, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const G = { gl, n: pts.length / 2, u: {}, tex: {} };
    for (const n of ['R', 'F', 'G', 'S', 'M', 'N', 'U', 't', 'X', 'Y', 'C']) G.u[n] = gl.getUniformLocation(pr, n);
    gl.uniform1i(G.u.X, 0); gl.uniform1i(G.u.Y, 1);
    return G;
  },
  tex(n) {
    const { gl, tex } = this.G, im = this.img[n];
    if (tex[n] || !im) return tex[n];
    const x = tex[n] = gl.createTexture(), pot = !(im.width & (im.width - 1)) && !(im.height & (im.height - 1));
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (pot) gl.generateMipmap(gl.TEXTURE_2D);
    return x;
  },
  // 수조 안에 그릴 것들 (뒤 → 앞)
  things(t) {
    const L = [], ids = this.slots().slice(), ns = this.count('shell');
    const m = this.meal, left = m ? this.mealLeft(m) : 1;
    for (let i = 0; i < Math.max(ns, m && left ? m.shell + 1 : 0); i++) {
      const bit = m && m.shell === i && !(m.done && i < ns), sc = bit ? left : 1;
      if (!sc) continue;
      const r = this.rest(i), y = this.floorY(r.z), sh = bit && sc < 1 ? Math.sin(performance.now() / 28) * 0.0022 : 0;
      L.push({ k: 'shell', i, s: (i + (i >> 3) * 3) % AQ_KINDS.shell, x: r.x + sh, y: y * r.k - 0.1 * (1 - r.k), floor: y, z: r.z, size: 0.125 * (1 - r.z * 0.38) * sc });
    }
    const lv = this.leave, going = lv && this.mealAge(lv) < FREE.gone;
    if (going && !ids.includes(lv.fish)) ids.push(lv.fish);
    for (const i of ids) {
      if (lv && lv.fish === i && !going && !lv.done) continue;
      const p = this.swim(i, t), s = this.kind(i), k = this.persp(p.z);
      p.y = this.toY(p.y, p.z);
      if (p.flat) { p.floor = this.floorY(p.z) - 0.003; p.lift = Math.max(0, p.floor - p.y); p.ord = p.lift < 0.004 ? p.z + 0.2 : p.z; }
      L.push({ k: 'fish', i, s, ...p, size: AQ_SIZE[s] * 1.25 * k * (0.92 + this.rnd(i, 9) * 0.16) * (p.gulp ?? 1) });
    }
    // 멀리 있는 산호: 수조가 깊어질수록 하나씩 나타난다
    const nf = this.count('fish'), to = this.far(nf); this.deep = this.deep ? this.deep + (to - this.deep) * 0.02 : to;
    if (this.img.reef) for (const [z, x, sw] of [[1.9, 0.165, 0], [3.1, 0.245, 1]]) { const al = clamp((this.deep - z + 0.15) / 0.5, 0, 1); if (al) L.push({ k: 'reef2', z, x, sw, al }); }
    if (this.img.reef) L.push({ k: 'reef', z: 0.72 });
    if (this.img.fish2) L.push({ k: 'moray', z: 0.721, ...this.moray(t) }); // 산호 바로 뒤: 굴에서 나온 만큼만 보인다
    const hu = this.hunt, act = hu && this.mealAge(hu) > 0.8 && this.mealAge(hu) < 5;
    const top = o => (act && o.k === 'fish' && (o.i === hu.prey || o.i === hu.by) ? (o.i === hu.by ? 2 : 1) : going && o.k === 'fish' && o.i === lv.fish ? 2 : m && ((o.k === 'fish' && o.i === m.fish) || (o.k === 'shell' && o.i === m.shell && !m.done)) && this.mealAge(m) > 1.2 && this.mealAge(m) < MEAL.end + 0.8 ? (o.k === 'fish' ? 2 : 1) : 0); // 먹는 물고기와 조개는 가려지지 않게 맨 앞에
    return L.sort((a, b) => top(a) - top(b) || (b.ord ?? b.z) - (a.ord ?? a.z));
  },
  // 먹는 동안 카메라가 다가간다 { x, y, w } (물 그림의 0~1, w 보이는 폭 · 높이 비율)
  zoom() {
    const m = this.meal, h = this.hunt;
    if (h) { const e = this.mealAge(h), f = clamp(Math.min((e - 0.5) / 1.9, (HUNT.end - e) / 2), 0, 1), w = 1 / (1 + 0.8 * f * f * (3 - 2 * f)); return { w, x: clamp(h.q.x - w / 2, 0, 1 - w), y: clamp(this.toY(h.q.y, h.q.z) - w / 2, 0, 1 - w) }; }
    if (!m) return { x: 0, y: 0, w: 1 };
    const e = this.mealAge(m), q = this.rest(m.shell), f = clamp(Math.min((e - 0.6) / 2.2, (MEAL.back - e) / 2), 0, 1), w = 1 / (1 + 0.95 * f * f * (3 - 2 * f));
    return { w, x: clamp(q.x - w / 2, 0, 1 - w), y: clamp(0.78 - w / 2, 0, 1 - w) };
  },
  // 물고기마다 이어지는 몸짓: 꼬리 박자 (ph) · 세기 (amp) · 몸 방향 (yaw) · 돌 때 휘는 정도 (bend).
  // 박자는 꼭 조금씩 더한다. '시각 × 빠르기' 로 하면 빠르기가 조금만 바뀌어도 꼬리가 파르르 떨고 몸이 반짝인다
  body(o) {
    const now = performance.now(), f = this.fins[o.i] || (this.fins[o.i] = { ph: o.i * 1.7, amp: 0.05, yaw: o.yaw, bend: 0, v: o.v, t: now }), dt = Math.min(0.1, (now - f.t) / 1000);
    if (dt <= 0) return f;
    if (now - f.t > 1000) { f.yaw = o.yaw; f.v = o.v; }
    f.t = now;
    const push = clamp((o.v - f.v) * 5, 0, 0.6); // 속도를 낼 때 세게, 미끄러질 때는 살랑살랑
    f.v += (o.v - f.v) * Math.min(1, dt * 3);
    f.amp += (clamp(0.03 + f.v * 0.24 + push * 0.12, 0.03, 0.13) - f.amp) * Math.min(1, dt * 3);
    f.ph += dt * clamp(2.2 + f.v * 14 + push * 6, 2.2, 8.5);
    let d = o.yaw - f.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    const most = (2.4 + f.v * 7) * dt, turn = clamp(d * Math.min(1, dt * 4), -most, most); // 제자리에서는 1초 넘게 천천히, 달아날 때는 휙 돈다
    f.yaw += turn;
    f.bend += (clamp(turn / dt * 0.09, -0.16, 0.16) - f.bend) * Math.min(1, dt * 5);
    return f;
  },
  drawWater(t, w, h) {
    const px = Math.min(1.5, devicePixelRatio || 1) * this.scene().k, W = Math.round(Math.min(1920, w * px)), H = Math.round(W * h / w), a = w / h;
    this.asp = a;
    if (!this.G) return this.drawFlat(t, W, H);
    const cv = this.gc, { gl, u, n } = this.G;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H);
    gl.uniform1f(u.t, t % 3600); gl.uniform2f(u.S, W, H);
    const draw = (mode, tex, R, o = {}) => {
      if (tex) gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1f(u.M, mode); gl.uniform1f(u.N, o.a ?? 1); gl.uniform4fv(u.R, R); gl.uniform4fv(u.F, o.F || [0, 0, 0, 0]); gl.uniform4fv(u.G, o.G || [0, 0, 0, 0]); gl.uniform4fv(u.U, o.U || [0, 0, 1, 1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, n);
    };
    gl.clearColor(0.02, 0.2, 0.38, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.tex('bg')) draw(0, this.tex('bg'), [0.5, 0.5, 1, 1]);
    for (const o of this.things(t)) {
      const fog = this.fog(o.z), blur = Math.min(1, o.z * 0.6 - 0.2);
      if (o.k === 'fish') {
        const two = o.s > 7, sheet = this.tex(two ? 'fish2' : 'fish'), cell = two ? o.s - 8 : o.s;
        if (!sheet) continue;
        if (o.flat) { this.drawFlounder(o, draw, sheet, a, t); continue; }
        const b = this.body(o), c = Math.cos(b.yaw), s = Math.sin(b.yaw), c2 = Math.sign(c || 1) * Math.max(0.07, Math.abs(c) ** 0.7), L = o.size * 1.18;
        draw(3, null, [o.x, this.floorY(o.z) - 0.02, L / a * 0.9, 0.05 * this.persp(o.z)], { a: 0.2 * o.y });
        draw(1, sheet, [o.x, o.y, L / a, L], { F: [c2, b.ph % 6.28318, b.amp, s * 0.75], G: [o.tilt * -Math.sign(c), fog, Math.max(0, blur), b.bend], U: [(cell % 4) / 4 + 0.002, (cell >> 2) / 2 + 0.004, 0.246, 0.492] });
      } else if (o.k === 'shell') {
        if (!this.tex('shell')) continue;
        draw(3, null, [o.x, o.floor + 0.004, o.size / a * 1.15, o.size * 0.3], { a: 0.5 });
        draw(2, this.tex('shell'), [o.x, o.y - o.size * 0.4, o.size / a * (o.i % 2 ? -1 : 1), o.size], { F: [0, 0, 0, 0], G: [0, fog * 0.6, blur, 0], U: [(o.s % 4) / 4 + 0.002, (o.s >> 2) / 2 + 0.004, 0.246, 0.492] });
      } else if (o.k === 'moray') {
        if (this.tex('fish2')) this.drawMoray(o, draw, a);
      } else if (o.k === 'reef2') {
        if (!this.tex('bg') || !this.tex('reef')) continue;
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex('reef')); gl.activeTexture(gl.TEXTURE0);
        draw(0.2, this.tex('bg'), [0.5, 0.5, 1, 1], { a: o.al, G: [o.sw, 0, 0, 0], U: [o.x, this.persp(o.z) * 1.1, this.floorY(o.z) + 0.004, this.fog(o.z) * 1.15] });
      } else if (this.tex('bg') && this.tex('reef')) {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex('reef')); gl.activeTexture(gl.TEXTURE0);
        draw(0.3, this.tex('bg'), [0.5, 0.5, 1, 1]);
      }
    }
    // 사냥: 덮칠 때 물방울이 확
    const hu = this.hunt, hf = hu ? this.mealAge(hu) - HUNT.hit + 0.12 : -1;
    if (hf > 0 && hf < 1.6) { const x = hu.q.x, y = this.toY(hu.q.y, hu.q.z); for (let k = 0; k < 20; k++) { const g = 1 - Math.exp(-hf * 5), an = this.rnd(k, 45) * 6.283, d = (0.02 + 0.075 * this.rnd(k, 46)) * g, q = 0.005 + this.rnd(k, 47) * 0.011; draw(4, null, [x + Math.cos(an) * d / a, y + Math.sin(an) * d * 0.7 - hf * hf * 0.07, q * 2 / a, q * 2], { a: 0.9 * (1 - hf / 1.6) }); } }
    // 공기 방울: 산호 사이 두 곳 + 새로 들어온 친구
    for (let i = 0; i < 26; i++) {
      const f = (t * (0.13 + this.rnd(i, 31) * 0.07) + this.rnd(i, 30)) % 1, side = i % 2 ? 0.17 * 1.78 / a : 1 - 0.15 * 1.78 / a, r = (0.008 + this.rnd(i, 32) * 0.012) * (0.7 + f * 0.6);
      draw(4, null, [side + (Math.sin(t * 2 + i * 3) * 0.006 + (this.rnd(i, 33) - 0.5) * 0.03) / a * 1.78, 0.9 - f * 0.92, r * 2 / a, r * 2], { a: 0.75 * Math.min(1, f * 8) });
    }
    for (const [key, b] of Object.entries(this.born)) {
      const f = (performance.now() - b) / 1000, i = Number(key.replace(/\D/g, '')), x = key[0] === 'f' ? this.swim(i, t).x : this.rest(i).x;
      for (let k = 0; k < 14; k++) { const r = 0.007 + this.rnd(k, 40) * 0.014, y = this.rnd(k, 42) * 0.34 * Math.min(1, f * 2.5) - Math.max(0, f - 0.4) * 0.16; if (y > 0) draw(4, null, [x + (this.rnd(k, 41) - 0.5) * 0.13 / a * 1.78, y, r * 2 / a, r * 2], { a: Math.max(0, 1 - f / 2.2) }); }
    }
    return cv;
  },
  drawFlounder(o, draw, sheet, a, t) {
    const L = o.size * 1.12, U = [3 / 4 + 0.002, 0.004, 0.246, 0.492], wave = 0.13 * o.run + 0.05 * o.wig, ph = t * (o.wig ? 26 : 7.5) + o.i;
    if (o.lift > 0.002) draw(3, null, [o.x, o.floor + 0.006, L / a * (0.9 + o.lift), L * 0.3], { a: 0.42 * clamp(1 - o.lift * 4, 0.2, 1) });
    else if (o.bury > 0) draw(3, null, [o.x, o.floor + 0.008, L / a * 0.86, L * 0.3], { a: 0.2 * o.bury }); // 볼록한 모래
    draw(5, sheet, [o.x, o.y, L, 0], { F: [Math.cos(o.yaw), Math.sin(o.yaw), ph % 6.28318, wave], G: [o.bury, this.fog(o.z) * 0.6, (t * (3 + 9 * Math.max(o.run, o.wig))) % 6.28318, a], U });
    // 모래: 확 떠오를 때, 갈 때 뒤로 살짝, 내려앉아 덮을 때 양옆으로
    const puff = (x, y, s, al, k) => { if (al > 0.01) draw(8, null, [x, y, s / a, s * 0.62], { a: al, U: [k * 3.7, k * 1.3, 1, 1] }); };
    const r = (k, j) => this.rnd(o.i * 7 + o.id % 997 + k, 100 + j);
    if (o.dust === 0) return;
    if (o.e < 2.6) for (let k = 0; k < 16; k++) { const f = o.e / (1.5 + r(k, 1) * 1.1); if (f >= 1) continue; const g = 1 - (1 - f) ** 2.6, an = r(k, 2) * 6.283; puff(o.sx + Math.cos(an) * (0.02 + 0.085 * g * (0.5 + r(k, 3))) * 2.2 / a, this.floorY(o.sz) - 0.003 + Math.sin(an) * 0.022 - g * (0.02 + 0.075 * r(k, 4)) + f * f * 0.03, L * (0.22 + 0.5 * g), 0.62 * (1 - f) ** 1.3, k); }
    if (o.e < 1.3) for (let k = 0; k < 22; k++) { const f = o.e / (0.6 + r(k, 5) * 0.6), an = r(k, 6) * 6.283; if (f < 1) puff(o.sx + Math.cos(an) * f * 0.1 * 2.2 / a, this.floorY(o.sz) - 0.005 - Math.sin(f * Math.PI) * (0.03 + 0.08 * r(k, 7)), 0.009 + r(k, 8) * 0.008, 0.95 * (1 - f), k + 30); } // 모래알
    if (o.set > 0 && o.set < 3) for (let k = 0; k < 12; k++) { const f = (o.set - 0.1 - k * 0.14) / 1.1; if (f <= 0 || f >= 1) continue; const sd = k % 2 ? 1 : -1; puff(o.x + (r(k, 9) - 0.5) * L * 0.7 / a, o.floor + sd * L * 0.1 - Math.sin(f * Math.PI) * 0.035, L * (0.16 + 0.26 * f), 0.5 * (1 - f), k + 60); }
  },
  drawMoray(o, draw, a) {
    const { gl, u } = this.G, { P } = o, S = MORAY.seg, D = this.spine || (this.spine = new Float32Array((S + 1) * 4)), sd = o.side;
    for (let k = 0; k <= S; k++) { const A = P[Math.max(0, k - 1)], B = P[Math.min(S, k + 1)], dx = A[0] - B[0], dy = A[1] - B[1], l = Math.hypot(dx, dy) || 1; D[k * 4] = P[k][0]; D[k * 4 + 1] = P[k][1]; D[k * 4 + 2] = -dy / l * sd; D[k * 4 + 3] = dx / l * sd; } // 아래쪽 방향 (배)
    gl.uniform4fv(u.C, D);
    const H = MORAY.fat, sheet = this.tex('fish2');
    if (o.run > 0) for (let k = 4; k < S; k += 5) draw(3, null, [P[k][0] / a, 0.93, 0.12 / a, 0.03], { a: 0.16 * o.run });
    // 턱 먼저 (몸 뒤), 그다음 몸
    const J = this.JAW, hx = J.x * MORAY.len, i0 = Math.min(S - 1, Math.floor(J.x * S)), fr = J.x * S - i0, cx = P[i0][0] + (P[i0 + 1][0] - P[i0][0]) * fr, cy = P[i0][1] + (P[i0 + 1][1] - P[i0][1]) * fr, nx = D[i0 * 4 + 2], ny = D[i0 * 4 + 3], h = (J.y - 0.5) * H;
    // 머리 방향 (왼쪽을 보는 그림이라 오른쪽을 보면 거울)
    const tx = P[0][0] - P[3][0], ty = P[0][1] - P[3][1], an = Math.atan2(ty, Math.abs(tx)) , mir = sd > 0 ? -1 : 1, ang = -an + (1 - o.gape) * J.open;
    draw(7, sheet, [cx + nx * h, cy + ny * h, J.w * MORAY.len, J.h * H], { F: [Math.cos(ang), Math.sin(ang), J.px, J.py], G: [mir, 0.2, 0, a], U: J.U });
    draw(6, sheet, [0, 0, 0, 0], { F: [H, a, 0, 0], G: [0, 0.2, 0, 0], U: this.EEL });
  },
  // 먹는 동안: 조개 부스러기가 튀고 "냠냠", 다 먹으면 💕
  crumbs(c, g, zm) {
    const m = this.meal;
    if (!m) return;
    const e = this.mealAge(m), q = this.rest(m.shell), x = g.x + (q.x - zm.x) / zm.w * g.w, y = g.y + (this.floorY(q.z) - 0.05 - zm.y) / zm.w * g.h, n = MEAL.left.length, step = (MEAL.end - MEAL.go) / n;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let b = 0; b < n; b++) {
      const f = e - MEAL.go - (b + 0.5) * step;
      if (f < 0 || f > 1.3) continue;
      for (let k = 0; k < 9; k++) {
        const r = j => this.rnd(b * 9 + k, 80 + j), px = x + (r(1) - 0.5) * 150 * (1 - Math.exp(-f * 3)), py = Math.min(y + 16, y - (26 + r(2) * 44) * Math.sin(Math.min(1, f * 1.4) * Math.PI) + f * 12);
        c.globalAlpha = clamp((1.3 - f) * 1.6, 0, 1); c.fillStyle = ['#f7e6cf', '#e8bfa6', '#fffaf0', '#c98f74'][k % 4];
        c.beginPath(); c.ellipse(px, py, 1.8 + r(3) * 2.8, 1.3 + r(4) * 2, r(5) * 6 + f * 4, 0, 7); c.fill();
      }
    }
    if (e > MEAL.go && e < MEAL.end) { c.globalAlpha = 0.95; c.font = `900 19px ${FONT_UI}`; c.lineWidth = 4; c.strokeStyle = 'rgba(3,40,70,.75)'; c.fillStyle = '#fff'; const yy = y - 150 + Math.sin(e * 8) * 3, say = tr('냠냠!', 'Yum!'); c.strokeText(say, x, yy); c.fillText(say, x, yy); }
    const h = e - MEAL.end;
    if (h > 0 && h < 1.8) { c.globalAlpha = 1 - h / 1.8; c.font = `26px ${FONT_EMOJI}`; c.fillStyle = '#000'; c.fillText('💕', x, y - 110 - h * 34); }
    c.restore();
  },
  // 곰치를 줄로 (작은 어항 · WebGL 없는 기기)
  eelLine(c, o, X, Y, w) {
    c.save(); c.lineCap = c.lineJoin = 'round';
    for (const [lw, col, dash] of [[w, '#5a3d1c', null], [w * 0.7, '#b98a3e', null], [w * 0.6, 'rgba(66,42,18,.75)', [w * 0.35, w * 0.8]]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath();
      o.P.forEach((p, k) => (k ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.stroke();
    }
    c.setLineDash([]); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(o.P[1][0]), Y(o.P[1][1]) - w * 0.15, w * 0.17, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(X(o.P[1][0]), Y(o.P[1][1]) - w * 0.15, w * 0.09, 0, 7); c.fill();
    c.restore();
  },
  // WebGL 이 안 되는 기기: 그림을 그대로
  drawFlat(t, W, H) {
    const cv = this.fc || (this.fc = document.createElement('canvas')), c = cv.getContext('2d');
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    if (this.img.bg) c.drawImage(this.img.bg, 0, 0, W, H); else { c.fillStyle = '#05466f'; c.fillRect(0, 0, W, H); }
    for (const o of this.things(t)) {
      if (o.k === 'moray') { this.eelLine(c, o, x => x / this.asp * W, y => y * H, MORAY.fat * H * 0.6); continue; }
      const im = o.k === 'fish' && o.s > 7 ? this.img.fish2 : this.img[o.k]; if (!im || o.k === 'reef' || o.k === 'reef2') continue;
      const cw = im.width / 4, ch = im.height / 2, s = o.size * H, m = o.k === 'fish' && Math.cos(o.yaw) < 0 ? -1 : 1, x = o.x * W, y = o.k === 'fish' ? o.y * H : o.y * H - s / 2, cell = o.k === 'fish' && o.s > 7 ? o.s - 8 : o.s;
      c.save(); c.translate(x, y); if (o.flat) { c.globalAlpha = 1 - 0.75 * o.bury; c.scale(1, 0.42); c.rotate(o.yaw); } else c.scale(m, 1); c.drawImage(im, (cell % 4) * cw, (cell >> 2) * ch, cw, ch, -s / 2, -s / 2, s, s); c.restore();
    }
    return cv;
  },

  // ---------- 들어와서 나갈 때까지 ----------
  async open() {
    Game.state = 'craft';
    Input.reset();
    Sfx.door();
    await this.run();
    Input.reset();
    Game.lastInputT = Date.now(); Game.quizT = 0;
    Sfx.door();
    Game.state = 'play';
  },
  // 높이 540 이 화면에 들게, 폭은 화면만큼 (x 는 가운데가 0). glass: 유리 자리
  scene() {
    const k = Math.min(innerHeight / 540, innerWidth / 760), half = innerWidth / k / 2, H = innerHeight / k, bot = H - 104;
    return { k, H, half, wall: half - 30, glass: { x: -half + 14, y: 12, w: half * 2 - 28, h: bot - 12 } };
  },
  run() {
    return new Promise(done => {
      const el = this.el = document.createElement('div');
      el.className = 'cine aqua';
      el.innerHTML = `<canvas></canvas><p class="aq-say"></p><div class="aq-put"></div><button class="cine-out" aria-label="exit"><i>🚪</i><span>${tr('나가기', 'Leave')}</span></button>`;
      document.body.appendChild(el);
      document.body.classList.add('in-cine');
      const cv = this.cv = el.querySelector('canvas'), keys = new Set();
      let raf = 0, last = performance.now(), go = null, err = false;
      this.btnHtml = '';
      this.load();
      if (this.G === undefined || (this.G && this.G.gl.isContextLost())) { try { this.G = this.glInit(); } catch (e) { console.warn('[Aquarium] WebGL 안 됨', e); this.G = null; } }
      this.me = { x: 0, y: this.scene().H - 26, dir: 'up', moving: false, walkT: 0 };
      this.on = true;
      this.track(); this.buttons();
      if (!this.count('fish') && !this.count('shell')) this.tell(tr('아직 비어 있어요. 🐟 를 넣어 볼까요?', 'It is empty. Shall we put in some 🐟?'));
      const finish = () => {
        if (!this.on) return;
        cancelAnimationFrame(raf);
        removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); removeEventListener('blur', bl);
        el.remove();
        document.body.classList.remove('in-cine');
        this.on = false; this.me = null; this.el = null;
        done();
      };
      const kd = e => {
        e.stopImmediatePropagation();
        if (['Escape', 'KeyQ'].includes(e.code)) { e.preventDefault(); finish(); return; }
        if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) this.put(this.choice()); return; }
        const num = /^(?:Digit|Numpad)([12])$/.exec(e.code); // 1 = 🐟, 2 = 🐚 (그다음 Space 도 그것을)
        if (num) { e.preventDefault(); if (!e.repeat) { this.pick = num[1] === '1' ? 'fish' : 'shell'; this.buttons(); this.put(this.pick); } return; }
        if (KEYMAP[e.code]) { e.preventDefault(); keys.add(e.code); go = null; }
      };
      const ku = e => { keys.delete(e.code); }, bl = () => keys.clear();
      addEventListener('keydown', kd, true); addEventListener('keyup', ku, true); addEventListener('blur', bl);
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-k]');
        if (b) this.put(this.pick = b.dataset.k); else if (e.target.closest('.cine-out')) finish();
      });
      cv.addEventListener('pointerdown', e => { e.preventDefault(); const s = this.scene(); const x = (e.clientX - innerWidth / 2) / s.k; go = { x: Math.abs(x) > s.half - 56 ? Math.sign(x) * (s.half + 60) : x, y: clamp(e.clientY / s.k, s.H - 74, s.H - 12) }; });
      const frame = now => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        try {
          const me = this.me, s = this.scene();
          let vx = 0, vy = 0;
          for (const k of keys) { vx += KEYMAP[k][0]; vy += KEYMAP[k][1]; }
          if (!vx && !vy && go) { const dx = go.x - me.x, dy = go.y - me.y, d = Math.hypot(dx, dy); if (d < 5) go = null; else { vx = dx / d; vy = dy / d; } }
          const d = Math.hypot(vx, vy);
          me.moving = d > 0;
          if (d) { me.x += vx / d * 185 * dt; me.y += vy / d * 185 * dt; me.walkT += dt; me.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up'; }
          me.y = clamp(me.y, s.H - 74, s.H - 12);
          if (Math.abs(me.x) > s.half + 26) { finish(); return; } // 왼쪽 · 오른쪽 끝으로 걸어 나가면 다시 섬마을 (영화관처럼)
          for (const p of this.friends()) { const q = p.aq, k = Math.min(1, dt * 10); q.sx += (q.x - q.sx) * k; q.sy += (q.y - q.sy) * k; if (q.moving) q.walkT += dt; }
          this.track(); this.buttons();
          if (this.sayT && now > this.sayT) { this.sayT = 0; el.querySelector('.aq-say').classList.remove('on'); }
          this.draw(this.now(), s);
        } catch (e) { if (!err) { err = true; console.error('[Aquarium]', e); } }
      };
      raf = requestAnimationFrame(frame);
    });
  },
  draw(t, s) {
    const cv = this.cv, c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr), g = s.glass, m = dpr * s.k, by = g.y + g.h;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const water = this.drawWater(t, g.w, g.h);
    c.setTransform(m, 0, 0, m, W / 2, 0);
    c.fillStyle = '#04101b'; c.fillRect(-s.half, 0, s.half * 2, s.H);
    const zm = this.zoom();
    c.drawImage(water, zm.x * water.width, zm.y * water.height, zm.w * water.width, zm.w * water.height, g.x, g.y, g.w, g.h);
    this.crumbs(c, g, zm);
    // 유리: 가장자리 그늘 + 비스듬한 빛
    let q = c.createLinearGradient(0, g.y, 0, by); q.addColorStop(0, 'rgba(2,16,30,.35)'); q.addColorStop(0.12, 'rgba(2,16,30,0)'); q.addColorStop(0.9, 'rgba(2,16,30,0)'); q.addColorStop(1, 'rgba(2,16,30,.55)');
    c.fillStyle = q; c.fillRect(g.x, g.y, g.w, g.h);
    c.fillStyle = 'rgba(255,255,255,.035)';
    for (const [x, w] of [[-0.3, 0.07], [-0.2, 0.025], [0.24, 0.05]]) { c.beginPath(); c.moveTo(g.w * (x + 0.08), g.y); c.lineTo(g.w * (x + w + 0.08), g.y); c.lineTo(g.w * (x + w - 0.06), by); c.lineTo(g.w * (x - 0.06), by); c.fill(); }
    // 어두운 방의 반들반들한 바닥: 수조가 비친다
    const fh = s.H - by;
    c.save(); c.beginPath(); c.rect(-s.half, by + 9, s.half * 2, fh); c.clip();
    c.globalAlpha = 0.34; c.translate(0, by + 9); c.scale(1, -0.62); c.drawImage(water, 0, water.height * 0.55, water.width, water.height * 0.45, g.x, -g.h * 0.45, g.w, g.h * 0.45); c.restore();
    q = c.createLinearGradient(0, by, 0, s.H); q.addColorStop(0, 'rgba(4,20,36,.25)'); q.addColorStop(1, 'rgba(3,10,18,.92)');
    c.fillStyle = q; c.fillRect(-s.half, by + 9, s.half * 2, fh);
    // 틀
    c.fillStyle = '#0b1c2b'; c.fillRect(-s.half, by, s.half * 2, 10); c.fillStyle = 'rgba(150,215,255,.5)'; c.fillRect(-s.half, by, s.half * 2, 1.4);
    c.strokeStyle = '#0b1c2b'; c.lineWidth = 14; c.strokeRect(g.x - 7, g.y - 7, g.w + 14, g.h + 14);
    // 몇 마리인지 (밖의 어항과 같은 수)
    const say = `🐟 ${this.count('fish')}   🐚 ${this.count('shell')}`;
    c.font = `900 19px ${FONT_UI}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    const tw = c.measureText(say).width + 26; c.fillStyle = 'rgba(3,18,32,.62)'; c.beginPath(); c.roundRect(g.x + 12, g.y + 12, tw, 34, 17); c.fill();
    c.fillStyle = '#e3f6ff'; c.fillText(say, g.x + 25, g.y + 30); c.textBaseline = 'alphabetic';
    // 양쪽 끝: 걸어 나가는 길 🏝️
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const d of [-1, 1]) {
      const x = d * (s.half - 32 + Math.sin(performance.now() / 350) * 2.5), y = by - 34;
      c.fillStyle = 'rgba(3,18,32,.62)'; c.beginPath(); c.arc(x, y, 21, 0, 7); c.fill();
      c.font = `20px ${FONT_EMOJI}`; c.fillStyle = '#fff'; c.fillText('🏝️', x - d * 3, y + 1);
      c.beginPath(); c.moveTo(x + d * 20, y); c.lineTo(x + d * 12, y - 6); c.lineTo(x + d * 12, y + 6); c.fill();
    }
    c.textBaseline = 'alphabetic';
    // 수조 앞을 지나가는 사람들
    const D = this.friends().map(p => ({ x: p.aq.sx * s.wall, y: clamp(p.aq.sy, s.H - 74, s.H - 12), e: p.aq, look: Multi.peerLook(p), wear: p.wear || [], name: p.name }));
    D.push({ x: this.me.x, y: this.me.y, e: this.me, look: Multi.myLook(), wear: wornList(Game.equip), name: Game.playerName, me: true });
    for (const o of D.sort((a, b) => a.y - b.y)) this.visitor(c, o, m, s);
  },
  // 사람: 밝은 수조 앞이라 조금 어둡고 푸르게, 발밑에는 비친 그림자
  visitor(c, o, m, s) {
    const P = 200, r = Math.ceil(P * m), l = this.pc || (this.pc = document.createElement('canvas'));
    if (l.width !== r) { l.width = r; l.height = r; }
    const k = l.getContext('2d');
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, r, r); k.setTransform(m, 0, 0, m, 0, 0);
    Inn.person(k, P / 2, P - 30, o.look, o.wear, o.e, 2.15);
    k.globalCompositeOperation = 'source-atop';
    const q = k.createLinearGradient(0, 50, 0, P - 26); q.addColorStop(0, 'rgba(16,80,130,.22)'); q.addColorStop(1, 'rgba(3,14,28,.55)');
    k.fillStyle = q; k.fillRect(0, 0, P, P); k.globalCompositeOperation = 'source-over';
    c.save(); c.globalAlpha = 0.2; c.translate(o.x, o.y); c.scale(1, -0.55); c.drawImage(l, -P / 2, -P + 30, P, P); c.restore();
    c.drawImage(l, o.x - P / 2, o.y - P + 30, P, P);
    Cinema.name(c, o.name, o.x, Math.min(s.H - 3, o.y + 13), o.me);
  },
};

// ============================================================
// 🐾 PenView — 펫 할머니: 그림 한 장 (왼쪽 풀밭 = 나 + 따라온 동물, 오른쪽 = 우리). 글자 · 버튼 없이
// 동물을 누르면 (또는 끌어다 놓으면) 들어가고 나온다. 머리 위 재료 방울을 누르면 받는다. 🍼 아기는 도리도리
// ============================================================
const PenView = {
  W: 600, H: 360, PEN: { x: 280, y: 56, w: 300, h: 280 }, GATE: { y0: 160, y1: 240 }, SIGN: { x: 14, y: 272, w: 236, h: 76 }, // SIGN: 🔨 우리 넓히기 팻말
  // 🔨 우리가 넓어지면 창도 우리도 커진다 (단계마다 오른쪽으로 80 · 아래로 40)
  fit() {
    const L = penLevel();
    if (this.fitL === L) return;
    this.fitL = L;
    this.W = 600 + 80 * L; this.H = 360 + 40 * L;
    this.PEN = { x: 280, y: 56, w: 300 + 80 * L, h: 280 + 40 * L };
    const gy = this.PEN.y + this.PEN.h / 2; this.GATE = { y0: gy - 40, y1: gy + 40 };
    this.SIGN = { x: 14, y: this.H - 88, w: 236, h: 76 };
  },
  sp: new Map(), // 그림 자리 (key → { x, y, j: 뛰기, shake })
  pets() { return Monsters.list.filter(m => m.owner === Multi.sid && m.def && Monsters.tameable(m)); },
  size(type, k = 1) { return Math.round(MONSTERS[type].size * 1.7 * Math.max(0.6, k)); }, // 아기도 누를 수 있게 너무 작지 않게
  // 있어야 할 자리 (풀밭 동물 / 우리 동물)
  layout() {
    this.fit();
    const out = [];
    this.pets().forEach((m, i) => out.push({ key: `m:${m.id}`, kind: 'pet', m, type: m.type, col: m.col | 0, s: this.size(m.type), x: 140 + (i % 2) * 70, y: 130 + Math.floor(i / 2) * 78, face: true }));
    // 우리가 넓어지면 한 줄에 더 많이 (조금 작게)
    const P = this.PEN, cap = Math.max(penCap(), Game.pen.length), cols = Math.max(4, Math.round((P.w - 40) / 66)), rows = Math.ceil(cap / cols);
    const gx = (P.w - 40) / cols, gy = (P.h - 90) / rows, k = clamp(Math.min(gx / 65, gy / 74), 0.7, 1);
    Game.pen.forEach((p, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      out.push({ key: `p:${p.id}`, kind: 'pen', p, i, type: p.t, col: p.c | 0, s: Math.round(this.size(p.t, penSize(p)) * k), x: P.x + 20 + gx * (c + 0.5) + (r % 2 ? gx * 0.18 : -gx * 0.1), y: P.y + 80 + gy * (r + 0.6), baby: penGrow(p) < 1, kid: !!p.b, love: penLove(p), ready: Village.penReady(p), face: c % 2 === 0 });
    });
    return out;
  },
  say(ko, en) { this.line = tr(ko, en); this.lineT = 2.6; if (Store.settings.lang === 'en') Speech.speak(en, 'en'); else Speech.speak(ko, 'ko'); },
  jump(sp, ex, ey, dur = 0.55, back) { sp.j = { sx: sp.x, sy: sp.y, ex, ey, t: 0, dur, back }; },
  run() {
    return new Promise(done => {
      const ov = document.createElement('div');
      ov.className = 'overlay inn-overlay pen-overlay';
      ov.innerHTML = `<div class="inn-box pen-box"><button class="tw-x pen-x" data-out="1">✕</button><canvas class="inn-cv pen-cv"></canvas></div>`;
      document.body.appendChild(ov);
      const cv = ov.querySelector('canvas'), dpr = Math.min(2, devicePixelRatio || 1), c = cv.getContext('2d');
      const box = ov.querySelector('.pen-box');
      const resize = () => { // 우리가 넓어지면 (창을 연 채로 넓혀도) 그림판도 커진다
        this.fit();
        if (cv.width === this.W * dpr && cv.height === this.H * dpr) return;
        cv.width = this.W * dpr; cv.height = this.H * dpr;
        cv.style.aspectRatio = `${this.W} / ${this.H}`;
        box.style.width = `min(${Math.round(this.W * 680 / 600)}px, calc(100vw - 32px), calc((100vh - 44px) * ${(this.W / this.H).toFixed(3)} + 20px))`; // 낮은 화면 (가로 폰) 에서도 다 보이게
      };
      this.fitL = null; resize();
      this.sp = new Map(); this.line = ''; this.lineT = 0; this.hover = null;
      let raf = 0, last = performance.now(), sel = 0, drag = null, outFrom = null, closed = false;
      this.say('동물 친구 맡길래?', 'Want to leave a friend here?');
      const finish = () => { if (closed) return; closed = true; cancelAnimationFrame(raf); removeEventListener('keydown', kd, true); ov.remove(); done(); };
      // 하기: 풀밭 동물 → 우리 / 우리 동물 → 풀밭 / 아기 → 도리도리 / 방울 → 받기
      const act = (it, bubble) => {
        const sp = this.sp.get(it.key);
        if (bubble && it.kind === 'pen' && it.ready) {
          Village.collectOne(it.i);
          this.fx.push({ x: it.x, y: it.y - it.s - 16, icon: ITEMS[Object.keys(MONSTERS[it.type].drops)[0]], n: it.ready, t: 0 });
          return;
        }
        if (it.kind === 'pet') {
          if (Game.pen.length >= penCap()) { // 꽉 참: 문까지 갔다가 튕겨 나온다
            if (sp) this.jump(sp, this.PEN.x - 10, 200, 0.4, { x: sp.x, y: sp.y });
            this.lockT = 1.2; Sfx.soft(); this.say('우리가 꽉 찼어', 'The pen is full');
            return;
          }
          const from = sp ? { x: sp.x, y: sp.y } : { x: it.x, y: it.y };
          Village.penIn(it.m.id);
          const np = Game.pen[Game.pen.length - 1];
          if (np) this.sp.set(`p:${np.id}`, { x: from.x, y: from.y, j: null, pending: true });
          this.say('잘 돌봐 줄게!', "I'll take good care!");
        } else if (it.baby) {
          if (sp) sp.shake = 0.6;
          Sfx.soft(); this.say('아기는 더 커야 해', 'The baby must grow first');
        } else {
          outFrom = { x: sp ? sp.x : it.x, y: sp ? sp.y : it.y, t: performance.now() };
          Village.penOut(it.i);
          this.say('잘 놀아!', 'Have fun!');
        }
      };
      this.fx = [];
      const items = () => this.layout();
      const hitAt = (x, y) => {
        const S = this.SIGN;
        if (x > S.x && x < S.x + S.w && y > S.y && y < S.y + S.h && penLevel() < PEN_UP.length) return { sign: true };
        const list = items();
        for (const it of list) if (it.kind === 'pen' && it.ready && Math.hypot(x - it.x, y - (it.y - it.s - 16)) < 18) return { it, bubble: true };
        let best = null, bd = 1e9;
        for (const it of list) {
          const sp = this.sp.get(it.key) || it, d = Math.hypot(x - sp.x, y - (sp.y - it.s * 0.45));
          if (d < Math.max(26, it.s * 0.7) && d < bd) { bd = d; best = it; }
        }
        return best ? { it: best } : null;
      };
      const pos = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) * this.W / b.width, y: (e.clientY - b.top) * this.H / b.height }; };
      ov.addEventListener('pointerdown', e => {
        if (e.target.closest('[data-out]')) { e.preventDefault(); finish(); return; }
        if (e.target === ov) { finish(); return; }
        if (e.target !== cv) return;
        e.preventDefault();
        const p = pos(e), h = hitAt(p.x, p.y);
        if (!h) return;
        if (h.sign) { this.upgrade(); return; }
        if (h.bubble) { act(h.it, true); return; }
        this.peek = { k: h.it.key, t: performance.now() + 2000 }; // 누른 동물: 2초 동안 🍼 · 💕
        drag = { it: h.it, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false };
        cv.setPointerCapture(e.pointerId);
      });
      cv.addEventListener('pointermove', e => {
        if (!drag) { // 마우스를 올린 동물: 🍼 · 💕
          if (e.pointerType === 'mouse') this.hover = pos(e);
          return;
        }
        const p = pos(e); drag.x = p.x; drag.y = p.y;
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 10) drag.moved = true;
      });
      cv.addEventListener('pointerleave', () => { this.hover = null; });
      cv.addEventListener('pointerup', e => {
        if (!drag) return;
        const d = drag; drag = null;
        const p = pos(e), inPen = p.x > this.PEN.x;
        if (!d.moved || (d.it.kind === 'pet' && inPen) || (d.it.kind === 'pen' && !inPen)) act(d.it);
      });
      const kd = e => {
        e.stopImmediatePropagation();
        const list = items();
        if (['Escape', 'KeyQ'].includes(e.code)) { e.preventDefault(); finish(); return; }
        if (e.repeat) return;
        const step = { ArrowLeft: -1, KeyA: -1, ArrowUp: -1, KeyW: -1, ArrowRight: 1, KeyD: 1, ArrowDown: 1, KeyS: 1 }[e.code];
        if (step && list.length) { e.preventDefault(); sel = (sel + step + list.length) % list.length; Sfx.click(); }
        else if ((e.code === 'Space' || e.code === 'Enter') && list[sel]) { e.preventDefault(); act(list[sel]); }
        else if (e.code === 'KeyR') { e.preventDefault(); if (Game.pen.some(p => Village.penReady(p))) { Village.collect(); } }
        else if (e.code === 'KeyU') { e.preventDefault(); this.upgrade(); }
      };
      addEventListener('keydown', kd, true);
      const frame = now => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        const list = items(), t = now / 1000;
        if (sel >= list.length) sel = Math.max(0, list.length - 1);
        for (const it of list) {
          let sp = this.sp.get(it.key);
          if (!sp) {
            // 방금 우리에서 나온 동물은 우리 쪽에서 뛰어나온다
            const from = it.kind === 'pet' && outFrom && now - outFrom.t < 4000 ? outFrom : null;
            sp = { x: from ? from.x : it.x, y: from ? from.y : it.y, j: null };
            if (from) outFrom = null;
            this.sp.set(it.key, sp);
          }
          if (sp.pending) { sp.pending = false; this.jump(sp, it.x, it.y); }
          if (drag && drag.it.key === it.key && drag.moved) { sp.x = drag.x; sp.y = drag.y + it.s * 0.3; sp.j = null; continue; }
          if (sp.j) {
            sp.j.t += dt;
            const k = Math.min(1, sp.j.t / sp.j.dur);
            sp.x = sp.j.sx + (sp.j.ex - sp.j.sx) * k; sp.y = sp.j.sy + (sp.j.ey - sp.j.sy) * k - Math.sin(Math.PI * k) * 46;
            if (k >= 1) { const b = sp.j.back; sp.j = null; if (b) this.jump(sp, b.x, b.y, 0.4); }
          } else if (Math.hypot(it.x - sp.x, it.y - sp.y) > 40) this.jump(sp, it.x, it.y);
          else { sp.x += (it.x - sp.x) * Math.min(1, dt * 8); sp.y += (it.y - sp.y) * Math.min(1, dt * 8); }
          sp.shake = Math.max(0, (sp.shake || 0) - dt);
        }
        this.lineT = Math.max(0, this.lineT - dt); this.lockT = Math.max(0, (this.lockT || 0) - dt);
        for (const f of this.fx) f.t += dt;
        this.fx = this.fx.filter(f => f.t < 1);
        resize();
        if (this.hover) { const h = hitAt(this.hover.x, this.hover.y); if (h && h.it) this.peek = { k: h.it.key, t: performance.now() + 120 }; } // 마우스가 머문 동물 (동물이 움직여도)
        this.draw(c, dpr, list, t, list[sel]);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    });
  },
  // 🔨 팻말을 눌렀다: 가진 재료를 넣는다
  async upgrade() {
    this.signT = 0.4;
    const ok = await Village.penUpgrade();
    if (ok) this.say(penLevel() >= PEN_UP.length ? '우리가 아주 커졌어!' : '고마워! 우리를 넓히고 있어', 'Thank you! Making the pen bigger');
    else if (penLevel() < PEN_UP.length) this.say('나무랑 돌을 더 모아 와 줘', 'Bring more wood and stone');
  },
  // 🔨 우리 넓히기 팻말 (왼쪽 아래): 다음 넓이 + 재료 (이번 단계에 모은 수 / 필요한 수)
  drawSign(c, t, round) {
    const S = this.SIGN, L = penLevel(), max = L >= PEN_UP.length;
    const bump = (this.signT || 0) > 0 ? Math.sin(this.signT * 30) * 3 : 0;
    this.signT = Math.max(0, (this.signT || 0) - 1 / 60);
    c.save(); c.translate(0, bump);
    round(S.x + S.w / 2 - 4, S.y + S.h - 4, 8, 14, 2, '#6d4c41'); // 기둥
    round(S.x, S.y, S.w, S.h, 10, '#a1683a'); round(S.x + 4, S.y + 4, S.w - 8, S.h - 8, 8, '#d7a86e');
    c.textBaseline = 'middle'; c.textAlign = 'left';
    c.font = `26px ${FONT_EMOJI}`; c.fillText(max ? '🏆' : '🔨', S.x + 10, S.y + S.h / 2);
    c.fillStyle = '#4e342e'; c.font = `900 15px ${FONT_UI}`;
    c.fillText(max ? `🐾 ${penCap()} MAX` : `🐾 ${penCap()} → ${PEN_LV[L + 1]}`, S.x + 46, S.y + 20);
    if (!max) {
      const need = PEN_UP[L], prev = penUpCum(L), have = (Town.prog && Town.prog.penup) || {};
      let x = S.x + 46;
      for (const [k, v] of Object.entries(need)) {
        const got = clamp((have[k] | 0) - (prev[k] | 0), 0, v), mine = Game.inventory[k] | 0;
        c.fillStyle = '#4e342e'; c.font = `16px ${FONT_EMOJI}`; c.fillText(ITEMS[k].emoji, x, S.y + 50);
        c.font = `800 13px ${FONT_UI}`; c.fillStyle = got >= v ? '#2e7d32' : mine ? '#4e342e' : '#8d6e63';
        c.fillText(`${got}/${v}`, x + 20, S.y + 50);
        x += 66;
      }
    }
    c.textBaseline = 'alphabetic';
    c.restore();
  },
  // 동물 하나 (게임 속 그림 그대로 + 색)
  animal(c, type, col, x, y, s, faceRight, t, phase, shake) {
    const def = MONSTERS[type], known = CRITTERS[type] || CRITTER_BY_EMOJI[def.emoji];
    c.save();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y + 2, s * 0.45, s * 0.14, 0, 0, Math.PI * 2); c.fill();
    c.translate(x, y);
    if (shake) c.rotate(Math.sin(shake * 40) * 0.18);
    if (faceRight) c.scale(-1, 1);
    if (col) c.filter = animalFilter(col);
    const m = { def, phase, animMv: 0, animT: 0, hitT: 0 };
    if (known) Critter.drawCached(c, type, s * 1.12, m, t);
    else {
      const spr = EmojiSticker.get(def.emoji, s, 2, false);
      if (spr) c.drawImage(spr, -s * 0.62, -s * 1.24, s * 1.24, s * 1.24);
      else { c.font = `${s}px ${FONT_EMOJI}`; c.textAlign = 'center'; c.fillText(def.emoji, 0, -s * 0.15); }
    }
    c.restore();
  },
  draw(c, dpr, list, t, selIt) {
    const P = this.PEN, G = this.GATE;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const round = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    // 풀밭 + 꽃
    rect(0, 0, this.W, this.H, '#9ccc65');
    for (let i = 0; i < 40; i++) { const x = (i * 97) % this.W, y = (i * 53) % this.H; rect(x, y, 3, 6, 'rgba(85,139,47,.5)'); }
    // 우리 바닥 (짚) + 여물통
    round(P.x, P.y, P.w, P.h, 10, '#e6cf8f');
    for (let i = 0; i < 30; i++) { const x = P.x + 10 + (i * 37) % (P.w - 20), y = P.y + 10 + (i * 61) % (P.h - 20); rect(x, y, 10, 2, 'rgba(180,140,60,.45)'); }
    round(P.x + P.w - 70, P.y + 10, 56, 16, 6, '#8d6e63'); round(P.x + P.w - 66, P.y + 12, 48, 8, 4, '#64b5f6');
    // 울타리 (왼쪽에 문)
    const post = (x, y) => { round(x - 4, y - 18, 8, 22, 2, '#8d5a2b'); };
    c.fillStyle = '#a1683a';
    rect(P.x, P.y - 10, P.w, 4, '#a1683a'); rect(P.x, P.y - 2, P.w, 4, '#a1683a');
    rect(P.x, P.y + P.h - 10, P.w, 4, '#a1683a'); rect(P.x, P.y + P.h - 2, P.w, 4, '#a1683a');
    for (let x = P.x; x <= P.x + P.w; x += 30) { post(x, P.y); post(x, P.y + P.h); }
    for (let y = P.y; y <= P.y + P.h; y += 28) { post(P.x + P.w, y); if (y < G.y0 || y > G.y1) post(P.x, y); }
    rect(P.x + P.w - 2, P.y, 4, P.h, '#a1683a');
    rect(P.x - 2, P.y, 4, G.y0 - P.y, '#a1683a'); rect(P.x - 2, G.y1, 4, P.y + P.h - G.y1, '#a1683a');
    // 문: 열림 (꽉 차면 닫히고 🔒)
    const cap = penCap(), full = Game.pen.length >= cap;
    if (full) { rect(P.x - 4, G.y0, 8, G.y1 - G.y0, '#8d5a2b'); c.font = `${22 + (this.lockT > 0 ? 6 * Math.sin(t * 30) : 0)}px ${FONT_EMOJI}`; c.textAlign = 'center'; c.fillText('🔒', P.x, (G.y0 + G.y1) / 2 + 8); }
    else { c.save(); c.translate(P.x, G.y0); c.rotate(Math.PI * 0.8); rect(0, -3, G.y1 - G.y0 - 10, 6, '#8d5a2b'); c.restore(); } // 문이 밖으로 열려 있다
    // 꽉 찬 정도: 동그라미 (우리 넓이만큼, 우리 위)
    const dg = Math.min(22, (P.w - 24) / cap);
    for (let i = 0; i < cap; i++) { c.fillStyle = i < Game.pen.length ? '#ff8a65' : 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(P.x + 12 + dg * (i + 0.5), P.y - 26, Math.min(7, dg * 0.36), 0, Math.PI * 2); c.fill(); }
    this.drawSign(c, t, round);
    // 👵 할머니 + 말
    const art = NpcArt.get('granny');
    if (art) c.drawImage(art, 10, 6, 64 * art.width / art.height, 64); else { c.font = `48px ${FONT_EMOJI}`; c.textAlign = 'left'; c.fillText('👵', 10, 56); }
    if (this.lineT > 0 && this.line) {
      c.font = `900 15px ${FONT_UI}`; const w = c.measureText(this.line).width + 20;
      c.globalAlpha = Math.min(1, this.lineT * 2);
      round(76, 18, w, 30, 14, '#fff'); c.fillStyle = '#4e342e'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(this.line, 86, 33.5); c.textBaseline = 'alphabetic';
      c.globalAlpha = 1;
    }
    // 나 (풀밭 왼쪽)
    Inn.person(c, 70, 270, Multi.myLook(), wornList(Game.equip), { dir: 'right', moving: false, walkT: 0 }, 2);
    // 동물 (아래쪽이 앞)
    const sorted = [...list].sort((a, b) => (this.sp.get(a.key) || a).y - (this.sp.get(b.key) || b).y);
    for (const it of sorted) {
      const sp = this.sp.get(it.key) || it;
      if (selIt && selIt.key === it.key) { c.strokeStyle = '#ff7043'; c.lineWidth = 3; c.beginPath(); c.ellipse(sp.x, sp.y + 2, it.s * 0.55, it.s * 0.2, 0, 0, Math.PI * 2); c.stroke(); }
      this.animal(c, it.type, it.col, sp.x, sp.y, it.s, it.face, t, it.key.length, sp.shake);
      if (it.kind === 'pen' && it.ready && !sp.j) {
        // 재료 방울 (통통)
        const by = sp.y - it.s - 16 - Math.abs(Math.sin(t * 4 + it.i)) * 4, ic = ITEMS[Object.keys(MONSTERS[it.type].drops)[0]];
        c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = '#ffb300'; c.lineWidth = 2.5; c.beginPath(); c.arc(sp.x, by, 15, 0, Math.PI * 2); c.fill(); c.stroke();
        c.drawImage(itemIcon(ic, 20).canvas, sp.x - 10, by - 10, 20, 20);
        if (it.ready > 1) { c.font = `900 11px ${FONT_UI}`; c.fillStyle = '#e65100'; c.textAlign = 'center'; c.fillText(`×${it.ready}`, sp.x + 16, by + 14); }
      }
    }
    // 🍼 아기 · 💕 짝이나 아기가 있는 엄마·아빠 (오른쪽 위): 마우스를 올리거나 누른 동물만. 앞 동물에 가려지지 않게 맨 위에
    const pk = this.peek && this.peek.t > performance.now() ? this.peek.k : null;
    for (const it of sorted) {
      if ((!it.kid && !it.love) || it.key !== pk) continue;
      const sp = this.sp.get(it.key) || it;
      c.font = `${it.love ? 15 + 2 * Math.sin(t * 4 + it.i) : 17}px ${FONT_EMOJI}`; c.textAlign = 'center';
      c.fillText(it.kid ? '🍼' : '💕', sp.x + it.s * 0.55, sp.y - it.s * 0.65);
    }
    // 받은 재료가 날아오른다
    for (const f of this.fx) {
      c.globalAlpha = 1 - f.t;
      c.drawImage(itemIcon(f.icon, 24).canvas, f.x - 12 - f.t * 60, f.y - 12 - f.t * 70, 24, 24);
      c.font = `900 14px ${FONT_UI}`; c.fillStyle = '#2e7d32'; c.textAlign = 'center'; c.fillText(`+${f.n}`, f.x + 14 - f.t * 60, f.y - f.t * 70);
      c.globalAlpha = 1;
    }
    // 따라온 동물이 없으면: 🥕 → 🐰 💕 그림
    if (!list.some(it => it.kind === 'pet')) {
      c.globalAlpha = 0.85; c.font = `26px ${FONT_EMOJI}`; c.textAlign = 'center';
      c.fillText('🥕 ➡️ 🐰 💕', 160, 150); c.globalAlpha = 1;
    }
  },
};

// 가방에서 끌어서 땅에 놓은 것: 내 캐릭터에서 그 곳으로 포물선을 그리며 날아가 떨어진다.
// 떨어지면 누구나 줍는 아이템 (손님은 방장에게 drop 으로 알린다). 4.5 칸보다 멀면 그만큼만
const Toss = {
  list: [],
  MAX: 4.5,
  // drop: 가방에서 끌어다 놓기 (날아가지 않고 그 자리에 바로 놓인다)
  throw(id, wx, wy, drop) {
    let dx = wx - Player.x, dy = wy - Player.y;
    const d = Math.hypot(dx, dy), max = this.MAX * T, min = 1.3 * T;
    if (d > max) { dx *= max / d; dy *= max / d; }
    else if (d < min) { // 너무 가까우면 바로 도로 주우니까 조금 앞으로
      const ux = d ? dx / d : ({ left: -1, right: 1 }[Player.dir] || 0), uy = d ? dy / d : ({ up: -1, down: 1 }[Player.dir] || 0);
      dx = ux * min; dy = uy * min;
    }
    let x = Player.x + dx, y = Player.y + dy;
    // 물/벽이면 나 쪽으로 당겨서 설 수 있는 곳에
    for (let i = 0; i < 12 && !World.canStand(x, y, 6); i++) { x -= dx / 12; y -= dy / 12; }
    if (!World.canStand(x, y, 6) || !Game.takeOne(id)) return false;
    if (drop) { this.land(id, x, y); return true; }
    const dist = Math.hypot(x - Player.x, y - Player.y);
    this.list.push({ type: id, x0: Player.x, y0: Player.y - 10, x1: x, y1: y, t: 0, dur: 0.28 + dist / T * 0.06, h: 14 + dist * 0.25 });
    if (x < Player.x - 4) Player.dir = 'left'; else if (x > Player.x + 4) Player.dir = 'right';
    Player.swingT = 0.25;
    Sfx.swing();
    return true;
  },
  // 땅에 놓기: 누구나 줍는 아이템 (손님은 방장에게 알린다)
  land(type, x, y) {
    Particles.dust(x, y);
    if (Multi.isGuest) Multi.send('drop', 'H', type, Math.round(x), Math.round(y));
    else Items.add(type, x, y, { dropped: true });
    Sfx.pickup();
  },
  update(dt) {
    for (const f of [...this.list]) {
      f.t += dt;
      if (f.t < f.dur) continue;
      this.list.splice(this.list.indexOf(f), 1);
      this.land(f.type, f.x1, f.y1);
    }
  },
  pos(f) {
    const p = Math.min(1, f.t / f.dur);
    return { x: f.x0 + (f.x1 - f.x0) * p, y: f.y0 + (f.y1 - f.y0) * p, up: Math.sin(Math.PI * p) * f.h, p };
  },
};

// 표정: 맞은 뒤 잠깐 아픈 얼굴, 줍기/잡기/신나는 몸짓 때 기쁜 얼굴 (fc: 다른 사람에게 받은 표정 1 기쁨, 2 아픔)
const HAPPY_EMOTES = ['🎁', '🎉', '👋', '👍', '😆', '😋', '💪', '😊', '🥰'];
function heroFace(e) {
  if (e.hurtT > 0 || e.fc === 2) return 'hurt';
  if (e.happyT > 0 || e.fc === 1 || (e.emoteT > 0 && HAPPY_EMOTES.includes(e.emote))) return 'happy';
  return null;
}
// 옷 색(LOOKS) + 그림 캐릭터 이름. 같은 것은 같은 물건으로 (매번 새로 만들지 않게)
const lookMemo = new Map();
function lookWith(i, hero) {
  const key = i + '|' + hero;
  let v = lookMemo.get(key);
  if (!v) { v = { ...(LOOKS[i] || LOOKS[0]), hero }; lookMemo.set(key, v); }
  return v;
}
const STATUS_ICONS = { card: '📖', craft: '🔨', faint: '💫' };
const STATION_EMOJI = { tent: '⛺', forge: '⚒️' };

// 다른 기기의 캐릭터: 받은 위치(tx, ty)로 부드럽게 따라간다
function makeRemote() {
  return {
    x: 0, y: 0, tx: 0, ty: 0, dir: 'down', moving: false, walkT: 0, swingT: 0, invulnT: 0, hitT: 0, seen: false,
    name: '', hearts: CONFIG.MAX_HEARTS, st: 'play', held: 'hand', lk: 0, g: null, lastSeq: 0, lastSeen: 0,
  };
}
function followRemote(e, dt) {
  const k = 1 - Math.exp(-dt * 15);
  if (Math.hypot(e.tx - e.x, e.ty - e.y) > 3 * T) { e.x = e.tx; e.y = e.ty; } // 🚪 문을 넘어갔다 (하늘을 날아오지 않게)
  e.x += (e.tx - e.x) * k;
  e.y += (e.ty - e.y) * k;
  if (e.moving) e.walkT += dt;
  e.swingT = Math.max(0, (e.swingT || 0) - dt);
  e.invulnT = Math.max(0, (e.invulnT || 0) - dt);
  e.hitT = Math.max(0, (e.hitT || 0) - dt);
}

// 🐢 이 기기가 얼마나 빠른지 서버 기록에 (느려지는 기기를 찾으려고): 1분마다 재서 5분마다, 느리면 2분마다 보낸다
const Perf = {
  t0: performance.now(), win: 0, n: 0, cost: 0, worst: 0, slow: 0, sentT: 0, rows: [],
  frame(ts, ms) {
    this.n++; this.cost += ms; this.worst = Math.max(this.worst, ms);
    if (ms > 50) this.slow++;
    if (!this.win) this.win = ts;
    if (ts - this.win < 60000) return;
    const fps = Math.round(this.n * 1000 / (ts - this.win)), avg = this.cost / this.n;
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : '?';
    this.rows.push(`${Math.round((ts - this.t0) / 60000)}분 ${fps}fps 계산${avg.toFixed(1)}ms 최대${Math.round(this.worst)}ms 끊김${this.slow} 메모리${mem}MB 몹${Monsters.list.length} 반짝${Particles.list.length} 사람${Multi.peers.size}${document.hidden ? ' 숨김' : ''}`);
    if (this.rows.length > 5) this.rows.shift();
    const bad = !document.hidden && (fps < 30 || avg > 20);
    const now = performance.now();
    if (Multi.online && !Multi.isServer && now - this.sentT > (bad ? 120000 : 300000)) {
      this.sentT = now;
      const errs = Game.loopErrs ? ` | 오류 ${[...Game.loopErrs].slice(0, 2).join(' / ')}` : '';
      Multi.report('perf', `${this.rows.join(' · ')} | 화면 ${innerWidth}x${innerHeight}@${devicePixelRatio} 코어${navigator.hardwareConcurrency || '?'}${errs}`);
    }
    this.win = ts; this.n = 0; this.cost = 0; this.worst = 0; this.slow = 0;
  },
};

const Multi = {
  mode: 'solo', // solo | host | guest
  net: null,
  sendT: 0,
  sid: Math.random().toString(36).slice(2, 8), // 이 기기 접속 id
  beat: 0,
  events: [], // 보낼 이벤트 [seq, 시각, 종류, 받는 사람, ...값]
  eventSeq: 0,
  itemsVersion: -1,
  monsterMap: new Map(), // 손님 기기: 방장에게 받은 몬스터
  stale: new Map(), // 소식이 끊긴 사람: 접속 id → 마지막 h (그 값 그대로면 무시)
  peers: new Map(), // 같은 방의 다른 사람들: 접속 id → 캐릭터 (이름표, 상태, 무기, 화살까지)

  get isHost() { return this.mode === 'host'; },
  get isGuest() { return this.mode === 'guest'; },
  get online() { return this.mode !== 'solo'; },

  // 내 모양 / 다른 사람 모양 (나와 같은 모양이면 다음 모양으로 보여줘서 구분되게)
  // hero: 이름 + 남/여로 고른 그림 캐릭터 (지율/해인/남자/여자, 고르기 전이면 예전 캐릭터)
  myLook() { return lookWith(Game.lookIndex ?? 0, heroSetFor(Game.playerName, Game.gender)); },
  peerLook(p) {
    const i = p.lk % LOOKS.length;
    return lookWith(i === Game.lookIndex ? (i + 1) % LOOKS.length : i, heroSetFor(p.name, p.g));
  },

  visiblePeers() { return [...this.peers.values()].filter(p => p.seen); },
  // 놀고 있는 사람 (카드/제작/기절 중이면 몬스터도 안 쫓고 맞지도 않는다)
  activePeers() { return this.visiblePeers().filter(p => p.st === 'play'); },

  // 아이템/몬스터를 새로 놓을 때 사람 근처는 피한다
  nearPlayer(x, y, d) {
    if (Math.hypot(x - Player.x, y - Player.y) < d) return true;
    return this.visiblePeers().some(p => Math.hypot(x - p.x, y - p.y) < d);
  },

  // 다른 사람을 쓰러뜨렸을 때 카드용 (이모지가 없으니 아무 단어나 나온다)
  peerDef(p) {
    const name = p.name || '?';
    return { emoji: '', ko: name, en: name, boss: false, drops: {} };
  },

  // 방 번호: 왼쪽 위에 작게
  showBadge(code) {
    this.badgeCode = code;
    $('#room-badge').classList.remove('hidden');
    this.renderBadge();
  },
  // 👥 방 번호 · 나까지 몇 명 (서버와 끊겼으면 📴): 같은 서버인데 서로 안 보이면 바로 알 수 있게
  renderBadge() {
    const b = $('#room-badge');
    if (!b || !this.badgeCode) return;
    const n = this.visiblePeers().length + 1;
    const off = this.roomGone || this.fbOn === false;
    // 서버 번호 한 칸, 사람 수 한 칸
    const box = (cls, label, v) => { const e = document.createElement('span'); e.className = cls; if (label) { const s = document.createElement('small'); s.textContent = label; e.append(s); } e.append(v); return e; };
    b.replaceChildren(...(off ? [box('rb-srv', '📴', this.badgeCode)] : [box('rb-srv', tr('서버', 'Server'), this.badgeCode), box('rb-n', '👥', tr(`${n}명`, `${n}`))]));
    b.classList.toggle('off', !!off);
  },

  // key: 이 창 표시 (새로고침해도 같아서 내 방을 다시 열 수 있다. 다른 창/기기는 다르다)
  roomKey() {
    let key = null;
    try { key = sessionStorage.getItem('bc.roomKey'); } catch { /* 저장 불가 */ }
    if (!key) {
      key = Math.random().toString(36).slice(2, 10);
      try { sessionStorage.setItem('bc.roomKey', key); } catch { /* 저장 불가 */ }
    }
    return key;
  },

  // 👥 방 만들기 (모두 한 방이 아닐 때): 내 세상으로 방을 연다
  async startHost(want) {
    const Net = await import(NET_URL);
    const last = Store.get(KEYS.room, {}) || {};
    this.net = await Net.host(Game.seed, this.sid, want || last.host, this.roomKey());
    Store.set(KEYS.room, { ...last, host: this.net.code });
    Session.set({ mode: 'host', code: this.net.code });
    this.mode = 'host';
    await this.uploadWorld();
    if (this.net.setTown && Object.keys(Town.prog).length) await this.net.setTown(Town.prog).catch(() => {});
    this.listen();
    // 옛 연결이 늦게 방을 지웠으면 다시 연다 (바뀐 칸, 아이템도 다시 올린다)
    this.net.onRoom(async h => {
      if (h || this.mode !== 'host') return;
      console.log('[Multi] 방이 지워져서 다시 연다', this.net.code);
      await this.net.reopen();
      await this.uploadWorld();
      this.itemsVersion = -1;
    });
    this.showBadge(this.net.code);
    console.log('[Multi] 방 만들기', this.net.code);
  },

  // ---------- 서버 (index.html?server=1111): 채널의 세상을 돌린다. 방장 없이, 사람 기기는 모두 손님 ----------
  // 채널마다 세상이 하나: 방(rooms/{채널}/world, t)에 남아 있으면 이어서, 없으면 채널 기본 맵으로 새로
  async startServer(code) {
    const Net = await import(NET_URL);
    this.isServer = true;
    const kept = await Net.loadWorld(code);
    // 🗺️ 기본 맵이 새로 바뀐 채널 (예전 맵 세상): 바뀐 칸 / 마을 / 캐릭터를 모두 처음부터
    if (!kept.world || kept.world.gen !== WORLD_GEN) {
      if (kept.world || Object.keys(kept.tiles).length) { console.log('[Server] 새 기본 맵: 채널을 처음부터', code); await Net.resetWorld(code); }
      kept.world = null; kept.tiles = {};
    }
    const world = kept.world || { gen: WORLD_GEN, seed: BASE_SEED, w: World.w };
    // 🖥️ 메인 서버의 기본 맵 (없으면 이 코드로 만든 기본 맵)
    this.base = await Promise.race([Net.loadBase(), delay(5000).then(() => null)]).catch(() => null);
    // 메인 서버가 아직 예전 버전 (새로 켜지기 전, 30초 안): 예전 기본 맵을 쓰지 않고 이 코드의 것으로
    if (this.base && (this.base.v || 0) < GAME_V && this.base.hash !== World.baseHash()) { console.log('[Server] 메인 서버 기본 맵이 예전 것이라 이 코드의 기본 맵으로'); this.base = null; }
    if (!this.base) console.warn('[Server] 메인 서버 기본 맵을 못 받아서 코드로 만든 기본 맵으로');
    this.useRoomWorld(world, kept.tiles);
    this.net = await Net.serve(code, Game.seed, this.sid, this.roomKey(), GAME_V, World.baseHash());
    const beat = () => Net.channelBeat(code, { v: GAME_V, n: this.activePeers().length, bh: World.baseHash() }).catch(() => {});
    Net.onErr(code, (sid, e) => { if (e && Date.now() - (e.t || 0) < 10 * 60 * 1000) console.log(`[Server] 기기 ${e.w === 'perf' ? '속도' : '오류'} ${e.n} (v${e.v}, ${e.w}): ${e.e} | ${e.ua}`); }).catch(() => {});
    beat(); this.beatTimer = setInterval(beat, 30000);
    this.mode = 'host';
    await this.uploadWorld();
    this.listen();
    // 서버가 채널 주인: 방 정보가 지워지거나 (예전 버전 기기가 나가며 방을 통째로 지움) 다른 기기가 차지하면 되찾는다
    this.net.onRoom(async h => {
      if (this.closing || (h && h.key === this.roomKey())) return;
      if (h && h.srv && h.srv === h.key) {
        // 다른 서버가 이 채널을 맡았다 (서버를 두 군데서 켬): 서로 뺏지 않게 이쪽이 물러난다
        console.warn('[Server] 다른 서버가 채널을 맡아서 멈춤', code);
        this.mode = 'solo';
        await this.net.release().catch(() => {});
        return;
      }
      console.log('[Server] 방 정보 되찾기', code);
      await this.net.reopen();
      await this.uploadWorld();
      this.itemsVersion = -1;
    });
    console.log(`[Server] 채널 ${code} 시작 (시드 ${Game.seed})`);
    // 게임 파일이 새 버전으로 바뀌면 (고치고 배포하면) 서버도 저절로 새로 켠다. 세상은 방에 남아 있어서 그대로 이어진다
    setInterval(async () => {
      try {
        const html = await (await fetch(`index.html?t=${Date.now()}`, { cache: 'no-store' })).text();
        const v = Number((html.match(/game\.js\?v=(\d+)/) || [])[1]);
        if (v > GAME_V) {
          // 고치는 중이라 새 game.js 가 깨져 있으면 아직 켜지 않는다 (깨진 채 켜면 서버가 멈춘다). 실행은 하지 않고 문법만 본다
          const code = await (await fetch(`game.js?v=${v}&t=${Date.now()}`, { cache: 'no-store' })).text();
          try { new Function(code); } catch (err) { console.log(`[Server] 새 버전 ${v} 이 깨져 있어 기다림`, String(err)); return; }
          console.log(`[Server] 새 버전 ${v} (지금 ${GAME_V}): 새로 켬`);
          await this.uploadWorld().catch(() => {});
          location.reload();
        }
      } catch { /* 다음에 다시 */ }
    }, 30000);
  },

  // 아무도 없어서 닫는다 (세상 · 캐릭터는 방에 남는다. 다시 찾으면 이어서)
  async closeServer() {
    this.closing = true;
    clearInterval(this.beatTimer);
    this.saveRoomWorld();
    const Net = await import(NET_URL);
    await Net.closeChannel(this.net.code);
  },

  // 내 세상(바뀐 칸 + 보스 진행)을 방에 올린다
  async uploadWorld() {
    const edits = World.edits();
    if (Object.keys(edits).length) await this.net.putTiles(edits);
    this.worldJson = '';
    this.saveRoomWorld();
  },

  // 서버: 보스 진행이 바뀌었으면 방에 적어 둔다 (서버를 다시 켜도 이어서)
  saveRoomWorld() {
    if (!this.isServer || !this.net) return;
    const s = { luck: Monsters.luck, nextEagleAt: Monsters.nextEagleAt, kills: Monsters.kills, nextBossAt: Monsters.nextBossAt };
    const world = { gen: WORLD_GEN, seed: Game.seed, w: World.w, s };
    const json = JSON.stringify(world);
    if (json === this.worldJson) return;
    this.worldJson = json;
    this.net.saveWorld(world).catch(err => { this.worldJson = ''; console.warn('[Server] 세상 저장 실패', err); });
  },

  // 방에 남아 있던 세상으로 바꾼다. 동물과 아이템은 새로
  useRoomWorld(world, tiles) {
    Game.seed = world.seed;
    World.generate(world.seed);
    if (this.base) World.useBase(this.base);
    World.applyEdits(World.remapEdits(tiles, world.w || World.w));
    const s = world.s || {};
    Monsters.luck = s.luck || 0;
    Monsters.nextEagleAt = s.nextEagleAt || CONFIG.LUCK_FOR_BOSS;
    Monsters.kills = s.kills || 0;
    Monsters.nextBossAt = s.nextBossAt || CONFIG.BOSS_AFTER_KILLS;
    Monsters.bossSpawned = false;
    Items.computeSpots();
    Items.list = [];
    Items.respawnQueue = [];
    Items.fill();
    Monsters.list = [];
    Monsters.respawnQueue = [];
    Monsters.fill();
    console.log(`[Server] 세상 불러옴 (바뀐 칸 ${Object.keys(tiles).length}개)`);
  },

  async startGuest(code) {
    const Net = await import(NET_URL);
    this.net = await Net.join(code, this.sid);
    this.mode = 'guest';
    // 같은 시드로 같은 맵. 바뀐 칸, 아이템, 몬스터는 방에서 받는다
    World.generate(this.net.seed);
    if (this.net.bh && this.net.bh !== World.baseHash()) {
      const base = await Promise.race([Net.loadBase(), delay(6000).then(() => null)]).catch(() => null);
      if (!World.useBase(base)) console.warn('[Multi] 서버 기본 맵과 이 기기 맵이 달라요');
    }
    Player.reset();
    Items.computeSpots();
    Items.list = [];
    Items.respawnQueue = [];
    Monsters.list = [];
    Monsters.respawnQueue = [];
    this.listen();
    this.net.onWorld(w => this.onWorld(w));
    this.net.onItems(list => this.onItems(list));
    this.net.onRoom(h => {
      if (!h) { this.onRoomGone(); return; }
      this.hostKey = h.key;
      if (this.tooOld(h)) return;
      this.onRoomBack(h);
    });
    this.heardT = performance.now();
    this.net.onConnected(on => {
      if (on === this.fbOn) return;
      const was = this.fbOn;
      this.fbOn = on;
      if (!on) { this.offT = Date.now(); console.warn('[Multi] Firebase 연결 끊김'); this.renderBadge(); return; }
      this.renderBadge();
      if (was === false) {
        const sec = Math.round((Date.now() - this.offT) / 1000);
        console.log(`[Multi] Firebase 다시 연결 (${sec}초)`);
        this.report('reconnect', `연결이 ${sec}초 끊겼다가 다시 붙음`);
      }
    });
    Store.set(KEYS.room, { ...(Store.get(KEYS.room, {}) || {}), join: code });
    Session.set({ mode: 'guest', code });
    this.showBadge(code);
    console.log('[Multi] 참가', code);
  },

  listen() {
    this.net.onPlayers(all => this.onPlayers(all));
    Town.synced = false;
    if (this.net.onTown) this.net.onTown(v => Town.onRemote(v));
    if (this.net.onPen) this.net.onPen(v => Village.onPen(v));
    if (this.net.onFam) this.net.onFam(v => Family.onFam(v));
    this.net.onTiles((i, v) => (v === null ? this.onTileGone(i) : World.setTile(i, fixLand(i, v))));
  },

  // 방에서 맵 칸 기록이 지워졌다 (예전 버전 방장 창이 방을 지우거나 자기 맵으로 덮어씀).
  // 서버: 내가 가진 칸으로 다시 적는다 (모아서 한 번에). 손님: 원래 맵으로 (서버가 다시 적으면 그 값으로) → 모든 기기가 같은 맵
  onTileGone(i) {
    if (!(i >= 0 && i < World.tiles.length)) return;
    if (!this.isServer) { World.setTile(i, World.base[i]); return; }
    if (World.tiles[i] === World.base[i]) return;
    this.restoring ||= {};
    this.restoring[i] = World.tiles[i];
    clearTimeout(this.restoreTimer);
    this.restoreTimer = setTimeout(() => {
      const edits = this.restoring;
      this.restoring = null;
      console.log(`[Server] 지워진 칸 다시 적기 (${Object.keys(edits).length}개)`);
      this.net.restoreTiles(edits).catch(err => console.warn('[Server] 칸 다시 적기 실패', err));
    }, 300);
  },

  // 모두 한 방: 서버가 연 채널에 손님으로 들어간다. 서버가 아직 안 켜져 있으면 켜질 때까지 기다린다
  async startShared() {
    const Net = await import(NET_URL);
    for (let i = 0; ; i++) {
      if (await Net.peek(ONE_ROOM)) {
        try {
          await this.startGuest(ONE_ROOM);
          Session.set({ mode: 'shared', code: ONE_ROOM });
          return;
        } catch (err) {
          if (err.message !== 'no-room') throw err; // 그 사이에 서버가 꺼졌다: 다시 기다린다
        }
      }
      const full = await this.wantChannel(Net);
      if (i === 0) console.log('[Multi] 서버를 기다리는 중', ONE_ROOM);
      Game.mpMsg(full ? tr('🖥️ 다른 세상이 많이 열려 있어요. 자리가 나면 들어가요', '🖥️ Too many worlds are open. Waiting for a spot')
        : i > 8 ? tr('🖥️ 서버 컴퓨터가 꺼져 있나 봐요. 켜지면 들어가요', '🖥️ The server computer seems to be off')
          : ONE_ROOM === HOME_ROOM ? tr('🖥️ 서버가 켜지길 기다리는 중…', '🖥️ Waiting for the server…') : tr(`🌱 ${ONE_ROOM}번 세상을 여는 중…`, `🌱 Opening world ${ONE_ROOM}…`));
      $('#title').classList.add('waiting');
      await delay(3000);
    }
  },

  // 1111 말고 다른 번호: 메인 서버에게 그 세상을 열어 달라고 한다. 자리가 없으면 true
  async wantChannel(Net) {
    if (ONE_ROOM === HOME_ROOM) return false;
    try { return await Net.wantChannel(ONE_ROOM); } catch (err) { console.warn('[Multi] 열어 달라고 못 함', err); return false; }
  },

  // 📴 이 기기의 연결 오류를 서버 기록에 (Firebase 가 아예 안 되면 못 보낸다: 그때는 화면의 빨간 📴 로)
  report(where, err) {
    import(NET_URL).then(Net => Net.reportErr(ONE_ROOM, this.sid, {
      n: Game.playerName || '?', v: GAME_V, w: where, e: where === 'perf' ? String(err).slice(0, 900) : errText(err), ua: navigator.userAgent.slice(0, 100),
    })).catch(() => {});
  },

  // 서버(또는 방장)가 꺼졌다: 다시 켜지면 onRoomBack 으로 이어서 논다
  onRoomGone() {
    if (!this.roomGone) toast('📴');
    this.roomGone = true;
    clearInterval(this.wantTimer);
    this.wantTimer = setInterval(() => { if (this.roomGone) import(NET_URL).then(Net => this.wantChannel(Net)); else clearInterval(this.wantTimer); }, 6000);
    for (const sid of [...this.peers.keys()]) this.leave(sid);
    this.renderBadge();
  },

  // 서버가 더 새 버전이다 (게임을 고쳤는데 이 기기는 예전 창 그대로): 새로고침해서 새 버전으로. 그래도 옛 버전이면 (캐시) 한 번만
  // 예전 파일이 다시 오면 (GitHub 이 새 버전을 1~2분 늦게 준다) 주소를 바꿔서 캐시를 피해 30초마다, 6번까지 다시
  tooOld(h) {
    if (!(h.v > GAME_V)) return false;
    if (this.updating) return false; // 이미 새로고침하려고 기다리는 중
    this.updating = true;
    let n = 0;
    try { const r = JSON.parse(sessionStorage.getItem('bc.reloadV') || '{}'); n = r.v === h.v ? r.n : 0; } catch { /* 저장 불가 */ }
    if (n >= 6) { toast(tr('🔄 새 버전이 있어요! 새로고침 해 주세요', '🔄 New version! Please refresh')); return false; }
    const go = () => {
      try { sessionStorage.setItem('bc.reloadV', JSON.stringify({ v: h.v, n: n + 1 })); sessionStorage.setItem('bc.resume', '1'); } catch { /* 저장 불가 */ }
      console.log(`[Multi] 서버가 새 버전 (${h.v}): 새로고침 ${n + 1}번째`);
      Game.writeSave();
      const u = new URL(location.href);
      u.searchParams.set('_r', `${h.v}-${n + 1}`);
      location.replace(u.toString());
    };
    if (n === 0) go(); else { toast(tr('🔄 새 버전 받는 중…', '🔄 Getting the new version…')); setTimeout(go, 30000); }
    return n === 0;
  },

  // 서버가 다시 켜졌다 (같은 채널): 같은 맵이면 그대로 이어서, 다른 맵이면 새로 불러온다 (바뀐 칸은 방에 남아 있다)
  onRoomBack(h) {
    if (!this.roomGone) return; // 처음 들어갈 때, 또는 서버가 방 정보를 되찾은 것
    this.roomGone = false;
    this.renderBadge();
    if (h.seed !== this.net.seed) {
      Game.writeSave();
      Session.reload();
      return;
    }
    this.monsterMap.clear();
    Monsters.list = [];
    toast('📶');
    console.log('[Multi] 서버가 다시 켜져서 이어서', this.net.code);
  },

  // 이벤트는 받는 쪽이 놓치지 않게 잠깐 동안 매번 같이 보낸다 (받는 쪽은 번호로 한 번만 처리)
  // to: 받는 사람 접속 id, 'H' 는 방장
  send(kind, to, ...args) {
    if (!this.online) return;
    this.events.push([++this.eventSeq, performance.now(), kind, to, ...args]);
  },

  // 맵 한 칸 바꾸기 (캐기/놓기). 여럿이 할 때는 방에 먼저 기록하고, 다른 사람이 먼저 바꿨으면 false
  async editTile(i, expect, next) {
    if (World.tiles[i] !== expect) return false;
    // 받는 쪽(다른 사람, 방 기록)과 똑같이 땅을 고친다. 안 그러면 길 위 블록을 캔 사람만 풀밭으로 보이고
    // 다른 사람은 길로 보여서 기기마다 땅이 달라진다
    next = fixLand(i, next);
    World.mine.set(i, performance.now());
    if (!this.online) { World.setTile(i, next); return true; }
    try {
      const ok = await this.net.editTile(i, World.base[i], expect, next);
      if (ok) World.setTile(i, next);
      return ok;
    } catch (err) {
      console.warn('[Multi] 칸 바꾸기 실패', err);
      return false;
    }
  },

  // 내 공격이 다른 사람에게 닿았는지. 맞으면 그 사람 기기에 알린다 (하트는 그 기기에서 깎는다)
  hitPeers(x, y, r) {
    if (Buddy.on) return false; // 🤝 놀아주기 중에는 다른 사람을 때리지 않는다
    let hit = false;
    for (const p of this.activePeers()) {
      if (p.invulnT > 0 || Math.hypot(p.x - x, p.y - y) >= r + CONFIG.PLAYER_RADIUS * T) continue;
      this.send('hitP', p.sid);
      p.hitT = CONFIG.HIT_FLASH_SEC;
      p.invulnT = CONFIG.INVULN_SEC; // 같은 공격으로 여러 번 맞히지 않게
      // 그 기기에서 밀려난 위치가 오기 전에 이 화면에서도 바로 뒤로 밀어 보여준다
      const dx = p.x - Player.x, dy = p.y - Player.y, d = Math.hypot(dx, dy) || 1;
      const push = CONFIG.KNOCKBACK * T * 0.15;
      if (World.canStand(p.x + dx / d * push, p.y + dy / d * push)) { p.x += dx / d * push; p.y += dy / d * push; }
      Sfx.hit();
      Floaters.add(p.x, p.y - 30, '💥', 16);
      hit = true;
    }
    return hit;
  },

  // 🩹 손님: 서버 소식(몬스터/세상)이 20초 넘게 안 오는데 방은 열려 있으면 → 기록 남기고 새로고침해서 같은 방으로 다시 (10분에 3번까지)
  heal(now) {
    if (!this.isGuest || this.updating || this.healing || now - (this.heardT || now) < 20000) return;
    this.healing = true;
    import(NET_URL).then(Net => Net.peek(this.net.code)).then(h => {
      if (!h) { this.healing = false; this.heardT = performance.now(); if (!this.roomGone) this.onRoomGone(); return; } // 서버가 꺼짐: 다시 켜지길 기다린다
      let log = [];
      try { log = JSON.parse(sessionStorage.getItem('bc.heal') || '[]').filter(t => Date.now() - t < 600000); } catch { /* 저장 불가 */ }
      const sec = Math.round((now - this.heardT) / 1000);
      this.report('stall', `서버 소식 ${sec}초 없음 (연결 ${this.fbOn ? '붙음' : '끊김'}, 화면 ${document.hidden ? '숨김' : '보임'}) → ${log.length < 3 ? '새로고침' : '포기'}`);
      if (log.length >= 3) { this.heardT = performance.now(); this.healing = false; toast(tr('📴 서버와 연결이 안 돼요. 새로고침 해 주세요', '📴 Lost the server. Please refresh')); return; }
      log.push(Date.now());
      try { sessionStorage.setItem('bc.heal', JSON.stringify(log)); } catch { /* 저장 불가 */ }
      toast(tr('📶 다시 연결하는 중…', '📶 Reconnecting…'));
      setTimeout(() => { Game.writeSave(); Session.reload(); }, 1500);
    }).catch(err => { this.healing = false; this.heardT = performance.now(); this.report('stall', err); });
  },

  tick(dt) {
    if (!this.online) return;
    const now = performance.now();
    if (!this.roomGone) this.heal(now); else this.heardT = now;
    for (const p of this.peers.values()) {
      followRemote(p, dt);
      p.emoteT = Math.max(0, (p.emoteT || 0) - dt);
      p.jumpT = Math.max(0, (p.jumpT || 0) - dt);
      p.sayT = Math.max(0, (p.sayT || 0) - dt);
      if (p.seen && now - p.lastSeen > CONFIG.NET_TIMEOUT_MS) this.timeout(p);
    }
    if (this.isGuest) {
      for (const m of Monsters.list) {
        followRemote(m, dt);
        m.hopT = Math.max(0, (m.hopT || 0) - dt);
        m.emoteT = Math.max(0, (m.emoteT || 0) - dt);
        if (m.emoteT <= 0) m.emote = '';
      }
    }
    this.sendT -= dt * 1000;
    if (this.sendT > 0 || this.roomGone) return;
    this.sendT = CONFIG.NET_SEND_MS;
    const fail = err => console.warn('[Multi] 전송 실패', err);
    this.net.sendMe(this.myPacket()).catch(fail);
    if (this.isHost) this.sendWorld().catch(fail);
  },

  leave(sid) {
    const p = this.peers.get(sid);
    if (!p) return;
    if (p.seen) toast(`👋 ${p.name}`);
    if (this.isServer && p.seen) console.log(`[Server] 나감 ${p.name || '?'} (${sid})`);
    this.peers.delete(sid);
    this.renderBadge();
  },

  // 소식이 끊긴 사람 (h 가 더 바뀌지 않음): 방에 남은 캐릭터는 방장이 지우고, 그때까지는 다시 나타나지 않게 무시한다
  timeout(p) {
    if (this.isServer) console.log(`[Server] 소식 끊김 ${p.name || '?'} (${Math.round(CONFIG.NET_TIMEOUT_MS / 1000)}초)`);
    this.stale.set(p.sid, p.beat);
    this.leave(p.sid);
    if (this.isHost) this.net.removePlayer(p.sid).catch(() => {});
  },

  // 모두가 똑같이 보내는 내 캐릭터 정보
  myPacket() {
    const r = Math.round, now = performance.now();
    this.events = this.events.filter(ev => now - ev[1] < CONFIG.NET_EVENT_KEEP_MS);
    // h: 가만히 서 있어도 값이 바뀌게 해서 다른 사람 쪽에서 '나갔다'고 보지 않게 한다
    this.beat = (this.beat + 1) % 1000;
    return {
      h: this.beat,
      v: GAME_V, // 이 기기 게임 버전 (서버가 예전 버전 기기에 새로고침하라고 알린다)
      n: Game.playerName,
      lk: Game.lookIndex,
      g: Game.gender,
      wr: wornList(Game.equip),
      lv: Game.level, cl: Game.cls, mh: Game.maxHearts,
      st: Game.state,
      bd: Game.bed, // 🛏️ 자고 있는 방 (-1 = 안 잠)
      aq: Aquarium.packet(), // 🐠 수족관 안: 어디 서 있는지 (0 = 밖)
      cn: Cinema.packet(), // 🎬 영화관 안: 자리와 보고 있는 장면 (0 = 밖)
      p: [r(Player.x), r(Player.y), DIRS.indexOf(Player.dir), Player.moving ? 1 : 0,
        Player.swingT > 0 ? 1 : 0, Player.invulnT > 0 ? 1 : 0, Player.hitT > 0 ? 1 : 0, Player.jumpT > 0 ? 1 : 0],
      hp: Game.hearts,
      w: Game.held,
      em: Player.emoteT > 0 ? Player.emote : 0,
      fc: Player.hurtT > 0 ? 2 : Player.happyT > 0 ? 1 : 0,
      say: Player.sayT > 0 ? [Player.saySeq, Player.sayText] : 0,
      a: Monsters.arrows.map(a => [r(a.x), r(a.y), a.fx, a.fy, a.food || 0]),
      ev: this.events.map(([seq, , kind, ...args]) => [seq, kind, ...args]),
      ...(this.isServer ? { srv: 1 } : {}),
    };
  },

  // ---------- host: 세상 보내기 ----------
  sendWorld() {
    const r = Math.round;
    if (Items.version !== this.itemsVersion) {
      this.itemsVersion = Items.version;
      this.net.sendItems(Items.list.map(it => [it.id, it.type, r(it.x), r(it.y)]))
        .catch(err => console.warn('[Multi] 아이템 전송 실패', err));
    }
    return this.net.sendWorld({
      h: this.beat,
      k: this.roomKey(), // 누가 보냈는지: 손님은 방 주인(서버)이 보낸 몬스터만 쓴다
      m: Monsters.list.map(m => [m.id, m.type, r(m.x), r(m.y), m.hp, m.faceRight ? 1 : 0, m.hitT > 0 ? 1 : 0, m.owner || 0,
        m.hopT > 0 ? 1 : 0, m.emoteT > 0 ? m.emote : 0, m.raid || 0, m.col || 0, m.sz ? Math.round(m.sz * 100) : 0, m.fam ? (m.lonely ? 2 : m.eat ? 3 : 1) : 0]),
      rd: Raid.packet(),
      pa: Pen.packet(),
    });
  },

  // 방 안 모든 사람 정보 (내 것은 빼고)
  onPlayers(all) {
    if (all[this.sid]) this.sawMe = true; // 처음 붙을 때는 아직 내 것이 없다
    else if (this.sawMe && this.isGuest && !this.roomGone && Date.now() - (this.lostMeT || 0) > 60000) {
      this.lostMeT = Date.now();
      this.report('removed', '서버에서 내 캐릭터가 지워짐 (다시 보냄)');
    }
    for (const [sid, d] of Object.entries(all)) {
      if (sid === this.sid || !d || !d.p || this.stale.get(sid) === d.h) continue;
      this.stale.delete(sid);
      this.onPeer(sid, d);
    }
    for (const sid of [...this.peers.keys()]) if (!all[sid]) this.leave(sid);
  },

  onPeer(sid, d) {
    let p = this.peers.get(sid);
    const pos = d.p;
    const evs = (d.ev || []).filter(Boolean);
    if (d.srv) {
      // 서버: 캐릭터는 없고 이벤트(카드, 길들이기 답 등)만 받는다
      if (!p) { p = { sid, server: true, lastSeq: evs.reduce((max, ev) => Math.max(max, ev[0]), 0) }; this.peers.set(sid, p); }
      for (const ev of evs.sort((x, y) => x[0] - y[0])) {
        if (ev[0] <= p.lastSeq) continue;
        p.lastSeq = ev[0];
        const [, kind, to, ...args] = ev;
        if (to === this.sid || to === '*') this.handle(kind, args, p);
      }
      return;
    }
    if (!p) {
      // 새로 들어옴: 위치를 바로 맞추고, 그 전 이벤트는 무시
      p = { ...makeRemote(), isPlayer: true, sid, x: pos[0], y: pos[1], arrows: [] };
      p.lastSeq = evs.reduce((max, ev) => Math.max(max, ev[0]), 0);
      p.saySeq = d.say ? d.say[0] : 0; // 들어오기 전에 한 말은 읽지 않는다
      this.peers.set(sid, p);
      toast(`👋 ${d.n || ''}`);
      if (this.isServer) console.log(`[Server] 들어옴 ${d.n || '?'} (v${d.v || '?'}, ${sid})`);
    }
    // 🔄 예전 버전 기기 (맵이 달라서 서로 안 보일 수 있다): 서버가 새로고침하라고 알린다
    if (this.isServer && !(d.v >= GAME_V) && !p.toldUpdate) { p.toldUpdate = true; this.send('update', sid, GAME_V); console.log(`[Server] 예전 버전 v${d.v || '?'} → 새로고침 알림 ${d.n || '?'}`); }
    p.seen = true;
    if (!p.badged) { p.badged = true; this.renderBadge(); } // 👥 사람 수
    // 살아 있는지는 h(보낼 때마다 바뀌는 수)로 본다. 다른 사람 소식에 같이 실려 온 옛 값은 치지 않는다
    if (p.beat !== d.h) { p.beat = d.h; p.lastSeen = performance.now(); }
    p.name = String(d.n || '').slice(0, CONFIG.NAME_MAX);
    p.lk = d.lk || 0;
    p.g = d.g === 'm' || d.g === 'f' ? d.g : null;
    p.wear = Array.isArray(d.wr) ? d.wr.filter(id => ITEMS[id] && ['wear', 'gear'].includes(ITEMS[id].kind)).slice(0, 5) : [];
    p.lv = Math.min(LEVEL_MAX, Math.max(0, d.lv | 0));
    p.cls = CLASSES[d.cl] ? d.cl : null;
    p.mh = Math.min(5000, Math.max(1, d.mh | 0)) || CONFIG.MAX_HEARTS;
    p.st = d.st;
    p.bed = Number.isInteger(d.bd) && d.bd >= 0 && d.bd < INN_BEDS ? d.bd : -1;
    Cinema.read(p, d.cn); Aquarium.read(p, d.aq);
    p.tx = pos[0];
    p.ty = pos[1];
    p.dir = DIRS[pos[2]] || 'down';
    p.moving = !!pos[3];
    if (pos[4] && p.swingT <= 0) p.swingT = 0.25;
    if (pos[5]) p.invulnT = Math.max(p.invulnT, 0.2);
    if (pos[6] && p.hitT <= 0) p.hitT = CONFIG.HIT_FLASH_SEC;
    p.hearts = Number.isInteger(d.hp) ? d.hp : CONFIG.MAX_HEARTS;
    p.held = holdable(d.w) ? d.w : 'hand';
    if (d.em && d.em !== p.emote) { p.emote = String(d.em).slice(0, 4); p.emoteT = 1.6; }
    if (!d.em) p.emote = '';
    p.fc = d.fc === 1 || d.fc === 2 ? d.fc : 0;
    if (pos[7] && !p.wasJump) p.jumpT = JUMP_SEC;
    p.wasJump = !!pos[7];
    // 말풍선: 새 말이면 띄우고, 가까이 있으면 읽어 준다
    if (Array.isArray(d.say) && d.say[0] !== p.saySeq) {
      p.saySeq = d.say[0];
      p.sayText = String(d.say[1] || '').slice(0, SAY_MAX);
      p.sayT = SAY_SEC;
      // 글은 같은 서버 모두에게 (대화 줄), 소리는 가까이 있는 사람 말만
      const near = Math.hypot(p.tx - Player.x, p.ty - Player.y) < CONFIG.HEAR_TILES * T;
      if (p.sayText) Chat.add(p.name, p.sayText, false, !near);
      if (p.sayText && near && Game.state === 'play' && Social.voiceOn) Speech.speak(p.sayText, sayLang(p.sayText));
    }
    p.arrows = (d.a || []).filter(Boolean).map(([x, y, fx, fy, food]) => ({ x, y, fx, fy, food: ITEMS[food] ? food : null }));
    for (const ev of evs.sort((a, b) => a[0] - b[0])) {
      if (ev[0] <= p.lastSeq) continue;
      p.lastSeq = ev[0];
      const [, kind, to, ...args] = ev;
      if (to === this.sid || to === '*' || (to === 'H' && this.isHost)) this.handle(kind, args, p); // '*': 모두에게
    }
  },

  handle(kind, args, from) {
    if (kind === 'update') { if (Number(args[0]) > GAME_V) this.tooOld({ v: Number(args[0]) }); return; }
    if (kind === 'pick' && this.isHost) {
      // 주웠다고 함 → 아직 있으면 주고, 없으면(다른 사람이 먼저 주움) 무시
      const it = Items.list.find(i => i.id === args[0]);
      if (it) { Items.take(it); this.send('got', from.sid, it.type); }
    } else if (kind === 'got') {
      if (giftDef(args[0])) Game.addItem(args[0]);
    } else if (kind === 'hitM' && this.isHost) {
      const [id, power, x, y] = args;
      const m = Monsters.list.find(mm => mm.id === id);
      if (m && Monsters.hit(m, power, x, y, from)) this.send('kill', from.sid, m.type, Math.round(m.x), Math.round(m.y));
    } else if (kind === 'kill') {
      const def = args[0] === 'boss' ? BOSS : MONSTERS[args[0]];
      if (!def) return;
      Sfx.defeat();
      Game.onMonsterDefeated({ def, type: args[0], x: args[1], y: args[2] });
    } else if (kind === 'feed' && this.isHost) {
      const m = Monsters.list.find(mm => mm.id === args[0]);
      if (m && m.owner === from.sid) { Monsters.cheer(m); this.send('yum', from.sid, m.type); }
      else if (m && Monsters.tame(m, from.sid)) this.send('tamed', from.sid, m.type);
    } else if (kind === 'penIn' && this.isHost) {
      const m = Monsters.list.find(mm => mm.id === args[0] && mm.owner === from.sid);
      if (m) Monsters.list.splice(Monsters.list.indexOf(m), 1);
    } else if (kind === 'penOut' && this.isHost) {
      const ax = args[2] | 0, ay = args[3] | 0, ok = World.stageAt(ax, ay) === MAP.VILLAGE && World.canStand(ax * T + T / 2, ay * T + T / 2, 4);
      if (MONSTERS[args[0]]) Monsters.spawn(args[0], ok ? { x: ax, y: ay } : { x: World.door.x, y: World.door.y + 2 }, { owner: from.sid, col: args[1] | 0, ...szExtra(args[0], +args[4]) });
    } else if (kind === 'tamed') {
      if (MONSTERS[args[0]]) Game.onPetTamed(MONSTERS[args[0]]);
    } else if (kind === 'yum') {
      if (MONSTERS[args[0]]) Game.onPetHappy(MONSTERS[args[0]]);
    } else if (kind === 'petGone') {
      if (MONSTERS[args[0]]) Game.onPetLost(MONSTERS[args[0]]);
    } else if (kind === 'drop' && this.isHost) {
      // 못 맞힌 먹이, 다른 사람에게 준 선물 (무기, 옷, 재료... 무엇이든)
      const [type, x, y] = args;
      if (giftDef(type)) Items.add(type, x, y, { dropped: true });
    } else if (kind === 'luck' && this.isHost) {
      Monsters.addLuck();
    } else if (kind === 'boss2') {
      Monsters.announceBoss('eagle');
    } else if (kind === 'clear') {
      Game.onStageClear(args[0]);
    } else if (kind === 'givePet' && this.isHost) {
      Monsters.give(Monsters.list.find(mm => mm.id === args[0]), from.sid, String(args[1] || ''));
    } else if (kind === 'gift') {
      if (MONSTERS[args[0]]) Game.onPetGift(MONSTERS[args[0]]);
    } else if (kind === 'hitP') {
      Game.hurt(from);
    } else if (kind === 'ko') {
      // 내가 그 사람을 쓰러뜨림 → 몬스터를 잡은 것처럼 단어 카드
      Sfx.defeat();
      for (let i = 0; i < 4; i++) Floaters.add(from.x + randFloat(-14, 14), from.y - randFloat(0, 20), '✨', 14);
      Game.onMonsterDefeated({ def: this.peerDef(from) });
    }
  },

  // ---------- guest: 몬스터 + 아이템 받기 ----------
  onWorld(w) {
    // 방 주인이 아닌 기기 (방장인 줄 아는 예전 버전 창)가 보낸 몬스터는 버린다. 섞이면 몬스터가 깜빡깜빡
    if (!w || w.k !== this.hostKey) return;
    this.heardT = performance.now(); // 서버 소식이 오고 있다 (안 오면 heal 이 다시 붙는다)
    const seen = new Set();
    const hadBoss = Monsters.list.some(m => m.type === 'boss');
    Raid.onRemote(w.rd);
    Pen.onRemote(w.pa);
    for (const [id, type, x, y, hp, face, hit, owner, hop, emote, raid, col, sz, fam] of (w.m || []).filter(Boolean)) {
      seen.add(id);
      let m = this.monsterMap.get(id);
      if (!m) {
        m = { id, type, def: type === 'boss' ? BOSS : MONSTERS[type], x, y, phase: id, raid: raid || 0, ...szExtra(type, (sz | 0) / 100) };
        if (raid === 2 && m.def) m.def = Raid.bossDef(m.def);
        if (m.def) m.maxHp = Math.max(mobMaxHp(m.def, x, y), hp || 0);
        this.monsterMap.set(id, m);
      }
      Object.assign(m, { tx: x, ty: y, hp, faceRight: !!face, owner: owner || null, col: col | 0, fam: fam ? 1 : null, lonely: fam === 2, eat: fam === 3, eatAt: fam === 3 ? m.eatAt || performance.now() : 0 });
      if (hop && !(m.hopT > 0)) m.hopT = 0.4;
      if (emote && m.emote !== emote) { m.emote = String(emote).slice(0, 4); m.emoteT = 1.2; }
      if (hit) m.hitT = 0.25;
    }
    for (const id of [...this.monsterMap.keys()]) if (!seen.has(id)) this.monsterMap.delete(id);
    Monsters.list = [...this.monsterMap.values()].filter(m => m.def);
    if (!hadBoss && Monsters.list.some(m => m.type === 'boss') && World.stageAtPx(Player.x, Player.y) === MAP.SWAMP) {
      Sfx.boss();
      toast(`${BOSS.emoji} ${itemNames(BOSS).main}!`);
    }
  },

  onItems(list) {
    // 모르는 아이템 (서버/방장이 예전 버전)은 뺀다: 그리다가 멈춰서 캐릭터와 작은 지도가 안 보이던 것
    Items.list = (list || []).filter(it => it && giftDef(it[1])).map(([id, type, x, y]) =>
      ({ id, type, x, y, tx: Math.floor(x / T), ty: Math.floor(y / T), phase: id }));
    for (const id of [...Items.pending.keys()]) if (!Items.list.some(it => it.id === id)) Items.pending.delete(id);
  },
};

// ============================================================
// Input — 키보드(방향키/WASD/스페이스) + 가상 조이스틱
// ============================================================
const KEYMAP = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

const Input = {
  keys: new Set(),
  joy: { x: 0, y: 0, id: null },

  init() {
    // e.code 를 써서 한글 입력 상태에서도 WASD 가 동작하게 한다
    addEventListener('keydown', e => {
      if (Game.bagOpen) { e.preventDefault(); if (!e.repeat || e.code.startsWith('Arrow')) Game.bagKey(e.code); return; }
      // 👵 마을 사람 / 건물 창: Esc 로 닫기 (글자 칸에 쓰는 중은 빼고)
      if (Town.panel && e.code === 'Escape' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) { e.preventDefault(); Town.close(); return; }
      if (Game.helpOpen) { e.preventDefault(); if (['Escape', 'Slash', 'Enter', 'Space'].includes(e.code)) Game.setHelp(false); return; }
      if (e.code === 'Slash' && !e.repeat && Game.state === 'play') { e.preventDefault(); Game.setHelp(true); return; }
      if (Game.talkOpen) { e.preventDefault(); if (!e.repeat || e.code.startsWith('Arrow')) Game.talkKey(e.code); return; }
      if (e.code === 'KeyJ' && !e.repeat) Social.jump();
      if (e.code === 'KeyC' && !e.repeat) { Game.toggleTalk(); Sfx.click(); }
      if (e.code === 'KeyB' && !e.repeat && Game.state === 'play') { Game.setBag(true); Sfx.click(); }
      // 1~4: 아래 주머니 칸 (무기 / 블록 / 음식 / 물약)
      const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (digit >= 0 && !e.repeat && Game.state === 'play') Game.pouchTap(digit);
      if (e.code === 'KeyM' && !e.repeat) Game.setBigMap(!Game.bigMap);
      const sk = SKILL_KEYS.indexOf(e.code);
      if (sk >= 0 && !e.repeat && Game.state === 'play') Skills.use(sk);
      if (e.code === 'Escape' && Game.bigMap) Game.setBigMap(false);
      if (KEYMAP[e.code]) { this.keys.add(e.code); e.preventDefault(); }
      if (e.code === 'KeyQ' && !e.repeat && Game.state === 'play') Game.pouchNext();
      // Enter: 놀고 있을 때는 💬 말풍선 칸을 열고 바로 ✏️ 쓰기 칸에 글자를 쓴다 (카드/시작 화면에서는 예전처럼 ✅ / 시작)
      if (e.code === 'Enter' && Game.state === 'play') {
        e.preventDefault();
        if (!e.repeat) { Game.toggleTalk(true); Sfx.click(); }
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat) Game.onAction();
      }
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.reset());

    if (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) document.body.classList.add('touch');

    const zone = $('#joystick-zone'), base = $('#joy-base'), knob = $('#joy-knob');
    const move = e => {
      const r = base.getBoundingClientRect();
      const max = r.width / 2;
      const dx = e.clientX - (r.left + max), dy = e.clientY - (r.top + max);
      const len = Math.hypot(dx, dy);
      const k = len > max ? max / len : 1;
      knob.style.setProperty('--dx', `${dx * k}px`);
      knob.style.setProperty('--dy', `${dy * k}px`);
      let nx = dx / max, ny = dy / max;
      const l = Math.hypot(nx, ny);
      // 조금만 밀어도 (60%) 제 속도: 작은 화면에서 끝까지 밀기 어렵다
      if (l < 0.15) nx = ny = 0;
      else { const k = Math.min(1, (l - 0.15) / 0.45) / l; nx *= k; ny *= k; }
      this.joy.x = nx;
      this.joy.y = ny;
    };
    const end = e => { if (e.pointerId === this.joy.id) this.resetJoy(); };
    zone.addEventListener('pointerdown', e => {
      if (this.joy.id !== null) return;
      this.joy.id = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      move(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === this.joy.id) move(e); });
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    zone.addEventListener('lostpointercapture', end);

    $('#btn-action').addEventListener('pointerdown', e => { e.preventDefault(); Game.onAction(); });
    $('#btn-jump').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Social.jump(); });
    $('#btn-talk').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Game.toggleTalk(); });
    $('#chat-box').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!Game.talkOpen) Game.toggleTalk(); });
    // 가방 / 말하기 칸 바깥을 누르면 닫는다
    addEventListener('pointerdown', e => {
      if (!e.target.closest('#bag-panel')) Game.closeBag(!e.target.closest('button'));
      if (!e.target.closest('#talk-panel')) Game.closeTalk(!e.target.closest('button'));
    });
    addEventListener('contextmenu', e => e.preventDefault());
  },

  resetJoy() {
    this.joy = { x: 0, y: 0, id: null };
    const knob = $('#joy-knob');
    knob.style.setProperty('--dx', '0px');
    knob.style.setProperty('--dy', '0px');
  },

  reset() {
    this.keys.clear();
    this.resetJoy();
  },

  vector() {
    let x = this.joy.x, y = this.joy.y;
    for (const k of this.keys) { x += KEYMAP[k][0]; y += KEYMAP[k][1]; }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    if (!x && !y && Buddy.on) return Buddy.vec;
    return { x, y };
  },
};

// ============================================================
// Render — 캔버스 그리기
// ============================================================
const Render = {
  canvas: null,
  ctx: null,
  dpr: 1,
  cssW: 0,
  cssH: 0,
  scale: 1,
  camX: 0,
  camY: 0,

  init() {
    this.canvas = $('#game');
    this.canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') Pen.hoverE = { clientX: e.clientX, clientY: e.clientY }; }); // 🍼 · 💕 우리 동물 보기
    this.canvas.addEventListener('pointerleave', () => { Pen.hoverE = null; });
    this.canvas.addEventListener('pointerenter', () => { Pen.cvRect = null; });
    addEventListener('resize', () => { Pen.cvRect = null; });
    this.canvas.addEventListener('pointerdown', e => Pen.peekAt(e, 2000));
    this.ctx = this.canvas.getContext('2d');
    const onResize = () => this.resize();
    addEventListener('resize', onResize);
    if (window.visualViewport) visualViewport.addEventListener('resize', onResize);
    this.resize();
  },

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cssW = innerWidth;
    this.cssH = innerHeight;
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    // 도트 하나 = 화면 픽셀 정수 배 (2.8배처럼 들쭉날쭉하지 않게). 보이는 칸 수는 VIEW_TILES 쯤 (조금 달라질 수 있다)
    const k = Math.max(1, Math.round(Math.min(this.cssW, this.cssH) * this.dpr / (CONFIG.VIEW_TILES * T)));
    this.scale = k / this.dpr;
    if (Card.active) Card.fitWord(Card.passed ? 0.55 : 1);
  },

  draw(time) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!World.tiles) return;

    const viewW = this.cssW / this.scale, viewH = this.cssH / this.scale;
    const mapW = World.w * T, mapH = World.h * T;
    // 🗺️ 지금 있는 맵 안만 (옆 맵이 테두리 너머로 보이지 않게)
    const CR = World.stageRect(World.stageAtPx(Player.x, Player.y)), cx0 = CR.x * T, cy0 = CR.y * T, cw = CR.w * T, ch = CR.h * T;
    this.camX = cw <= viewW ? cx0 + (cw - viewW) / 2 : clamp(Player.x - viewW / 2, cx0, cx0 + cw - viewW);
    this.camY = ch <= viewH ? cy0 + (ch - viewH) / 2 : clamp(Player.y - viewH / 2, cy0, cy0 + ch - viewH);
    // 흔들림 (보스를 때리거나 내가 맞았을 때)
    const now = performance.now() / 1000;
    if (this.shakeUntil > now) {
      const a = this.shakeAmp * (this.shakeUntil - now) / this.shakeLen;
      this.camX += randFloat(-a, a);
      this.camY += randFloat(-a, a);
    }
    // 화면 픽셀 단위로 맞춰서 도트가 흔들리거나 번지지 않게
    const q = this.scale * this.dpr;
    this.camX = Math.round(this.camX * q) / q;
    this.camY = Math.round(this.camY * q) / q;

    const s = this.scale * this.dpr;
    // 세상은 "1 월드 px = 1 픽셀" 인 작은 캔버스(lo)에 먼저 그리고 화면 크기로 키운다:
    // 맵, 캐릭터, 몬스터, 아이템, 텐트, 휘두르기까지 모두 같은 크기의 픽셀이 된다.
    // 글자(이름표, 말풍선)와 이모지는 this.later 로 미뤄서 화면 해상도로 또렷하게 그린다
    const ox = Math.floor(this.camX), oy = Math.floor(this.camY);
    const lo = this.lo || (this.lo = document.createElement('canvas'));
    const lw = Math.ceil(viewW) + 2, lh = Math.ceil(viewH) + 2;
    if (lo.width !== lw || lo.height !== lh) { lo.width = lw; lo.height = lh; }
    const main = ctx, lctx = this.lctx || (this.lctx = lo.getContext('2d'));
    // 땅: 새 그림체 조각을 화면 해상도로 바로 그린다
    main.setTransform(s, 0, 0, s, -this.camX * s, -this.camY * s);
    main.imageSmoothingEnabled = true;
    const R = Math.min(6, Math.max(1, Math.round(s))), span = HD_CHUNK * T;
    for (let cy = Math.max(0, Math.floor(this.camY / span)); cy * span < Math.min(mapH, this.camY + viewH); cy++) {
      for (let cx = Math.max(0, Math.floor(this.camX / span)); cx * span < Math.min(mapW, this.camX + viewW); cx++) {
        main.drawImage(World.chunkHD(cx, cy, R), cx * span, cy * span, span, span);
      }
    }
    this.drawShore(main, time, viewW, viewH);
    // 그 위의 도트 것들 (아이템, 그림자, 효과): 투명한 작은 캔버스에
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, lw, lh);
    lctx.setTransform(1, 0, 0, 1, -ox, -oy);
    lctx.imageSmoothingEnabled = false;
    this.ctx = lctx;
    this.deferred = [];
    this.hdList = [];
    try { this.drawWorld(time, viewW, viewH, mapW, mapH); } finally { this.ctx = main; }
    main.imageSmoothingEnabled = false;
    main.setTransform(s, 0, 0, s, (ox - this.camX) * s, (oy - this.camY) * s);
    main.drawImage(lo, 0, 0);
    main.imageSmoothingEnabled = true;
    main.setTransform(s, 0, 0, s, -this.camX * s, -this.camY * s);
    // 캐릭터/몬스터: 화면 해상도로 (그린 순서 = 앞뒤 순서)
    const hdList = this.hdList;
    this.hdList = null;
    for (const fn of hdList) { main.save(); fn(main); main.restore(); }
    this.drawGrade(main, this.canvas.width, this.canvas.height); // 땅과 같은 빛이 캐릭터에도
    this.drawVignette(main);
    main.setTransform(s, 0, 0, s, -this.camX * s, -this.camY * s);
    const later = this.deferred;
    this.deferred = null;
    for (const fn of later) { main.save(); fn(main); main.restore(); }
    this.drawFloaters();

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawSwampDark();
    Particles.drawGlow(ctx, wx => (wx - this.camX) * this.scale, wy => (wy - this.camY) * this.scale, this.scale);
    const stHere = World.stageAtPx(Player.x, Player.y);
    if (stHere === MAP.VILLAGE) {
      this.drawEdgeArrow(World.door.x * T + T / 2, World.door.y * T, '🏠', '');
    } else if (stHere === MAP.CINE) this.drawEdgeArrow((World.cinema.x + 2.5) * T, (World.cinema.y + 4) * T, '🎬', '');
    for (const p of World.portals || []) if (p.map === stHere && (p.side === 'N' || p.boat || p.toMap === MAP.VILLAGE || stHere === MAP.VILLAGE)) this.drawEdgeArrow((p.x + 0.5) * T, (p.y + 0.5) * T, MAP_INFO[p.toMap][0], '🚪');
    const peers = Multi.visiblePeers().filter(p => World.stageAtPx(p.x, p.y) === stHere);
    const boss = Monsters.bossIn(World.stageAtPx(Player.x, Player.y));
    if (boss) this.drawEdgeArrow(boss.x, boss.y, boss.def.emoji, '');
    const stNow = World.stageAtPx(Player.x, Player.y), bench = World.stationIn(stNow);
    if (bench) this.drawEdgeArrow(bench.x * T + T / 2, bench.y * T, STATION_EMOJI[bench.kind], Craft.canMakeAny(CRAFT_AT.station) ? '🔨' : '');
    for (const g of World.stageGates || []) {
      if (g && World.tile(g.x, g.y) === TILE.GOLD_TREE && World.stageAt(g.x, g.y) === stNow) this.drawEdgeArrow(g.x * T + T / 2, g.y * T, '✨', '🌳');
    }
    for (const p of peers) this.drawEdgeArrow(p.x, p.y, '🧑', '', p.name);
    // 👥 다른 맵에 있는 사람: 그쪽으로 가는 🚪 문을 가리킨다 (이름 + 그 맵). 미로끼리는 길로 이어져 있어서 그 사람 쪽으로
    const away = new Map();
    for (const p of Multi.visiblePeers()) {
      const st = World.stageAtPx(p.x, p.y);
      if (st === stHere || st === 255 || !MAP_INFO[st]) continue;
      const gate = isMaze(stHere) && isMaze(st) ? null : Buddy.portalToward(st, stHere);
      const key = gate ? `${gate.x},${gate.y}` : p.sid;
      const at = gate ? { x: (gate.x + 0.5) * T, y: (gate.y + 0.5) * T } : { x: p.x, y: p.y };
      const e = away.get(key) || { ...at, names: [] };
      e.names.push(`${p.name} ${MAP_INFO[st][0]}`);
      away.set(key, e);
    }
    for (const e of away.values()) this.drawEdgeArrow(e.x, e.y, '🧑', '🚪', e.names.slice(0, 3).join(', ') + (e.names.length > 3 ? ' …' : ''));
    this.drawMinimap(peers, boss);
  },

  // 🎨 빛과 색감: 왼쪽 위에서 비치는 햇빛 + 구역마다 다른 색 (구역을 옮기면 천천히 바뀐다)
  drawGrade(g, w, h) {
    const want = REGION_GRADE[World.regionAtPx(Player.x, Player.y)] || REGION_GRADE.DEFAULT;
    const cur = this.grade || (this.grade = [...want]);
    for (let i = 0; i < 4; i++) cur[i] += (want[i] - cur[i]) * 0.03;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'soft-light';
    const sun = g.createLinearGradient(0, 0, w, h);
    sun.addColorStop(0, 'rgba(255,244,200,.55)');
    sun.addColorStop(0.55, 'rgba(255,244,200,0)');
    sun.addColorStop(1, 'rgba(20,30,80,.45)');
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
    g.fillStyle = `rgba(${cur[0] | 0},${cur[1] | 0},${cur[2] | 0},${cur[3].toFixed(3)})`;
    g.fillRect(0, 0, w, h);
    // 🌅 노을/새벽: 붉은 주황빛, 🌙 밤: 푸른빛
    if (Game.state !== 'title') {
      const dn = DayNight.here();
      g.globalCompositeOperation = 'multiply';
      if (dn.glow > 0.01) { g.fillStyle = `rgba(255,150,90,${(0.45 * dn.glow).toFixed(3)})`; g.fillRect(0, 0, w, h); }
      if (dn.dark > 0.01) { g.fillStyle = `rgba(70,90,190,${(0.6 * dn.dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
    }
    g.restore();
  },

  // 화면 가장자리를 살짝 어둡게 (눈이 가운데로)
  drawVignette(ctx) {
    const w = this.canvas.width, h = this.canvas.height;
    if (!this.vig || this.vig.w !== w || this.vig.h !== h) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d'), r = Math.hypot(w, h) / 2;
      const grad = g.createRadialGradient(w / 2, h / 2, r * 0.45, w / 2, h / 2, r);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(10,15,30,.38)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      this.vig = { w, h, c };
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.vig.c, 0, 0);
    ctx.restore();
  },

  // 캐릭터/몬스터 몸: 도트 세상 위에 화면 해상도로 (세상을 그리는 중이 아니면 바로: 시작 화면 미리보기)
  hd(fn) {
    if (this.hdList) this.hdList.push(fn);
    else { this.ctx.save(); fn(this.ctx); this.ctx.restore(); }
  },

  shake(sec, amp) {
    const now = performance.now() / 1000;
    if ((this.shakeUntil || 0) - now > sec && this.shakeAmp >= amp) return;
    this.shakeLen = sec;
    this.shakeAmp = amp;
    this.shakeUntil = now + sec;
  },

  // 글자/이모지는 세상 그림(작은 캔버스) 위에 화면 해상도로 (세상을 그리는 중이 아니면 바로)
  later(fn) {
    if (this.deferred) this.deferred.push(fn);
    else { this.ctx.save(); fn(this.ctx); this.ctx.restore(); }
  },

  // 세상 그림: 맵 조각, 앞칸 표시, 아이템/몬스터/사람/제작대 (y 순서), 화살
  drawWorld(time, viewW, viewH, mapW, mapH) {
    const ctx = this.ctx;
    this.drawTarget(time);
    Particles.draw(ctx, true);

    // y 순서대로 그려서 앞뒤가 자연스럽게
    const drawables = Items.list.filter(it => !Items.pending.has(it.id)).map(it => ({ y: it.y, draw: () => this.drawItem(it, time) }));
    for (const f of Toss.list) drawables.push({ y: Toss.pos(f).y + 40, draw: () => this.drawToss(f) });
    for (const l of Loot.list) drawables.push({ y: l.y, draw: () => this.drawLoot(l, time) });
    // 화면 안(조금 넉넉히)의 몬스터만 그린다
    const vx0 = this.camX - 80, vx1 = this.camX + viewW + 80, vy0 = this.camY - 80, vy1 = this.camY + viewH + 120;
    for (const m of Monsters.list) if (m.x > vx0 && m.x < vx1 && m.y > vy0 && m.y < vy1) {
      drawables.push({ y: m.y, draw: () => this.drawMonster(m, time) });
      if (m.eat) this.drawEaten(m, drawables);
    }
    const peers = Multi.visiblePeers(), showHearts = Multi.online;
    const myWear = wornList(Game.equip);
    drawables.push({ y: Player.y, draw: () => this.drawCharacter(Player, Multi.myLook(), Game.held, (Game.fish || Game.caught) && Player.dir === 'up' ? '' : `Lv${Game.level} ${Game.playerName}`, true, showHearts ? Game.hearts : null, myWear) });
    for (const p of peers) {
      if (p.bed >= 0 || p.cn || p.aq) continue; // 🐠 수족관 안, 🛏️ 집 안에서 자는 중, 🎬 영화관 안
      drawables.push({ y: p.y, draw: () => {
        this.drawCharacter(p, Multi.peerLook(p), p.held, p.lv ? `Lv${p.lv} ${p.name}` : p.name, false, p.hearts, p.wear || []);
        const icon = STATUS_ICONS[p.st];
        if (icon) this.drawStatus(p, icon, time);
      } });
    }
    for (const st of World.stations || []) {
      if (World.tile(st.x, st.y) === TILE.STATION && Math.abs(st.x * T - this.camX - viewW / 2) < viewW && Math.abs(st.y * T - this.camY - viewH / 2) < viewH) {
        drawables.push({ y: st.y * T + T * 0.9, draw: () => this.hd(c => { const saved = this.ctx; this.ctx = c; try { this.drawStation(st, time); } finally { this.ctx = saved; } }) });
      }
    }
    for (const p of World.portals || []) {
      if (Math.abs(p.x * T - this.camX - viewW / 2) < viewW && Math.abs(p.y * T - this.camY - viewH / 2) < viewH) {
        drawables.push({ y: (p.y + 1) * T - 1, draw: () => this.hd(c => (p.boat ? this.drawBoat(c, p, time) : this.drawPortal(c, p, time))) });
      }
    }
    for (const g of World.closedGates || []) {
      if (World.portalAt.has(g.y * World.w + g.x)) continue; // 열린 문
      if (Math.abs(g.x * T - this.camX - viewW / 2) < viewW && Math.abs(g.y * T - this.camY - viewH / 2) < viewH) {
        this.later(ctx => this.mapSign(ctx, (g.x + 0.5) * T, g.y * T + T * 1.7, '🚧', tr('준비 중', 'Coming soon'), '#757575'));
      }
    }
    if (World.canal && World.stageAtPx(Player.x, Player.y) === MAP.ISLE) drawables.push({ y: World.canal[0].y * T - 1, draw: () => this.hd(c => this.drawCanal(c, time)) });
    const tk = World.tank;
    if (tk && Math.abs((tk.x + 2.5) * T - this.camX - viewW / 2) < viewW && Math.abs((tk.y + 1) * T - this.camY - viewH / 2) < viewH) drawables.push({ y: (tk.y + tk.h) * T - 1, draw: () => this.hd(c => this.drawTank(c, tk, time)) });
    const cs = World.cinema;
    if (cs && Math.abs((cs.x + 2.5) * T - this.camX - viewW / 2) < viewW && Math.abs((cs.y + 2) * T - this.camY - viewH / 2) < viewH) {
      drawables.push({ y: (cs.y + cs.h) * T - 1, draw: () => this.hd(c => this.drawCinema(c, cs, time)) });
      drawables.push({ y: (cs.board.y + 1) * T - 1, draw: () => this.hd(c => this.drawNowShowing(c, cs.board, time)) });
    }
    if (Game.planting) drawables.push({ y: (Game.planting.y + 0.7) * T, draw: () => this.hd(c => this.drawPlanting(c, Game.planting)) });
    if (Game.guide) drawables.push({ y: -1, draw: () => this.hd(c => this.drawGuide(c, time)) });
    if (Game.fish || Game.caught) drawables.push({ y: Player.y + 1, draw: () => this.hd(c => this.drawFishing(c, time)) });
    for (const tw of World.towers || []) {
      if (Math.abs(tw.x * T - this.camX - viewW / 2) < viewW && Math.abs(tw.y * T - this.camY - viewH / 2) < viewH) {
        drawables.push({ y: (tw.y + 1) * T - 1, draw: () => this.hd(c => this.drawTower(c, tw, time)) });
      }
    }
    if (World.house.x && Math.abs(FarmDog.x - this.camX - viewW / 2) < viewW && Math.abs(FarmDog.y - this.camY - viewH / 2) < viewH) drawables.push({ y: FarmDog.y, draw: () => this.hd(c => this.drawFarmDog(c, time)) });
    for (const w of Crew.list()) if (Math.abs(w.x - this.camX - viewW / 2) < viewW && Math.abs(w.y - this.camY - viewH / 2) < viewH) drawables.push({ y: w.y - 2, draw: () => this.hd(c => this.drawCrew(c, w, time)) });
    for (const b of World.town || []) {
      const n = townSize(b), pr = b.id === 'pen' ? penRect(b) : null;
      if (World.tile(b.x, b.y) === TILE.STATION && Math.abs((b.x + n / 2) * T - this.camX - viewW / 2) < viewW * 1.3 && Math.abs((b.y + n / 2) * T - this.camY - viewH / 2) < viewH * 1.3) {
        if (b.id === 'pen' && Town.built('pen')) {
          // 🐾 우리 안에서 노는 동물: 바닥·뒤 울타리 → 동물 → 앞 울타리
          drawables.push({ y: pr.y * T, draw: () => this.hd(c => this.drawTown(c, b, time)) });
          for (const a of Pen.animals) drawables.push({ y: a.y, draw: () => this.drawMonster(a, time) });
          drawables.push({ y: (pr.y + pr.h) * T - 2, draw: () => this.hd(c => this.drawPenFront(c, b)) });
        } else drawables.push({ y: (b.y + n) * T - 2, draw: () => this.hd(c => this.drawTown(c, b, time)) });
      }
    }
    this.hd(c => Skills.drawUnder(c, time));
    drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());
    this.hd(c => Skills.drawOver(c, time));
    this.hd(c => Towers.draw(c));
    Particles.draw(ctx, false);
    Monsters.arrows.forEach(a => this.drawArrow(a));
    for (const p of peers) p.arrows.forEach(a => this.drawArrow(a));
    this.drawHouseLabel();
  },

  // 🍄 늪 / 🧭 미로에 들어가면 화면이 어두워지고 내 둘레와 🔥 횃불 둘레만 밝다 (천천히 바뀐다)
  drawSwampDark() {
    const home = Math.hypot(Player.x - (World.door.x * T + T / 2), Player.y - (World.door.y * T + T / 2)) < CONFIG.SAFE_RADIUS * T;
    const play = Game.state !== 'title', lightBuff = Game.buffLeft('light') > 0;
    let want = play && DARK_REGIONS.has(World.regionAtPx(Player.x, Player.y)) && !home && !lightBuff ? 1 : 0; // 집 앞, 💡 눈알 물약은 밝게
    // 🌙 밤에는 마을 · 섬마을 말고 어디나 어두워진다 (늪보다는 덜). 💡 물약은 밤에도 밝게
    if (play && !lightBuff) want = Math.max(want, DayNight.here().dark * 0.8);
    this.dark = (this.dark || 0) + (want - (this.dark || 0)) * 0.04;
    if (this.dark < 0.01) return;
    // 어둠은 따로 그린 다음 횃불 자리를 지워서 (destination-out) 화면에 얹는다
    const c = this.darkCanvas || (this.darkCanvas = document.createElement('canvas'));
    if (c.width !== this.canvas.width || c.height !== this.canvas.height) { c.width = this.canvas.width; c.height = this.canvas.height; }
    const g = c.getContext('2d'), k = this.scale, now = performance.now() / 1000;
    const sx = wx => (wx - this.camX) * k, sy = wy => (wy - this.camY) * k;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, this.cssW, this.cssH);
    const px = sx(Player.x), py = sy(Player.y - 10);
    const dark = g.createRadialGradient(px, py, T * k * 1.2, px, py, T * k * 3.8);
    dark.addColorStop(0, `rgba(20,10,40,${0.12 * this.dark})`);
    dark.addColorStop(1, `rgba(20,10,40,${0.62 * this.dark})`);
    g.fillStyle = dark;
    g.fillRect(0, 0, this.cssW, this.cssH);
    // 화면 안(조금 밖까지)의 횃불: 둘레 TORCH_RADIUS 칸이 밝다 (살짝 일렁인다)
    const reach = (CONFIG.TORCH_RADIUS + 1) * T;
    const lit = World.torches.filter(t => t.x > this.camX - reach && t.x < this.camX + this.cssW / k + reach &&
      t.y > this.camY - reach && t.y < this.camY + this.cssH / k + reach);
    g.globalCompositeOperation = 'destination-out';
    for (const t of lit) {
      const x = sx(t.x), y = sy(t.y), r = CONFIG.TORCH_RADIUS * T * k * (1 + Math.sin(now * 7 + t.x) * 0.03);
      const hole = g.createRadialGradient(x, y, r * 0.3, x, y, r);
      hole.addColorStop(0, 'rgba(0,0,0,1)');
      hole.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hole;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(c, 0, 0);
    ctx.restore();
    // 횃불 빛: 따뜻한 주황빛을 살짝 더한다 (내 둘레도 촛불처럼 일렁이며 따뜻하게)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    {
      const r = T * k * 2.6 * (1 + Math.sin(now * 5) * 0.02 + Math.sin(now * 13) * 0.015);
      const glow = ctx.createRadialGradient(px, py, 0, px, py, r);
      glow.addColorStop(0, `rgba(255,200,120,${0.16 * this.dark})`);
      glow.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
    for (const t of lit) {
      const x = sx(t.x), y = sy(t.y), r = CONFIG.TORCH_RADIUS * T * k;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, `rgba(255,150,40,${0.28 * this.dark})`);
      glow.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  },

  // 앞칸 표시: 캘 수 있으면 흰 테두리, 블록을 들고 있으면 놓을 자리 (놓을 수 있으면 초록, 없으면 빨강)
  drawTarget(time) {
    if (Game.state !== 'play') return;
    const ctx = this.ctx, block = Game.heldBlock;
    const seed = Game.seedTile(), spot = seed ? (seed.ok || CROP_TILES.has(World.tile(seed.x, seed.y)) ? seed : null) : block ? Game.placeTile() : Game.digTile();
    const t = spot || Game.frontTile();
    let color = null;
    if (seed && seed.ok) color = 'rgba(255,241,118,.95)';
    else if (block) color = spot ? 'rgba(76,175,80,.9)' : 'rgba(229,57,53,.7)';
    else if (spot && !Monsters.anyInFront()) color = `rgba(255,255,255,${0.55 + Math.sin(time * 6) * 0.25})`;
    if (!color) return;
    if (block && spot) this.hd(c => { c.globalAlpha = 0.6; c.drawImage(blockArt(ITEMS[block].tile).canvas, t.x * T, t.y * T, T, T); });
    this.hd(c => {
      c.strokeStyle = color; c.lineWidth = 1.6;
      c.beginPath(); c.roundRect(t.x * T + 1.5, t.y * T + 1.5, T - 3, T - 3, 5); c.stroke();
    });
  },

  // 🌊 물가 찰랑찰랑: 땅에 닿은 물 칸마다 하얀 물결 줄이 밀려왔다 물러간다 (줄은 물결 모양, 모서리는 둥글게)
  drawShore(c, time, viewW, viewH) {
    const x0 = Math.max(0, Math.floor(this.camX / T) - 1), y0 = Math.max(0, Math.floor(this.camY / T) - 1);
    const x1 = Math.min(World.w - 1, Math.ceil((this.camX + viewW) / T) + 1), y1 = Math.min(World.h - 1, Math.ceil((this.camY + viewH) / T) + 1);
    const land = v => v != null && v !== TILE.WATER && v !== TILE.SEA && v !== TILE.BRIDGE && v !== TILE.CHASM && v !== TILE.HOUSE && v !== TILE.DOOR;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#ffffff';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = World.tile(x, y);
      if (v !== TILE.WATER && v !== TILE.SEA) continue;
      const O = edgeSides((dx, dy) => (x + dx < 0 || y + dy < 0 || x + dx >= World.w || y + dy >= World.h ? null : World.tile(x + dx, y + dy)), land);
      if (!O) continue;
      const X = x * T, Y = y * T;
      // 거품 줄 두 개가 번갈아 밀려왔다(땅 가까이, 진하게) 물러간다(멀리, 옅게)
      for (const [lag, wid, base] of [[0, 1.05, 0.8], [Math.PI, 0.7, 0.5]]) {
        const out = (Math.sin(time * 1.4 + lag) + 1) / 2;
        const d = 3 + out * 5.5;
        c.globalAlpha = base * (0.35 + (1 - out) * 0.65);
        c.lineWidth = wid;
        c.beginPath();
        edgeLine(c, X, Y, x, y, O, d, 13, time * 1.7 + lag);
        c.stroke();
      }
    }
    c.restore();
  },

  // 오른쪽 위 작은 지도: 내가 있는 탄 + 지금 보이는 곳(흰 네모) + 나(파랑)/다른 사람(빨강)/보스.
  // 누르면 화면 가운데에 크게 (Game.bigMap. 3탄 미로는 지나온 길이 하늘색 발자국으로 보인다)
  drawMinimap(peers, boss) {
    const c = $('#minimap');
    if (!World.mini || c.classList.contains('hidden')) return;
    const st = World.stageAtPx(Player.x, Player.y), R = World.stageRect(st), big = Game.bigMap;
    // 탄마다 가로세로 비율이 달라서 (3탄은 납작하다) 높이를 넓이에 맞춘다
    let cw;
    if (big) cw = Math.round(Math.min(innerWidth * 0.94, (innerHeight * 0.86) * R.w / R.h, 1100));
    c.style.width = big ? `${cw}px` : '';
    const w = c.clientWidth;
    if (!w) return;
    const h = Math.round(w * R.h / R.w);
    if (c.style.height !== `${h}px`) c.style.height = `${h}px`;
    if (c.width !== Math.round(w * this.dpr) || c.height !== Math.round(h * this.dpr)) { c.width = Math.round(w * this.dpr); c.height = Math.round(h * this.dpr); }
    const ox = R.x, oy = R.y, z = big ? 2 : 1; // z: 크게 볼 때 점/그림 크기
    const g = c.getContext('2d'), k = (w * this.dpr) / R.w;
    g.imageSmoothingEnabled = false;
    g.drawImage(World.mini, ox, oy, R.w, R.h, 0, 0, c.width, c.height);
    if (World.mazeIn(st) && World.trail) {
      g.globalAlpha = 0.75;
      g.drawImage(World.trail, ox, oy, R.w, R.h, 0, 0, c.width, c.height);
      g.globalAlpha = 1;
    }
    g.strokeStyle = 'rgba(255,255,255,.9)';
    g.lineWidth = Math.max(1, this.dpr);
    g.strokeRect((this.camX / T - ox) * k, (this.camY / T - oy) * k, this.cssW / this.scale / T * k, this.cssH / this.scale / T * k);
    const dot = (x, y, color, r) => {
      g.fillStyle = color;
      g.beginPath();
      g.arc((x / T - ox) * k, (y / T - oy) * k, r * z * this.dpr, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#fff';
      g.stroke();
    };
    // 구역 그림 (어디에 어떤 동물이 사는지)
    g.globalAlpha = 0.9;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${Math.round(14 * z * this.dpr)}px ${FONT_EMOJI}`;
    REGIONS.forEach((r, i) => {
      const c = World.regionCenters[i];
      if (c && World.stageAt(c.x, c.y) === st) g.fillText(r.emoji, (c.x + 0.5 - ox) * k, (c.y + 0.5 - oy) * k);
    });
    // 다음 탄 가는 나무: 🔒 잠김 / ✨ 황금 나무, 3탄 미로 끝 🎁 보물 상자
    g.font = `${Math.round(11 * z * this.dpr)}px ${FONT_EMOJI}`;
    const mark = (x, y, emoji) => {
      if (x < ox || x >= ox + R.w || y < oy || y >= oy + R.h) return;
      const m = 7 * z * this.dpr;
      g.fillText(emoji, clamp((x + 0.5 - ox) * k, m, c.width - m), clamp((y + 0.5 - oy) * k, m, c.height - m));
    };
    for (const gt of World.stageGates || []) {
      if (!gt) continue;
      const tt = World.tile(gt.x, gt.y);
      if (tt === TILE.LOCK_TREE || tt === TILE.GOLD_TREE) mark(gt.x, gt.y, tt === TILE.LOCK_TREE ? '🔒' : '✨');
    }
    for (const mz of World.mazes || []) if (World.tile(mz.goal.x, mz.goal.y) === TILE.CHEST) mark(mz.goal.x, mz.goal.y, '🎁');
    for (const p of World.portals || []) if (p.map === st) mark(p.x, p.y, MAP_INFO[p.toMap][0]);
    if (st === MAP.ISLE) mark(World.tank.x + 2, World.tank.y + 0.5, '🐠');
    if (st === MAP.CINE) mark(World.cinema.x + 2, World.cinema.y + 2, '🎬');
    const bench = World.stationIn(st);
    if (bench) mark(bench.x, bench.y, STATION_EMOJI[bench.kind]);
    for (const b of World.town || []) if (World.tile(b.x, b.y) === TILE.STATION) mark(b.x + townSize(b) / 2 - 0.5, b.y + townSize(b) / 2 - 0.5, Town.built(b.id) ? b.def.emoji : '🏚️');
    g.globalAlpha = 1;
    // 지금 낮인지 밤인지 (왼쪽 위)
    {
      const dn = DayNight.here(), m = 9 * z * this.dpr;
      g.font = `${Math.round(13 * z * this.dpr)}px ${FONT_EMOJI}`;
      g.fillText(dn.moon ? '🌙' : dn.glow > 0.3 ? '🌅' : '☀️', m + 2, m + 2);
    }
    // 내 동물 (분홍 점)
    for (const m of Monsters.list) if (m.owner === Multi.sid) dot(m.x, m.y, '#ec407a', 2);
    if (boss) dot(boss.x, boss.y, '#6a1b9a', 3.5);
    for (const p of peers) dot(p.x, p.y, '#e53935', 3);
    dot(Player.x, Player.y, '#1565c0', 3.5);
  },

  // 2탄 ⛺ 클로버 텐트 / 3탄 ⚒️ 대장간: 한 칸 자리에 칸보다 크게 그린다 (위에 🔨 표시가 둥실)
  // 🏚️ 마을 터 (2x2 칸): 무너진 벽 + 돌무더기 + 진행 막대 / 다 지으면 건물
  drawTown(c, b, time) {
    const d = b.def, n = townSize(b), pr = b.id === 'pen' ? penRect(b) : { x: b.x, y: b.y, w: n, h: n }, pw = pr.w, ph = pr.h, x0 = pr.x * T, y0 = pr.y * T, w = pw * T, cx = x0 + w / 2, by = y0 + ph * T, built = Town.built(b.id);
    c.save();
    c.fillStyle = 'rgba(0,0,0,.22)';
    c.beginPath(); c.ellipse(cx, by - 4, T * 1.05, 7, 0, 0, Math.PI * 2); c.fill();
    const rect = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
    if (!built) {
      // 흙바닥 + 부서진 돌벽 + 널빤지 + 돌무더기
      c.fillStyle = '#a1887f';
      c.beginPath(); c.ellipse(cx, by - 12, T * 0.98, T * 0.62, 0, 0, Math.PI * 2); c.fill();
      const wall = (x, hh) => {
        for (let r = 0; r < hh; r++) for (let k = 0; k < 2; k++) {
          rect(x + k * 7 + (r % 2) * 3, by - 14 - r * 6, 6, 5, r % 2 ? '#9e9e9e' : '#bdbdbd');
        }
      };
      wall(x0 + 3, 4); wall(x0 + w - 18, 2); wall(cx - 6, 1);
      c.save();
      c.translate(cx + 2, by - 22); c.rotate(-0.5);
      rect(-14, -2, 28, 4, '#8d6e63'); rect(-10, 4, 22, 4, '#795548');
      c.restore();
      for (const [dx, dy, r] of [[-10, -6, 5], [6, -4, 6], [16, -10, 4], [-20, -12, 4], [0, -14, 3]]) {
        c.fillStyle = '#9e9e9e'; c.beginPath(); c.arc(cx + dx, by + dy, r, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e0e0e0'; c.beginPath(); c.arc(cx + dx - r * 0.3, by + dy - r * 0.3, r * 0.35, 0, Math.PI * 2); c.fill();
      }
      // 팻말
      rect(cx + T * 0.55, by - 30, 3, 22, '#6d4c41');
      rect(cx + T * 0.55 - 9, by - 40, 21, 14, '#a1683a');
      c.font = `11px ${FONT_EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
      c.fillText(d.emoji, cx + T * 0.55 + 1.5, by - 33);
    } else if (b.id === 'pen') {
      // 우리 바닥 (풀밭 + 흙 자국) + 뒤 · 옆 울타리 + 짚더미 + 물통 + 밥그릇. 앞 울타리는 drawPenFront (동물 앞에)
      const top = y0 + T * 0.45;
      rect(x0 + 3, top, w - 6, by - top - 4, '#b5d98a');
      c.fillStyle = 'rgba(141,110,99,.35)';
      for (const [px, py, r] of [[0.3, 0.55, 12], [0.7, 0.7, 10], [0.5, 0.35, 8]]) { c.beginPath(); c.ellipse(x0 + w * px, top + (by - top) * py, r * 1.4, r * 0.7, 0, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.25)';
      for (let k = 0; k < 14; k++) c.fillRect(x0 + 8 + ((k * 37) % (w - 16)), top + 6 + ((k * 23) % (by - top - 14)), 2, 4);
      // 🐾 칸 나누기 (4마리부터): 칸마다 작은 짚 + 물그릇, 사이 울타리
      if (Pen.cells) {
        for (const cl of Pen.cells) {
          const [cx0, cx1, cy0, cy1] = cl.g;
          c.fillStyle = '#fdd835'; c.beginPath(); c.ellipse(cx0 + 14, cy0 + 10, 9, 6, 0, 0, Math.PI * 2); c.fill();
          rect(cx1 - 22, cy0 + 6, 14, 7, '#8d6e63'); rect(cx1 - 21, cy0 + 7, 12, 3, '#4fc3f7');
          if (cx0 > x0 + 8) { // 왼쪽 칸과 사이 울타리
            for (let yy = cy0 - 6; yy < cy1 - 4; yy += 12) rect(cx0 - 1.5, yy, 3, 9, '#8d5a2b');
            rect(cx0 - 0.5, cy0 - 6, 1.5, cy1 - cy0, '#a1683a');
          }
          if (cy0 > top + 8) { // 위 칸과 사이 울타리
            for (let xx = cx0 + 2; xx < cx1 - 2; xx += 12) rect(xx, cy0 - 12, 3, 12, '#8d5a2b');
            rect(cx0, cy0 - 9, cx1 - cx0, 2.5, '#a1683a'); rect(cx0, cy0 - 4, cx1 - cx0, 2.5, '#a1683a');
          }
        }
      }
      // 짚더미 (왼쪽 위)
      if (!Pen.cells) { c.fillStyle = '#fdd835'; c.beginPath(); c.ellipse(x0 + 22, top + 12, 15, 10, 0, 0, Math.PI * 2); c.fill(); }
      if (!Pen.cells) {
        c.fillStyle = '#f9a825'; for (let k = 0; k < 8; k++) c.fillRect(x0 + 10 + k * 3, top + 5 + (k % 2) * 5, 1.5, 9);
        // 물통 (오른쪽 위) + 밥그릇
        rect(x0 + w - 36, top + 6, 26, 12, '#8d6e63'); rect(x0 + w - 34, top + 8, 22, 4, '#4fc3f7');
        c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x0 + w - 30 + Math.sin(time * 2) * 3, top + 9, 5, 1.5);
        c.fillStyle = '#e57373'; c.beginPath(); c.ellipse(x0 + w * 0.5, top + 14, 8, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ff8a65'; c.beginPath(); c.ellipse(x0 + w * 0.5, top + 12.5, 5, 2, 0, 0, Math.PI * 2); c.fill();
      }
      // 뒤 울타리 + 옆 기둥 (넓어진 만큼 기둥도)
      const np = Math.round(pw * 8 / 3);
      for (let k = 0; k <= np; k++) rect(x0 + 1 + k * ((w - 4) / np), top - 14, 3.5, 18, '#8d5a2b');
      rect(x0, top - 10, w, 3, '#a1683a'); rect(x0, top - 3, w, 3, '#a1683a');
      const nv = Math.round(ph * 4 / 3);
      for (let k = 0; k <= nv; k++) { rect(x0 + 1, top + k * ((by - top - 6) / nv), 3.5, 8, '#8d5a2b'); rect(x0 + w - 4.5, top + k * ((by - top - 6) / nv), 3.5, 8, '#8d5a2b'); }
      rect(x0 + 1.5, top - 3, 2.5, by - top, '#a1683a'); rect(x0 + w - 4, top - 3, 2.5, by - top, '#a1683a');
    } else if (b.id === 'light') {
      // 🗼 등대: 빨강 하양 줄무늬 탑 + 돌아가는 불빛
      const top = by - T * 2.7, half = y => 10 + (y - top) / (by - top) * 9;
      const a = time * 0.9, night = DayNight.here().moon ? 0.4 : 0.16;
      for (const k of [0, Math.PI]) {
        c.fillStyle = `rgba(255,241,150,${night})`;
        c.beginPath(); c.moveTo(cx, top - 6); c.lineTo(cx + Math.cos(a + k - 0.16) * T * 4, top - 6 + Math.sin(a + k - 0.16) * T * 1.8); c.lineTo(cx + Math.cos(a + k + 0.16) * T * 4, top - 6 + Math.sin(a + k + 0.16) * T * 1.8); c.closePath(); c.fill();
      }
      for (let k = 0; k < 5; k++) {
        const y1 = top + (by - 4 - top) * k / 5, y2 = top + (by - 4 - top) * (k + 1) / 5;
        c.fillStyle = k % 2 ? d.roof : d.wall;
        c.beginPath(); c.moveTo(cx - half(y1), y1); c.lineTo(cx + half(y1), y1); c.lineTo(cx + half(y2), y2); c.lineTo(cx - half(y2), y2); c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.moveTo(cx + 3, top); c.lineTo(cx + half(top), top); c.lineTo(cx + half(by - 4), by - 4); c.lineTo(cx + 5, by - 4); c.closePath(); c.fill();
      rect(cx - 5, by - 18, 10, 14, '#6d4c41');
      rect(cx - 14, top - 2, 28, 4, '#5d4037'); rect(cx - 8, top - 13, 16, 11, '#fff59d'); rect(cx - 1, top - 13, 2, 11, '#5d4037');
      c.fillStyle = d.roof; c.beginPath(); c.moveTo(cx - 12, top - 12); c.lineTo(cx, top - 24); c.lineTo(cx + 12, top - 12); c.closePath(); c.fill();
    } else if ((b.id === 'kitchen' && TileArt.img.kitchen) || (b.id === 'forge' && TileArt.img.smithy) || (b.id === 'workshop' && TileArt.img.blockshop) || (b.id === 'farm' && TileArt.img.barn)) {
      // 🍪 화덕: 과자집 그림 + 굴뚝 연기 / ⚒️ 대장간: 돌집 그림 + 굴뚝 불티 / 🧱 블럭공방: 블록집 그림
      const fg = b.id === 'forge', im = TileArt.img[{ forge: 'smithy', kitchen: 'kitchen', workshop: 'blockshop', farm: 'barn' }[b.id]], ww = T * (b.id === 'workshop' || b.id === 'farm' ? 2.7 : 2.5), hh = ww * im.height / im.width;
      c.drawImage(im, cx - ww / 2, by + 2 - hh, ww, hh);
      if (b.id !== 'workshop' && b.id !== 'farm') for (let i = 0; i < 3; i++) {
        const k = (time * 0.5 + i / 3) % 1;
        c.fillStyle = fg ? `rgba(255,${150 + 80 * k | 0},60,${0.7 * (1 - k)})` : `rgba(255,240,245,${0.6 * (1 - k)})`;
        c.beginPath(); c.arc(cx + ww * (fg ? 0.3 : 0.25) + Math.sin(k * 6 + i) * 3, by + 2 - hh - k * 18, 3 + k * 4, 0, Math.PI * 2); c.fill();
      }
    } else {
      // 집: 벽 + 지붕 + 문 + 창문 (대장간은 굴뚝 불, 화덕은 연기)
      const top = by - T * 1.25, roofTop = by - T * 2.05;
      rect(x0 + 5, top, w - 10, by - top - 2, d.wall);
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.strokeRect(x0 + 5.5, top + 0.5, w - 11, by - top - 3);
      if (b.id === 'forge' || b.id === 'workshop') for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) rect(x0 + 7 + k * 13 + (r % 2) * 5, top + 3 + r * 9, 10, 6, b.id === 'forge' ? '#a1887f' : '#e57373');
      c.fillStyle = d.roof;
      c.beginPath(); c.moveTo(x0 - 2, top + 3); c.lineTo(cx, roofTop); c.lineTo(x0 + w + 2, top + 3); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.beginPath(); c.moveTo(x0 - 2, top + 3); c.lineTo(cx, roofTop); c.lineTo(cx, top + 3); c.closePath(); c.fill();
      rect(x0 + w - 20, roofTop + 8, 8, 14, '#5d4037');
      for (let i = 0; i < 3; i++) {
        const k = (time * 0.5 + i / 3) % 1;
        c.fillStyle = b.id === 'forge' ? `rgba(255,${150 + 80 * k | 0},60,${0.7 * (1 - k)})` : `rgba(220,220,220,${0.55 * (1 - k)})`;
        c.beginPath(); c.arc(x0 + w - 16 + Math.sin(k * 6 + i) * 3, roofTop + 4 - k * 20, 3 + k * 4, 0, Math.PI * 2); c.fill();
      }
      rect(cx - 6, by - 18, 12, 16, '#6d4c41'); c.fillStyle = '#ffd54f'; c.fillRect(cx + 3, by - 10, 2, 2);
      const lit = DayNight.here().moon ? '#ffe082' : '#b3e5fc';
      rect(x0 + 10, top + 8, 10, 9, lit); rect(x0 + w - 20, top + 8, 10, 9, lit);
      c.fillStyle = '#5d4037'; c.fillRect(x0 + 14.5, top + 8, 1, 9); c.fillRect(x0 + w - 15.5, top + 8, 1, 9);
    }
    c.restore();
    // 👴 마을 사람 (건물 오른쪽 앞)
    const npc = b.id === 'farm' ? null : Town.npcAt(b.id); // 🐶 농부는 밭에 (drawFarmDog)
    if (npc) {
      const nx = x0 + w + T * 0.45, ny = by + 2, fairy = npc === 'cook', hop = fairy ? 3 + Math.sin(time * 2.4) * 2 : Math.abs(Math.sin(time * 2.2 + b.x)) * 2;
      c.save();
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(nx, ny - 2, 9, 3.5, 0, 0, Math.PI * 2); c.fill();
      const art = NpcArt.get(npc);
      if (art) { const hh = 34, ww = hh * art.width / art.height; c.drawImage(art, nx - ww / 2, ny - hop - hh, ww, hh); }
      else { c.font = `24px ${FONT_EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#000'; c.fillText(NPCS[npc].emoji, nx, ny - hop); }
      if (art && fairy) for (let k = 0; k < 5; k++) { // ✨ 설탕 반짝이
        const t = (time * 0.45 + k / 5) % 1, sx = nx + (k % 2 ? 1 : -1) * (15 + Math.sin(k * 2.4 + time * 0.8) * 3), sy = ny - 6 - t * 32, q = 2.6 * Math.sin(t * Math.PI);
        c.fillStyle = ['#ff8ab8', '#ffe066', '#8fe3d0'][k % 3]; c.beginPath();
        for (let m = 0; m < 8; m++) { const a = m * Math.PI / 4, d = m % 2 ? q * 0.35 : q; c.lineTo(sx + Math.cos(a) * d, sy + Math.sin(a) * d); }
        c.closePath(); c.fill();
      }
      c.restore();
      const mk = Quests.marker(npc) || Village.badge(b.id);
      if (mk) this.later(ctx => {
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${mk === '❗' || mk === '✅' ? 18 : 13}px ${FONT_EMOJI}`;
        ctx.fillText(mk, nx, ny - 46 - Math.abs(Math.sin(time * 4)) * 4);
        ctx.restore();
      });
    }
    // 앞에 섰다: ✋ 누르면 열린다 (키보드면 Space)
    if (Town.near === b && !(b.id === 'farm' && FarmDog.talk)) this.later(ctx => {
      const hx = npc ? x0 + w + T * 0.45 : cx, hy = npc ? by - 62 : by - T * 0.6, k = document.body.classList.contains('touch');
      const label = k ? tr('✋ 누르기', '✋ Tap') : tr('✋ Space', '✋ Space');
      ctx.save();
      ctx.font = `900 11px ${FONT_UI}`;
      const tw = ctx.measureText(label).width + 12, yy = hy - Math.abs(Math.sin(time * 4)) * 2;
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(hx - tw / 2, yy - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3e2723'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, hx, yy + 0.5);
      ctx.restore();
    });
    // 이름 / 진행 막대 (글자는 맨 위에)
    this.later(ctx => {
      const sx = cx, sy = built ? (b.id === 'pen' ? y0 + T * 0.45 - 24 : by - T * (b.id === 'light' ? 3.7 : b.id === 'workshop' || b.id === 'farm' ? 2.8 : b.id === 'kitchen' || b.id === 'forge' ? 2.65 : 2.3)) : by - T * 1.45;
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (built) {
        ctx.font = `900 12px ${FONT_UI}`;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(62,39,35,.85)'; ctx.fillStyle = '#fff';
        const label = `${d.emoji} ${tr(d.ko, d.en)}${npc ? '' : ` ${Village.badge(b.id)}`}`;
        ctx.strokeText(label, sx, sy); ctx.fillText(label, sx, sy);
      } else {
        const p = Town.ratio(b.id), bw = 64, bh = 9;
        ctx.fillStyle = 'rgba(40,24,18,.65)'; ctx.fillRect(sx - bw / 2 - 2, sy - bh / 2 - 2, bw + 4, bh + 4);
        ctx.fillStyle = '#ffb74d'; ctx.fillRect(sx - bw / 2, sy - bh / 2, bw * p, bh);
        ctx.font = `900 9px ${FONT_UI}`; ctx.fillStyle = '#fff';
        ctx.fillText(`${Math.round(p * 100)}%`, sx, sy + 0.5);
        ctx.font = `900 11px ${FONT_UI}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(62,39,35,.85)';
        const label = `🏚️ ${tr(d.ko, d.en)}`;
        ctx.strokeText(label, sx, sy - 13); ctx.fillText(label, sx, sy - 13);
      }
      ctx.restore();
    });
  },

  // 🐶 농부 보더콜리 + 뽑는 잡초 · 던지는 돌 · 물줄기
  drawFarmDog(c, time) {
    const D = FarmDog, j = D.job, t = D.t, f = D.frame(), sheet = NpcArt.get('farmdog'), x = D.x, y = D.y, H = 34;
    const weed = (wx, wy, k, a = 0) => {
      const im = TileArt.img.farm_weed; if (!im) return;
      const hh = 17, ww = hh * im.width / im.height;
      c.save(); c.translate(wx, wy); c.rotate(a); c.scale(1, k); c.drawImage(im, -ww * 0.6, -hh * 0.9, ww, hh); c.restore();
    };
    const stone = (wx, wy, a = 0, s = 1) => {
      c.save(); c.translate(wx, wy); c.rotate(a); c.scale(s, s);
      c.fillStyle = '#4e5358'; c.beginPath(); c.ellipse(0, 0, 6.4, 5.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#9aa3aa'; c.beginPath(); c.ellipse(-0.2, -0.3, 5.5, 4.3, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#cfd6da'; c.beginPath(); c.ellipse(-1.8, -1.8, 2.1, 1.3, -0.4, 0, Math.PI * 2); c.fill();
      c.restore();
    };
    c.save();
    if (j) {
      const ox = (j.sx + 0.5) * T + j.face * 14, oy = (j.oy + 0.72) * T;
      if (j.kind === 'weed') {
        if (!j.at) weed(ox, oy, 1);
        else if (t < 1.6) weed(ox, oy, 1 + 0.25 * Math.abs(Math.sin(t * 9)), Math.sin(t * 9) * 0.14); // 영차영차
        else if (t < 2.5) { const k = (t - 1.6) / 0.9; c.globalAlpha = 1 - k * k; weed(ox + j.face * 14 * k, oy - Math.sin(k * Math.PI * 0.8) * 26, 1, k * 5 * j.face); c.globalAlpha = 1; }
      } else if (j.kind === 'stone') {
        const hx = x + j.face * 11, hy = y - H;
        if (!j.at || t < 0.5) stone(ox, oy - 2);
        else if (t < 0.9) { const k = (t - 0.5) / 0.4; stone(ox + (hx - ox) * k, oy - 2 + (hy - oy + 2) * k); }
        else if (t < 1.7) stone(hx, hy + Math.sin(t * 20) * 0.5);
        else if (t < 2.7) { // 밭 밖으로 휙
          const k = (t - 1.7), F = FARM_FIELD, ex = (World.house.x + F.x + (j.face < 0 ? -1 : F.w + 1)) * T;
          c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : 1; stone(hx + (ex - hx) * k, hy + (y - hy) * k * k - Math.sin(k * Math.PI) * 30, k * 9 * j.face); c.globalAlpha = 1;
        }
      } else if (j.at) { // 젖은 땅
        c.fillStyle = `rgba(60,35,20,${0.3 * Math.min(1, t / 1.2)})`; c.beginPath(); c.ellipse((j.ox + 0.5) * T, (j.oy + 0.85) * T, 14, 5, 0, 0, Math.PI * 2); c.fill();
      }
    }
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y - 1, 10, 3.4, 0, 0, Math.PI * 2); c.fill();
    const bob = D.moving ? Math.abs(Math.sin(D.walkT * 9)) * 1.6 : f === 3 ? Math.sin(t * 9) * 0.8 : Math.sin(time * 2.4) * 0.5;
    if (sheet) {
      const fw = sheet.width / 6, ww = H * 1.12 * fw / sheet.height, hh = H * 1.12;
      c.save(); c.translate(x, y - bob); if (f && D.face > 0) c.scale(-1, 1); if (D.moving) c.rotate(Math.sin(D.walkT * 9) * 0.04);
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(sheet, f * fw, 0, fw, sheet.height, -ww / 2, -hh * 0.985, ww, hh); c.restore();
    }
    if (j && j.at && j.kind === 'water' && t > 0.3 && t < 2.8) {
      const sx = x + D.face * FarmDog.SPOUT[0], sy = y - FarmDog.SPOUT[1], ex = (j.ox + 0.5) * T, ey = (j.oy + 0.6) * T;
      for (let k = 0; k < 16; k++) {
        const q = (t * 1.9 + k / 16) % 1, sp = ((k * 7) % 5 - 2) * 2.2 * q;
        c.fillStyle = k % 3 ? 'rgba(79,195,247,.95)' : 'rgba(225,245,254,.95)'; c.beginPath(); c.arc(sx + (ex - sx) * q + sp, sy + (ey - sy) * q * q - Math.sin(q * Math.PI) * 3, 1.5, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
    const mk = Quests.marker('farmer'), near = D.talk && Town.near && Town.near.id === 'farm';
    if (mk || near) this.later(ctx => {
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const hop = Math.abs(Math.sin(time * 4)) * 3;
      if (mk) { ctx.font = `18px ${FONT_EMOJI}`; ctx.fillStyle = '#000'; ctx.fillText(mk, x + (near ? 26 : 0), y - H - 13 - hop); }
      if (near) {
        const label = document.body.classList.contains('touch') ? tr('✋ 누르기', '✋ Tap') : tr('✋ Space', '✋ Space');
        ctx.font = `900 11px ${FONT_UI}`;
        const tw = ctx.measureText(label).width + 12, yy = y - H - 18 - hop * 0.6;
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x - tw / 2, yy - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3e2723'; ctx.fillText(label, x, yy + 0.5);
      }
      ctx.restore();
    });
  },
  // ⚒️ 앞마당 일꾼: 나무 받침 위에서 쉬지 않고 일한다 (두더지 망치질 / 여우 마법 / 공룡 쇳물 젓기)
  drawCrew(c, w, time) {
    const x = w.x, y = w.y, I = TileArt.img, sheet = NpcArt.get(w.id);
    const shadow = (cx, cy, rw) => { c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx, cy, rw, rw * 0.24, 0, 0, Math.PI * 2); c.fill(); };
    const prop = (im, cx, by, ww) => { if (im) c.drawImage(im, cx - ww / 2, by - ww * im.height / im.width, ww, ww * im.height / im.width); };
    const stand = (cx, by, ww, hh) => { // 나무 받침
      c.fillStyle = '#7a4d2a'; c.beginPath(); c.roundRect(cx - ww / 2, by - hh, ww, hh, 2.5); c.fill();
      c.fillStyle = '#a8703f'; c.fillRect(cx - ww / 2 + 1.5, by - hh + 5.5, ww - 3, hh - 7);
      c.fillStyle = '#7a4d2a'; for (let k = 1; k < 4; k++) c.fillRect(cx - ww / 2 + ww * k / 4 - 0.5, by - hh + 5, 1, hh - 6);
      c.fillStyle = '#d19a62'; c.beginPath(); c.roundRect(cx - ww / 2 - 1.5, by - hh - 1, ww + 3, 6, 2.5); c.fill();
    };
    // 그림 f 번을 발밑 (cx, by) 에, 키 hh
    const body = (f, cx, by, hh, emoji) => {
      if (!sheet) { c.font = `26px ${FONT_EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#000'; c.fillText(emoji, cx, by); return; }
      const fw = sheet.width / 4, ww = hh * fw / sheet.height;
      c.drawImage(sheet, f * fw, 0, fw, sheet.height, cx - ww / 2, by - hh * 0.99, ww, hh);
    };
    const star = (sx, sy, r, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * 0.35 : r; c.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q); } c.closePath(); c.fill(); };
    const glow = (gx, gy, r, col, a) => { const g = c.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2); };
    c.save();
    shadow(x, y - 2, 34);
    if (w.id === 'mole') {
      // 1.15초에 한 번: 들었다가 → 쾅 → 당겼다가
      const n = Math.floor(time / 1.15), t = time / 1.15 - n, f = t < 0.42 ? (n % 3 === 2 ? 3 : 0) : t < 0.72 ? 2 : 1, hit = t >= 0.42 ? (t - 0.42) / 0.45 : 1;
      const ax = x + 14, top = y - 28;
      stand(x - 15, y - 7, 28, 13);
      prop(I.ws_anvil, ax, y, 31);
      glow(ax - 2, top, 13, '255,150,40', 0.35 + (hit < 1 ? 0.5 * (1 - hit) : 0));
      body(f, x - 15, y - 20 + (f === 0 || f === 3 ? Math.sin(time * 14) * 0.3 : 0), 47, '🐹');
      if (hit < 1) for (let k = 0; k < 8; k++) { // 불똥
        const a = -Math.PI * (0.08 + 0.84 * ((k * 5 + n * 3) % 8) / 7), d = 6 + hit * (13 + (k * 7) % 9);
        star(ax - 3 + Math.cos(a) * d, top - 1 + Math.sin(a) * d + hit * hit * 14, 2.6 * (1 - hit) + 0.4, k % 2 ? '#fff176' : '#ff9800');
      }
    } else if (w.id === 'fox') {
      const q = time * 1.7, f = q % 9 > 7.6 ? 3 : [0, 1, 2, 1][Math.floor(q) % 4], cy = y - 22, pulse = 0.5 + 0.5 * Math.sin(time * 3);
      stand(x, y - 9, 30, 15);
      body(f, x, y - 24, 50, '🦊');
      prop(I.ws_chest, x, y, 31);
      glow(x, cy, 24, '200,130,255', 0.12 + 0.2 * pulse);
      // 두 손에서 상자로 흘러드는 마법
      for (let k = 0; k < 14; k++) {
        const t = (time * 0.75 + k / 14) % 1, sd = k % 2 ? 1 : -1, sx = x + sd * (9 + Math.sin(t * Math.PI) * 9) * (1 - t * 0.85), sy = y - 42 + t * 22;
        c.globalAlpha = Math.min(1, t * 5) * (1 - t * 0.6);
        star(sx + Math.sin(time * 5 + k) * 1.5, sy, 3.2 - t * 1.2, ['#ffe57f', '#e1a6ff', '#8ee8ff'][k % 3]);
      }
      c.globalAlpha = 1;
      for (const sd of [-1, 1]) glow(x + sd * 8, y - 40 + (f === 0 ? -4 : f === 2 ? 2 : 0), 7, '235,195,255', 0.6);
    } else {
      const q = time * 2.2, f = q % 13 > 11 ? 3 : [0, 1, 2, 1][Math.floor(q) % 4], fx = x + 14, top = y - 30.5;
      stand(x - 16, y - 7, 28, 20);
      prop(I.ws_furnace, fx, y, 38);
      glow(fx, top, 22, '255,140,30', 0.3 + 0.12 * Math.sin(time * 6));
      body(f, x - 16, y - 27, 44, '🦖');
      // 쇳물 위 물결과 거품 (막대 끝이 잠겨 보이게)
      const tip = x - 16 + [21, 22, 32, 21][f];
      c.fillStyle = 'rgba(255,183,60,.95)'; c.beginPath(); c.ellipse(tip, top + 1.5, 5, 1.8, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,245,170,.9)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(tip, top + 1.2, 6 + Math.sin(q * Math.PI) * 1.2, 2.2, 0, 0, Math.PI * 2); c.stroke();
      for (let k = 0; k < 5; k++) {
        const t = (time * 0.6 + k / 5) % 1;
        c.fillStyle = `rgba(255,${200 - 90 * t | 0},70,${0.85 * (1 - t)})`; c.beginPath(); c.arc(fx + ((k * 7) % 5 - 2) * 4.5 + Math.sin(t * 6 + k) * 2, top - t * 17, 2.2 - t * 1.4, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
    this.later(ctx => {
      ctx.save();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `900 12px ${FONT_UI}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(62,39,35,.85)'; ctx.fillStyle = '#fff';
      const label = `${w.def.icon} ${tr(w.def.act, w.def.actEn)}`;
      ctx.strokeText(label, x, y - 84); ctx.fillText(label, x, y - 84);
      if (Town.near === w) {
        const say = document.body.classList.contains('touch') ? tr('✋ 누르기', '✋ Tap') : tr('✋ Space', '✋ Space');
        ctx.font = `900 11px ${FONT_UI}`;
        const tw = ctx.measureText(say).width + 12, yy = y - 101 - Math.abs(Math.sin(time * 4)) * 2;
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x - tw / 2, yy - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3e2723'; ctx.fillText(say, x, yy + 0.5);
      }
      ctx.restore();
    });
  },

  // 🚪 맵 사이 문: 나무 기둥 둘 + 위 가로대 + 가는 곳 표지판 (반짝이)
  drawPortal(c, p, time) {
    const ns = p.side === 'N' || p.side === 'S', cx = (p.x + 0.5) * T, cy = (p.y + 0.5) * T;
    c.save();
    // 반짝이는 바닥
    const gl = c.createRadialGradient(cx, cy, 2, cx, cy, T * 1.6);
    gl.addColorStop(0, `rgba(255,241,170,${0.55 + Math.sin(time * 3) * 0.15})`); gl.addColorStop(1, 'rgba(255,241,170,0)');
    c.fillStyle = gl; c.beginPath(); c.ellipse(cx, cy, ns ? T * 1.7 : T * 0.9, ns ? T * 0.9 : T * 1.7, 0, 0, Math.PI * 2); c.fill();
    const post = (x, y) => {
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y + 2, 5, 2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6d4321'; c.fillRect(x - 3.5, y - 34, 7, 36);
      c.fillStyle = '#a1683a'; c.fillRect(x - 2.5, y - 34, 3, 36);
    };
    if (ns) {
      const y = p.side === 'N' ? (p.y + 1) * T : p.y * T + T * 0.9, x0 = (p.x - 1) * T + 2, x1 = (p.x + 2) * T - 2;
      post(x0, y); post(x1, y);
      c.fillStyle = '#8d5a2b'; c.fillRect(x0 - 5, y - 40, x1 - x0 + 10, 8);
      c.fillStyle = '#c69c6d'; c.fillRect(x0 - 5, y - 40, x1 - x0 + 10, 2.5);
    } else {
      const x = (p.x + 0.5) * T;
      post(x, (p.y - 1) * T + 6); post(x, (p.y + 2) * T - 2);
    }
    c.restore();
    const [e, ko, en] = MAP_INFO[p.toMap] || ['🗺️', '', ''];
    const sx = ns ? cx : cx + (p.side === 'E' ? -T * 1.3 : T * 1.3), sy = ns ? (p.side === 'N' ? (p.y + 1) * T - 48 : p.y * T - 24) : cy - T * 1.9;
    this.later(ctx => this.mapSign(ctx, sx, sy, e, tr(ko, en), '#5d4037'));
  },
  // 🥕 심는 모습: 앞칸에 판 구멍 + 손에서 쏙 들어가는 먹이 + 덮는 흙
  drawPlanting(c, p) {
    const x = (p.x + 0.5) * T, y = (p.y + 0.8) * T, k = clamp(p.t / 0.2, 0, 1), f = clamp((p.t - 0.2) / 0.3, 0, 1), m = clamp((p.t - 0.5) / 0.3, 0, 1);
    c.save();
    c.fillStyle = '#8d6242'; c.beginPath(); c.ellipse(x, y, 11 * k, 5 * k, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4a2d1a'; c.beginPath(); c.ellipse(x, y, 8 * k * (1 - m), 3.6 * k * (1 - m), 0, 0, Math.PI * 2); c.fill();
    const im = TileArt.img[p.food === 'carrot' ? 'crop_carrot' : 'crop_apple'];
    if (f < 1 && im) {
      const sx = Player.x + (x - Player.x) * f, sy = Player.y - 14 + (y - Player.y + 10) * f - Math.sin(f * Math.PI) * 14, s = 18 * (1 - f * 0.35), w = s * im.width / im.height;
      c.drawImage(im, sx - w / 2, sy - s / 2, w, s);
    }
    if (m > 0) { c.fillStyle = '#a0744d'; c.beginPath(); c.ellipse(x, y - 2 * m, 10 * m, 5 * m, 0, Math.PI, 0); c.fill(); }
    c.restore();
  },
  // 🎬 영화관 건물: 간판 전구가 차례로 반짝, 문에서 나오는 빛
  drawCinema(c, s, time) {
    const im = TileArt.img.cinema, w = s.w * T, x = s.x * T + w / 2, y = (s.y + s.h) * T, h = im ? w * im.height / im.width : 130;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y - 2, w * 0.47, 8, 0, 0, Math.PI * 2); c.fill();
    if (im) c.drawImage(im, x - w / 2, y - h, w, h);
    else { TileArt.start(); c.fillStyle = '#c62828'; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 10); c.fill(); }
    const gl = c.createRadialGradient(x, y - 2, 3, x, y - 2, w / 4);
    gl.addColorStop(0, `rgba(255,236,150,${0.5 + 0.15 * Math.sin(time * 3)})`); gl.addColorStop(1, 'rgba(255,236,150,0)');
    c.fillStyle = gl; c.beginPath(); c.ellipse(x, y - 1, w / 4, w / 12, 0, 0, Math.PI * 2); c.fill();
    if (im) { // 빈 간판에 글자
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#b71c1c'; c.font = `900 ${Math.round(w * 0.094)}px ${FONT_UI}`;
      c.fillText(tr('영화관', 'CINEMA'), x + w * CINE_SIGN[0], y - h * (1 - CINE_SIGN[1]));
    }
    c.restore();
  },
  // 🌊 수로: 바다로 흐르는 물결 + 바다로 돌아가는 물고기 (다리 밑은 안 보인다)
  drawCanal(c, time) {
    const C = World.canal, n = C.length, A = this.tankArt();
    if (!Aquarium.on) Aquarium.track();
    // d 칸만큼 온 자리 (칸 가운데를 부드럽게 잇는다)
    const at = d => { const q = f => { f = clamp(f, 0, n - 1); const i = Math.min(n - 2, Math.floor(f)), k = f - i, a = C[i], b = C[i + 1]; return [(a.x + (b.x - a.x) * k + 0.5) * T, (a.y + (b.y - a.y) * k + 0.55) * T]; }; let x = 0, y = 0; for (const o of [-0.6, -0.3, 0, 0.3, 0.6]) { const p = q(d + o); x += p[0] / 5; y += p[1] / 5; } return [x, y]; };
    const wet = (x, y) => [TILE.WATER, TILE.SEA].includes(World.tile(Math.floor(x / T), Math.floor(y / T)));
    c.save(); c.lineCap = 'round';
    for (let k = 0; k < 16; k++) { // 흐르는 물결
      const f = (time * 0.055 + k / 16) % 1, d = f * (n - 5), [x, y] = at(d), [x2, y2] = at(d + 0.28), o = Math.sin(k * 5.3) * 6;
      if (!wet(x, y + o) || !wet(x2, y2 + o)) continue;
      c.strokeStyle = `rgba(255,255,255,${0.5 * Math.min(1, f * 12, (1 - f) * 6)})`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + o); c.lineTo(x2, y2 + o); c.stroke();
    }
    const now = performance.now();
    Aquarium.river = Aquarium.river.filter(o => (now - o.t0) / 1000 * FREE.speed < n + 1);
    for (const o of Aquarium.river) {
      const d = (now - o.t0) / 1000 * FREE.speed;
      if (d < 0) continue;
      const [x, y] = at(d), [x2, y2] = at(d + 0.2), hop = Math.max(...[3.2, 13.5].map(h => { const f = (d - h) / 1.7; return f > 0 && f < 1 ? Math.sin(f * Math.PI) : 0; })), sz = 18 + AQ_SIZE[o.s] * 56, end = clamp((n - 0.5 - d) / 2.5, 0, 1);
      if (!wet(x, y)) continue; // 다리 밑
      const yy = y - hop * 17 + Math.sin(time * 4) * 0.8;
      c.globalAlpha = 0.5 * end; c.strokeStyle = '#fff'; c.lineWidth = 1.3; // 지나간 물살
      for (const u of [-1, 1]) { c.beginPath(); c.moveTo(x + sz * 0.3, y + 3); c.quadraticCurveTo(x - sz * 0.5, y + 3 + u * 3, x - sz * 0.95, y + 3 + u * (6 + Math.sin(time * 9) * 1.2)); c.stroke(); }
      if (hop) { c.globalAlpha = 0.25; c.fillStyle = '#0d3b66'; c.beginPath(); c.ellipse(x, y + 4, sz * 0.35, 2.6, 0, 0, 7); c.fill(); }
      c.globalAlpha = (hop ? 1 : 0.9) * end;
      c.save(); c.translate(x, yy); c.rotate(Math.atan2(y2 - y, x2 - x) * 0.7 + (hop ? (d % 1.7 < 0.85 ? -0.2 : 0.2) : 0)); c.scale(-1, 1 + Math.sin(time * 13) * 0.03); // 그림은 왼쪽을 본다
      if (A.fish) c.drawImage(A.fish, (o.s % 4) * 128, (o.s >> 2) * 128, 128, 128, -sz / 2, -sz / 2, sz, sz); else { c.font = `${sz * 0.8}px ${FONT_EMOJI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText('🐟', 0, 0); }
      c.restore();
      if (!hop && end === 1) { c.globalAlpha = 0.28; c.fillStyle = '#4fc3f7'; c.beginPath(); c.ellipse(x, yy + sz * 0.2, sz * 0.46, sz * 0.16, 0, 0, 7); c.fill(); } // 배는 물에 잠겼다
      if ((o.hop || 0) !== (hop > 0 ? 1 : 0)) { o.hop = hop > 0 ? 1 : 0; Particles.add(x, y, 9, { speed: [20, 55], life: [0.3, 0.6], colors: ['#e1f5fe', '#81d4fa', '#ffffff'], size: 2, gravity: 210, up: 55 }); }
      if (d > n - 3 && !o.bye) { o.bye = true; Floaters.add(x, y - 16, '👋', 18); }
    }
    c.restore();
  },
  // 어항에 쓰는 작은 그림: 수족관 안과 같은 그림을 미리 줄여 둔다 (작게 그려도 깨지지 않고 가볍다)
  tankArt() {
    const I = Aquarium.img, A = this.tankPics || (this.tankPics = {}), now = performance.now();
    if (!Aquarium.loading && now > (this.tankTry || 0)) { this.tankTry = now + 15000; Aquarium.load(); }
    const make = (w, h, fn) => { const v = document.createElement('canvas'); v.width = w; v.height = h; const q = v.getContext('2d'); q.imageSmoothingQuality = 'high'; fn(q); return v; };
    if (!A.shell && I.shell) A.shell = make(512, 256, q => q.drawImage(I.shell, 0, 0, 512, 256));
    if (!A.fish && I.fish && I.fish2) A.fish = make(512, 384, q => { q.drawImage(I.fish, 0, 0, 512, 256); q.drawImage(I.fish2, 0, 0, 2048, 512, 0, 256, 512, 128); });
    // 배경: 양옆 산호는 그대로, 가운데 물만 늘린다
    if (!A.bg && I.bg) A.bg = make(690, 264, q => { const g = I.bg, W = g.width, H = g.height, e = Math.round(W * 0.36), d = Math.round(264 * e / H); q.drawImage(g, 0, 0, e, H, 0, 0, d, 264); q.drawImage(g, W - e, 0, e, H, 690 - d, 0, d, 264); q.drawImage(g, e, 0, W - e * 2, H, d, 0, 690 - d * 2, 264); });
    return A;
  },
  // 🐠 섬마을 큰 어항: 둥근 유리 수조. 넣은 만큼 수족관 안과 같은 물고기 · 조개가 같은 자리에 보인다
  drawTank(c, k, time) {
    const x = k.x * T + 2, w = k.w * T - 4, by = (k.y + k.h) * T - 4, cx = x + w / 2, rx = w / 2 - 8, ry = 13, base = 25, gh = 88, bot = by - base - 5, top = bot - gh, O = '#4a2c1a', t = Aquarium.now(), A = this.tankArt(), TAU = Math.PI * 2;
    if (!Aquarium.on) Aquarium.track();
    // 둥근 통 옆면 (위 · 아래가 타원)
    const drum = (y0, y1, a, b) => { c.beginPath(); c.moveTo(cx - a, y0); c.lineTo(cx - a, y1); c.ellipse(cx, y1, a, b, 0, Math.PI, 0, true); c.lineTo(cx + a, y0); c.ellipse(cx, y0, a, b, 0, 0, Math.PI, false); c.closePath(); };
    let g;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(cx + 4, by - 2, w * 0.53, 17, 0, 0, TAU); c.fill();
    // 받침: 둥근 돌
    const br = w / 2 + 1, b1 = by - 10, b0 = b1 - base + 8;
    g = c.createLinearGradient(cx - br, 0, cx + br, 0); g.addColorStop(0, '#a88f72'); g.addColorStop(0.3, '#f1e2c6'); g.addColorStop(0.62, '#dcc7a3'); g.addColorStop(1, '#8f775c');
    c.fillStyle = g; c.strokeStyle = O; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - br, b0); c.lineTo(cx - br, b1); c.ellipse(cx, b1, br, 13, 0, Math.PI, 0, true); c.lineTo(cx + br, b0); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(100,70,45,.4)'; c.lineWidth = 1.2; c.beginPath(); for (let n = 1; n < 10; n++) { const a = Math.PI * n / 10, xx = cx - Math.cos(a) * br, dy = Math.sin(a) * 13; c.moveTo(xx, b0 + dy + 1); c.lineTo(xx, b1 + dy - 1); } c.stroke();
    g = c.createLinearGradient(cx - br, 0, cx + br, 0); g.addColorStop(0, '#cdb896'); g.addColorStop(0.35, '#fff6e2'); g.addColorStop(1, '#b89f7d');
    c.fillStyle = g; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, b0, br, 15, 0, 0, TAU); c.fill(); c.stroke();
    // 물속
    c.save(); drum(top, bot, rx, ry); c.clip();
    g = c.createLinearGradient(0, top, 0, bot + ry); g.addColorStop(0, '#2fb4ea'); g.addColorStop(0.7, '#0b5fb0'); g.addColorStop(1, '#cfe4ee');
    c.fillStyle = g; c.fillRect(cx - rx, top, rx * 2, gh + ry);
    if (A.bg) c.drawImage(A.bg, cx - rx - 2, top + 2, rx * 2 + 4, gh + ry - 2);
    c.fillStyle = 'rgba(190,240,255,.1)'; for (let n = 0; n < 4; n++) { const a = cx + rx * (-0.7 + n * 0.42) + Math.sin(time * 0.5 + n * 2) * 7; c.beginPath(); c.moveTo(a, top); c.lineTo(a + 13, top); c.lineTo(a - 6, bot); c.lineTo(a - 32, bot); c.fill(); }
    // 🐚 · 🐟 (뒤에서 앞으로)
    const L = Aquarium.things(t).filter(o => o.k !== 'reef' && o.k !== 'reef2'), y0 = top + ry - 1, hh = bot + ry - y0;
    for (const o of L) {
      if (o.k === 'moray') { Aquarium.eelLine(c, o, x => cx + (x / Aquarium.asp - 0.5) * (rx * 2 - 22), y => y0 + y * hh, MORAY.fat * hh * 0.6); continue; }
      const fish = o.k === 'fish', pic = A[o.k], sz = o.size * hh * (fish ? 1.12 : 1.35), cs = Math.cos(o.yaw || 0), xx = cx + (o.x - 0.5) * (rx * 2 - 22);
      const yy = fish ? y0 + o.y * hh : y0 + o.y * hh - sz / 2 - 13 * (1 - Math.sqrt(Math.max(0, 1 - ((xx - cx) / rx) ** 2)));
      c.save(); c.translate(xx, yy);
      if (o.flat) { c.globalAlpha = 1 - 0.72 * o.bury; c.scale(1, 0.42); c.rotate(o.yaw); }
      else if (fish) { c.rotate(Math.sin(time * 5 + o.i) * 0.05); c.scale((cs < 0 ? -1 : 1) * Math.max(0.3, Math.abs(cs)), 1); c.globalAlpha = 1 - Aquarium.fog(o.z); }
      if (pic) c.drawImage(pic, (o.s % 4) * 128, (o.s >> 2) * 128, 128, 128, -sz / 2, -sz / 2, sz, sz);
      else { const p = itemPic(fish ? 'FISH' : 'SHELL'); if (p.ok) c.drawImage(p.canvas, -sz / 2, -sz / 2, sz, sz); }
      c.restore();
    }
    for (let n = 0; n < 9; n++) { const f = (time * (0.16 + n * 0.013) + n * 0.37) % 1; c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(cx + (n % 2 ? -1 : 1) * (rx - 26) + Math.sin(time * 2 + n) * 3, bot - 4 - f * (gh - 14), 0.8 + (n % 3) * 0.5, 0, TAU); c.fill(); }
    // 둥근 유리: 양옆은 어둡고 왼쪽에 반짝
    g = c.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, 'rgba(3,35,75,.6)'); g.addColorStop(0.1, 'rgba(3,35,75,.12)'); g.addColorStop(0.2, 'rgba(3,35,75,0)'); g.addColorStop(0.82, 'rgba(3,35,75,0)'); g.addColorStop(0.92, 'rgba(3,35,75,.15)'); g.addColorStop(1, 'rgba(3,35,75,.65)');
    c.fillStyle = g; c.fillRect(cx - rx, top, rx * 2, gh + ry);
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.roundRect(cx - rx + 11, top + 17, 5, gh - 26, 2.5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.roundRect(cx - rx + 20, top + 21, 2.4, gh - 46, 1.2); c.fill();
    c.strokeStyle = O; c.lineWidth = 2; drum(top, bot, rx, ry); c.stroke();
    // 아래 테두리 (금빛)
    for (const [lw, col] of [[6, O], [3, '#e0b45c']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(cx, bot, rx, ry, 0, 0, Math.PI); c.stroke(); }
    // 물 위: 찰랑이는 수면
    g = c.createLinearGradient(0, top - ry, 0, top + ry); g.addColorStop(0, '#2b9fd6'); g.addColorStop(1, '#9be9ff');
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, top, rx, ry, 0, 0, TAU); c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.3;
    for (let n = 0; n < 3; n++) { const f = (time * 0.22 + n / 3) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(cx + (n - 1) * rx * 0.45, top + (n % 2) * 3 - 1, 6 + f * 42, 1.5 + f * 7, 0, 0, TAU); c.stroke(); }
    c.restore();
    for (const [lw, col] of [[8, O], [5, '#d9a441'], [1.6, '#ffe9a8']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(cx, top - (lw < 2 ? 1 : 0), rx + 1, ry + 1, 0, 0, TAU); c.stroke(); }
    c.restore();
    // 🌊 받침 오른쪽 수로 입구: 돌 구멍에서 물이 나온다
    { const ox = x + w + 1, oy = by - 24;
      c.save(); c.fillStyle = '#b49b7a'; c.strokeStyle = O; c.lineWidth = 2; c.beginPath(); c.roundRect(ox - 7, oy - 10, 17, 24, 6); c.fill(); c.stroke();
      c.fillStyle = '#1b86c8'; c.beginPath(); c.ellipse(ox + 5, oy + 3, 5, 8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; for (let n = 0; n < 3; n++) { const f = (time * 1.2 + n / 3) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(ox + 8 + f * 13, oy + 7, 2 + f * 5, -1.1, 1.1); c.stroke(); }
      c.restore(); }
    // 받침의 작은 나무 팻말: 몇 마리인지 (한 번만)
    this.later(ctx => {
      const say = `🐟${Aquarium.count('fish')} 🐚${Aquarium.count('shell')}`, py = by - 12;
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 10px ${FONT_UI}`;
      const tw = ctx.measureText(say).width + 11, px = x + w - 16 - tw / 2;
      ctx.fillStyle = '#8a5a33'; ctx.strokeStyle = O; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(px - tw / 2, py - 8, tw, 16, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(px - tw / 2 + 3, py - 6.4, tw - 6, 1.8);
      ctx.fillStyle = '#fff8e1'; ctx.fillText(say, px, py + 0.5); ctx.restore();
    });
    this.later(ctx => {
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (Town.near === k) {
        const label = document.body.classList.contains('touch') ? tr('✋ 누르기', '✋ Tap') : tr('✋ Space', '✋ Space');
        ctx.font = `900 11px ${FONT_UI}`;
        const tw = ctx.measureText(label).width + 12, yy = Math.max(top + 24, this.camY + 74) - Math.abs(Math.sin(time * 4)) * 2;
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(cx - tw / 2, yy - 9, tw, 18, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3e2723'; ctx.fillText(label, cx, yy + 0.5);
      }
      ctx.restore();
    });
  },
  // 🎬 영화관 앞 "상영중" 간판: 지금 상영하는 영상의 대표 그림 + 제목 (Cinema.now 와 같이 저절로 바뀐다)
  drawNowShowing(c, b, time) {
    const w = b.w * T, x = b.x * T, y = (b.y + 1) * T - 3, pad = 7, tw = w - pad * 2, th = tw * 9 / 16, hh = 26, fh = 21, h = hh + th + fh + 6, top = y - 13 - h, v = Cinema.now();
    c.save();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + w / 2, y, w * 0.48, 6, 0, 0, Math.PI * 2); c.fill();
    for (const px of [x + 20, x + w - 28]) { c.fillStyle = '#5d4037'; c.fillRect(px, y - 20, 8, 20); c.fillStyle = '#8d6e63'; c.fillRect(px, y - 20, 3, 20); }
    c.fillStyle = '#7f1019'; c.strokeStyle = '#d9a441'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(x, top, w, h, 9); c.fill(); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 17px ${FONT_UI}`; c.fillStyle = '#ffe082'; c.fillText(tr('🎬 상영중', '🎬 NOW SHOWING'), x + w / 2, top + hh / 2 + 2);
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { // 반짝이는 전구
      c.fillStyle = (Math.floor(time * 3) + i) % 2 ? '#fff59d' : '#b8860b';
      c.beginPath(); c.arc(x + w / 2 + d * (tw / 2 - 4 - i * 8), top + hh / 2 + 1, 2.2, 0, Math.PI * 2); c.fill();
    }
    const im = v && Cinema.thumb(v.id);
    c.fillStyle = '#2b1218'; c.fillRect(x + pad, top + hh, tw, th);
    if (im) c.drawImage(im, x + pad, top + hh, tw, th);
    else { c.font = `34px ${FONT_EMOJI}`; c.fillStyle = '#fff'; c.fillText('🍿', x + w / 2, top + hh + th / 2); }
    c.font = `900 13px ${FONT_UI}`; c.fillStyle = '#fff';
    c.fillText(v ? v.ko : tr('준비 중', 'Coming soon'), x + w / 2, top + hh + th + fh / 2 + 2, tw);
    c.restore();
  },
  // ⛵ 배: 문 칸 옆 바다에 떠 있다 (반짝이는 칸을 밟으면 탄다)
  drawBoat(c, p, time) {
    const px = (p.x + 0.5) * T, py = (p.y + 0.5) * T, x = (p.boat.x + 0.5) * T, y = (p.boat.y + 0.5) * T + Math.sin(time * 1.8) * 2;
    c.save();
    const gl = c.createRadialGradient(px, py, 2, px, py, T * 0.8);
    gl.addColorStop(0, `rgba(255,241,170,${0.6 + Math.sin(time * 3) * 0.2})`); gl.addColorStop(1, 'rgba(255,241,170,0)');
    c.fillStyle = gl; c.beginPath(); c.arc(px, py, T * 0.8, 0, Math.PI * 2); c.fill();
    c.translate(x, y); c.rotate(Math.sin(time * 1.3) * 0.05);
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(0, 13, 21, 4, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#4e342e'; c.lineWidth = 1.2; c.lineJoin = 'round';
    c.fillStyle = '#a1683a'; c.beginPath(); c.moveTo(-20, 1); c.lineTo(20, 1); c.quadraticCurveTo(16, 14, 9, 14); c.lineTo(-9, 14); c.quadraticCurveTo(-16, 14, -20, 1); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#e53935'; c.fillRect(-18, 3, 36, 3);
    c.fillStyle = '#6d4321'; c.fillRect(-1.5, -32, 3, 33);
    c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(3, -30); c.quadraticCurveTo(20, -14, 17, -3); c.lineTo(3, -3); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffe082'; c.beginPath(); c.moveTo(-3, -25); c.lineTo(-14, -3); c.lineTo(-3, -3); c.closePath(); c.fill(); c.stroke();
    c.restore();
    const [, ko, en] = MAP_INFO[p.toMap];
    this.later(ctx => this.mapSign(ctx, x, y - 42, '⛵', tr(ko, en), '#0277bd'));
  },
  // ✨ 다음 문까지 바닥에 반짝이는 길 (문 쪽으로 빛이 흘러간다)
  drawGuide(c, time) {
    c.save();
    Game.guide.path.forEach((p, i) => {
      const k = 0.5 + 0.5 * Math.sin(time * 5 - i * 0.8), x = (p.x + 0.5) * T, y = (p.y + 0.5) * T;
      c.globalAlpha = (0.45 + k * 0.5) * (1 - i / 18);
      c.fillStyle = '#fff59d'; c.strokeStyle = '#ffa000'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(x, y, 4 + k * 2.5, 0, Math.PI * 2); c.fill(); c.stroke();
    });
    c.restore();
  },
  // 🎣 낚싯대 + 줄 + 큰 찌. 물 밑에 물고기 그림자가 다가오고, 입질이면 톡톡, 물면 찌가 쑥 들어가 마구 흔들린다 (❗)
  drawFishing(c, time) {
    const g = Game.caught, f = Game.fish || g, O = '#4e342e', side = f.side, fly = g ? 1 : Math.min(1, f.age / FISHING.fly), hx = Player.x + side * 6, hy = Player.y - 7;
    const bite = !g && f.bite, nib = g ? 0 : Math.max(0, 1 - (f.age - f.nibT) / 0.42), pull = g ? Math.max(0, 1 - g.age / FISHING.pull) : 0, shake = Math.sin(time * 41) + Math.sin(time * 27);
    // 낚싯대 끝: 던질 때는 뒤에서 앞으로, 물면 휘청
    const sw = 1 - (1 - fly) ** 2, bend = bite ? 9 + shake * 1.8 : nib * 3, tx = Player.x + side * (g ? 24 - 26 * Math.min(1, g.age * 4) : -16 + 42 * sw), ty = Player.y - 38 + bend - pull * 4;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const rod = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(hx - side * 5, hy + 5); c.quadraticCurveTo(hx + (tx - hx) * 0.45, hy + (ty - hy) * 0.8 - bend * 0.6, tx, ty); c.stroke(); };
    rod(3.6, O); rod(2, '#c98a4b');
    c.strokeStyle = O; c.lineWidth = 4.6; c.beginPath(); c.moveTo(hx - side * 5, hy + 5); c.lineTo(hx - side * 1, hy + 0.5); c.stroke();
    c.fillStyle = '#eceff1'; c.lineWidth = 1; c.beginPath(); c.arc(hx + side * 1.5, hy + 1.5, 2.8, 0, 7); c.fill(); c.stroke();
    const line = (x, y, sag) => { for (const [w, col] of [[1.9, 'rgba(38,50,56,.35)'], [0.95, '#fff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo((tx + x) / 2, (ty + y) / 2 + sag, x, y); c.stroke(); } };
    if (g) { // 낚은 것이 빙글 날아온다
      const k = Math.min(1, g.age / FISHING.pull), x = g.x + (Player.x - g.x) * k, y = g.y + (Player.y - 16 - g.y) * k - Math.sin(k * Math.PI) * (Player.dir === 'up' ? 22 : 40), z = 30 - 6 * k;
      line(x, y - 9, 2);
      c.globalAlpha = 0.7 * (1 - k); c.strokeStyle = '#fff'; c.lineWidth = 1.6;
      for (const u of [0, 0.35]) { const q = Math.min(1, k * 1.5 + u); c.beginPath(); c.ellipse(g.x, g.y, 6 + q * 20, 3 + q * 9, 0, 0, 7); c.stroke(); }
      c.globalAlpha = 1;
      c.translate(x, y); c.rotate(Math.sin(g.age * 26) * 0.38 * (1 - k * 0.5)); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(itemIcon(ITEMS[g.type]).canvas, -z / 2, -z / 2, z, z);
      c.restore();
      if (Math.random() < 0.4) Particles.add(x, y + 6, 1, { speed: [4, 14], life: [0.25, 0.5], colors: ['#b3e5fc', '#ffffff'], size: 1.6, gravity: 220 });
      return;
    }
    if (fly < 1) { // 찌가 날아간다
      const x = hx + (f.x - hx) * fly, y = hy - 26 + (f.y - hy + 26) * fly - Math.sin(fly * Math.PI) * 30;
      line(x, y - 14, 3); this.floatBob(c, x, y, fly * 7, 99);
      c.restore(); return;
    }
    // 물 밑 그림자: 빙 돌며 다가온다
    const left = bite ? 0 : clamp(f.t / f.wait, 0, 1), near = bite ? 0 : 5 + left * 26, a = left * 9 + 2.4 * side, sx = f.x + Math.cos(a) * near + (bite ? shake * 2 : 0), sy = f.y + 7 + Math.sin(a) * near * 0.45, wag = Math.sin(time * (bite ? 30 : 9)) * 2;
    c.save(); c.globalAlpha = bite ? 0.5 : 0.18 + 0.3 * (1 - left); c.fillStyle = '#0b3a5e'; c.translate(sx, sy); c.scale(Math.cos(a) > 0 ? 1 : -1, 1);
    c.beginPath(); c.ellipse(0, 0, 9, 4, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(7, 0); c.lineTo(14, -4 + wag); c.lineTo(14, 4 + wag); c.closePath(); c.fill(); c.restore();
    // 물결 고리
    const fast = bite ? 2.6 : nib ? 1.8 : 0.55;
    for (let k = 0; k < (bite ? 3 : 2); k++) { const q = (time * fast + k / (bite ? 3 : 2)) % 1; c.strokeStyle = `rgba(255,255,255,${(bite ? 0.95 : 0.6) * (1 - q)})`; c.lineWidth = bite ? 2 : 1.3; c.beginPath(); c.ellipse(f.x, f.y + 1, 6 + q * (bite ? 22 : 13), 2.6 + q * (bite ? 9 : 5.5), 0, 0, 7); c.stroke(); }
    // 찌: 둥실둥실 / 톡톡 / 쑥 (깊이는 오르락내리락, 끝은 늘 보인다)
    const e = f.age - f.biteAt, nod = nib ? Math.abs(Math.sin((1 - nib) * Math.PI * 2)) : 0, down = bite ? Math.min(1, e * 8) * (9 + Math.sin(time * 15) * 5) : nod * 6 + Math.sin(time * 2.6) * 1.1, x = f.x + (bite ? shake * 2.1 : 0), tilt = bite ? shake * 0.24 : nod * 0.25 * side + Math.sin(time * 1.9) * 0.09;
    line(x + Math.sin(tilt) * 10, f.y - 10 + down, bite ? 0 : 11);
    this.floatBob(c, x, f.y + down, tilt, f.y + 1);
    c.restore();
    if (bite) this.later(ctx => { const k = 1 + 0.18 * Math.abs(Math.sin(time * 9)) + Math.max(0, 0.6 - e * 3); ctx.save(); ctx.translate(f.x, f.y - 34); ctx.scale(k, k); ctx.fillStyle = '#e53935'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.font = `900 26px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0); ctx.restore(); });
  },
  // 찌 하나 (x, y: 물에 뜨는 자리). water 아래는 물속이라 흐리게
  floatBob(c, x, y, rot, water) {
    const O = '#3e2723', art = () => {
      c.translate(x, y); c.rotate(rot); c.lineWidth = 1.4; c.strokeStyle = O;
      c.fillStyle = '#ffd54f'; c.beginPath(); c.roundRect(-1.5, -18, 3, 11, 1.5); c.fill(); c.stroke();
      c.fillStyle = '#ff5722'; c.beginPath(); c.arc(0, -18, 2.6, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, -2, 6.2, 7.4, 0, 0, 7); c.fill();
      c.fillStyle = '#e53935'; c.beginPath(); c.ellipse(0, -2, 6.2, 7.4, 0, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = O; c.fillRect(-6, -2.7, 12, 1.4);
      c.beginPath(); c.ellipse(0, -2, 6.2, 7.4, 0, 0, 7); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-2.4, -5.4, 1.4, 2.1, 0.4, 0, 7); c.fill();
    };
    if (water === 99) { c.save(); art(); c.restore(); return; }
    c.save(); c.beginPath(); c.rect(x - 40, water, 80, 50); c.clip(); c.globalAlpha = 0.3; art(); c.restore();
    c.save(); c.beginPath(); c.rect(x - 40, water - 60, 80, 60); c.clip(); art(); c.restore();
  },
  // 표지판 (나무 판 + 글자)
  mapSign(ctx, x, y, emoji, text, ink) {
    ctx.save();
    ctx.font = `900 11px ${FONT_UI}`;
    const label = `${emoji} ${text}`, w = ctx.measureText(label).width + 14;
    ctx.fillStyle = '#ffe0b2'; ctx.strokeStyle = ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3e2723'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  },

  // 🏹 망루: 돌 받침 위 나무 다리 + 발판 + 빨간 지붕, 활이 가장 가까운 몹을 겨눈다
  drawTower(c, tw, time) {
    const x = tw.x * T + T / 2, by = tw.y * T + 18, top = by - T * 1.55, a = Towers.aim.get(tw.i) ?? -Math.PI / 2;
    c.save();
    TileArt.start();
    const art = TileArt.img.tower;
    if (art) { // 🎨 그림 망루
      const h = 76, w = h * art.width / art.height;
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(art, x - w / 2, by + 5 - h, w, h);
      c.restore();
      return;
    }
    c.lineCap = 'round';
    c.strokeStyle = '#6d4321'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(x - 10, by); c.lineTo(x - 8, top + 6); c.moveTo(x + 10, by); c.lineTo(x + 8, top + 6); c.stroke();
    c.strokeStyle = '#a1683a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 10, by); c.lineTo(x - 8, top + 6); c.moveTo(x + 10, by); c.lineTo(x + 8, top + 6); c.stroke();
    c.strokeStyle = '#8d5a2b'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 9, by - 4); c.lineTo(x + 8.5, top + 14); c.moveTo(x + 9, by - 4); c.lineTo(x - 8.5, top + 14); c.stroke();
    c.fillStyle = '#8d5a2b'; c.fillRect(x - 15, top + 2, 30, 7);
    c.fillStyle = '#c69c6d'; c.fillRect(x - 15, top + 2, 30, 2.5);
    for (let k = 0; k < 5; k++) { c.fillStyle = '#a1683a'; c.fillRect(x - 14 + k * 7, top - 6, 2.5, 9); }
    c.fillStyle = '#c62828';
    c.beginPath(); c.moveTo(x - 17, top - 5); c.lineTo(x, top - 19); c.lineTo(x + 17, top - 5); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(x - 17, top - 5); c.lineTo(x, top - 19); c.lineTo(x, top - 5); c.closePath(); c.fill();
    c.strokeStyle = '#5d4037'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, top - 19); c.lineTo(x, top - 27); c.stroke();
    c.fillStyle = '#ffd54f'; c.beginPath(); c.moveTo(x, top - 27); c.lineTo(x + 8 + Math.sin(time * 5 + tw.i) * 1.5, top - 24.5); c.lineTo(x, top - 22); c.fill();
    // 활 (겨누는 쪽으로)
    c.translate(x, top - 1);
    c.rotate(a);
    c.strokeStyle = '#6d4c41'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 6, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#eeeeee'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(Math.cos(-1.2) * 6, Math.sin(-1.2) * 6); c.lineTo(Math.cos(1.2) * 6, Math.sin(1.2) * 6); c.stroke();
    c.restore();
  },

  // 🐾 우리 앞 울타리 (안에서 노는 동물 앞에 그린다). 가운데는 들어가는 문
  drawPenFront(c, b) {
    const r = penRect(b), pw = r.w, x0 = r.x * T, w = pw * T, by = (r.y + r.h) * T, np = Math.round(pw * 8 / 3);
    c.save();
    const rect = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
    for (let k = 0; k <= np; k++) { if (k === Math.round(np / 2)) continue; rect(x0 + 1 + k * ((w - 4) / np), by - 20, 3.5, 19, '#8d5a2b'); }
    rect(x0, by - 15, w * 0.42, 3, '#a1683a'); rect(x0 + w * 0.58, by - 15, w * 0.42, 3, '#a1683a');
    rect(x0, by - 7, w * 0.42, 3, '#a1683a'); rect(x0 + w * 0.58, by - 7, w * 0.42, 3, '#a1683a');
    // 문 (살짝 열림)
    c.fillStyle = '#c69c6d'; c.beginPath(); c.moveTo(x0 + w * 0.42, by - 17); c.lineTo(x0 + w * 0.5, by - 19); c.lineTo(x0 + w * 0.5, by - 3); c.lineTo(x0 + w * 0.42, by - 3); c.fill();
    c.restore();
  },

  drawStation(st, time) {
    const ctx = this.ctx, cx = st.x * T + T / 2, by = st.y * T + T;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath();
    ctx.ellipse(cx, by - 2, T * 0.75, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const tri = (x1, y1, x2, y2, x3, y3, color) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
    };
    const art = TileArt.img[st.kind === 'tent' ? 'tent' : 'forge'];
    TileArt.start();
    if (art) {
      // 3D 장난감 그림 (텐트: 칸 1.7개 폭 / 화덕: 1.5칸 높이)
      const h = T * (st.kind === 'tent' ? 1.75 : 1.5), w = h * art.width / art.height;
      ctx.drawImage(art, cx - w / 2, by - h + 1, w, h);
    } else if (st.kind === 'tent') {
      // 초록/하양 줄무늬 텐트 + 열린 입구 + 꼭대기 🍀 깃발
      const w = T * 0.8, top = by - T * 1.45;
      tri(cx - w, by, cx + w, by, cx, top, '#2e7d32');
      for (let i = -2; i <= 2; i += 2) tri(cx + (i - 0.5) * w / 3, by, cx + (i + 0.5) * w / 3, by, cx, top, '#f1f8e9');
      tri(cx - w * 0.32, by, cx + w * 0.32, by, cx, by - T * 0.75, '#4e342e');
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(cx - 1, top - 12, 2, 13);
      ctx.fillStyle = '#43a047';
      ctx.fillRect(cx + 1, top - 12, 9, 6);
    } else {
      // 돌 화덕: 돌 벽돌 + 아치 안 일렁이는 불 + 굴뚝 연기, 앞에 모루
      const w = T * 0.62, top = by - T * 1.1;
      ctx.fillStyle = '#757575';
      ctx.fillRect(cx - w, top, w * 2, by - top);
      ctx.fillStyle = '#9e9e9e';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ctx.fillRect(cx - w + 2 + c * (w * 2 / 3) + (r % 2) * 5, top + 2 + r * 9, w * 2 / 3 - 7, 6);
      ctx.fillStyle = '#616161';
      ctx.fillRect(cx + w * 0.3, top - 12, 8, 13);
      const flick = Math.sin(time * 14 + st.x) * 2;
      ctx.fillStyle = '#3e2723';
      ctx.beginPath(); ctx.arc(cx, by - 9, 9, Math.PI, 0); ctx.lineTo(cx + 9, by - 2); ctx.lineTo(cx - 9, by - 2); ctx.fill();
      tri(cx - 7, by - 3, cx + 7, by - 3, cx + flick * 0.5, by - 17 - flick, '#ff6f00');
      tri(cx - 4, by - 3, cx + 4, by - 3, cx - flick * 0.3, by - 12, '#ffd54f');
      for (let i = 0; i < 3; i++) {
        const k = ((time * 0.6 + i / 3) % 1);
        ctx.fillStyle = `rgba(200,200,200,${0.5 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(cx + w * 0.3 + 4 + Math.sin(k * 6 + i) * 3, top - 14 - k * 22, 3 + k * 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // 제작대 표시: 🔨 (새 무기/옷을 만들 수 있으면 통통 뛴다)
    const ready = Craft.canMakeAny(CRAFT_AT.station), hop = ready ? Math.abs(Math.sin(time * 4)) * 5 : Math.sin(time * 2) * 1.5;
    ctx.restore();
    this.later(ctx => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      ctx.font = `${ready ? 16 : 12}px ${FONT_EMOJI}`;
      ctx.fillText('🔨', cx, by - T * (st.kind === 'tent' ? 1.95 : 1.65) - (art ? T * 0.15 : 0) - hop);
    });
  },

  // 🥕 먹히는 작물: 땅의 작물을 흙으로 덮고, 동물 얼굴 앞에 흔들리며 작아지는 작물을 그린다 + 잎 부스러기 · 옴뇸뇸
  drawEaten(m, drawables) {
    const e = (performance.now() - m.eatAt) / 1000;
    if (!m.eatG || m.eatG.at !== m.eatAt) { // 어느 작물인지: 얼굴 쪽에서 가장 가까운 것
      const px = m.x + (m.faceRight ? 1 : -1) * (m.def.size * 0.5 + CHEW.gap), py = m.y + m.def.size * 0.35 - T * 0.44;
      const g = Farm.ripe().sort((a, b) => Math.hypot((a.x + 0.5) * T - px, (a.y + 0.5) * T - py) - Math.hypot((b.x + 0.5) * T - px, (b.y + 0.5) * T - py))[0];
      if (!g || Math.hypot((g.x + 0.5) * T - px, (g.y + 0.5) * T - py) > T) return;
      const soil = document.createElement('canvas'), k = 3, q = soil.getContext('2d');
      soil.width = soil.height = T * k; q.scale(k, k); q.translate(-g.x * T, -g.y * T);
      World.drawTileHD(q, g.x, g.y, TILE.GRASS, World.region(g.x, g.y));
      m.eatG = { at: m.eatAt, g, soil, n: 0 };
    }
    const o = m.eatG, g = o.g, tt = World.tile(g.x, g.y), X = g.x * T, Y = g.y * T, carrot = tt === TILE.CARROT_RIPE;
    if (!RIPE.has(tt)) return;
    const n = Math.floor(e / CHEW.bite), q = (e / CHEW.bite) % 1, left = CHEW.left[Math.min(n, CHEW.left.length - 1)], tug = q > 0.72 ? Math.sin((q - 0.72) / 0.28 * Math.PI) : 0, side = m.faceRight ? -1 : 1;
    if (n > o.n) { // 한 입 뜯었다
      o.n = n;
      Particles.add(X + 16 + side * 4, Y + 18, 7, { speed: [18, 52], life: [0.35, 0.7], colors: carrot ? ['#66bb6a', '#43a047', '#fb8c00'] : ['#66bb6a', '#2e7d32', '#e53935'], size: 2.2, gravity: 190, up: 45 });
      if (Math.hypot(m.x - Player.x, m.y - Player.y) < 6 * T) Sfx.munch();
    }
    drawables.push({ y: -1e6, draw: () => this.hd(c => c.drawImage(o.soil, X, Y, T, T)) });
    drawables.push({ y: m.y + 0.5, draw: () => {
      this.hd(c => {
        c.translate(X + 16 + side * tug * 2.5, Y + 30); c.rotate((q < 0.72 ? Math.sin(e * 34) * 0.07 : side * tug * 0.2) * Math.min(1, e * 3)); c.scale(0.55 + 0.45 * left, left); c.translate(-16, -30);
        TileArt.draw(c, 0, 0, carrot ? 'plant_carrot' : 'plant_apple', carrot ? 27 : 31, carrot ? 28 : 31.5, 31);
      });
      if (e > 0.4) this.later(ctx => { // 옴 → 옴뇸 → 옴뇸뇸
        const w = tr(['옴', '옴뇸', '옴뇸뇸!'], ['nom', 'nom nom', 'nom nom!'])[n % 3], up = Math.sin(Math.min(1, q * 3) * Math.PI / 2) * 4;
        ctx.save(); ctx.translate(m.x - side * 4, m.y + m.def.size * 0.35 - m.def.size * 1.12 - 4 - up); ctx.rotate(((n % 2) - 0.5) * 0.16); ctx.font = `900 12px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.fillStyle = '#e65100'; ctx.strokeText(w, 0, 0); ctx.fillText(w, 0, 0); ctx.restore();
      });
    } });
  },
  drawMonster(m, time) {
    const ctx = this.ctx, s = m.def.size;
    // 콩 뛰기 (애교): 0.4초 동안 위로 솟았다 내려온다
    const hop = m.hopT > 0 ? Math.sin(Math.PI * (1 - m.hopT / 0.4)) * 10 : 0;
    const bob = Math.sin(time * 6 + m.phase) * 1.5 - hop;
    this.softShadow(m.x, m.y + s * 0.35, s * 0.46, s * 0.14, m.def.swim ? 0.4 : 0.28, m.def.swim ? '255,255,255' : '30,20,10');
    if (m.raid) this.hd(c => {
      c.strokeStyle = m.raid === 2 ? 'rgba(255,111,0,.9)' : 'rgba(229,57,53,.75)'; c.lineWidth = m.raid === 2 ? 3 : 2;
      c.beginPath(); c.ellipse(m.x, m.y + s * 0.35, s * 0.55, s * 0.18, 0, 0, Math.PI * 2); c.stroke();
    });

    // 몸: 아기 동물 그림 (화면 해상도). 움직이면 다리/꼬리/귀가 움직이고, 맞으면 눈물
    const a = m.anim || (m.anim = { x: m.x, y: m.y, t: time });
    const dt = Math.min(0.1, Math.max(0, time - a.t)), speed = dt > 0 ? Math.hypot(m.x - a.x, m.y - a.y) / dt : 0;
    a.x = m.x; a.y = m.y; a.t = time;
    m.animMv = (m.animMv || 0) + (Math.min(1, speed / (T * 0.8)) - (m.animMv || 0)) * Math.min(1, dt * 10);
    m.animT = (m.animT || 0) + dt * (0.5 + Math.min(2, speed / (T * 1.5)));
    const known = CRITTERS[m.type] || CRITTER_BY_EMOJI[m.def.emoji];
    const squash = m.hitT > 0 ? 1 + Math.sin(m.hitT * 40) * 0.08 : 1;
    this.hd(c => {
      if (known) {
        c.translate(m.x, m.y + s * 0.35 - hop);
        if (m.faceRight) c.scale(-1, 1); // 왼쪽을 보는 그림
        c.scale(1 / squash, squash);
        if (m.def.ghost) { c.globalAlpha = 0.78; c.translate(0, Math.sin(time * 2.5 + m.phase) * 3 - 3); }
        if (m.hitT > 0 && Math.floor(m.hitT * 20) % 2) c.globalAlpha *= 0.55;
        if (m.col) c.filter = animalFilter(m.col); // 🎨 색깔 동물
        if (m.eat && !(m.hitT > 0) && Critter.eatPose(c, m.type, s * 1.12, m, (performance.now() - m.eatAt) / 1000)) return;
        Critter.drawCached(c, m.type, s * 1.12, m, time);
        return;
      }
      c.translate(m.x, m.y - s * 0.15 + bob + s * 0.45);
      if (m.faceRight) c.scale(-1, 1);
      c.scale(1 / squash, squash);
      c.translate(0, -s * 0.45);
      const spr = EmojiSticker.get(m.def.emoji, s, this.scale * this.dpr, m.hitT > 0 && Math.floor(m.hitT * 20) % 2);
      if (m.col) c.filter = animalFilter(m.col);
      if (spr) c.drawImage(spr, -s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
    });

    // 체력 막대: 매끄러운 막대 + 깎인 몫은 흰색으로 잠깐 남았다가 줄어든다 (보스는 길게)
    const max = m.maxHp || m.def.hp, ch = m.def.boss ? 7 : 5, w = m.def.boss ? 70 : clamp(max * 9, 26, 50), top = known ? m.y + s * 0.35 - s * 1.12 * (m.def.ghost ? 1.05 : 0.98) - 12 - hop : m.y - s * 0.15 - s * 0.62 - 10;
    const left = m.x - w / 2, frac = clamp(m.hp / max, 0, 1);
    if (m.hpLag == null || m.hpLag < frac) m.hpLag = frac;
    m.hpLag += (frac - m.hpLag) * Math.min(1, (time - (m.hpLagT || time)) * 4);
    m.hpLagT = time;
    const lag = m.hpLag;
    this.later(ctx => {
      if (m.pen || m.fam) { // 🐾 우리 동물 · 👪 마을 동물 가족: 이름표 없이 (다쳤을 때만 작은 막대)
        if (m.maxHp && m.hp < m.maxHp) {
          const bw = 24, bx0 = m.x - bw / 2, by0 = top + 4;
          ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(bx0 - 1, by0 - 1, bw + 2, 5);
          ctx.fillStyle = m.faint ? '#9e9e9e' : m.hp / m.maxHp > 0.5 ? '#66bb6a' : '#ef5350'; ctx.fillRect(bx0, by0, bw * clamp(m.hp / m.maxHp, 0, 1), 3);
        }
        this.drawMonsterLabel(m, left, w, top + 10, ch, true);
        if (m.pen && m.ic && !m.faint && Pen.peek && Pen.peek.k === m.k && Pen.peek.t > performance.now()) { ctx.font = `13px ${FONT_EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(m.ic, m.x + w / 2 + 4, top + 2); } // 🍼 아기 · 💕 엄마·아빠
        return;
      }
      // 화면 해상도로 또렷하게
      ctx.fillStyle = 'rgba(40,24,18,.85)';
      ctx.beginPath(); ctx.roundRect(left - 1.5, top - 1.5, w + 3, ch + 3, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.fillRect(left, top, w * lag, ch);
      const hg = ctx.createLinearGradient(0, top, 0, top + ch);
      if (m.owner) { hg.addColorStop(0, '#81c784'); hg.addColorStop(1, '#2e7d32'); } else { hg.addColorStop(0, '#ff6f60'); hg.addColorStop(1, '#c62828'); }
      ctx.fillStyle = hg;
      ctx.fillRect(left, top, w * frac, ch);
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(left, top, w * frac, 1.2);
      this.drawMonsterLabel(m, left, w, top, ch);
    });
  },

  // 몬스터 머리 위 그림 / 💕 / 이름표 (화면 해상도 글자)
  drawMonsterLabel(m, left, w, top, ch, emoteOnly = false) {
    const ctx = this.ctx, s = m.def.size;
    // 머리 위 그림 (💕 🎵 😍): 떠오르며 사라진다
    if (m.emoteT > 0 && m.emote) {
      const k = Math.min(1, m.emoteT / 0.4);
      ctx.save();
      ctx.globalAlpha = k;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${emoteOnly ? 13 : 16}px ${FONT_EMOJI}`;
      ctx.fillText(m.emote, m.x, top - 12 - (1.2 - Math.min(1.2, m.emoteT)) * 10);
      ctx.restore();
    }
    if (emoteOnly) return;
    // 먹이를 받아 따라오는 동물: 체력 막대 옆에 💕 (내 동물은 크게)
    if (m.owner) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${m.owner === Multi.sid ? 12 : 9}px ${FONT_EMOJI}`;
      ctx.fillText('💕', left + w + 9, top + ch / 2);
    }

    // 이름표
    const { main: name, sub } = itemNames(m.def), lv = m.owner ? 0 : mobLv(m), gap = lv - Game.level;
    const main = lv ? `Lv${lv} ${name}` : name; // ⭐ 나보다 많이 세면 빨강, 많이 약하면 회색
    const ny = m.y + s * 0.45 + 6;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.fillStyle = lv && gap >= 4 ? '#d50000' : lv && gap <= -5 ? '#757575' : m.def.boss ? '#b71c1c' : '#222';
    ctx.font = `800 ${m.def.boss ? 13 : 10}px ${FONT_UI}`;
    ctx.strokeText(main, m.x, ny);
    ctx.fillText(main, m.x, ny);
    if (sub) {
      ctx.font = `700 7px ${FONT_UI}`;
      ctx.fillStyle = '#555';
      ctx.strokeText(sub, m.x, ny + 9);
      ctx.fillText(sub, m.x, ny + 9);
    }
  },

  drawArrow(a) { this.hd(ctx => this.drawArrowHD(ctx, a)); },
  drawArrowHD(ctx, a) {
    if (a.orb) {
      // 🪄 마법 구슬: 보라 빛 + 꼬리
      const t = performance.now() / 1000;
      ctx.save();
      for (let i = 3; i >= 0; i--) {
        ctx.globalAlpha = 0.18 + (3 - i) * 0.12;
        ctx.fillStyle = i ? '#ce93d8' : '#ffffff';
        ctx.beginPath(); ctx.arc(a.x - a.fx * i * 4, a.y - a.fy * i * 4, (i ? 5.5 - i : 2.6) + Math.sin(t * 20) * 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.5;
      const rg = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 9);
      rg.addColorStop(0, '#e1bee7'); rg.addColorStop(1, 'rgba(171,71,188,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(a.x, a.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (a.food) {
      // 던진 먹이: 빙글빙글 돌며 날아간다
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(performance.now() / 80);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fd = ITEMS[a.food];
      if (fd && fd.icon) { ctx.imageSmoothingEnabled = true; ctx.drawImage(itemIcon(fd).canvas, -8, -8, 16, 16); }
      else { ctx.font = `14px ${FONT_EMOJI}`; ctx.fillText(fd ? fd.emoji : '🍎', 0, 0); }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(a.fy, a.fx));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#4e342e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(5, 0); ctx.stroke();
    ctx.strokeStyle = '#a1683a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(5, 0); ctx.stroke();
    const tip = ctx.createLinearGradient(4, -3, 4, 3); tip.addColorStop(0, '#eceff1'); tip.addColorStop(1, '#78909c');
    ctx.fillStyle = tip; ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(9.5, 0); ctx.lineTo(3.6, -3); ctx.lineTo(4.8, 0); ctx.lineTo(3.6, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e53935'; ctx.strokeStyle = '#a31515'; ctx.lineWidth = 0.5;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-10.5, d * 3); ctx.lineTo(-8.6, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  },

  drawFloaters() {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    for (const f of Floaters.list) {
      const y = f.y - f.t * (f.icon ? 18 : 30);
      ctx.globalAlpha = f.icon ? Math.min(1, Math.max(0, (f.life - f.t) / 0.4)) : Math.max(0, 1 - f.t / f.life);
      if (f.icon) {
        // 주운 것: [그림] +1 (흰 테두리 글자)
        ctx.font = `bold ${f.size}px sans-serif`;
        const w = ctx.measureText(f.text).width, ic = f.size + 4, x0 = f.x - (ic + 2 + w) / 2;
        ctx.imageSmoothingEnabled = false;
        if (f.icon.canvas) ctx.drawImage(f.icon.canvas, x0, y - ic / 2, ic, ic);
        else { ctx.font = `${ic - 2}px ${FONT_EMOJI}`; ctx.textAlign = 'left'; ctx.fillText(f.icon.emoji, x0, y); ctx.font = `bold ${f.size}px sans-serif`; }
        ctx.textAlign = 'left';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#fff';
        ctx.strokeText(f.text, x0 + ic + 2, y);
        ctx.fillStyle = f.color || '#2e7d32';
        ctx.fillText(f.text, x0 + ic + 2, y);
        ctx.fillStyle = '#000';
        ctx.textAlign = 'center';
        continue;
      }
      if (f.num) {
        // 피해 숫자: 톡 커졌다가 옆으로 튀며 떠오른다 (검은 테두리)
        const pop = f.t < 0.1 ? 0.6 + f.t / 0.1 * 0.7 : f.t < 0.2 ? 1.3 - (f.t - 0.1) / 0.1 * 0.3 : 1;
        const ny = f.y - (f.t * 46 - f.t * f.t * 40), nx = f.x + (f.vx || 0) * f.t;
        ctx.globalAlpha = Math.min(1, Math.max(0, (f.life - f.t) / 0.3));
        ctx.font = `900 ${Math.round(f.size * pop)}px sans-serif`;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#3a1d10';
        ctx.strokeText(f.text, nx, ny);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, nx, ny);
        ctx.fillStyle = '#000';
        continue;
      }
      ctx.font = `${f.size}px ${FONT_EMOJI}`;
      ctx.fillText(f.text, f.x, y);
    }
    ctx.globalAlpha = 1;
  },

  // 날아가는 것 (가방에서 던진 것): 땅에 그림자, 위에 빙글 도는 그림
  drawToss(f) {
    const { x, y, up, p } = Toss.pos(f), def = ITEMS[f.type] || WEAPONS[f.type];
    if (!def) return;
    this.hd(c => {
      c.fillStyle = 'rgba(30,20,10,.22)';
      c.beginPath(); c.ellipse(x, y + 9, Math.max(3, 7 - up * 0.08), Math.max(1, 2.4 - up * 0.03), 0, 0, Math.PI * 2); c.fill();
      c.save();
      c.translate(x, y - 4 - up);
      c.rotate(p * Math.PI * 2 * (f.x1 < f.x0 ? -1 : 1));
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      if (def.tile || def.icon) c.drawImage(itemIcon(def, 24).canvas, -10, -10, 20, 20);
      else { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.font = `16px ${FONT_EMOJI}`; c.fillText(WEAPONS[f.type] ? holdEmoji(f.type) : def.emoji, 0, 0); }
      c.restore();
    });
  },

  // 💎 바닥 전리품: 등급 색 빛기둥 (마법 이상) + 반짝 + 통통 튀는 그림
  drawLoot(l, time) {
    const R = RARITY[l.g.r], def = baseDef(l.g.b), k = Math.min(1, l.t / 0.5);
    const up = l.t < 0.5 ? Math.sin(k * Math.PI) * 22 : Math.sin(time * 3 + l.phase) * 2;
    const x = l.x0 + (l.x - l.x0) * k, y = l.y0 + (l.y - l.y0) * k;
    this.hd(c => {
      c.save();
      if (l.g.r > 0) {
        // 빛기둥: 진한 등급 색 바깥 + 밝은 속 (풀밭 위에서도 색이 보이게)
        const hgt = 34 + l.g.r * 20, wob = 0.8 + 0.2 * Math.sin(time * 4 + l.phase), col = LOOT_BEAM[l.g.r];
        const beam = (w0, w1, c0, c1) => {
          const gr = c.createLinearGradient(0, y - hgt, 0, y + 6);
          gr.addColorStop(0, c0 + '00'); gr.addColorStop(0.55, c0 + '88'); gr.addColorStop(1, c1 + 'ee');
          c.fillStyle = gr;
          c.beginPath(); c.moveTo(x - w0, y - hgt); c.lineTo(x + w0, y - hgt); c.lineTo(x + w1, y + 4); c.lineTo(x - w1, y + 4); c.closePath(); c.fill();
        };
        c.globalAlpha = wob;
        beam(5, 10, col, col);
        beam(1.5, 3.5, '#ffffff', R.c);
      }
      const rg = c.createRadialGradient(x, y + 6, 0, x, y + 6, 14);
      rg.addColorStop(0, R.c + 'aa'); rg.addColorStop(1, R.c + '00');
      c.globalAlpha = 1;
      c.fillStyle = rg;
      c.beginPath(); c.ellipse(x, y + 6, 14, 5, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = 'rgba(30,20,10,.22)';
      c.beginPath(); c.ellipse(x, y + 7, 7, 2.4, 0, 0, Math.PI * 2); c.fill();
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(itemIcon(def).canvas, x - 11, y - 10 - up, 22, 22);
    });
  },

  drawItem(it, time) {
    const ctx = this.ctx, def = ITEMS[it.type] || WEAPONS[it.type];
    const bob = Math.sin(time * 3 + it.phase) * 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000'; // 반투명 색이 남아 있으면 이모지도 흐려진다
    // 아이템 그림은 24x24 를 1:1 로 (블록은 맵 칸 그림을 반으로, 하트 등은 이모지 픽셀 그림)
    const ix = it.x, iy = it.y - 4 + bob, sq = 1 - bob * 0.04;
    if (def.tile || HD_ICONS[def.icon]) this.hd(c => {
      // 그림자 (떠오르면 작아진다) + 그림
      c.fillStyle = 'rgba(30,20,10,.22)';
      c.beginPath(); c.ellipse(it.x, it.y + 9, 8.5 * sq, 2.8 * sq, 0, 0, Math.PI * 2); c.fill();
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(itemIcon(def).canvas, ix - 12, iy - 12, 24, 24);
    });
    else if (def.icon) ctx.drawImage(itemIcon(def, 24).canvas, Math.round(ix) - 12, Math.round(iy) - 12);
    else {
      const spr = PixelSprite.get(def.emoji, 20);
      if (spr) ctx.drawImage(spr.canvas, ix - 11, iy - 11);
      else { ctx.font = `22px ${FONT_EMOJI}`; ctx.fillText(def.emoji, it.x, iy); }
    }

    // 반짝임
    const a = (Math.sin(time * 4 + it.phase) + 1) / 2;
    this.sparkle(it.x + 10, it.y - 14 + bob, 3 + a * 2, 0.4 + a * 0.6);

    // 이름표
    this.later(ctx => {
      const { main, sub } = itemNames(def);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.fillStyle = '#222';
      ctx.font = `800 10px ${FONT_UI}`;
      ctx.strokeText(main, it.x, it.y + 16);
      ctx.fillText(main, it.x, it.y + 16);
      if (sub) {
        ctx.font = `700 7px ${FONT_UI}`;
        ctx.fillStyle = '#555';
        ctx.strokeText(sub, it.x, it.y + 25);
        ctx.fillText(sub, it.x, it.y + 25);
      }
    });
  },

  softShadow(x, y, rx, ry, a = 0.26, color = '30,20,10') {
    this.hd(c => {
      const g = c.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(0.65, `rgba(${color},${a * 0.8})`); g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g; c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y);
      c.beginPath(); c.arc(x, y, rx, 0, Math.PI * 2); c.fill();
    });
  },

  sparkle(x, y, r, alpha) { this.hd(ctx => this.sparkleHD(ctx, x, y, r, alpha)); },
  sparkleHD(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.3, y - r * 0.3);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.3, y + r * 0.3);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.3, y + r * 0.3);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.3, y - r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  // 20칸 x 32칸 픽셀 캐릭터 (1 칸 = 1 px). e: 위치/방향/걷기/휘두르기 상태, look: 옷 색, held: 손에 든 것 (무기/블록),
  // label: 머리 위 이름, mine: 내 캐릭터면 이름을 파란색으로
  // wear: 입은 옷 id 목록 (wornList)
  drawCharacter(e, look, held, label, mine, hearts, wear = []) {
    // 점프: 몸만 위로 (그림자는 땅에)
    const jumpH = e.jumpT > 0 ? Math.sin(Math.PI * (1 - e.jumpT / JUMP_SEC)) * 14 : 0;
    const ctx = this.ctx, { dir } = e, y = e.y - jumpH;
    // 맞은 순간: 좌우로 흔들리며 빨갛게 번쩍인다
    const hitT = e.hitT || 0;
    const x = e.x + (hitT > 0 ? Math.sin(hitT * 80) * 2.5 : 0);
    const flash = hitT > 0 && Math.floor(hitT * 20) % 2 === 0;
    const wait = Hero.waiting(look.hero), heroH = look.hero && (wait || Hero.get(look.hero)) ? HERO_SETS[look.hero].h : 0;
    const top = y + 6 - (heroH ? heroH + 1 : 32);
    const blink = hitT <= 0 && e.invulnT > 0 && Math.floor(e.invulnT * 10) % 2;

    // 그림자는 땅(도트 세상)에
    this.softShadow(e.x, e.y + 6, 10 - jumpH * 0.2, 3.4, 0.3);

    const headWear = { crown: { type: 'crown' }, hat: { type: 'leather' } }[wear.find(id => ITEMS[id]?.slot === 'head')];
    const hat = heroH ? headWear : headWear || look.hat; // 그림 캐릭터는 제 머리 모양 그대로 (쓴 것만)

    // 몸은 화면 해상도로 매끈하게 (둥근 얼굴, 큰 눈)
    this.hd(c => {
      c.save();
      if (blink) c.globalAlpha *= 0.4;
      if (wait) { c.restore(); return; }
      const worn = new Set(wear), sideways = dir === 'left' || dir === 'right';
      const shield = cx => { c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(hdIcon('SHIELD').canvas, cx - 6.5, y - 10, 13, 13); c.restore(); };
      if (worn.has('shield') && sideways) shield(x + (dir === 'left' ? 6 : -6));
      if (!Hero.draw(c, x, y + 6, dir, e, look, wear, hat, flash, look.hero)) this.drawChibi(c, x, y + 6, dir, e, look, wear, hat, flash);

      if (e.swingT > 0) {
        const k = e.swingT / 0.25;
        const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[dir];
        c.strokeStyle = `rgba(255,255,255,${k})`;
        c.lineWidth = 3;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(x, y - 10, 20, ang - 0.9, ang + 0.9);
        c.stroke();
      }

      // 🛡️ 방패: 든 손 반대쪽 팔에 (옆을 보면 몸 뒤에 메서 살짝 보인다: 몸보다 먼저 그린다)
      if (worn.has('shield') && !sideways) shield(x - 9.5);

      // 손에 든 것 (휘두르면 앞으로 돌아간다)
      if (held && held !== 'hand') {
        const side = dir === 'left' ? -1 : 1;
        const swing = e.swingT > 0 ? 1 - e.swingT / 0.25 : 0;
        c.save();
        c.translate(x + side * 9.5, y - 2);
        c.rotate(side * (-0.5 + swing * 1.8));
        c.scale(side, 1);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#000';
        c.font = `15px ${FONT_EMOJI}`;
        const hd = WEAPONS[held] || ITEMS[held], block = hd && (hd.tile || hd.icon);
        c.translate(0, -4);
        if (block) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(itemIcon(hd, 16).canvas, -8, -8, 16, 16); }
        else c.fillText(holdEmoji(held), 0, 0);
        c.restore();
      }
      c.restore();
    });

    if (label) this.later(ctx => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.fillStyle = mine ? '#1565c0' : '#c62828';
      ctx.font = `900 11px ${FONT_UI}`;
      const ly = top - (hat ? 12 : 7);
      ctx.strokeText(label, x, ly);
      ctx.fillText(label, x, ly);
      // 이름 위에 남은 HP 막대. 적으면 노랗게, 더 적으면 빨갛게
      if (hearts != null) {
        const mh = Math.max(1, mine ? Game.maxHearts : e.mh || CONFIG.MAX_HEARTS), f = Math.max(0, Math.min(1, hearts / mh));
        const bw = 34, bh = 5, bx = x - bw / 2, by = ly - 15;
        ctx.fillStyle = 'rgba(62,39,35,.85)';
        ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 3); ctx.fill();
        ctx.fillStyle = f > 0.5 ? '#43a047' : f > 0.34 ? '#fbc02d' : '#e53935';
        if (f > 0) { ctx.beginPath(); ctx.roundRect(bx, by, bw * f, bh, 2); ctx.fill(); }
      }
      // 머리 위 말풍선 그림 (💪 👍 😊)
      if (e.emoteT > 0 && e.emote) {
        const by = ly - (hearts != null ? 30 : 22) - (1.6 - Math.min(1.6, e.emoteT)) * 4;
        ctx.globalAlpha *= Math.min(1, e.emoteT / 0.3);
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        ctx.strokeStyle = '#5d4037';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, by, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#000';
        ctx.font = `13px ${FONT_EMOJI}`;
        ctx.fillText(e.emote, x, by + 1);
      }
      // 💬 말풍선 (맨 위)
      if (e.sayT > 0 && e.sayText) this.drawSay(x, ly - (hearts != null ? 30 : 22) - (e.emoteT > 0 && e.emote ? 26 : 0), e.sayText, e.sayT);
    });
  },

  // 귀여운 2등신 캐릭터 (월드 좌표, gy = 발바닥). 큰 둥근 머리, 반짝이는 큰 눈, 볼터치, 테두리 선
  drawChibi(c, x, gy, dir, e, look, wear, hat, flash) {
    const worn = new Set(wear), boots = worn.has('boots'), vest = worn.has('vest');
    const col = v => (flash ? '#ff6b6b' : v);
    const OL = flash ? '#b71c1c' : '#5a4032';
    const ink = (fill, k = 0.5) => (flash ? OL : inkOf(fill, k));
    const SKIN = col('#ffd9b8'), SKIN_D = col('#f2b994');
    const HAIR = col(look.hair), HAIR_L = col(shade(look.hair, 1.5)), HAIR_D = col(shade(look.hair, 0.75));
    const SHIRT = col(look.shirt), BODY = col(vest ? '#a8723f' : look.shirt), BODY_D = col(shade(vest ? '#a8723f' : look.shirt, 0.8));
    const PANTS = col(look.pants), SHOE = col(boots ? '#7a4a24' : '#4a4a4a');
    const style = look.style || 'short';
    const side = dir === 'left' || dir === 'right', back = dir === 'up';
    const walk = e.moving ? Math.sin((e.walkT || 0) * 12) : 0;
    const bob = e.moving ? Math.abs(walk) * 0.9 : Math.sin(performance.now() / 600) * 0.25;
    c.save();
    c.translate(x, gy);
    if (dir === 'right') c.scale(-1, 1); // 왼쪽 보기를 그리고 오른쪽은 거울로
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = 0.6;
    c.strokeStyle = OL;
    const shape = (fill, path) => { c.beginPath(); path(); c.fillStyle = fill; c.fill(); c.strokeStyle = ink(fill); c.stroke(); };
    const rr = (x0, y0, w, h, r) => () => c.roundRect(x0, y0, w, h, r);
    const ell = (cx, cy, rx, ry) => () => c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    const hy = -21.5 - bob; // 머리 가운데
    // 빛은 왼쪽 위에서: 가로로 밝음 → 그늘
    const lit = (fill, x0, x1, k0 = 1.18, k1 = 0.74) => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(fill, k0)); g.addColorStop(0.45, fill); g.addColorStop(1, shade(fill, k1)); g._base = fill; return g; };

    // 긴 머리 / 양갈래: 몸 뒤에
    if (style === 'long' && !side && !back) shape(HAIR_D, () => c.roundRect(-9.2, hy - 2, 18.4, 13.5, [4, 4, 5, 5]));
    if (style === 'long' && side) shape(HAIR_D, () => c.roundRect(-1, hy - 3, 10, 14, [4, 4, 5, 3]));
    if (style === 'pigtail' && !back) {
      const tail = sx => shape(HAIR, () => c.ellipse(sx, hy + 3.5, 2.6, 4.2, sx < 0 ? 0.35 : -0.35, 0, Math.PI * 2));
      if (side) tail(6.5); else { tail(-10); tail(10); }
    }

    // 다리 + 신발 (걸으면 번갈아)
    const leg = (lx, lift, dx = 0) => {
      shape(lit(PANTS, lx + dx, lx + dx + 3.6), rr(lx + dx, -7.5 - bob * 0.3 - lift, 3.6, 6.2, 1.2));
      const sg = c.createLinearGradient(0, -3 - lift, 0, -lift);
      sg.addColorStop(0, shade(SHOE, 1.35)); sg.addColorStop(1, shade(SHOE, 0.8));
      shape(sg, ell(lx + 1.8 + dx - (side ? 0.8 : 0), -1.4 - lift, side ? 2.8 : 2.2, 1.5));
    };
    if (side) { leg(-1.6, Math.max(0, -walk) * 1.2, walk * 1.6); leg(-2.2, Math.max(0, walk) * 1.2, -walk * 1.6); }
    else { leg(-4.3, Math.max(0, walk) * 1.3); leg(0.7, Math.max(0, -walk) * 1.3); }

    // 팔 (뒤쪽)
    const arm = (ax, swing) => {
      shape(lit(BODY_D, ax - 1.4, ax + 1.4, 1.2, 0.78), rr(ax - 1.4, -14.5 - bob + swing, 2.8, 6.5, 1.4));
      shape(SKIN, ell(ax, -8 - bob + swing, 1.5, 1.4));
    };
    if (!side) { arm(-6.6, walk * 1.1); arm(6.6, -walk * 1.1); }

    // 몸통 (위가 밝은 옷)
    const bw = side ? 9 : 11;
    c.beginPath();
    c.roundRect(-bw / 2, -15.5 - bob, bw, 10.5, [3.5, 3.5, 2.5, 2.5]);
    const g = c.createLinearGradient(-bw / 2, -15.5 - bob, bw / 2, -5 - bob);
    g.addColorStop(0, col(shade(vest ? '#a8723f' : look.shirt, 1.25)));
    g.addColorStop(0.45, BODY);
    g.addColorStop(1, col(shade(vest ? '#a8723f' : look.shirt, 0.7)));
    c.fillStyle = g;
    c.fill();
    // 머리가 드리운 그늘 (목 아래)
    c.save(); c.clip();
    const ns = c.createRadialGradient(0.5, -15.8 - bob, 0, 0.5, -15.8 - bob, 7);
    ns.addColorStop(0, 'rgba(50,20,10,.38)'); ns.addColorStop(1, 'rgba(50,20,10,0)');
    c.fillStyle = ns; c.fillRect(-8, -17 - bob, 16, 8);
    c.restore();
    c.strokeStyle = ink(BODY);
    c.stroke();
    if (vest && !back) { c.fillStyle = SHIRT; c.fillRect(side ? -3.5 : -1.2, -15 - bob, 2.4, 9.5); }
    if (!back && !vest) { // 옷깃
      c.fillStyle = col('#ffffff');
      c.beginPath(); c.moveTo(-2.2 + (side ? -1.5 : 0), -15.4 - bob); c.lineTo(0 + (side ? -1.5 : 0), -13.2 - bob); c.lineTo(2.2 + (side ? -1.5 : 0), -15.4 - bob); c.fill();
    }
    if (side) arm(-0.5, walk * 1.6); // 옆모습: 앞 팔 하나
    // 뒷모습: 긴 머리/양갈래는 몸(등) 위로 내려온다
    if (back && style === 'long') shape(HAIR, () => c.roundRect(-9, hy - 2, 18, 14.5, [4, 4, 5, 5]));
    if (back && style === 'pigtail') {
      for (const sx of [-8.5, 8.5]) shape(HAIR, () => c.ellipse(sx, hy + 4, 2.6, 4.2, sx < 0 ? 0.35 : -0.35, 0, Math.PI * 2));
    }

    // 머리 (살짝 넓은 둥근 얼굴)
    c.beginPath();
    c.ellipse(0, hy, 9.2, 8.6, 0, 0, Math.PI * 2);
    const sk = c.createRadialGradient(-3, hy - 3.5, 0.5, 0.8, hy + 0.5, 10.2);
    sk.addColorStop(0, col('#fff3e6'));
    sk.addColorStop(0.45, SKIN);
    sk.addColorStop(0.85, SKIN_D);
    sk.addColorStop(1, col('#d99a74'));
    c.fillStyle = sk;
    c.fill();
    c.strokeStyle = flash ? OL : '#a8664a';
    c.stroke();

    // 머리카락 (위가 밝고 아래가 진하게)
    const hg = c.createLinearGradient(-6, hy - 10, 6, hy + 4);
    hg.addColorStop(0, col(shade(look.hair, 1.3)));
    hg.addColorStop(0.5, HAIR);
    hg.addColorStop(1, HAIR_D);
    c.fillStyle = hg;
    c.beginPath();
    if (back) {
      c.ellipse(0, hy - 0.3, 9.6, 8.9, 0, 0, Math.PI * 2);
    } else if (side) {
      // 옆모습: 뒤통수를 덮고 앞머리는 이마 위
      c.moveTo(-9.4, hy - 1);
      c.bezierCurveTo(-9.6, hy - 11, 9.8, hy - 11.5, 9.6, hy + 1);
      c.bezierCurveTo(9.4, hy + 5.5, 6.5, hy + 7.5, 4.5, hy + 6.5);
      c.bezierCurveTo(4.2, hy + 2, 3, hy - 0.5, 1.8, hy - 2.2);
      c.quadraticCurveTo(-1.5, hy - 1.5, -3, hy - 3.8);
      c.quadraticCurveTo(-5.5, hy - 1.8, -7.2, hy - 3.2);
      c.quadraticCurveTo(-8.5, hy - 1, -9.4, hy - 1);
    } else {
      // 앞모습: 동그란 윗머리 + 물결 앞머리 + 옆머리
      c.moveTo(-9.6, hy + 2.5);
      c.bezierCurveTo(-10.4, hy - 11.5, 10.4, hy - 11.5, 9.6, hy + 2.5);
      c.quadraticCurveTo(8.6, hy - 0.5, 7.6, hy - 2.4);
      c.quadraticCurveTo(5.8, hy - 1.4, 4.2, hy - 3.4);
      c.quadraticCurveTo(2.2, hy - 1.8, 0.4, hy - 3.9);
      c.quadraticCurveTo(-1.6, hy - 1.6, -3.6, hy - 3.5);
      c.quadraticCurveTo(-5.4, hy - 1.3, -7.4, hy - 2.6);
      c.quadraticCurveTo(-8.6, hy - 0.4, -9.6, hy + 2.5);
    }
    c.fill();
    c.strokeStyle = ink(HAIR, 0.45);
    c.stroke();
    // 앞머리가 이마에 드리운 그늘
    if (!back) {
      c.save();
      c.beginPath(); c.ellipse(0, hy, 9.2, 8.6, 0, 0, Math.PI * 2); c.clip();
      const fs = c.createLinearGradient(0, hy - 3, 0, hy + 0.5);
      fs.addColorStop(0, 'rgba(120,50,20,.3)'); fs.addColorStop(1, 'rgba(120,50,20,0)');
      c.fillStyle = fs;
      c.beginPath();
      if (side) { c.moveTo(-9, hy - 3.2); c.quadraticCurveTo(-5.5, hy - 0.8, -3, hy - 3); c.quadraticCurveTo(-1.5, hy - 0.4, 2, hy - 1.4); c.lineTo(2, hy + 1); c.lineTo(-9, hy + 1); }
      else { c.moveTo(-9.6, hy - 2); c.quadraticCurveTo(-5.4, hy + 0.2, -3.6, hy - 2); c.quadraticCurveTo(-1.6, hy, 0.4, hy - 2.4); c.quadraticCurveTo(2.2, hy - 0.2, 4.2, hy - 2); c.quadraticCurveTo(5.8, hy + 0.1, 9.6, hy - 1); c.lineTo(9.6, hy + 1.2); c.lineTo(-9.6, hy + 1.2); }
      c.fill();
      c.restore();
    }
    // 머리 윤기 (반달 하이라이트)
    c.strokeStyle = HAIR_L;
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(side ? 2 : -2.5, hy - 3.5, 4.6, Math.PI * 1.15, Math.PI * 1.5);
    c.stroke();
    c.strokeStyle = OL;
    c.lineWidth = 0.9;
    // 긴 머리 옆머리 (얼굴 옆으로 흘러내림)
    if (style === 'long' && !side && !back) {
      shape(HAIR, () => c.roundRect(-10, hy - 1, 3.4, 11, 1.7));
      shape(HAIR, () => c.roundRect(6.6, hy - 1, 3.4, 11, 1.7));
    }
    if (style === 'bob' && !back) {
      if (side) shape(HAIR, () => c.roundRect(3.5, hy - 1, 6, 8, 1.6));
      else { shape(HAIR, () => c.roundRect(-10, hy - 1, 3.2, 8, 1.6)); shape(HAIR, () => c.roundRect(6.8, hy - 1, 3.2, 8, 1.6)); }
    }

    // 얼굴
    if (!back) {
      const eye = (ex, ey) => {
        c.fillStyle = col('#2b1d14');
        c.beginPath(); c.ellipse(ex, ey, 1.45, 2.05, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = col('#5b3a29');
        c.beginPath(); c.ellipse(ex, ey + 0.8, 1.05, 1.0, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(ex - 0.45, ey - 0.8, 0.62, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(ex + 0.5, ey + 0.65, 0.3, 0, Math.PI * 2); c.fill();
      };
      const blush = bx => { c.fillStyle = 'rgba(255,120,130,.45)'; c.beginPath(); c.ellipse(bx, hy + 3.6, 1.7, 0.95, 0, 0, Math.PI * 2); c.fill(); };
      c.strokeStyle = col('#8a3b2e');
      c.lineWidth = 0.65;
      if (side) {
        eye(-4.6, hy + 0.6);
        blush(-5.2);
        c.beginPath(); c.arc(-6.6, hy + 4.2, 0.9, Math.PI * 0.25, Math.PI * 0.85); c.stroke();
      } else {
        eye(-3.5, hy + 0.6); eye(3.5, hy + 0.6);
        blush(-5.8); blush(5.8);
        c.beginPath(); c.arc(0, hy + 3.6, 1.15, Math.PI * 0.2, Math.PI * 0.8); c.stroke();
      }
      c.strokeStyle = OL;
      c.lineWidth = 0.6;
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.beginPath(); c.ellipse(side ? -6.4 : -6, hy + 1.8, 0.9, 0.5, -0.3, 0, Math.PI * 2); c.fill();
    }
    this.drawChibiHat(c, hat, hy, side, back, col, OL);
    c.restore();
  },

  // 모자 (월드 좌표, 머리 가운데 hy 기준)
  drawChibiHat(c, hat, hy, side, back, col, OL) {
    if (!hat) return;
    const t = hy - 8.4; // 머리 꼭대기
    // 🎨 가죽 모자 · 왕관은 가방 그림과 같은 그림으로 (맞아서 빨개질 때만 아래 모양)
    const pic = OL !== '#b71c1c' && { leather: 'HAT', crown: 'CROWN' }[hat.type], pc = pic && itemPic(pic);
    if (pc && pc.ok) {
      const w = hat.type === 'leather' ? 24 : 15;
      c.save();
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(pc.canvas, -w / 2, t + (hat.type === 'leather' ? -12.9 : -8.7), w, w);
      c.restore();
      return;
    }
    const shape = (fill, path) => { c.beginPath(); path(); c.fillStyle = col(fill); c.fill(); c.strokeStyle = OL === '#b71c1c' ? OL : inkOf(fill, 0.5); c.stroke(); };
    if (hat.type === 'cap') {
      shape(hat.color, () => { c.moveTo(-8.6, t + 6); c.bezierCurveTo(-8.8, t - 3.5, 8.8, t - 3.5, 8.6, t + 6); c.closePath(); });
      if (!back) shape(shade(hat.color, 0.78), () => c.ellipse(side ? -6.5 : 0, t + 6.2, side ? 6 : 9.5, 1.8, 0, 0, Math.PI * 2));
      shape(shade(hat.color, 1.3), () => c.arc(0, t - 1.2, 1, 0, Math.PI * 2));
    } else if (hat.type === 'band') {
      shape(hat.color, () => c.roundRect(-9.3, t + 4.4, 18.6, 2.6, 1.2));
      if (!back && !side) shape(hat.color, () => { c.ellipse(5.5, t + 4.2, 2.4, 1.6, -0.4, 0, Math.PI * 2); });
    } else if (hat.type === 'beanie') {
      shape(hat.color, () => { c.moveTo(-8.8, t + 5.5); c.bezierCurveTo(-9.4, t - 5, 9.4, t - 5, 8.8, t + 5.5); c.closePath(); });
      shape('#f5f5f5', () => c.roundRect(-9.4, t + 4, 18.8, 3.2, 1.6));
      shape('#ffffff', () => c.arc(0, t - 3.6, 2.4, 0, Math.PI * 2));
    } else if (hat.type === 'leather') {
      shape('#6d4321', () => c.ellipse(0, t + 5, 13, 2.6, 0, 0, Math.PI * 2));
      shape('#a8723f', () => { c.moveTo(-6.5, t + 5); c.bezierCurveTo(-7, t - 4.5, 7, t - 4.5, 6.5, t + 5); c.closePath(); });
      shape('#4e342e', () => c.roundRect(-6.6, t + 2.4, 13.2, 1.8, 0.6));
    } else if (hat.type === 'wreath') {
      shape('#43a047', () => c.roundRect(-9.3, t + 3.6, 18.6, 2.4, 1.2));
      for (const [fx, fc] of [[-6, '#f06292'], [0, '#fdd835'], [6, '#f06292']]) {
        shape(fc, () => c.arc(fx, t + 4.4, 1.7, 0, Math.PI * 2));
        c.fillStyle = '#fff'; c.beginPath(); c.arc(fx, t + 4.4, 0.6, 0, Math.PI * 2); c.fill();
      }
    } else if (hat.type === 'crown') {
      shape('#fdd835', () => {
        c.moveTo(-6, t + 3.5); c.lineTo(-6.6, t - 3); c.lineTo(-3, t + 0.2); c.lineTo(0, t - 4.4);
        c.lineTo(3, t + 0.2); c.lineTo(6.6, t - 3); c.lineTo(6, t + 3.5); c.closePath();
      });
      c.fillStyle = col('#e53935'); c.beginPath(); c.arc(0, t + 1.4, 1.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = col('#1e88e5'); c.beginPath(); c.arc(-3.6, t + 1.8, 0.7, 0, Math.PI * 2); c.arc(3.6, t + 1.8, 0.7, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff59d'; c.fillRect(-5.4, t + 2.4, 10.8, 0.6);
    }
  },

  // 말풍선: 흰 둥근 칸 + 아래 꼬리. 사라질 때 흐려진다
  drawSay(x, by, text, t) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, t / 0.3);
    ctx.font = `900 13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 16, h = 22, top = by - h;
    ctx.fillStyle = 'rgba(255,255,255,.97)';
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - w / 2, top, w, h, 10); else ctx.rect(x - w / 2, top, w, h);
    ctx.moveTo(x - 5, top + h);
    ctx.lineTo(x, top + h + 6);
    ctx.lineTo(x + 5, top + h);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3e2723';
    ctx.fillText(text, x, top + h / 2 + 1);
    ctx.restore();
  },

  // 모자 (box 는 drawCharacter 의 픽셀 격자 그리기 함수)
  // 모자 (1 칸 = 1 px, 머리는 x 3~16, y 0~11). 옆모습은 왼쪽 보기 기준 (오른쪽은 box 가 거울로)
  // 시작 화면의 남 / 여 단추: 그 캐릭터 얼굴 (지율 · 해인은 제 얼굴, 옷 색은 🎨 로 고른 것)
  drawLookPreview() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const cv of document.querySelectorAll('.gender-btn canvas')) {
      const id = heroSetFor(Game.playerName, cv.parentNode.dataset.g), P = 96;
      cv.width = cv.height = P * dpr;
      if (!Hero.get(id)) continue; // 받는 중 (다 받으면 다시 부른다)
      const c = cv.getContext('2d'), k = P * 1.42 / HERO_SETS[id].h;
      c.setTransform(k * dpr, 0, 0, k * dpr, P / 2 * dpr, P * 1.5 * dpr);
      Hero.draw(c, 0, 0, 'down', { moving: false, walkT: 0, happyT: Game.gender === cv.parentNode.dataset.g ? 1 : 0 }, lookWith(Game.lookIndex ?? 0, id), [], null, false, id);
    }
  },

  // 다른 사람이 카드/제작/기절 중이면 머리 위(이름표 위)에 표시
  drawStatus(e, icon, time) {
    this.later(ctx => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      ctx.font = `18px ${FONT_EMOJI}`;
      ctx.fillText(icon, e.x, e.y - 66 + Math.sin(time * 4) * 2);
    });
  },

  // 🏠 가운데 집 위에 '집' 이름 (마을 건물 이름처럼)
  drawHouseLabel() {
    if (!World.house || World.stageAtPx(Player.x, Player.y) !== MAP.VILLAGE) return;
    const x = World.door.x * T + T / 2, y = World.door.y * T - T * 0.75; // 문 위 통나무 벽 (가까이 와도 보이게)
    this.later(ctx => {
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `900 13px ${FONT_UI}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(62,39,35,.85)'; ctx.fillStyle = '#fff';
      const label = `🏠 ${tr('집', 'Home')}`;
      ctx.strokeText(label, x, y); ctx.fillText(label, x, y);
      ctx.restore();
    });
  },
  // 집/보스/다른 사람이 화면 밖에 있으면 가장자리에 그 방향 화살표 (label: 아래에 이름)
  drawEdgeArrow(wx, wy, icon, badge, label) {
    const ctx = this.ctx;
    const hx = (wx - this.camX) * this.scale;
    const hy = (wy - this.camY) * this.scale;
    if (hx > 0 && hx < this.cssW && hy > 0 && hy < this.cssH) return;
    // 위쪽은 인벤토리, 아래쪽은 조이스틱/버튼을 피해서 놓는다
    const mx = 70, top = 100, bottom = document.body.classList.contains('touch') ? 200 : 70;
    const cx = this.cssW / 2, cy = (top + this.cssH - bottom) / 2;
    const halfH = Math.max(10, (this.cssH - bottom - top) / 2);
    const dx = hx - cx, dy = hy - cy;
    const k = Math.min((cx - mx) / Math.abs(dx || 1e-6), halfH / Math.abs(dy || 1e-6));
    const ax = cx + dx * k, ay = cy + dy * k, ang = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(30, -14);
    ctx.lineTo(30, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath();
    ctx.arc(ax, ay, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `32px ${FONT_EMOJI}`;
    ctx.fillText(icon, ax, ay + 2);
    if (badge) ctx.fillText(badge, ax + 26, ay - 24);
    if (label) {
      ctx.font = `900 13px ${FONT_UI}`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.fillStyle = '#c62828';
      ctx.strokeText(label, ax, ay + 40);
      ctx.fillText(label, ax, ay + 40);
    }
  },
};

// ============================================================
// Game — 상태 관리 + 메인 루프
// ============================================================
const Game = {
  state: 'loading', // loading → title → play ↔ card / craft / faint
  tapMode: false,
  tapReason: '',
  inventory: {},
  equip: {}, // 입은 옷/방패: 입는 곳 → id (가방 inventory 에는 없다)
  gear: [], // 💎 전리품 장비 (입은 것도 여기 있다, equip 에는 'g:번호')
  level: 1, xp: 0, cls: null, kid: false, mp: MP_MAX,
  farm: [], pen: [], oldPen: [], quests: [], // pen: 🐾 공동 우리 (Firebase 에서), oldPen: 옮기기 전 내 가방 우리
  // ❤️ 최대 HP: 레벨마다 늘어난다 (+ 기사 +20)
  get maxHearts() { return CONFIG.MAX_HEARTS + (this.level - 1) * CONFIG.HP_PER_LV + ((CLASSES[this.cls] || {}).hearts || 0) * 20; },
  // 능력치: 장비 + 직업 + 레벨(공격 +4%씩) + 스킬 버프
  statsFor(equip) {
    const st = gearStats(equip), c = CLASSES[this.cls], now = performance.now();
    if (c) for (const [k, v] of Object.entries(c.stats)) st[k] += v;
    st.atk += (this.level - 1) * ATK_PER_LV;
    if (this.buffLeft('brave') > 0) st.atk += BRAVE_ATK; // 🦁 용맹 물약
    const wall = (this.buffs.wall || 0) > now, hawk = (this.buffs.hawk || 0) > now;
    if (wall) st.block += 40;
    if (hawk) { st.crit += 30; st.spd += 20; }
    st.block = Math.min(wall ? 85 : BLOCK_MAX, st.block);
    return st;
  },
  stats() { return this.statsFor(this.equip); },

  // ⭐ 경험치 (레벨 30 이면 그만)
  gainXp(n, x = Player.x, y = Player.y) {
    n = Math.round(n);
    if (!(n > 0) || this.level >= LEVEL_MAX) return;
    this.xp += n;
    Floaters.add(x + randFloat(-8, 8), y - 44, `+${n} XP`, 12, { num: true, color: '#e1bee7', life: 1.1, vx: 0 });
    const from = this.level;
    let up = false;
    while (this.level < LEVEL_MAX && this.xp >= xpNeed(this.level)) { this.xp -= xpNeed(this.level); this.level++; up = true; }
    if (this.level >= LEVEL_MAX) this.xp = 0;
    if (up) this.onLevelUp(from);
    this.renderXp();
  },
  onLevelUp(from = this.level - 1) {
    this.hearts = this.maxHearts;
    this.renderHearts();
    Sfx.success();
    burst();
    Render.shake(0.25, 2);
    for (let i = 0; i < 12; i++) Floaters.add(Player.x + randFloat(-28, 28), Player.y - randFloat(0, 46), i % 2 ? '⭐' : '✨', 18);
    Floaters.add(Player.x, Player.y - 56, `LEVEL UP! ${this.level}`, 20, { num: true, color: '#ffd54f', life: 1.8, vx: 0 });
    Floaters.add(Player.x, Player.y - 36, `HP +${CONFIG.HP_PER_LV} · ${tr('공격', 'ATK')} +${ATK_PER_LV}%`, 15, { num: true, color: '#ff8a80', life: 1.8, vx: 0 });
    const sk = (SKILLS[this.cls] || []).filter(k => k.lv > from && k.lv <= this.level).pop();
    toast(`⭐ ${tr('레벨 업!', 'Level up!')} Lv ${this.level}`);
    if (Store.settings.lang === 'en') Speech.speak(`Level up! Level ${this.level}!`, 'en'); else Speech.speak(`레벨 업! ${this.level} 레벨!${sk ? ` 새 스킬, ${sk.ko}! ${sk.desc[0]}` : ''}`, 'ko');
    this.renderSkills();
    if (sk) this.showSkill(sk);
  },
  // ✨ 새 스킬이 생겼다: 무슨 스킬인지 알려 주는 판 (놀이는 멈추지 않는다. 누르거나 15초 지나면 사라진다)
  showSkill(k) {
    const old = $('#skill-news');
    if (old) old.remove();
    const el = document.createElement('div'), i = SKILLS[this.cls].indexOf(k), touch = document.body.classList.contains('touch');
    el.id = 'skill-news';
    el.innerHTML = `<span class="sn-ico">${k.icon}</span><div><small>✨ ${tr(`새 스킬! (${i + 1}번째)`, `New skill! (${i + 1} of 4)`)}</small><b>${tr(k.ko, k.en)}</b><p>${tr(...k.desc)}</p>` +
      `<em>${touch ? tr('오른쪽 아래 반짝이는 단추를 눌러요', 'Tap the glowing button') : `<kbd>${SKILL_KEYS[i].slice(3)}</kbd> ${tr('키', 'key')}`} · 💧${k.mp} · ${tr(`${k.cd}초마다`, `every ${k.cd}s`)}</em></div><button aria-label="ok">✅</button>`;
    document.body.appendChild(el);
    const bye = () => el.remove();
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); bye(); });
    setTimeout(bye, 15000);
    const b = document.querySelector(`#skills [data-sk="${i}"]`);
    if (b) { b.classList.add('fresh'); setTimeout(() => b.classList.remove('fresh'), 15000); }
  },
  // 위쪽: ⭐ 레벨 + 경험치 막대 + 💧 마나 막대
  renderXp() {
    // ⭐ 상태 카드 (index.html #status): 큰 레벨 배지. 레벨이 오르면 배지가 콩
    const el = $('#lvbar'), card = $('#status'), c = CLASSES[this.cls];
    card.querySelector('.lv-num').textContent = this.level;
    card.querySelector('.lv-cls').textContent = c ? c.emoji : '⭐';
    if (this.lvShown && this.level > this.lvShown) { card.classList.remove('lvup'); void card.offsetWidth; card.classList.add('lvup'); }
    this.lvShown = this.level;
    const xpPct = this.level >= LEVEL_MAX ? 100 : Math.floor(this.xp / xpNeed(this.level) * 100);
    el.querySelector('.xp i').style.width = `${xpPct}%`;
    el.querySelector('.xp b').textContent = this.level >= LEVEL_MAX ? 'MAX' : `${xpPct}%`;
    this.renderMp(true);
  },
  renderMp(force) {
    // ⚗️ 물약 힘: 남은 초
    const ml = [['🏃', 'speed'], ['🦁', 'brave'], ['💡', 'light']].map(([e, k]) => { const n = Math.ceil(this.buffLeft(k)); return n ? `${e}${n}` : ''; }).filter(Boolean).join(' ');
    if (ml !== this.buffShown) {
      this.buffShown = ml;
      const sp = document.querySelector('#lvbar .buffs');
      if (sp) sp.textContent = ml;
    }
    const v = Math.round(this.mp);
    if (!force && v === this.mpShown) return;
    this.mpShown = v;
    const i = document.querySelector('#lvbar .mp i'), b = document.querySelector('#lvbar .mp b');
    if (i) i.style.width = `${v / MP_MAX * 100}%`;
    if (b) b.textContent = `${v} / ${MP_MAX}`;
  },

  // 🛡️🏹🔮 직업 고르기 (처음 / 집 앞에서 바꾸기). 처음이면 그 직업 무기 하나 (보통 등급)
  pickClass() {
    return new Promise(res => {
      const prev = this.state;
      this.state = 'card';
      Input.reset();
      const ov = document.createElement('div');
      ov.className = 'overlay class-pick';
      ov.innerHTML = `<div class="class-box"><h2>${tr('어떤 모험가가 될까요?', 'Choose your class')}</h2><div class="class-cards">${Object.entries(CLASSES).map(([k, c]) =>
        `<button class="class-card${this.cls === k ? ' on' : ''}" data-cls="${k}"><span class="ce">${c.emoji}</span><b>${tr(c.ko, c.en)}</b>${iconHtml(WEAPONS[c.start])}<small>${tr(...c.desc)}</small></button>`).join('')}</div></div>`;
      document.body.appendChild(ov);
      Speech.speak(Store.settings.lang === 'en' ? 'Choose your class!' : '어떤 모험가가 될까요?', Store.settings.lang === 'en' ? 'en' : 'ko');
      ov.querySelectorAll('[data-cls]').forEach(b => b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        const k = b.dataset.cls, c = CLASSES[k];
        this.cls = k;
        if (!this.gear.some(g => g.b === c.start)) {
          const g = makeGear(0, c.start);
          if (this.addGear(g)) this.wear(`g:${g.u}`, false);
        } else if (!c.weapons.includes(this.weapon)) {
          const g = this.gear.filter(g => g.b === c.start).sort((a, b) => b.r - a.r)[0];
          if (g) this.wear(`g:${g.u}`, false);
        }
        this.hearts = Math.min(this.hearts, this.maxHearts);
        Sfx.success();
        toast(`${c.emoji} ${tr(c.ko, c.en)}!`);
        if (Store.settings.lang === 'en') Speech.speak(`${c.en}!`, 'en'); else Speech.speak(`${c.ko}!`, 'ko');
        ov.remove();
        this.state = prev === 'card' ? 'play' : prev;
        this.renderHearts();
        this.renderXp();
        this.renderSkills();
        this.renderInventory();
        res();
      }));
    });
  },
  changeClass() {
    if (!Monsters.safeZone(Player.x, Player.y)) { Sfx.soft(); toast(tr('🏠 집 앞에서 바꿀 수 있어요', '🏠 Change it near home')); return; }
    this.closeBag(false);
    this.pickClass();
  },
  // 🧒 아이 모드 (이름마다): 자동 조준, 다쳐도 절반은 막음, 큰 스킬 단추 2개, 쓰러지면 그 자리에서
  toggleKid() {
    this.kid = !this.kid;
    Sfx.click();
    toast(this.kid ? tr('🧒 아이 모드 켬', '🧒 Kid mode on') : tr('🧑 아이 모드 끔', '🧑 Kid mode off'));
    this.showKid();
  },
  // ⚙️ 설정 창의 아이 모드 단추 (놀고 있을 때만 보인다)
  showKid() {
    const b = $('#btn-kid');
    b.classList.toggle('hidden', this.state !== 'play');
    b.classList.toggle('on', !!this.kid);
    b.innerHTML = `🧒<span>${tr('아이 모드', 'Kid mode')} ${this.kid ? 'ON' : 'OFF'}</span>`;
  },

  // ✨ 스킬 단추 (✋ 둘레). 아이 모드는 2개만 크게
  renderSkills() {
    let box = $('#skills');
    if (!box) {
      box = document.createElement('div');
      box.id = 'skills';
      $('#controls').appendChild(box);
      box.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-sk]');
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        Skills.use(Number(b.dataset.sk));
      });
    }
    // 생긴 스킬만 보인다
    box.innerHTML = (SKILLS[this.cls] || []).map((k, i) => (this.level < k.lv ? '' :
      `<button class="skill-btn s${i}" data-sk="${i}" aria-label="${k.en}"><span class="si">${k.icon}</span><i class="cd"></i><small>💧${Skills.cost(k)}</small><kbd>${SKILL_KEYS[i].slice(3)}</kbd></button>`)).join('');
    Skills.paint(true);
  },

  seen: new Set(), // 한 번이라도 얻은 아이템 (기록만. 제작대는 못 본 것도 모두 보여 준다)
  buffs: { speed: 0, light: 0, brave: 0 }, // 물약 힘이 끝나는 시각 (performance.now)
  // 가진 무기 종류 (무기 칸에 끼운 것)
  get weapons() { const g = gearOf(this.equip.weapon); return new Set(g ? [g.b] : []); },
  picked: null, // 고른 것 (무기 또는 블록). 블록을 다 놓으면 lastWeapon 으로 돌아간다
  lastWeapon: null, // 마지막으로 고른 무기 (없으면 가진 무기 중 제일 센 것)
  dig: { i: -1, n: 0 }, // 캐는 중인 칸과 친 횟수
  busy: false, // 칸 바꾸기 답을 기다리는 중
  hearts: CONFIG.MAX_HEARTS,
  lookIndex: 0,
  gender: null, // 'm' | 'f' (시작 화면에서 고른다)
  playerName: '',
  kills: 0,
  wasOnDoor: false,
  lastTime: 0,

  async init() {
    Store.loadSettings();
    console.log('[Game] 설정', Store.settings);
    Speech.init();
    Card.init();
    Forge.init();
    Input.init();
    Render.init();

    const msg = $('#title-msg');
    if (location.protocol === 'file:') {
      msg.textContent = '⚠️ 파일을 바로 열면 동작하지 않아요. README 의 로컬 서버 실행 방법을 따라 주세요. (python -m http.server 8000)';
      return;
    }
    try {
      await Promise.all([Words.load(), Sentences.load(), Book.load(), Cinema.load()]);
      if (!Words.all.length) throw new Error('단어가 없어요');
    } catch (err) {
      console.error('[Words] 불러오기 실패', err);
      msg.textContent = '⚠️ words.csv 를 불러오지 못했어요';
      return;
    }

    // 저장해 둔 세상이 있으면 이어서 (맵 + 바뀐 칸 + 가방), 없으면 새 세상
    const save = Store.get(KEYS.world, null);
    this.seed = BASE_SEED; // 🗺️ 혼자 할 때도 같은 기본 맵
    World.generate(this.seed);
    if (save) this.loadSave(save);
    Player.reset();
    Items.fill();
    Monsters.fill();
    for (const p of (save && save.pets) || []) Array.isArray(p) ? Monsters.spawnPet(p[0], p[1]) : Monsters.spawnPet(p);
    this.renderInventory();
    this.renderHearts();
    this.initMultiPanel();
    this.initLook();
    this.initName();
    this.initSave(!!save);

    this.state = 'title';
    const btn = $('#btn-start');
    btn.disabled = false;
    btn.addEventListener('click', () => (ONE_ROOM ? this.startShared() : this.start()));
    if (SERVER_CH) { this.keepAliveInBackground(); this.startServer(SERVER_CH); return; }
    if (MAIN_SRV) { this.keepAliveInBackground(); this.startMain(); return; }
    requestAnimationFrame(t => this.loop(t));
    this.keepAliveInBackground();
    this.initFullscreen();
    this.initTownTap();
    this.initBag();
    this.initHelp();
    this.initClickSound();
    this.initHome();
    this.initBuddy();
    Social.initVoice();
    Sfx.initVolume();
    Social.initWords();
    this.initRotate();
    this.autoResume();
  },

  // 모든 버튼에 '톡' 소리 (공격 버튼은 휘두르는 소리가 따로 있어서 뺀다)
  initClickSound() {
    for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => this.noteInput(), true); // 🕹️ 조작 시각 (오래 쉬었다 오면 퀴즈부터)
    addEventListener('pointerdown', e => {
      const b = e.target.closest && e.target.closest('button, .inv-slot.weapon');
      if (!b || b.disabled || b.id === 'btn-action') return;
      Sfx.unlock();
      Sfx.click();
    }, true);
  },

  async start() {
    if (!this.prepare()) return;
    Session.clear(); // 혼자 하기: 새로고침해도 방으로 가지 않는다
    await this.begin();
  },

  // 시작 버튼을 눌렀을 때 바로 (소리 권한은 누른 순간에 받아야 한다). 이름이 없으면 시작하지 않는다
  prepare() {
    if (this.state !== 'title' || !this.readName() || !this.readGender() || !this.readRoom()) return false;
    this.state = 'starting';
    Sfx.unlock();
    Speech.unlock();
    this.goFullscreen();
    return true;
  },

  // 폰 아래 버튼(뒤로/홈)을 덜 건드리게 전체 화면으로. 누른 순간에만 허락된다.
  // 실수로 빠져나가면 다음에 화면을 누를 때 다시 들어간다. 터치 화면(폰/태블릿)만: 노트북은 Esc 로 풀리고 클릭하면 다시 들어가 깜빡인다
  goFullscreen() {
    if (!matchMedia('(pointer: coarse)').matches) return;
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    this.wantFullscreen = true;
    if (document.fullscreenElement || document.webkitFullscreenElement) { this.lockLandscape(); return; }
    if (!req) return;
    try {
      const p = req.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => this.lockLandscape()).catch(() => {});
    } catch { /* 미지원 */ }
  },
  // 📱 휴대폰은 가로로만 (태블릿은 그대로). 전체 화면일 때만 허락되고, 안 되는 기기(아이폰)는 #rotate 안내가 가린다
  lockLandscape() {
    if (Math.min(screen.width, screen.height) > 600) return;
    try {
      const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape');
      if (p && p.catch) p.catch(() => {});
    } catch { /* 미지원 */ }
  },
  // 세로로 들고 있으면 옆으로 돌리라는 안내 (style.css #rotate). 누르면 전체 화면 + 가로 고정을 해 본다
  initRotate() {
    const el = $('#rotate');
    el.querySelector('b').textContent = tr('휴대폰을 옆으로 돌려 주세요!', 'Turn your phone sideways!');
    el.querySelector('small').textContent = tr('안 돌아가면 화면을 한 번 누르거나, 휴대폰의 회전 잠금을 풀어요', 'If it does not turn, tap here or turn off rotation lock');
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', e => { e.stopPropagation(); this.goFullscreen(); });
    matchMedia('(orientation: portrait)').addEventListener?.('change', () => Input.reset()); // 돌리는 동안 걷던 것은 멈춘다
  },

  // 마우스/손가락으로 마을 건물 · 사람 누르기 (조이스틱 자리는 손가락이면 조이스틱)
  initTownTap() {
    document.addEventListener('pointerdown', e => {
      if (this.state !== 'play' || e.button > 0) return;
      const onCanvas = e.target === Render.canvas || (e.pointerType === 'mouse' && e.target.id === 'joystick-zone');
      if (!onCanvas) return;
      const rc = Render.canvas.getBoundingClientRect();
      const wx = Render.camX + (e.clientX - rc.left) / Render.scale, wy = Render.camY + (e.clientY - rc.top) / Render.scale;
      if (Town.tap(wx, wy)) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  },

  initFullscreen() {
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' && this.wantFullscreen && this.state === 'play') this.goFullscreen();
    }, true);
  },

  async begin() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    $('#btn-start').disabled = true;
    await Promise.all([this.checkMic(), this.syncBag(), Book.open(this.playerName)]);
    $('#title').classList.add('hidden');
    $('#minimap').classList.remove('hidden');
    document.body.classList.add('playing');
    this.renderInventory();
    this.hearts = this.maxHearts; // ❤️ 들어오면 HP 가득 (가방을 받아 레벨이 정해진 뒤)
    this.renderHearts();
    this.state = 'play';
    this.playAt = performance.now(); // 들어온 직전에 받은 칸 변화는 알리지 않는다
    this.quizPending = !this.resuming; // 📝 게임을 시작하면 퀴즈부터 (새 버전으로 저절로 새로고침한 것은 빼고)
    this.resuming = false;
    this.lastInputT = Date.now(); this.quizT = 0;
    this.mp = MP_MAX;
    this.renderXp();
    this.renderSkills();
    Quests.render();
    if (!this.cls && !SERVER_CH) setTimeout(() => { if (!this.cls && this.state === 'play') { if (Buddy.on) { this.cls = 'knight'; this.renderXp(); this.renderSkills(); } else this.pickClass(); } }, 900);
    // 두둥! 바로 시작
    Sfx.dudung();
    Render.shake(0.3, 3);
  },

  // 캐릭터 이름: 머리 위에 보인다. 이 탭(새로고침해도 그대로)과 이 기기(새 탭의 처음 이름)에 저장
  initName() {
    const input = $('#name-input');
    input.maxLength = CONFIG.NAME_MAX;
    input.value = TabStore.get(KEYS.name, null) || Store.get(KEYS.name, '') || '';
    // 미리보기 캐릭터가 이름을 따라 바뀌게 (지율/해인)
    this.playerName = input.value.trim();
    input.addEventListener('input', () => { this.playerName = input.value.trim(); Render.drawLookPreview(); });
    this.initGender();
    // 글자를 칠 때 WASD/스페이스가 게임 조작으로 가지 않게
    input.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') input.blur();
    });
  },

  // 남자/여자: 이 탭과 이 기기에 저장. 고르기 전에는 시작하지 않는다
  initGender() {
    const g = TabStore.get(KEYS.gender, null) ?? Store.get(KEYS.gender, null);
    this.gender = g === 'm' || g === 'f' ? g : null;
    const show = () => {
      for (const b of document.querySelectorAll('.gender-btn')) b.classList.toggle('on', b.dataset.g === this.gender);
    };
    for (const b of document.querySelectorAll('.gender-btn')) b.addEventListener('click', () => {
      this.gender = b.dataset.g;
      Store.set(KEYS.gender, this.gender);
      TabStore.set(KEYS.gender, this.gender);
      show();
      Render.drawLookPreview();
      TitleScene.hop();
      Sfx.unlock();
      Sfx.pickup();
    });
    show();
  },

  readGender() {
    if (this.gender) return true;
    const box = $('#gender-pick');
    box.classList.remove('shake');
    void box.offsetWidth; // 애니메이션 다시 시작
    box.classList.add('shake');
    return false;
  },

  // 서버 번호 칸: 숫자 4자리 (0000 은 메인 서버 자리라 안 된다)
  initRoom() {
    const input = $('#room-input'), note = () => {
      const v = input.value;
      $('#mp-note').textContent = !this.roomOk(v) ? tr('🔢 서버 번호는 숫자 4자리예요', '🔢 The server number has 4 digits')
        : v === HOME_ROOM ? tr(`👥 모두 ${v} 방에서 같이 놀아요`, `👥 Everyone plays together in room ${v}`)
          : tr(`🌱 ${v} 은 다른 세상이에요. 처음 가면 레벨 1부터 새로 시작해요`, `🌱 ${v} is another world. The first visit starts at level 1`);
    };
    input.value = ONE_ROOM;
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 4); input.classList.remove('shake'); note(); });
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') input.blur(); });
    $('#mp-back').addEventListener('click', () => { Session.clear(); location.reload(); }); // 기다리다 그만두기
    note();
  },
  roomOk(v) { return /^\d{4}$/.test(v) && v !== '0000'; },
  readRoom() {
    const input = $('#room-input'), v = input.value;
    if (!this.roomOk(v)) {
      input.classList.remove('shake');
      void input.offsetWidth;
      input.classList.add('shake');
      input.focus();
      return false;
    }
    if (v !== ONE_ROOM) this.setRoom(v);
    return true;
  },
  // 들어갈 서버 번호를 바꾼다. 주소에도 적어서 새로고침(새 버전)해도 그 번호로
  setRoom(code) {
    ONE_ROOM = code;
    const u = new URL(location.href);
    if (code === HOME_ROOM) u.searchParams.delete('room'); else u.searchParams.set('room', code);
    history.replaceState(null, '', u);
    const bag = (Store.get(KEYS.world, null) || {}).bag;
    this.applyBag(bag && bag.ch === code ? bag : {}); // 캐릭터는 번호마다 따로 (서버 가방은 들어가면서 받는다)
  },

  readName() {
    const input = $('#name-input');
    const name = input.value.trim().slice(0, CONFIG.NAME_MAX);
    if (!name) {
      input.classList.remove('shake');
      void input.offsetWidth; // 애니메이션 다시 시작
      input.classList.add('shake');
      input.focus();
      return false;
    }
    this.playerName = name;
    Store.set(KEYS.name, name);
    TabStore.set(KEYS.name, name);
    return true;
  },

  // ---------- 저장: 이 기기의 세상(맵 + 바뀐 칸) + 가방 ----------
  // 여럿이 할 때 방장은 자기 세상을 그대로 방으로 열고, 손님은 가방만 저장한다 (손님의 세상은 그대로)
  loadSave(save) {
    // 맵 만드는 방법이 바뀌기 전 저장이면 바뀐 칸은 버린다 (다른 맵에 붙으면 엉망이 된다). 가방은 그대로
    if (save.gen === WORLD_GEN) World.applyEdits(World.remapEdits(save.edits, save.w || 120));
    else console.log('[Save] 맵이 새로 바뀌어서 예전에 바꾼 칸은 버림');
    Monsters.luck = save.luck || 0;
    Monsters.nextEagleAt = save.nextEagleAt || CONFIG.LUCK_FOR_BOSS;
    // 🗺️ 새 기본 맵이거나 다른 채널 가방이면 처음부터 (채널마다 캐릭터가 따로)
    const fresh = save.gen !== WORLD_GEN;
    this.applyBag(!fresh && save.bag && save.bag.ch === ONE_ROOM ? save.bag : {});
    Monsters.kills = fresh ? 0 : save.monsterKills || 0;
    Monsters.nextBossAt = (!fresh && save.nextBossAt) || CONFIG.BOSS_AFTER_KILLS;
    Town.load(fresh ? null : save.town);
    console.log(`[Save] 불러옴: 바뀐 칸 ${Object.keys(save.edits || {}).length}개`);
  },

  // 가방 (아이템, 무기, 손에 든 것, 잡은 수) 을 지금 것으로 바꾼다
  applyBag(bag = {}) {
    if (bag.v !== BAG_V) bag = {}; // 아이템 체계가 바뀌었다: 새 가방으로
    this.inventory = {};
    for (const [type, n] of Object.entries(bag.inventory || {})) if (ITEMS[type] && n > 0) this.inventory[type] = n;
    this.seen = new Set((bag.seen || []).filter(id => ITEMS[id]));
    for (const id of Object.keys(this.inventory)) this.seen.add(id);
    this.gear = (Array.isArray(bag.gear) ? bag.gear : []).filter(g => g && g.u && baseDef(g.b) && RARITY[g.r] && g.s);
    this.equip = {};
    for (const [slot, id] of Object.entries(bag.equip || {})) { const d = isGear(id) && itemDef(id); if (d && d.slot === slot) this.equip[slot] = id; }
    // 예전 가방 (장비 통합 전, v139 까지): 가진 무기, 입은 옷, 가방의 옷/방패를 보통 등급 장비로 바꾼다
    if (!bag.gv) {
      const conv = b => { const g = makeGear(0, b); this.gear.push(g); return `g:${g.u}`; };
      const ws = (bag.weapons || []).filter(id => WEAPONS[id] && id !== 'hand').sort((a, b) => WEAPONS[b].power - WEAPONS[a].power);
      ws.forEach((id, i) => { const gid = conv(id); if (!i) this.equip.weapon = gid; });
      for (const [slot, id] of Object.entries(bag.equip || {})) if (ITEMS[id] && ITEMS[id].slot === slot && !this.equip[slot]) this.equip[slot] = conv(id);
      for (const id of Object.keys(this.inventory)) {
        if (!ITEMS[id].slot) continue;
        for (let i = 0; i < Math.min(3, this.inventory[id]); i++) { const gid = conv(id); if (!this.equip[ITEMS[id].slot]) this.equip[ITEMS[id].slot] = gid; }
        delete this.inventory[id];
      }
    }
    for (const id of Object.keys(this.inventory)) if (ITEMS[id].slot) delete this.inventory[id]; // 옷은 이제 가방에 쌓이지 않는다
    {
      const on = new Set(Object.values(this.equip)), loose = this.gear.filter(g => !on.has(`g:${g.u}`));
      if (loose.length > GEAR_MAX) this.gear = [...this.gear.filter(g => on.has(`g:${g.u}`)), ...loose.slice(0, GEAR_MAX)];
    }
    this.quick = Array.isArray(bag.quick) && bag.quick.length ? bag.quick.filter(id => typeof id === 'string').slice(0, QUICK_MAX) : null;
    this.picked = holdable(bag.picked) ? bag.picked : null;
    this.lastWeapon = WEAPONS[bag.lastWeapon] ? bag.lastWeapon : null;
    this.kills = bag.kills || 0;
    this.level = Math.min(LEVEL_MAX, Math.max(1, bag.lv | 0 || 1));
    this.xp = Math.max(0, bag.xp | 0);
    this.cls = CLASSES[bag.cls] ? bag.cls : null;
    this.kid = !!bag.kid;
    for (const p of bag.farm || []) { const o = p && OLD_CROPS[p.c]; if (o) this.inventory[o.give] = (this.inventory[o.give] | 0) + o.n; } // 예전 밭에 심어 둔 것
    // 🐾 예전 (v173 까지) 내 우리: 공동 우리로 옮길 때까지 가방에 둔다 (Village.migratePen)
    this.oldPen = (bag.pen || []).map(p => penNorm(p && p.id || penId(), p)).filter(Boolean);
    this.quests = (bag.quests || []).filter(q => q && NPCS[q.npc] && q.npc !== 'granny' && (RAIDS_ON || !(q.k === 'act' && ['raid', 'fix'].includes(q.t)))).slice(0, QUEST_MAX);
    this.bagJson = JSON.stringify(this.bagItems());
    this.bagT = bag.t || 0;
  },

  bagItems() {
    return { v: BAG_V, gv: 2, inventory: this.inventory, equip: this.equip, gear: this.gear || [], quick: this.quick, seen: [...this.seen], picked: this.picked, lastWeapon: this.lastWeapon, kills: this.kills, lv: this.level, xp: this.xp, cls: this.cls, kid: this.kid, pen: this.oldPen || [], quests: this.quests };
  },

  // 가방 + 누구 것인지(owner: 이름) + 마지막으로 바뀐 때(t). 바뀌었을 때만 t 를 새로
  bagData() {
    const items = this.bagItems(), json = JSON.stringify(items);
    if (json !== this.bagJson) { this.bagJson = json; this.bagT = Date.now(); }
    return { ...items, owner: bagKey(this.playerName), ch: ONE_ROOM, t: this.bagLoose ? 0 : this.bagT };
  },

  // 시작할 때: 서버에 같은 이름의 가방이 있으면 이어서 한다 (이 기기 가방이 그 이름 것이고 더 나중 것이면 이 기기 것).
  // 서버에 없으면 이 기기 가방이 그 이름 것(또는 이름 없는 예전 저장)일 때만 가져가고, 다른 이름 것이면 빈 가방으로
  async syncBag() {
    const local = (Store.get(KEYS.world, null) || {}).bag || {};
    const key = bagKey(this.playerName), mine = local.owner === key && local.ch === ONE_ROOM; // 🗺️ 이 채널의 이 이름 가방만
    const cloud = await Cloud.load(this.playerName);
    this.bagLoose = !cloud && !mine; // 서버 가방을 못 받았고 이 기기에도 없다: 임시 가방 (다음에 서버 가방을 덮지 않는다)
    if (!cloud) return; // 연결 안 됨: 이 기기 가방 그대로
    const remote = cloud.bag;
    if (remote && !(mine && (local.t || 0) > (remote.t || 0))) {
      this.applyBag(remote);
      console.log('[Cloud] 서버 가방으로 이어서');
    } else if (!remote && !mine) {
      this.applyBag({});
      console.log('[Cloud] 새 이름: 빈 가방');
    }
    Cloud.save(this.bagData());
  },

  writeSave() {
    if (SERVER_CH) { Multi.saveRoomWorld(); return; }
    if (this.state === 'loading' || this.state === 'title' || this.state === 'starting') return;
    const old = Store.get(KEYS.world, null) || {};
    const bag = this.bagData();
    Cloud.save(bag);
    if (Multi.isGuest) { Store.set(KEYS.world, { ...old, bag }); return; }
    Store.set(KEYS.world, {
      gen: WORLD_GEN, seed: this.seed, edits: World.edits(), bag, pets: Monsters.myPets(),
      monsterKills: Monsters.kills, nextBossAt: Monsters.nextBossAt, w: World.w,
      luck: Monsters.luck, nextEagleAt: Monsters.nextEagleAt, town: Multi.online ? old.town : Town.prog,
    });
  },

  // 시작 화면의 🌱 새 세상: 한 번 누르면 ❗ 로 바뀌고, 3초 안에 한 번 더 누르면 지우고 새로 시작
  initSave(hasSave) {
    setInterval(() => this.writeSave(), CONFIG.SAVE_MS);
    addEventListener('pagehide', () => this.writeSave());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.writeSave(); });
    const btn = $('#btn-new');
    btn.classList.toggle('hidden', !hasSave);
    let armed = 0;
    btn.addEventListener('click', () => {
      if (performance.now() - armed < 3000) {
        try { localStorage.removeItem(KEYS.world); } catch { /* 저장 불가 */ }
        location.reload();
        return;
      }
      armed = performance.now();
      btn.textContent = '❗';
      btn.classList.add('armed');
      setTimeout(() => { btn.textContent = '🌱'; btn.classList.remove('armed'); }, 3000);
    });
  },

  // 캐릭터 모양: 처음엔 무작위, 이 기기에 저장. 🎨 로 다음 모양
  initLook() {
    const saved = TabStore.get(KEYS.look, null) ?? Store.get(KEYS.look, null);
    this.lookIndex = Number.isInteger(saved) && saved >= 0 && saved < LOOKS.length
      ? saved : Math.floor(Math.random() * LOOKS.length);
    Store.set(KEYS.look, this.lookIndex);
    TabStore.set(KEYS.look, this.lookIndex);
    Render.drawLookPreview();
    TitleScene.init();
    $('#btn-look').addEventListener('click', () => {
      this.lookIndex = (this.lookIndex + 1) % LOOKS.length;
      Store.set(KEYS.look, this.lookIndex);
      TabStore.set(KEYS.look, this.lookIndex);
      Render.drawLookPreview();
      TitleScene.hop();
      Sfx.unlock();
      Sfx.pickup();
    });
  },

  // 시작 화면의 👥: 🏠 방 만들기 / 번호 입력 후 ▶ 참가
  initMultiPanel() {
    const panel = $('#mp-panel'), input = $('#mp-code'), msg = $('#mp-msg');
    $('#btn-multi').disabled = false;
    $('#btn-multi').addEventListener('click', () => panel.classList.toggle('hidden'));
    $('#btn-host').addEventListener('click', () => this.startHost());
    $('#btn-join').addEventListener('click', () => this.startGuest(input.value.trim()));
    input.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') this.startGuest(input.value.trim()); });
    // 들어갈 방 번호: 주소의 ?join=1234, 없으면 지난번에 들어갔던 방 (새로고침해도 ▶ 한 번이면 다시 들어간다)
    const code = new URLSearchParams(location.search).get('join') || (Store.get(KEYS.room, {}) || {}).join;
    if (/^\d{4}$/.test(code || '')) { input.value = code; panel.classList.remove('hidden'); }
    this.mpMsg = text => { msg.textContent = text === '⏳' ? `⏳ ${tr('세상에 들어가는 중…', 'Entering the world…')}` : text; $('#title').classList.toggle('going', !!text && !text.startsWith('⚠️')); };
    if (ONE_ROOM) {
      // 지금은 모두 한 방: 버튼은 보이되 회색으로 누를 수 없게, ▶ 만 누르면 된다고 적어 둔다
      for (const el of [$('#btn-multi'), $('#btn-host'), $('#btn-join'), input]) { el.disabled = true; el.classList.add('off'); }
      input.value = ONE_ROOM;
      panel.classList.remove('hidden');
      panel.classList.add('one-room');
      $('#title').classList.add('one-room');
      this.initRoom();
    }
  },

  async startHost() {
    if (!this.prepare()) return;
    this.mpMsg('⏳');
    try {
      await Multi.startHost();
    } catch (err) {
      console.warn('[Multi] 방 만들기 실패', err);
      this.mpMsg('⚠️ 연결 실패');
      this.state = 'title';
      return;
    }
    await this.begin();
  },

  // 서버로 켜기: 캐릭터 없이 채널을 돌린다. 실패하면 (인터넷 끊김 등) 10초 뒤 다시
  async startServer(code) {
    this.state = 'server';
    this.playerName = '🖥️';
    Player.x = Player.y = -1e5; // 동물/아이템 놓을 때 피하지 않게 멀리
    document.title = `Baby Craft 서버 ${code}`;
    $('#title').classList.add('hidden');
    try {
      await Multi.startServer(code);
    } catch (err) {
      console.error('[Server] 시작 실패 → 10초 뒤 다시', err);
      setTimeout(() => location.reload(), 10000);
    }
  },

  // 🖥️ 메인 서버: 기본 맵을 갖고 있다가 rooms/0000/base 에 올린다 (바뀌었을 때만). 켜진 채널 서버 목록을 기록에 남긴다.
  // 게임 파일이 새 버전이 되면 (기본 맵이 바뀌었을 수 있다) 저절로 새로 켠다
  async startMain() {
    this.state = 'server';
    document.title = 'Baby Craft 메인 서버';
    $('#title').classList.add('hidden');
    try {
      const Net = await import(NET_URL);
      World.generate(BASE_SEED);
      const mine = World.packBase(), have = await Net.loadBase();
      if (!have || have.gen !== mine.gen || have.hash !== mine.hash) { await Net.saveBase({ ...mine, v: GAME_V }); console.log(`[Main] 기본 맵 올림 (gen ${mine.gen}, ${Math.round(mine.data.length / 1024)}KB)`); }
      else console.log('[Main] 기본 맵 그대로', mine.hash);
      let last = '';
      Net.onChannels(list => {
        const s = Object.entries(list).map(([c, i]) => `${c}(v${i.v} · ${i.n}명${i.bh && i.bh !== mine.hash ? ' · ⚠️맵 다름' : ''})`).join(', ') || '없음';
        if (s !== last) { last = s; console.log('[Main] 켜진 채널:', s); }
      });
      this.hostChannels(Net);
      setInterval(async () => {
        try {
          const html = await (await fetch(`index.html?t=${Date.now()}`, { cache: 'no-store' })).text();
          const v = Number((html.match(/game\.js\?v=(\d+)/) || [])[1]);
          if (v > GAME_V) { console.log(`[Main] 새 버전 ${v}: 새로 켬`); location.reload(); }
        } catch { /* 다음에 다시 */ }
      }, 30000);
    } catch (err) {
      console.error('[Main] 시작 실패 → 10초 뒤 다시', err);
      setTimeout(() => location.reload(), 10000);
    }
  },

  // 🖥️ 메인 서버: 사람이 찾는 번호의 채널 서버를 이 창 안에 (iframe) 연다. 한꺼번에 EXTRA_MAX 개까지, 3분 동안 아무도 없으면 닫는다.
  // 1111 과 따로 켜 둔 채널 (start-server -Channels) 은 건드리지 않는다
  hostChannels(Net) {
    const EXTRA_MAX = 3, IDLE_MS = 3 * 60 * 1000, KEY = 'bc.mainCh', open = new Map(); // open: 번호 → { el, seen: 사람이 있던 때 }
    let others = [];
    const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify([...open.keys()])); } catch { /* 저장 불가 */ } };
    const start = code => {
      const el = document.createElement('iframe');
      el.src = `index.html?server=${code}&t=${Date.now()}`;
      el.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:200px;opacity:0;pointer-events:none';
      document.body.appendChild(el);
      open.set(code, { el, seen: Date.now() });
      keep();
      console.log(`[Main] 채널 ${code} 엶 (${open.size}/${EXTRA_MAX})`);
    };
    Net.onChannels(list => { others = Object.keys(list).filter(c => !open.has(c)); });
    Net.onWant(async code => {
      if (!/^\d{4}$/.test(code) || code === '0000' || code === HOME_ROOM || open.has(code) || others.includes(code)) return false;
      if (await Net.peek(code)) return false; // 이미 누가 돌리고 있다
      if (open.has(code)) return false;
      if (open.size >= (this.extraMax || EXTRA_MAX)) return true;
      start(code);
      return false;
    });
    // 새 버전으로 다시 켜졌으면 열려 있던 것을 이어서
    try { for (const c of JSON.parse(sessionStorage.getItem(KEY) || '[]')) if (/^\d{4}$/.test(c) && open.size < EXTRA_MAX) start(c); } catch { /* 없음 */ }
    setInterval(async () => {
      for (const [code, o] of [...open]) {
        const M = o.el.contentWindow && o.el.contentWindow.BC && o.el.contentWindow.BC.Multi;
        if (M && M.mode === 'host' && M.visiblePeers().length) o.seen = Date.now();
        if (Date.now() - o.seen < (this.idleMs || IDLE_MS)) continue;
        try { if (M && M.mode === 'host') await M.closeServer(); } catch (err) { console.warn('[Main] 채널 닫기', code, err); }
        o.el.remove();
        open.delete(code);
        keep();
        console.log(`[Main] 채널 ${code} 닫음 (아무도 없음)`);
      }
    }, 5000);
  },

  // ▶: 모두 한 방으로. 연결이 안 되면 혼자 논다
  async startShared() {
    if (!this.prepare()) return;
    this.mpMsg('⏳');
    let last = null;
    for (let i = 0; i < 4; i++) {
      try {
        await Multi.startShared();
        last = null;
        break;
      } catch (err) {
        last = err;
        console.warn(`[Multi] 한 방 연결 실패 (${i + 1}/4)`, err);
        Multi.report('join', err);
        this.mpMsg(`📴 ${tr('다시 연결하는 중', 'Reconnecting')} (${i + 1}/3)… ${errText(err)}`);
        await delay(3000);
      }
    }
    if (last) {
      // 그래도 안 되면 혼자 논다. 왼쪽 위에 빨간 📴 와 오류를 남겨서 알 수 있게
      Session.clear();
      Multi.badgeCode = tr('혼자', 'Solo');
      Multi.roomGone = true;
      $('#room-badge').classList.remove('hidden');
      Multi.renderBadge();
      toast(`📴 ${tr('서버 연결 실패', 'Could not connect')}: ${errText(last)}`);
    }
    await this.begin();
    if (last) this.retryShared();
  },

  // 📴 혼자 노는 중 (연결 실패): 10초마다 서버를 찾아보고, 찾으면 저장하고 새로고침해서 그 채널로 (와이파이가 잠깐 끊겼던 것)
  // 카드 · 제작대 · 창이 열려 있을 때는 기다렸다가 놀고 있을 때만
  async retryShared() {
    for (let n = 1; ; n++) {
      await delay(10000);
      try {
        // 처음 불러오기에 실패한 모듈은 브라우저가 실패를 기억할 수 있어서 주소를 바꿔 다시
        const Net = await import(n === 1 ? NET_URL : `${NET_URL}${NET_URL.includes('?') ? '&' : '?'}r=${n}`);
        const h = await Promise.race([Net.peek(ONE_ROOM), delay(6000).then(() => null)]);
        if (!h) continue;
      } catch (err) { continue; }
      while (this.state !== 'play') await delay(1000);
      console.log('[Multi] 서버를 다시 찾음 → 채널로', ONE_ROOM);
      toast(`🔌 ${tr('서버에 다시 연결해요', 'Reconnecting to the server')} (${ONE_ROOM})`);
      this.writeSave();
      Session.set({ mode: 'shared', code: ONE_ROOM });
      await delay(1500);
      Session.reload();
      return;
    }
  },

  async startGuest(code) {
    if (this.state !== 'title') return;
    if (!/^\d{4}$/.test(code)) { this.mpMsg('🔢 ????'); return; }
    if (!this.prepare()) return;
    this.mpMsg('⏳');
    try {
      await Multi.startGuest(code);
    } catch (err) {
      console.warn('[Multi] 참가 실패', err);
      this.mpMsg(err.message === 'no-room' ? '❌ 방이 없어요' : '⚠️ 연결 실패');
      this.state = 'title';
      return;
    }
    await this.begin();
  },

  // 🤝: 켤 때 "누구랑 놀아줄까요?" (처음엔 지율이 골라져 있어서 ✅/Enter 한 번이면 된다). 끌 때는 바로
  initBuddy() {
    const box = $('#buddy-pick'), list = $('#buddy-pick-names');
    let names = [], sel = 0, back = null;
    const mark = () => list.querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === sel));
    const close = () => {
      box.classList.add('hidden');
      if (this.state === 'menu') this.state = back;
    };
    const ok = () => {
      close();
      Buddy.toggle(names[sel]);
    };
    $('#btn-buddy').addEventListener('click', () => {
      if (Buddy.on) { Buddy.toggle(); return; }
      if (this.state !== 'play') return;
      back = this.state;
      this.state = 'menu';
      Input.reset();
      this.closeBag(false);
      this.closeTalk(false);
      // 지율 먼저, 그다음 지금 방에 있는 사람들
      names = [...new Set([BUDDY_DEFAULT, ...Multi.visiblePeers().map(p => p.name).filter(Boolean)])];
      sel = 0;
      $('#buddy-pick-text').textContent = tr('누구랑 놀아줄까요?', 'Who should I play with?');
      list.innerHTML = '';
      names.forEach((name, i) => {
        const b = document.createElement('button');
        b.className = 'buddy-name';
        const here = Multi.visiblePeers().some(p => p.name === name);
        b.textContent = here ? name : `${name} 💤`; // 💤: 아직 안 들어옴 (들어오면 그때부터 같이 논다)
        b.addEventListener('click', () => { sel = i; mark(); Sfx.click(); });
        list.appendChild(b);
      });
      mark();
      box.classList.remove('hidden');
    });
    $('#btn-buddy-yes').addEventListener('click', ok);
    $('#btn-buddy-no').addEventListener('click', close);
    // 키보드: ←→ 사람 고르기, Enter/스페이스 = ✅, Esc = ❌
    addEventListener('keydown', e => {
      if (box.classList.contains('hidden')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (['ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW'].includes(e.code)) { sel = (sel - 1 + names.length) % names.length; mark(); Sfx.click(); }
      else if (['ArrowRight', 'KeyD', 'ArrowDown', 'KeyS'].includes(e.code)) { sel = (sel + 1) % names.length; mark(); Sfx.click(); }
      else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { Sfx.click(); ok(); }
      else if (e.code === 'Escape' || e.code === 'KeyQ') { Sfx.click(); close(); }
    }, true);
  },

  // 왼쪽 위 🏠: 한 번 묻고 처음 화면(이름 입력)으로. 저장하고 방에서 나간 다음 새로 불러온다
  initHome() {
    const box = $('#home-confirm'), yes = $('#btn-home-yes'), no = $('#btn-home-no');
    let back = null, sel = 1; // 처음엔 ❌ 를 가리킨다 (실수로 나가지 않게)
    const mark = () => { yes.classList.toggle('sel', sel === 0); no.classList.toggle('sel', sel === 1); };
    const close = () => {
      box.classList.add('hidden');
      if (this.state === 'menu') this.state = back;
    };
    const go = () => {
      this.writeSave();
      Session.clear();
      location.reload();
    };
    $('#btn-home').addEventListener('click', () => {
      if (this.state !== 'play') return;
      back = this.state;
      this.state = 'menu';
      Input.reset();
      this.closeBag(false);
      $('#home-confirm-text').textContent = Store.settings.lang === 'en' ? 'Go back to the start?' : '처음 화면으로 갈까요?';
      sel = 1;
      mark();
      box.classList.remove('hidden');
    });
    yes.addEventListener('click', go);
    no.addEventListener('click', close);
    // 키보드: ←→ 고르기, 스페이스/엔터, Esc/Q 는 ❌
    addEventListener('keydown', e => {
      if (box.classList.contains('hidden')) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { sel = 1 - sel; mark(); Sfx.click(); }
      else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { Sfx.click(); if (sel === 0) go(); else close(); }
      else if (e.code === 'Escape' || e.code === 'KeyQ') { Sfx.click(); close(); }
    }, true);
  },

  // 게임이 스스로 새로고침했고 (새 버전, 새 맵) 그 전에 여럿이 하기 중이었으면 시작 화면 없이 그 방으로 바로 (방장은 같은 번호로 다시 열고,
  // 손님은 방이 열릴 때까지 기다린다). 사람이 F5 하면 시작 화면 (이름은 이 탭 이름이 채워져 있다). 소리는 브라우저 규칙상 첫 키/터치 뒤부터 난다
  async autoResume() {
    const s = Session.get();
    if (!Session.takeResume() || !s || !/^\d{4}$/.test(s.code || '') || !$('#name-input').value.trim()) return;
    $('#title').classList.add('going'); // 이름 칸 없이 '들어가는 중' 만
    this.resuming = true; // 게임이 스스로 새로고침 (새 버전): 시작 퀴즈는 건너뛴다
    addEventListener('pointerdown', () => { Sfx.unlock(); Speech.unlock(); }, { once: true, capture: true });
    addEventListener('keydown', () => { Sfx.unlock(); Speech.unlock(); }, { once: true, capture: true });
    $('#mp-panel').classList.remove('hidden');
    if (ONE_ROOM) { await this.startShared(); return; }
    if (s.mode === 'host') { await this.startHost(); return; }
    $('#mp-code').value = s.code;
    for (let i = 0; i < 40 && this.state === 'title'; i++) {
      await this.startGuest(s.code);
      if (this.state !== 'title') return;
      this.mpMsg(`⏳ ${s.code}`); // 방이 아직 안 열림 (방장도 새로고침 중): 잠깐 뒤 다시
      await delay(3000);
    }
  },

  // 시작할 때 한 번 마이크 권한을 받아 둔다 (카드 도중에 권한 창이 뜨지 않게)
  async checkMic() {
    if (!Store.settings.stt) return this.setTapMode('disabled');
    if (!Speech.SR) return this.setTapMode('unsupported');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return this.setTapMode('insecure-context');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(tr => tr.stop());
      console.log('[Speech] 마이크 사용 가능');
    } catch (err) {
      this.setTapMode(`mic-denied:${err.name}`);
    }
  },

  setTapMode(reason) {
    if (this.tapMode) return;
    this.tapMode = true;
    this.tapReason = reason;
    console.warn('[Speech] 탭 모드로 전환:', reason);
    Card.toTap();
  },

  hitStop(sec) { this.stopLeft = Math.max(this.stopLeft || 0, sec); },

  loop(ts) {
    // 다음 장면을 먼저 예약한다: 한 장면에서 오류가 나도 게임이 멈추지 않게 (오류는 콘솔에, 같은 것은 한 번만)
    requestAnimationFrame(t => this.loop(t));
    const t0 = performance.now();
    try {
      this.step(ts);
      if (!Cinema.on && !Aquarium.on) Render.draw(ts / 1000); // 🎬 영화관 안에서는 마을을 그리지 않는다 (영상이 끊기지 않게)
      if (Card.active) Card.el.mic.style.setProperty('--level', Meter.read().toFixed(2));
    } catch (e) {
      const k = String(e && e.message);
      if (!(this.loopErrs || (this.loopErrs = new Set())).has(k)) { this.loopErrs.add(k); console.error('[Loop]', e); }
    }
    try { Perf.frame(ts, performance.now() - t0); } catch { /* 재기 실패는 게임에 영향 없게 */ }
  },

  // 지난 시간만큼 게임을 진행한다. 0.05초씩 나눠서 움직여 벽을 뚫지 않게 한다
  step(ts) {
    let left = Math.min(1, (ts - (this.lastTime || ts)) / 1000);
    this.lastTime = ts;
    Multi.tick(left);
    // ⚔️ 멈칫 (히트스톱): 때린 순간 아주 잠깐 세상이 멈춘다 (숫자/반짝이는 그대로 움직인다)
    if (this.stopLeft > 0) {
      const st = Math.min(this.stopLeft, left);
      this.stopLeft -= st;
      Floaters.update(st);
      Particles.update(st);
      left -= st;
    }
    while (left > 0) {
      const dt = Math.min(0.05, left);
      left -= dt;
      this.update(dt);
      Floaters.update(dt);
      Particles.update(dt);
      Toss.update(dt);
      Loot.update(dt);
    }
  },

  // 여럿이 할 때 이 탭이 안 보이면(다른 탭/앱) 화면 그리기가 멈춘다. 그래도 다른 사람과 통신은 계속한다
  // 크롬은 숨은 탭의 setInterval 을 5분 뒤부터 1분에 한 번만 돌린다 (방장이면 동물이 멈추고 안 쓰러진다).
  // Worker 타이머는 그렇게 느려지지 않아서, Worker 가 0.25초마다 깨워 준다 (안 되면 setInterval)
  keepAliveInBackground() {
    const tick = () => { if ((document.hidden || SERVER_CH) && Multi.online) this.step(performance.now()); };
    try {
      const src = 'setInterval(() => postMessage(0), 250);';
      const worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = tick;
    } catch (err) {
      console.warn('[Game] Worker 안 됨 → setInterval', err);
      setInterval(tick, 250);
    }
  },

  update(dt) {
    const playing = this.state === 'play';
    if (playing) Skills.update(dt);
    Pen.update(dt);
    if (playing && Buddy.on) Buddy.update(dt);
    if (playing) this.tickQuiz(dt);
    if (playing) Player.update(dt);
    else Player.moving = false;
    // 세상(아이템, 몬스터)은 방장/혼자 기기가 돌린다. 혼자 할 때는 카드/제작 중에 멈추고,
    // 여럿이 할 때는 다른 사람이 계속 놀 수 있게 계속 돌린다. 손님 기기는 받아서 그리기만 한다
    if (!Multi.isGuest && (playing || Multi.isHost)) {
      Items.respawn();
      // ❄️ 얼음 맞은 몹은 느리게 (움직인 만큼의 40%만)
      const slow = Monsters.list.filter(m => m.slowT > 0).map(m => [m, m.x, m.y]);
      Monsters.update(dt);
      for (const [m, px, py] of slow) { m.slowT -= dt; m.x = px + (m.x - px) * 0.4; m.y = py + (m.y - py) * 0.4; }
      Raid.update(dt);
    }
    if (playing || Multi.online) Towers.update(dt);
    Raid.paint();
    if (playing || Multi.online) Monsters.updateArrows(dt);
    // 보스, 모자란 동물, 네잎클로버: 방장/혼자/서버 기기 (여럿이 할 때는 카드 중에도)
    if (!Multi.isGuest && (playing || Multi.isHost)) {
      if (!Monsters.bossSpawned && Monsters.kills >= Monsters.nextBossAt) Monsters.spawnBoss();
      Monsters.upkeep(dt);
    }
    if (this.state !== 'play') return; // 화살로 처치해서 상태가 바뀌었을 수 있다
    Items.pickup();
    this.checkRegion(dt);
    this.checkPortal(dt);
    this.checkMaze();
    this.updateFish(dt);
    this.updatePlanting(dt);
    this.checkStation();
    FarmDog.update(dt); Town.check(); this.renderAction();
    Monsters.touch();
    if (this.state !== 'play') return; // 다쳐서 기절했을 수 있다
    const onDoor = World.tileAtPx(Player.x, Player.y) === TILE.DOOR;
    if (onDoor && !this.wasOnDoor && !Buddy.on) this.enterHome();
    this.wasOnDoor = onDoor;
    if (this.state === 'play') Cinema.check();
  },

  onAction() {
    if (this.state === 'title') { this.start(); return; }
    if (this.state === 'card') { Card.tapPass(); return; }
    if (this.state === 'play' && Player.swingT <= 0.1) {
      if (Town.near && !Monsters.anyInFront()) { Town.open(Town.near); return; }
      Player.swingT = 0.25;
      if (this.heldBlock) { this.place(); return; }
      if (this.heldFood) { if (!this.plantFood()) this.throwFood(); return; }
      if (this.heldPotion) { this.drink(this.heldPotion); return; }
      if (this.castLine()) return;
      Sfx.swing();
      const t = this.digTile();
      if (t && !Monsters.anyInFront() && !(this.kid && Monsters.nearFoe(Player.x, Player.y, 2.6 * T))) this.digAt(t.x, t.y);
      else { if (!Monsters.anyInFront()) this.notYet(this.frontTile()); Monsters.attack(); }
    }
  },

  // ---------- 🎣 낚시 (섬마을, 낚시집을 지은 뒤) ----------
  caught: null, // { type, x, y, side, age } 낚아서 날아오는 것
  fish: null, // { x, y: 찌 (px), px, py: 던진 자리, t: 남은 시간, bite }
  // ✋: 던지기 / ❗ 일 때 당기기. 낚시를 했으면 true (바다를 보고 있지 않거나 몹이 앞에 있으면 false)
  castLine() {
    if (Buddy.on || World.stageAtPx(Player.x, Player.y) !== MAP.ISLE || !Town.built('fishing')) return false;
    const f = this.frontTile(), tt = World.tile(f.x, f.y);
    if (tt !== TILE.WATER && tt !== TILE.SEA) return false;
    if (this.caught) return true; // 끌어올리는 중
    if (this.fish) {
      const o = this.fish;
      if (o.age < FISHING.fly) return true; // 아직 날아가는 중
      this.fish = null;
      if (o.bite) this.landFish(o); else { Sfx.soft(); toast(tr('찌가 물속으로 쑥 들어갈 때까지 기다려요', 'Wait until the float goes under')); }
      return true;
    }
    const [fx, fy] = FACING[Player.dir];
    // 되도록 멀리, 꼭 물 위에 (좁은 수로에서는 가까이)
    const at = d => ({ x: Player.x + fx * T * d, y: Player.y + fy * T * d }), wet = p => [TILE.WATER, TILE.SEA].includes(World.tile(Math.floor(p.x / T), Math.floor(p.y / T)));
    const to = [2.3, 2, 1.7, 1.4, 1.1].map(at).find(wet) || { x: (f.x + 0.5) * T, y: (f.y + 0.5) * T };
    const t = randFloat(...FISHING.wait) + FISHING.fly;
    // 물기 전에 한두 번 톡톡 (nibs: 남은 시간이 이만큼일 때)
    this.fish = { ...to, px: Player.x, py: Player.y, side: fx || 1, t, wait: t, bite: false, age: 0, nibT: -9, biteT: 0, nibs: t > 2.6 ? [t * 0.5, 0.6] : [0.6] };
    Sfx.cast();
    return true;
  },
  splash(x, y, n) { Particles.add(x, y, n, { speed: [15, 60], life: [0.3, 0.65], colors: ['#e1f5fe', '#81d4fa', '#ffffff'], size: 2, gravity: 230, up: 65 }); },
  updateFish(dt) {
    const g = this.caught;
    if (g) { g.age += dt; if (g.age >= FISHING.pull) { this.caught = null; this.getFish(g.type); } }
    const f = this.fish;
    if (!f) return;
    if (Math.hypot(Player.x - f.px, Player.y - f.py) > 6) { this.fish = null; return; } // 움직이면 그만
    const old = f.age;
    f.age += dt;
    if (old < FISHING.fly && f.age >= FISHING.fly) { Sfx.plop(); this.splash(f.x, f.y, 10); }
    f.t -= dt;
    if (f.bite && f.age - f.biteT > 0.42) { f.biteT = f.age; Sfx.thrash(); this.splash(f.x + randFloat(-4, 4), f.y, 6); }
    if (!f.bite && f.nibs.length && f.t <= f.nibs[0]) { f.nibs.shift(); f.nibT = f.age; Sfx.nibble(); this.splash(f.x, f.y, 2); }
    if (f.t > 0) return;
    if (f.bite) { this.fish = null; Sfx.plop(); Sfx.soft(); this.splash(f.x, f.y, 5); toast(tr('🐟 놓쳤어요! 또 해 봐요', '🐟 It got away! Try again')); return; }
    f.bite = true; f.biteT = f.biteAt = f.age;
    f.t = this.kid ? FISHING.biteKid : FISHING.bite;
    Sfx.bite(); this.splash(f.x, f.y, 14);
  },
  // 낚았다: 물에서 튀어 올라 나에게 날아온 다음 (caught) 가방에
  landFish(o) {
    let r = Math.random() * FISHING.loot.reduce((a, [, w]) => a + w, 0), type = FISHING.loot[0][0];
    for (const [k, w] of FISHING.loot) { r -= w; if (r <= 0) { type = k; break; } }
    this.caught = { type, x: o.x, y: o.y, side: o.side, age: 0 };
    Sfx.reel(); this.splash(o.x, o.y, 20);
  },
  getFish(type) {
    this.addItem(type);
    this.gainXp(4);
    Quests.onAct('fish');
    Sfx.gain();
    toast(`${iconHtml(ITEMS[type])} ${itemNames(ITEMS[type]).main} +1`);
  },

  // 내가 서 있는 칸 기준 바라보는 쪽 옆칸
  frontTile() {
    const [fx, fy] = FACING[Player.dir];
    return { x: Math.floor(Player.x / T) + fx, y: Math.floor(Player.y / T) + fy };
  },

  // 캘 칸: 바라보는 옆칸, 아니면 밟고 있는 꽃/네잎클로버
  // 사람이 서 있는 다리는 캐지 않는다 (캐면 물이 되어 갇힌다)
  digTile() {
    const f = this.frontTile(), me = { x: Math.floor(Player.x / T), y: Math.floor(Player.y / T) };
    if (World.diggable(f.x, f.y) && !(DIG[World.tile(f.x, f.y)].after === TILE.WATER && this.someoneOn(f.x, f.y))) return f;
    // 밟고 있는 칸은 꽃과 네잎클로버만 (발밑 풀밭을 캐지 않게)
    return [TILE.FLOWER, TILE.LUCKY, ...CROP_TILES].includes(World.tile(me.x, me.y)) ? me : null;
  },

  // 그 칸에 나나 다른 사람의 몸이 걸쳐 있는지
  someoneOn(tx, ty) {
    const r = CONFIG.PLAYER_RADIUS * T, x0 = tx * T, y0 = ty * T;
    return [Player, ...Multi.visiblePeers()].some(p => p.x + r > x0 && p.x - r < x0 + T && p.y + r > y0 && p.y - r < y0 + T);
  },

  // 놓을 칸: 내 칸 기준 4방향 중 바라보는 쪽 → 양옆 → 뒤 순서로 놓을 수 있는 첫 칸 (없으면 null)
  placeTile() {
    const [fx, fy] = FACING[Player.dir];
    const tx = Math.floor(Player.x / T), ty = Math.floor(Player.y / T);
    for (const [dx, dy] of [[fx, fy], [fy, fx], [-fy, -fx], [-fx, -fy]]) {
      if (this.canPlace(tx + dx, ty + dy)) return { x: tx + dx, y: ty + dy };
    }
    return null;
  },

  // 캐기: 꽃은 한 번, 나무는 맨손 TREE_HITS 번 (도끼는 한 번), 바위는 맨손 ROCK_HITS 번 (도끼/칼은 ROCK_HITS_TOOL 번).
  // 다 캐면 그 칸은 풀밭이 되고 가방으로
  async digAt(tx, ty) {
    const i = ty * World.w + tx, tt = World.tiles[i];
    if (this.dig.i !== i) this.dig = { i, n: 0 };
    this.dig.n++;
    const dig = DIG[tt], num = v => (typeof v === 'string' ? CONFIG[v] : v);
    const need = dig.tools && this.weapon !== 'hand' ? num(dig.tool) : num(dig.hand);
    Sfx.hit();
    Floaters.add(tx * T + T / 2, ty * T + T / 4, this.dig.n < need ? '💥' : '✨', 16);
    Particles.chips(tx, ty, tt, this.dig.n >= need);
    if (this.dig.n < need || this.busy) return;
    this.dig = { i: -1, n: 0 };
    this.busy = true;
    // 놓았던 블록을 캐면 그 아래 원래 땅 (모래 위에 놓았으면 모래)
    // 다리를 캐면 아래 원래 칸 (낭떠러지/바다), 원래 있던 다리면 물
    const under = tt === TILE.BRIDGE && (World.base[i] === TILE.CHASM || World.base[i] === TILE.SEA) ? World.base[i] : null;
    const ok = await Multi.editTile(i, tt, under ?? dig.after ?? (World.base[i] === TILE.SAND ? TILE.SAND : TILE.GRASS));
    this.busy = false;
    if (ok) dig.gives.forEach(type => this.addItem(type));
    if (ok && RIPE.has(tt)) { this.gainXp(3); Quests.onAct('harvest'); }
    if (ok && tt === TILE.LUCKY) this.onClover();
  },

  // ---------- 탄(스테이지) ----------
  // 🍀 네잎클로버를 찾았다: 축하 + 단어 카드, 방장에게 알린다 (모두 합쳐 몇 개마다 🦅 독수리)
  onClover() {
    Sfx.success();
    for (let i = 0; i < 5; i++) Floaters.add(Player.x + randFloat(-18, 18), Player.y - randFloat(10, 34), i % 2 ? '✨' : '🍀', 16);
    if (Multi.isGuest) Multi.send('luck', 'H');
    else Monsters.addLuck();
    if (Buddy.on) return;
    if (Store.settings.lang === 'en') Speech.speak('A four-leaf clover!', 'en');
    else Speech.speak('네잎클로버를 찾았어요!', 'ko');
  },

  // 1탄 용을 잡아서 테두리 나무 하나가 ✨ 황금 나무가 됐다 (모든 기기)
  onGateGold(x, y) {
    if (this.quiet()) return;
    Sfx.success();
    const gi = (World.stageGates || []).findIndex(g => g && g.x === x && g.y === y);
    toast(`✨🌳 → ${['🍀', '🧭', '🌴', '🏔️', '🌊'][gi] || '🍀'}`);
    if (Store.settings.lang === 'en') Speech.speak('A golden tree appeared! Chop it to go to the next stage!', 'en');
    else Speech.speak('황금 나무가 생겼어요! 잘라서 다음 탄으로 가요!', 'ko');
  },

  // 황금 나무를 캐서 다음 탄 길이 열렸다 (모든 기기)
  onGateOpen(x, y) {
    if (this.quiet()) return;
    for (let i = 0; i < 6; i++) Floaters.add(x * T + T / 2 + randFloat(-16, 16), y * T + randFloat(-10, 10), '✨', 16);
    // 몇 번째 문인지 → 열린 탄 (문 0 = 2탄, 1 = 3탄, 2 = 4탄 ...)
    const gi = Math.max(0, (World.stageGates || []).findIndex(g => g && g.x === x && g.y === y)), n = gi + 2;
    const names = [['🍀', '클로버 들판', 'Clover Field'], ['🧭', '절벽 미로', 'Cliff Maze'], ['🌴', '정글 미로', 'Jungle Maze'], ['🏔️', '골짜기 미로', 'Canyon Maze'], ['🌊', '바다 미로', 'Sea Maze']][gi] || ['🍀', '', ''];
    toast(`${names[0]} ${n}탄!`);
    if (Store.settings.lang === 'en') Speech.speak(`Stage ${n}, the ${names[2]}, is open!`, 'en');
    else Speech.speak(`${n}탄 ${names[1]}${josa(names[1], '이', '가')} 열렸어요!${n === 3 || n === 4 ? ' 금 간 벽은 부술 수 있어요!' : n === 5 ? ' 낭떠러지에 다리를 놓아서 건널 수 있어요!' : n === 6 ? ' 바다에 다리를 놓아서 건너요!' : ''}`, 'ko');
  },

  // 들어온 직후(10초)에는 탄 열림/클리어/보스 같은 안내를 하지 않는다: 이미 지난 일을 서버에서 받아도 조용히 바로 시작
  quiet() {
    return this.state === 'title' || this.state === 'loading' || this.state === 'starting' || performance.now() - (this.playAt || 0) < 10000;
  },

  // 그 탄의 보스를 잡았다 (모든 기기)
  onStageClear(n) {
    if (this.quiet()) return;
    Sfx.success();
    toast(`🎉 ${n}탄 클리어!`);
    if (Store.settings.lang === 'en') Speech.speak(`Stage ${n} clear!`, 'en');
    else Speech.speak(`${n}탄 클리어! 최고예요!`, 'ko');
  },

  // 놓을 수 있는 칸: 풀밭/모래이고, 사람/몬스터/아이템이 없고, 집 문 앞이 아닌 곳
  canPlace(tx, ty) {
    if (tx <= 0 || ty <= 0 || tx >= World.w - 1 || ty >= World.h - 1) return false;
    const tt = World.tile(tx, ty), def = ITEMS[this.heldBlock], next = def && TILE[def.tile];
    // 다리는 물/낭떠러지/바다 위에만 (탄 사이 테두리는 안 된다), 나머지는 풀밭/모래에만
    if (next === TILE.BRIDGE ? !BRIDGE_ON.has(tt) : !PLACE_ON.has(tt)) return false;
    if (World.isEdge(tx, ty)) return false; // 맵 테두리
    if (Cinema.inSite(tx, ty) || Cinema.inSite(tx, ty - 1) || Cinema.inSite(tx, ty - 2)) return false; // 🎬 영화관 문과 그 앞
    if (tx === World.door.x && ty > World.door.y && ty <= World.door.y + 4) return false;
    if (Crew.taken(tx, ty)) return false; // ⚒️ 대장간 앞마당
    { const g = FarmDog.tile(); if (g.x === tx && g.y === ty) return false; } // 🐶 농부가 선 자리
    const x0 = tx * T, y0 = ty * T;
    const overlaps = (x, y, r) => x + r > x0 && x - r < x0 + T && y + r > y0 && y - r < y0 + T;
    const pr = CONFIG.PLAYER_RADIUS * T;
    // 길을 막는 것(나무, 바위, 벽돌, 횃불, 문)은 다른 사람/몬스터 자리에는 못 놓는다. 내 몸이 살짝 걸치는 건 놓은 뒤 내 칸 가운데로 옮긴다
    if (MONSTER_BLOCKING.has(next)) {
      if (Multi.visiblePeers().some(p => overlaps(p.x, p.y, pr))) return false;
      if (Monsters.list.some(m => overlaps(m.x, m.y, Monsters.radius(m)))) return false;
    }
    return !Items.list.some(it => it.tx === tx && it.ty === ty);
  },

  async place() {
    const block = this.heldBlock, t = this.placeTile();
    if (this.busy || !t) { Sfx.soft(); return; }
    const i = t.y * World.w + t.x, next = TILE[ITEMS[block].tile];
    this.inventory[block]--;
    this.busy = true;
    const ok = await Multi.editTile(i, World.tiles[i], next);
    this.busy = false;
    if (!ok) this.inventory[block]++;
    else {
      if (!this.inventory[block]) this.picked = this.lastWeapon;
      Sfx.pickup();
      Floaters.add(t.x * T + T / 2, t.y * T, '✨', 14);
      if (BLOCKING.has(next) && !World.canStand(Player.x, Player.y)) {
        Player.x = Math.floor(Player.x / T) * T + T / 2;
        Player.y = Math.floor(Player.y / T) * T + T / 2;
      }
    }
    this.renderInventory();
  },

  // 🥕 밭에서 당근 · 사과를 들고 있으면 심을 앞칸 { x, y, ok 심을 수 있나 }. 밭이 아니면 null (던진다)
  seedTile() {
    if (!CROPS[this.heldFood] || Buddy.on) return null;
    const f = this.frontTile();
    return Farm.field(f.x, f.y) ? { ...f, ok: Farm.free(f.x, f.y) } : null;
  },
  // 🌱 아직 자라는 칸이면 알려 주고 true
  notYet(f) {
    if (!GROWING.has(World.tile(f.x, f.y))) return false;
    Sfx.soft();
    Floaters.add((f.x + 0.5) * T, Math.min(f.y * T, Player.y - 58), tr('🌱 아직 자라요', '🌱 Still growing'), 12);
    return true;
  },
  planting: null, // 심는 중 { x, y, food, t, step }
  // ✋: 밭이면 앞칸에 심기 시작 (이미 심어져 있으면 거둔다). 밭이 아니면 false
  plantFood() {
    const f = this.seedTile();
    if (!f) return false;
    if (this.planting || this.busy) return true;
    if (CROP_TILES.has(World.tile(f.x, f.y))) { Sfx.swing(); this.digAt(f.x, f.y); return true; }
    if (this.notYet(f)) return true;
    if (!f.ok) { Sfx.soft(); return true; }
    this.planting = { x: f.x, y: f.y, food: this.heldFood, t: 0, step: 0 };
    return true;
  },
  // 심는 모습 (0.9초): 땅 파기 → 쏙 넣기 → 흙 토닥토닥 → 싹
  updatePlanting(dt) {
    const p = this.planting;
    if (!p) return;
    p.t += dt;
    const cx = (p.x + 0.5) * T, cy = (p.y + 0.8) * T;
    const dirt = n => Particles.add(cx, cy, n, { speed: [15, 45], life: [0.25, 0.5], colors: ['#8d6242', '#6d4527', '#b07f56'], size: 2.4, gravity: 160, up: 30 });
    const at = (t, f) => { if (p.t >= t && p.step < f[0]) { p.step = f[0]; f[1](); } };
    at(0, [1, () => { Player.swingT = 0.25; Sfx.hit(); dirt(9); }]);
    at(0.3, [2, () => Sfx.click()]);
    at(0.55, [3, () => { Player.swingT = 0.2; Sfx.hit(); dirt(6); }]);
    at(0.75, [4, () => { Player.swingT = 0.2; dirt(5); }]);
    if (p.t < 0.9) return;
    this.planting = null;
    this.finishPlanting(p);
  },
  async finishPlanting(p) {
    if (!((this.inventory[p.food] | 0) > 0) || !Farm.free(p.x, p.y) || this.busy) { Sfx.soft(); return; }
    this.inventory[p.food]--;
    this.busy = true;
    const ok = await Multi.editTile(p.y * World.w + p.x, TILE.GRASS, CROPS[p.food].seed);
    this.busy = false;
    if (!ok) this.inventory[p.food]++;
    else {
      if (!this.inventory[p.food]) this.picked = this.lastWeapon;
      Sfx.pickup();
      for (let k = 0; k < 3; k++) Floaters.add((p.x + 0.5) * T + (k - 1) * 11, p.y * T + 4, k === 1 ? '🌱' : '✨', k === 1 ? 17 : 12);
    }
    this.renderInventory();
  },

  // 손에 든 먹이를 던진다. 다 던지면 원래 무기로
  throwFood(target) {
    const food = this.heldFood;
    this.inventory[food]--;
    if (!this.inventory[food]) this.picked = this.lastWeapon;
    Sfx.swing();
    Monsters.throwFood(food, target);
    this.renderInventory();
  },

  onPetTamed(def) {
    Quests.onAct('tame');
    Sfx.pickup();
    toast(`💕 ${def.emoji} ${itemNames(def).main}`);
    if (Store.settings.lang === 'en') Speech.speak(`The ${def.en} likes you!`, 'en');
    else Speech.speak(`${josa(def.ko, '이', '가')} 따라와요!`, 'ko');
  },

  onPetHappy(def) {
    Sfx.pickup();
    toast(`😍 ${def.emoji} ${itemNames(def).main}`);
    if (Store.settings.lang === 'en') Speech.speak(`The ${def.en} loves it!`, 'en');
    else Speech.speak(`${josa(def.ko, '이', '가')} 좋아해요!`, 'ko');
  },

  onPetLost(def) {
    Sfx.hurt();
    toast(`💔 ${def.emoji} ${itemNames(def).main}`);
  },

  // 🚪 맵 사이 문을 밟으면 이어진 맵의 문 안쪽으로
  checkPortal(dt) {
    Player.portalT = Math.max(0, (Player.portalT || 0) - dt);
    if (Player.portalT > 0 || !World.portalAt) return;
    const p = World.portalAt.get(Math.floor(Player.y / T) * World.w + Math.floor(Player.x / T));
    // ⛵ 내린 뒤 계속 밀고 있어도 도로 타지 않게 (boatHold): 배 칸에서 내려오거나, 배 칸 밖에서 한 번 멈춰야 또 탄다
    if (Player.boatHold) {
      if (p && p.boat && !Buddy.on) { Player.boatHold = 'on'; return; }
      if (!p && (!Player.moving || Player.boatHold === 'on')) Player.boatHold = false;
    }
    if (!p) return;
    this.goThrough(p);
    Player.boatHold = !!p.boat;
  },
  goThrough(p) {
    Player.x = p.to.x * T + T / 2;
    Player.y = p.to.y * T + T / 2;
    Player.portalT = 1;
    Sfx.gain();
    Particles.poof(Player.x, Player.y - 8, 18);
    const [e, ko, en] = MAP_INFO[p.toMap] || ['🗺️', '', ''], lv = STAGE_LV[p.toMap] || 1;
    toast(`${e} ${tr(ko, en)} <small style="opacity:.8">${tr('추천', 'Rec.')} Lv ${lv}+${this.level + 2 < lv ? ' ⚠️' : ''}</small>`);
    this.regionShown = World.regionAtPx(Player.x, Player.y);
  },

  // 구역에 들어서면 이름을 잠깐 보여준다 (경계에서 왔다 갔다 해도 계속 뜨지 않게 0.8초 머물러야)
  checkRegion(dt) {
    // 집 앞(안전지대)은 네 구역이 만나는 곳이라 빼고, 나갈 때마다 다시 알려준다
    if (Monsters.safeZone(Player.x, Player.y)) { this.regionNow = this.regionShown = -1; return; }
    const r = World.regionAtPx(Player.x, Player.y);
    if (r !== this.regionNow) { this.regionNow = r; this.regionT = 0; }
    this.regionT += dt;
    if (this.regionT > 0.8 && this.regionShown !== r) {
      this.regionShown = r;
      const st = World.stageAtPx(Player.x, Player.y), lv = STAGE_LV[st] || 1;
      toast(`${REGIONS[r].emoji} ${itemNames(REGIONS[r]).main} <small style="opacity:.8">${tr('추천', 'Rec.')} Lv ${lv}+${this.level + 2 < lv ? ' ⚠️' : ''}</small>`);
    }
  },

  // 미로 탄(3~6탄): 지나온 칸에 발자국 (큰 지도에 하늘색으로), 끝의 🎁 보물 상자 옆에 가면 💎 보석 + 축하 + 다음 탄 🔒 나무가 ✨ 황금 나무로.
  // 순간이동은 없다 (CLAUDE.md 규칙 1): 3탄은 다음 문이 멀어서 바닥에 반짝이는 길로 안내하고, 6탄(마지막)은 ⛵ 배. 이 둘은 입구부터 걸어온 사람만 상자를 연다
  checkMaze() {
    const tx = Math.floor(Player.x / T), ty = Math.floor(Player.y / T), mz = World.mazeIn(World.stageAt(tx, ty));
    if (this.guide && (!mz || mz.stage !== this.guide.stage)) this.guide = null;
    if (!mz) return;
    this.updateGuide(tx, ty);
    if (!World.trail) {
      World.trail = document.createElement('canvas');
      World.trail.width = World.w;
      World.trail.height = World.h;
    }
    const tg = World.trail.getContext('2d');
    tg.fillStyle = '#29b6f6';
    tg.fillRect(tx, ty, 1, 1);
    if (Math.hypot(tx - mz.start.x, ty - mz.start.y) < 8) this.mazeRun = mz.stage; // 이 미로를 입구부터 걸어왔다
    const goal = mz.goal, d = Math.hypot(Player.x - (goal.x * T + T / 2), Player.y - (goal.y * T + T / 2));
    if (d > T * 3) this.mazeNear = false;
    if (d > T * 1.4 || this.mazeNear || this.mazeDone) return;
    this.mazeNear = true;
    const n = mz.stage + 1, last = mz.gate == null;
    if (last) {
      // ⛵ 배로 되돌아온 사람은 상자를 또 열 수 없다 (미로를 입구부터 지나온 사람만)
      if (!Town.boat()) { Player.boatHold = true; Town.findBoat(); } // 서 있다가 저절로 출발하지 않게
    }
    if (last || mz.walkTo) {
      if (this.mazeRun !== mz.stage) return;
      this.mazeRun = null;
    }
    if (mz.walkTo && !Buddy.on) this.guide = { stage: mz.stage, to: mz.walkTo, path: [], at: 0 };
    this.mazeDone = true;
    Sfx.success();
    for (let i = 0; i < 8; i++) Floaters.add(goal.x * T + T / 2 + randFloat(-24, 24), goal.y * T - randFloat(0, 30), i % 2 ? '✨' : '💎', 18);
    toast(last ? tr('🏆 6탄까지 모두 탈출! 🎉', '🏆 You beat every maze! 🎉') : tr(`🎁 ${n}탄 미로 탈출! 🎉`, `🎁 Maze ${n} solved! 🎉`));
    if (Store.settings.lang === 'en') Speech.speak(last ? 'You solved every maze! Take the boat to the island!' : mz.walkTo ? 'You found the treasure! Follow the sparkling path to the next gate!' : 'You found the treasure! The next gate is open!', 'en');
    else Speech.speak(last ? '마지막 바다 미로까지 탈출! 배를 타면 섬마을로 가요!' : mz.walkTo ? '보물을 찾았어요! 반짝이는 길을 따라가면 다음 문이 나와요!' : '보물을 찾았어요! 다음 탄 문이 열렸어요!', 'ko');
    for (let i = 0; i < (last ? 3 : 1); i++) this.addItem('gem');
    Loot.chest(goal.x * T + T / 2, goal.y * T + T, last ? 3 : 1);
    Quests.onAct('chest');
    this.gainXp(60 * (mz.stage - 2));
    // 다음 탄이 골짜기/바다면 🌉 다리 5개 (낭떠러지와 바다에 놓아서 건넌다)
    if (mz.stage === MAP.JUNGLE || mz.stage === MAP.CANYON) for (let i = 0; i < 5; i++) this.addItem('bridge');
    // 다음 탄 가는 🔒 나무 → ✨ 황금 나무 (모두의 기기에 알림)
    const g = !last && World.stageGates[mz.gate];
    if (g && World.tile(g.x, g.y) === TILE.LOCK_TREE) Multi.editTile(g.y * World.w + g.x, TILE.LOCK_TREE, TILE.GOLD_TREE);
    setTimeout(() => {
      this.mazeDone = false;
      if (last) World.trail.getContext('2d').clearRect(0, 0, World.w, World.h); // ⛵ 배를 타고 섬마을로
    }, 3500);
  },

  // ✨ 다음 문까지 반짝이는 길 (내 화면에만). 1초마다 길을 다시 찾고, 문 앞에 오면 끝
  guide: null, // { stage, to, path, at }
  updateGuide(tx, ty) {
    const g = this.guide, now = performance.now();
    if (!g) return;
    if (Math.hypot(tx - g.to.x, ty - g.to.y) < 2.5) { this.guide = null; return; }
    if (now - g.at < 1000) return;
    g.at = now;
    g.path = Buddy.findPath(tx, ty, g.to.x, g.to.y).slice(0, 14);
  },

  // 2탄 ⛺ 텐트 / 3탄 ⚒️ 대장간에 몸이 닿으면 제작대 (한 번 열면 떨어졌다가 다시 와야 또 열린다)
  checkStation() {
    const st = World.stationIn(World.stageAtPx(Player.x, Player.y));
    const d = st ? Math.max(Math.abs(Player.x - (st.x * T + T / 2)), Math.abs(Player.y - (st.y * T + T / 2))) : Infinity;
    if (d > T * 1.3) { this.atStation = false; return; }
    if (d > T * 0.85 || this.atStation || Buddy.on) return;
    this.atStation = true;
    this.openStation(st);
  },

  async openStation(st) {
    this.state = 'craft';
    Input.reset();
    Sfx.door();
    toast(`${STATION_EMOJI[st.kind]} ${tr(st.kind === 'tent' ? '클로버 텐트 · 💤 쉬었어요' : '대장간 · 💤 쉬었어요', st.kind === 'tent' ? 'Clover tent · rested' : 'Forge · rested')}`);
    this.hearts = Game.maxHearts; this.renderHearts();
    await Forge.show('station', { emoji: STATION_EMOJI[st.kind], title: st.kind === 'tent' ? tr('클로버 텐트', 'Clover tent') : tr('미로 대장간', 'Maze forge') });
    this.state = 'play';
  },

  // 🏨 집에 들어가면 여관: 방 4개에 침대 하나씩. 빈 방을 골라 자면 HP · MP 가득 (넷이 다 자고 있으면 꽉 참)
  bed: -1,
  bedsNow() {
    const rooms = Array.from({ length: INN_BEDS }, () => null);
    for (const p of Multi.visiblePeers()) if (p.bed >= 0 && !rooms[p.bed]) rooms[p.bed] = { name: p.name, look: Multi.peerLook(p), wear: p.wear || [] };
    if (this.bed >= 0) rooms[this.bed] = { name: this.playerName, me: true, look: Multi.myLook(), wear: wornList(this.equip) };
    return rooms;
  },
  async enterHome() {
    this.state = 'craft';
    Input.reset();
    Sfx.door();
    const slept = await Inn.run();
    if (slept) {
      this.hearts = Game.maxHearts;
      this.mp = MP_MAX;
      this.renderHearts();
      this.renderMp(true);
      Sfx.success();
      toast(`☀️ ${tr('푹 잤어요! HP · MP 가득', 'Good morning! HP · MP full')}`);
    } else Sfx.door();
    this.bed = -1;
    Player.reset();
    this.wasOnDoor = false;
    this.state = 'play';
  },

  // 단어 카드 n 장 (첫 장은 emoji 가 같은 단어 우선)
  async showCards(n, emoji) {
    if (!Social.wordsOn) return; // 📖 단어 OFF: 카드 없이 그냥 논다
    this.state = 'card';
    Input.reset();
    for (let i = 0; i < n; i++) {
      const card = Book.next(i === 0 ? emoji : null);
      Book.result(card, await Card.show(card));
    }
    this.quizT = 0; // 몬스터를 잡았다: "15분 동안 하나도 안 잡으면 퀴즈" 를 처음부터
  },

  // ---------- 📝 1분마다 문장 읽기: "계속하려면 문장을 읽어요!" (놀고 있는 시간만 센다) ----------
  quizT: 0,
  // 🕹️ 조작할 때마다: 오래 (IDLE_QUIZ_SEC) 아무것도 안 하다가 돌아왔으면 퀴즈부터 (그 사이에 이미 퀴즈가 나왔으면 말고)
  lastInputT: Date.now(), quizPending: false, lastQuizAt: 0,
  noteInput() {
    const now = Date.now();
    if (this.state === 'play' && now - this.lastInputT >= CONFIG.IDLE_QUIZ_SEC * 1000 && this.lastQuizAt < this.lastInputT) this.quizPending = true;
    this.lastInputT = now;
  },
  tickQuiz(dt) {
    if (!Social.wordsOn || Buddy.on || SERVER_CH || Card.active) { this.quizT = 0; this.quizPending = false; return; }
    // 처음 시작 / 오래 쉬었다 돌아옴: 퀴즈부터 (새 캐릭터는 직업을 고른 뒤에)
    if (this.quizPending && this.cls) { this.quizPending = false; this.sentenceQuiz(); return; }
    this.quizT += dt;
    if (CONFIG.SENTENCE_EVERY_SEC > 0 && this.quizT >= CONFIG.SENTENCE_EVERY_SEC) this.sentenceQuiz();
  },

  async sentenceQuiz() {
    this.quizT = 0;
    this.lastQuizAt = Date.now();
    this.closeBag(false);
    this.closeTalk(false);
    this.state = 'card';
    Input.reset();
    const en = Store.settings.lang === 'en', kind = Quiz.nextKind();
    let card;
    if (kind === 'math') {
      card = Quiz.makeMath();
      toast('🔢 계속하려면 문제를 풀어요!');
      Speech.speak(`문제를 풀어 봐요! ${card.ask}`, 'ko');
    } else if (kind === 'abc') {
      card = Quiz.makeAbc();
      toast('🔤 계속하려면 알파벳을 읽어요!');
      Speech.speak('이 알파벳은 뭘까요?', 'ko');
    } else {
      card = Sentences.pick();
      toast(tr('📝 계속하려면 문장을 읽어요!', '📝 Read the sentence to keep playing!'));
      Speech.speak(en ? 'Read the sentence to keep playing!' : '계속하려면 문장을 읽어 봐요!', en ? 'en' : 'ko');
    }
    const res = await Card.show(card);
    Quiz.result(card, res);
    this.quizT = 0;
    if (this.state === 'card') this.state = 'play';
  },

  // 한 번에 여러 마리를 잡아도 카드가 겹치지 않게 차례대로 처리한다
  defeated: [],
  handlingDefeats: false,

  onMonsterDefeated(m) {
    Player.happyT = 1.6;
    Loot.onKill(m);
    Quests.onKill(m.type || Object.keys(MONSTERS).find(k => MONSTERS[k] === m.def));
    // ⭐ 경험치: 몹 체력 x4 (높은 탄 몹은 체력이 커서 더), 보스는 x6
    if (m.def.hp) this.gainXp((m.raid ? m.def.hp * 1.5 : m.maxHp || mobMaxHp(m.def, m.x, m.y)) * 4 * (m.def.boss ? 6 : 1), m.x ?? Player.x, m.y ?? Player.y); // 🌙 습격 몹은 몸만 튼튼해서 경험치는 조금만
    // 💖 회복: 잡으면 확률로 HP 20
    if (this.hearts < Game.maxHearts && Math.random() * 100 < this.stats().vamp) {
      this.hearts = Math.min(Game.maxHearts, this.hearts + 20);
      this.renderHearts();
      Floaters.add(Player.x, Player.y - 34, '💖', 18);
    }
    if (Buddy.on) {
      if (!m.def.boss) this.kills++;
      Buddy.onKill();
      return;
    }
    if (!m.def.boss) this.kills++;
    this.state = 'card';
    Input.reset();
    this.defeated.push(m);
    if (!this.handlingDefeats) this.handleDefeats();
  },

  async handleDefeats() {
    this.handlingDefeats = true;
    await delay(700); // 쓰러지는 모습을 잠깐 보여준다
    while (this.defeated.length) {
      const m = this.defeated.shift();
      await this.showCards(1, m.def.emoji);
    }
    this.handlingDefeats = false;
    this.state = 'play';
  },

  // m: 몬스터 또는 다른 사람 캐릭터(isPlayer). 맞으면 빨갛게 번쩍이며 때린 쪽 반대로 밀린다
  hurt(m) {
    if (this.state !== 'play' || Player.invulnT > 0) return;
    // 🛡️ 막기: 옷이 막아 주면 안 다친다 (잠깐 무적, 파란 "막음!")
    if (Math.random() * 100 < this.stats().block || (this.kid && Math.random() < 0.5)) {
      Player.invulnT = CONFIG.INVULN_SEC * 0.6;
      Sfx.click();
      Floaters.add(Player.x, Player.y - 34, tr('막음!', 'Block!'), 15, { num: true, color: '#90caf9', life: 0.8, vx: 0 });
      return;
    }
    // ❤️ HP: 몹은 높은 맵일수록 세게 (어른만. 아이 모드와 사람끼리는 늘 같은 만큼)
    const wild = !m.isPlayer && m.def && !m.def.calm;
    const dmg = Math.round(CONFIG.HP_HIT * (wild && !this.kid ? stageMul(World.stageAtPx(m.x, m.y)) : 1) * (wild ? lvGuard(m) : 1)); // ⭐ 내 레벨이 높을수록 덜 아프다
    this.hearts = Math.max(0, this.hearts - dmg);
    Player.invulnT = CONFIG.INVULN_SEC;
    Player.hitT = CONFIG.HIT_FLASH_SEC;
    Player.hurtT = 0.9;
    Player.happyT = 0;
    Particles.hurt(Player.x, Player.y - 12);
    const dx = Player.x - m.x, dy = Player.y - m.y, d = Math.hypot(dx, dy) || 1;
    Player.knock = { x: dx / d * CONFIG.KNOCKBACK * T, y: dy / d * CONFIG.KNOCKBACK * T, t: 0.15 };
    Sfx.hurt();
    Floaters.add(Player.x, Player.y - 30, `-${dmg}`, 17, { num: true, color: '#e53935', life: 0.9, vx: 0 });
    this.renderHearts();
    if (this.hearts <= 0) {
      if (m.isPlayer) Multi.send('ko', m.sid); // 쓰러뜨린 사람 기기에 단어 카드
      this.faint();
    } else {
      if (this.hearts <= Game.maxHearts * 0.25) this.autoEat();
      if (m.isPlayer && Buddy.on) Buddy.onHit(m);
    }
  },

  // HP 가 1/4 이하로 떨어지면 가방의 음식을 자동으로 먹는다
  autoEat() { this.eatOne(); },

  // ---------- 💬 말풍선 칸 (C 키 / 💬 버튼): 말 / 표정 / 하기(먹기, 주기) ----------
  get talkOpen() { return !$('#talk-panel').classList.contains('hidden'); },

  talkRows() {
    const rows = [
      { icon: '✏️', ko: '쓰기', en: 'Write', items: [{ write: true }] },
      { icon: '💬', ko: '말', en: 'Say', items: SAY_WORDS.map(([ko, en]) => ({ html: tr(ko, en), cls: 'say-choice', act: () => Social.say(tr(ko, en)) })) },
      { icon: '😊', ko: '표정', en: 'Face', items: SAY_EMOJI.map(e => ({ html: e, act: () => Social.emote(e) })) },
    ];
    const peer = Social.nearPeer(4), held = this.heldBlock || this.heldFood || this.heldPotion, items = [];
    if (this.hearts < Game.maxHearts && this.edible()) items.push({ html: '😋', label: tr('먹기', 'Eat'), act: () => this.eatOne() });
    if (peer && Monsters.list.some(m => m.owner === Multi.sid)) {
      items.push({ html: '🎁🐾', label: tr('동물 주기', 'Give pet'), act: () => { if (Social.givePet(peer)) Social.say(tr('선물이야!', 'For you!')); } });
    }
    if (items.length) rows.push({ icon: '🎁', ko: '하기', en: 'Do', items });
    const kid = Buddy.on && Buddy.friend(), to = peer || kid;
    const gifts = to ? this.giftIds() : [];
    if (gifts.length) {
      rows.push({ icon: '🎁', ko: `주기 → ${to.name || ''}`, en: `Give → ${to.name || ''}`, items: gifts.map(id => ({
        html: iconHtml(WEAPONS[id] || ITEMS[id]),
        label: WEAPONS[id] ? '' : String((this.inventory[id] || 0) + (ITEMS[id].slot && this.equip[ITEMS[id].slot] === id ? 1 : 0)),
        act: () => {
          const near = Social.nearPeer(4);
          if (near && Social.give(near, id)) Social.say(tr('선물이야!', 'For you!'));
          else if (Buddy.on && Buddy.friend()) { Buddy.start('gift', { item: id, asked: true }, 40); Buddy.emote('🎁'); }
        },
      })) });
    }
    return rows;
  },

  // write: 열자마자 ✏️ 쓰기 칸에 글자 쓰기 (Enter 로 열 때)
  toggleTalk(write = false) {
    const panel = $('#talk-panel');
    if (this.talkOpen) return this.closeTalk(false);
    if (this.state !== 'play') return;
    this.closeBag(false);
    Input.reset();
    this.talk = { rows: this.talkRows(), r: 0, c: 0 };
    panel.innerHTML = '<div class="talk-log"></div>';
    Chat.render();
    this.talk.rows.forEach((g, r) => {
      const row = document.createElement('div');
      row.className = 'pick-row';
      row.innerHTML = `<div class="pick-label"><span>${g.icon}</span>${tr(g.ko, g.en)}</div>`;
      const box = document.createElement('div');
      box.className = 'pick-items';
      g.items.forEach((it, c) => {
        if (it.write) { box.appendChild(this.talkWriter(`${r},${c}`)); return; }
        const btn = document.createElement('button');
        btn.className = `big-btn weapon-choice ${it.cls || ''}`;
        btn.dataset.pick = `${r},${c}`;
        btn.innerHTML = it.label ? `${it.html}<i>${it.label}</i>` : it.html;
        btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.chooseTalk(it); });
        box.appendChild(btn);
      });
      row.appendChild(box);
      panel.appendChild(row);
    });
    panel.classList.remove('hidden');
    this.markTalk();
    if (write) $('#talk-panel .talk-input').focus(); // ✏️ 쓰기 칸이 첫 줄 첫 칸 (r 0, c 0)
  },

  // ✏️ 직접 쓰기: 20글자까지 쓰고 Enter 또는 💬 를 누르면 말풍선으로
  talkWriter(pick) {
    const wrap = document.createElement('div');
    wrap.className = 'talk-write';
    wrap.dataset.pick = pick;
    wrap.innerHTML = `<input class="talk-input" maxlength="${SAY_MAX}" enterkeyhint="send" autocomplete="off"
      placeholder="${tr(`${SAY_MAX}글자까지 쓰기`, `Up to ${SAY_MAX} letters`)}"><span class="talk-count">0/${SAY_MAX}</span>
      <button class="big-btn talk-send" aria-label="send">💬</button>${Speech.SR ? '<button class="big-btn talk-mic" aria-label="speak">🎤</button>' : ''}`;
    const input = wrap.querySelector('input'), count = wrap.querySelector('.talk-count');
    const send = () => {
      const text = Array.from(input.value.trim()).slice(0, SAY_MAX).join('').trim();
      if (!text) { input.focus(); return; }
      Sfx.click();
      this.closeTalk(false);
      Social.say(text);
    };
    input.addEventListener('input', () => { count.textContent = `${Array.from(input.value).length}/${SAY_MAX}`; });
    // 쓰는 동안에는 게임 키(이동, C, J 등)가 먹지 않게
    input.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); }
      if (e.key === 'Escape') this.closeTalk();
    });
    input.addEventListener('keyup', e => e.stopPropagation());
    input.addEventListener('pointerdown', e => e.stopPropagation());
    wrap.querySelector('.talk-send').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); send(); });
    // 🎤 말하기: 누르고 말하면 글자로 바뀌어 쓰기 칸에 들어가고, 말이 끝나면 바로 보낸다 (다시 누르면 그만)
    const mic = wrap.querySelector('.talk-mic');
    if (mic) mic.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (this.talkRec) { this.talkRec.stop(); this.talkRec = null; mic.classList.remove('on'); return; }
      Sfx.click();
      window.speechSynthesis?.cancel();
      mic.classList.add('on');
      input.placeholder = tr('🎤 말해 보세요…', '🎤 Say something…');
      let heard = '';
      const show = text => { input.value = Array.from(text.trim()).slice(0, SAY_MAX).join(''); count.textContent = `${Array.from(input.value).length}/${SAY_MAX}`; };
      this.talkRec = Speech.listen(Store.settings.lang === 'en' ? 'en' : 'ko', {
        onSound() {},
        onResult: (alts, final) => {
          heard = alts[0] || heard;
          show(heard);
          if (final && heard.trim()) { this.talkRec?.stop(); this.talkRec = null; mic.classList.remove('on'); send(); }
        },
        onError: err => { console.log('[Talk] 음성 입력 실패', err); },
        onEnd: () => { this.talkRec = null; mic.classList.remove('on'); input.placeholder = tr(`${SAY_MAX}글자까지 쓰기`, `Up to ${SAY_MAX} letters`); },
      });
    });
    return wrap;
  },

  chooseTalk(it) {
    if (it.write) { $('#talk-panel .talk-input').focus(); return; } // 키보드로 ✏️ 를 고르면 쓰기 칸으로
    Sfx.click();
    this.closeTalk(false);
    it.act();
  },

  markTalk() {
    const at = `${this.talk.r},${this.talk.c}`;
    $('#talk-panel').querySelectorAll('[data-pick]').forEach(b => b.classList.toggle('sel', b.dataset.pick === at));
  },

  // ←→ 줄 안에서, ↑↓ 다른 줄로, Enter/Space 고르기, C/Esc 닫기
  talkKey(code) {
    const t = this.talk, rows = t.rows;
    const dx = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code];
    const dy = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
    if (dx) {
      const n = rows[t.r].items.length;
      t.c = (t.c + dx + n) % n;
    } else if (dy) {
      t.r = (t.r + dy + rows.length) % rows.length;
      t.c = Math.min(t.c, rows[t.r].items.length - 1);
    } else if (code === 'Enter' || code === 'Space') {
      this.chooseTalk(rows[t.r].items[t.c]);
      return;
    } else if (code === 'KeyC' || code === 'Escape') {
      this.closeTalk();
      return;
    } else return;
    this.markTalk();
    Sfx.click();
  },

  closeTalk(sound = true) {
    const panel = $('#talk-panel');
    if (panel.classList.contains('hidden')) return;
    if (panel.contains(document.activeElement)) document.activeElement.blur(); // 태블릿 자판 닫기
    if (this.talkRec) { this.talkRec.stop(); this.talkRec = null; }
    panel.classList.add('hidden');
    if (sound) Sfx.click();
  },

  // 가방에서 먹을 것 (하트 먼저)
  edible() {
    return [...Object.keys(ITEMS).filter(id => ITEMS[id].kind === 'food' && id !== 'cake'), 'redpot', 'bigred', 'cake'].find(id => this.inventory[id] > 0) || null;
  },

  // 하나 먹기 (💬 칸의 😋, HP 가 1/4 이하일 때 저절로, 🤝 놀아주기). 먹었으면 true
  eatOne() {
    const food = this.edible();
    if (!food || this.hearts >= Game.maxHearts) return false;
    this.inventory[food]--;
    const def = ITEMS[food];
    const heal = def.heal || 20;
    this.hearts = Math.min(Game.maxHearts, this.hearts + heal);
    toast(`${iconHtml(def)} ${itemNames(def).main} HP +${heal}`);
    Sfx.pickup();
    this.renderInventory();
    this.renderHearts();
    return true;
  },

  onPetGift(def) {
    Sfx.success();
    toast(`🎁 ${iconHtml(def)} ${itemNames(def).main}`);
    if (Store.settings.lang === 'en') Speech.speak(`You got a ${def.en}!`, 'en');
    else Speech.speak(`${josa(def.ko, '을', '를')} 선물 받았어요!`, 'ko');
  },


  // 기절해도 아이템은 그대로. 집에서 다시 시작 + 단어 카드
  async faint() {
    this.state = 'faint';
    Input.reset();
    console.log('[Game] 기절');
    const el = $('#faint');
    el.textContent = Store.settings.lang === 'en' ? '💫 Oops!' : '💫 기절!';
    el.classList.remove('hidden');
    await delay(this.kid ? 1000 : 3500);
    el.classList.add('hidden');
    if (!this.kid) Player.reset();
    this.wasOnDoor = false;
    this.hearts = Game.maxHearts;
    this.renderHearts();
    Player.invulnT = CONFIG.SPAWN_INVULN_SEC; // 📖 카드는 몬스터를 잡을 때만 (쓰러졌을 때는 없음)
    this.state = 'play';
  },

  // 위쪽 가방(아이템) 칸: 🎒 버튼을 눌렀을 때만 보인다 (폰에서 화면을 덜 가리게). PC 는 처음부터 펼침
  // ---------- ? 단축키 설명 (작은 지도 아래 ? 버튼 / ? 키) ----------
  get helpOpen() { return !$('#help-panel').classList.contains('hidden'); },

  initHelp() {
    $('#btn-help').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.setHelp(!this.helpOpen); });
    $('#help-panel').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.setHelp(false); });
    // 🗺️ 작은 지도를 누르면 크게 (다시 누르면 작게). 크게 보면서도 움직일 수 있어서 지도를 보며 길을 찾는다
    $('#minimap').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.setBigMap(!this.bigMap); });
  },

  bigMap: false,
  setBigMap(on) {
    if (on && this.state !== 'play') return;
    this.bigMap = on;
    $('#minimap').classList.toggle('big', on);
    Sfx.click();
  },

  // 📒 단어장 보기
  bookOpen: false,
  setBook(open) {
    if (open && this.state !== 'play') return;
    this.bookOpen = open;
    if (open) { this.closeBag(false); this.closeTalk(false); Input.reset(); this.renderBook(); }
    $('#book-panel').classList.toggle('hidden', !open);
  },
  renderBook() {
    const L = Book.list(), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const done = L.filter(x => x.done), learning = L.filter(x => !x.done && x.ok > 0 && !x.miss), miss = L.filter(x => x.miss);
    const chip = x => `<span class="bk-chip${x.all ? ' all' : ''}">${x.emoji} <b>${esc(x.word)}</b>${x.done && x.max ? ` <i>${'★'.repeat(x.lv)}${'☆'.repeat(x.max - x.lv)}</i>` : ''}</span>`;
    const sec = (title, list, empty) => `<h3>${title} <small>${list.length}</small></h3><div class="bk-list">${list.length ? list.map(chip).join('') : `<em>${empty}</em>`}</div>`;
    $('#book-panel').innerHTML = `<div class="help-card book-card"><h2>📒 ${esc(Book.name || '')} ${tr('단어장', 'Word book')}</h2>
      ${sec(tr('✅ 다 익힌 낱말 (★ 문장)', '✅ Learned (★ sentences)'), done, tr('아직 없어요', 'None yet'))}
      ${sec(tr('🌱 익히는 중 (한 번 맞힘)', '🌱 Learning'), learning, '-')}
      ${sec(tr('🔁 다시 볼 낱말', '🔁 Try again'), miss, '-')}
      <div class="bk-btns"><button id="btn-book-dl">⬇️ ${tr('파일로 저장', 'Save file')}</button><button id="btn-book-close">✖</button></div></div>`;
  },

  setHelp(open) {
    const panel = $('#help-panel');
    if (open) {
      this.closeBag(false);
      this.closeTalk(false);
      Input.reset();
      const rows = [
        ['🚶', '움직이기', 'Move', 'WASD / ← ↑ → ↓', '왼쪽 아래 조이스틱', 'Joystick'],
        ['✋', '때리기 · 캐기 · 놓기 · 먹이 던지기 · 밭에 심기', 'Hit · Dig · Place · Throw food · Plant', 'Space', '✋ 큰 버튼', 'Big ✋ button'],
        ['🗡️', '손에 들 것 (무기 · 블록 · 음식 · 물약)', 'Hold (weapon · block · food · potion)', '1 / 2 / 3 / 4', '아래 주머니 4칸', '4 pockets at the bottom'],
        ['🔁', '같은 칸의 다음 것', 'Next in the same pocket', 'Q', '같은 칸 한 번 더', 'Tap the pocket again'],
        ['✨', '스킬 (레벨 5 · 10 · 15 · 20 에 하나씩, 💧 마나)', 'Skills (one at level 5, 10, 15, 20, 💧 mana)', 'Z / X / V / R', '✋ 둘레 동그란 단추', 'Round buttons around ✋'],
        ['🦘', '점프', 'Jump', 'J', '🦘 버튼', '🦘 button'],
        ['💬', '말하기 (✏️ 쓰기, 표정, 먹기, 주기)', 'Talk (write, faces, eat, give)', 'C / Enter', '💬 버튼', '💬 button'],
        ['🎒', '가방 (옷 입고 벗기, 1~4 칸에 넣을 것 고르기)', 'Bag (wear clothes, choose what goes in 1-4)', 'B', '주머니 오른쪽 🎒', '🎒 right of the pockets'],
        ['⚙️', '소리 · 단어 카드 · 단어장', 'Sound · word cards · word book', '-', '왼쪽 위 ⚙️', '⚙️ top left'],
        ['🗺️', '지도 크게 보기 · 작게', 'Big map', 'M', '오른쪽 위 지도 누르기', 'Tap the map'],
        ['📖', '카드 다 읽었어요', 'Card done', 'Space / Enter', '✅ 버튼', '✅ button'],
        ['🚪', '가방 · 말하기 칸 닫기', 'Close a panel', 'Esc', '바깥 누르기', 'Tap outside'],
        ['❓', '이 설명 열기 · 닫기', 'This help', '?', '? 버튼', '? button'],
      ];
      const touch = document.body.classList.contains('touch');
      panel.innerHTML = `<div class="help-card"><h2>${tr('❓ 이렇게 해요', '❓ How to play')}</h2><table>${rows.map(([icon, ko, en, key, tko, ten]) =>
        `<tr><td class="help-icon">${icon}</td><td>${tr(ko, en)}</td><td class="help-keys">${key.split(' / ').map(k => `<kbd>${k}</kbd>`).join(' ')}</td>${touch ? `<td class="help-touch">${tr(tko, ten)}</td>` : ''}</tr>`).join('')}</table>
        ${this.cls ? `<div class="help-skills">${SKILLS[this.cls].map((k, i) => `<div class="${this.level < k.lv ? 'no' : ''}">${k.icon} <b>${tr(k.ko, k.en)}</b> <small>${this.level < k.lv ? `Lv ${k.lv}` : SKILL_KEYS[i].slice(3)}</small><br>${tr(...k.desc)}</div>`).join('')}</div>` : ''}
        <p>${tr('아무 곳이나 누르면 닫혀요', 'Tap anywhere to close')}</p></div>`;
    }
    panel.classList.toggle('hidden', !open);
    $('#btn-help').classList.toggle('on', open);
    Sfx.click();
  },

  initBag() {
    $('#btn-bag').addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      this.setBag(!this.bagOpen);
      Sfx.click();
    });
  },

  renderHearts() {
    // ❤️ HP 막대: 숫자와 함께. 다치면 카드가 흔들리고, 1/3 이하면 빨갛게 두근두근
    const f = Math.max(0, Math.min(1, this.hearts / Game.maxHearts));
    $('#hearts').innerHTML = `<span class="st-lab hp">HP</span><div class="hp-bar"><i style="width:${f * 100}%"></i><b>${Math.ceil(this.hearts)} / ${Game.maxHearts}</b></div>`;
    const card = $('#status');
    if (card) {
      if (this.heartsShown != null && this.hearts < this.heartsShown) { card.classList.remove('hurt'); void card.offsetWidth; card.classList.add('hurt'); }
      card.classList.toggle('low', this.hearts > 0 && this.hearts <= Game.maxHearts / 3);
    }
    this.heartsShown = this.hearts;
  },

  // 고른 무기. 블록을 골랐거나 아직 안 골랐으면 가진 무기 중 제일 센 것
  get weapon() {
    if (this.picked === 'hand') return 'hand';
    const g = gearOf(this.equip.weapon);
    return g ? g.b : 'hand';
  },

  // 손에 든 블록 (없으면 null)
  get heldBlock() {
    const def = ITEMS[this.picked];
    return def && def.tile && this.inventory[this.picked] > 0 ? this.picked : null;
  },

  // 손에 든 먹이 (없으면 null). ✋ 를 누르면 던진다
  get heldFood() {
    const def = ITEMS[this.picked];
    return def && def.kind === 'food' && this.inventory[this.picked] > 0 ? this.picked : null;
  },

  // 손에 든 물약 (없으면 null). ✋ 를 누르면 마신다
  get heldPotion() {
    const def = ITEMS[this.picked];
    return def && def.kind === 'potion' && this.inventory[this.picked] > 0 ? this.picked : null;
  },

  // 손에 든 것 (블록, 먹이, 물약 또는 무기)
  get held() { return this.heldBlock || this.heldFood || this.heldPotion || this.weapon; },

  // 물약 마시기: HP ❤️ · MP 💧 (가득이면 아껴 둔다) / 토끼 🏃 빨리 달리기 / 사자 🦁 공격력 / 눈알 💡 어두운 곳이 밝다
  drink(id) {
    const def = ITEMS[id];
    if (def.heal && this.hearts >= Game.maxHearts) {
      Sfx.soft();
      toast(tr('HP 가 가득해요! 다치면 마셔요', 'HP is full! Drink it when you get hurt'));
      return;
    }
    if (def.mp && this.mp >= MP_MAX - 1) {
      Sfx.soft();
      toast(tr('MP 가 가득해요! 스킬을 쓰고 마셔요', 'MP is full! Drink it after using skills'));
      return;
    }
    this.inventory[id]--;
    if (!this.inventory[id]) this.picked = this.lastWeapon;
    if (def.mp) { this.mp = Math.min(MP_MAX, this.mp + def.mp); this.renderMp(true); }
    if (def.brave) this.buffs.brave = performance.now() + def.brave * 1000;
    if (def.heal) this.hearts = Math.min(Game.maxHearts, this.hearts + def.heal);
    if (def.speed) this.buffs.speed = performance.now() + def.speed * 1000;
    if (def.light) this.buffs.light = performance.now() + def.light * 1000;
    Sfx.success();
    const fx = def.heal ? '❤️' : def.mp ? '💧' : def.brave ? '🦁' : def.speed ? '💨' : '💡';
    for (let i = 0; i < 5; i++) Floaters.add(Player.x + randFloat(-14, 14), Player.y - randFloat(14, 36), i % 2 ? '✨' : fx, 14);
    const what = def.heal ? `HP +${def.heal}` : def.mp ? `MP +${def.mp}` : def.brave ? tr(`🦁 ${def.brave}초 공격력 +${BRAVE_ATK}%!`, `🦁 Attack +${BRAVE_ATK}% for ${def.brave}s!`) : def.speed ? tr(`🏃 ${def.speed}초 빨리!`, `🏃 Fast for ${def.speed}s!`) : tr(`💡 ${def.light}초 환하게!`, `💡 Bright for ${def.light}s!`);
    toast(`${iconHtml(def)} ${itemNames(def).main} ${what}`);
    this.renderInventory();
    this.renderHearts();
  },
  buffLeft(kind) { return Math.max(0, (this.buffs[kind] - performance.now()) / 1000); },

  // 주머니 칸 하나의 것 (무기는 맨손 + 가진 무기, 나머지는 가방에 있는 것)
  pouchIds(key) {
    if (key === 'weapon') return [...new Set(['hand', ...this.weapons, ...this.quickIds().map(id => (gearOf(id) || { b: id }).b)])];
    return Object.keys(ITEMS).filter(id => pouchOf(id) === key && this.inventory[id] > 0);
  },
  // 1️⃣ 1번으로 번갈아 들 무기 (장비 id 또는 'hand'). 가방에서 고른다. quick 이 null 이면 저절로: 종류마다 제일 좋은 것 하나 + 맨손
  quick: null,
  quickIds() {
    if (this.quick) {
      const ids = this.quick.filter(id => id === 'hand' || (gearOf(id) && WEAPONS[gearOf(id).b]));
      if (ids.length) return ids;
    }
    const val = g => (this.equip.weapon === `g:${g.u}` ? 1e9 : gearValue(gearDef(`g:${g.u}`)));
    const best = Object.keys(WEAPONS).map(b => (this.gear || []).filter(g => g.b === b).sort((a, c) => val(c) - val(a))[0]).filter(Boolean);
    return [...best.map(g => `g:${g.u}`), 'hand'];
  },
  // 입은 것 모두의 세기: 공격력 (무기 힘 · 직업에 안 맞으면 60%) x 치명타 x 버티는 힘 x 빠르기 · 회복 조금.
  // 직업마다 더 치는 것이 다르다 (🛡️ 기사 버티기 / 🏹 사냥꾼 치명타 · 빠르기 / 🔮 마법사 공격)
  gearPower(equip) {
    const st = this.statVals(equip), w = { knight: { block: 1.2, crit: 0.8, spd: 0.4, atk: 1 }, hunter: { block: 0.5, crit: 1.4, spd: 0.8, atk: 1 }, mage: { block: 0.6, crit: 1, spd: 0.4, atk: 1.3 } }[this.cls] || { block: 0.8, crit: 1, spd: 0.5, atk: 1 };
    return st.atk ** w.atk * (1 + CONFIG.CRIT_CHANCE + st.crit / 100) ** w.crit * (1 / (1 - Math.min(BLOCK_MAX, st.block) / 100)) ** w.block * (1 + st.spd / 100) ** w.spd * (1 + st.vamp / 300);
  },
  // 1번 '자동': 맨손 + 무기 종류마다 제일 센 것
  autoQuick() {
    const best = Object.keys(WEAPONS).map(b => this.gear.filter(g => g.b === b).map(g => `g:${g.u}`).sort((a, c) => this.gearPower({ ...this.equip, weapon: c }) - this.gearPower({ ...this.equip, weapon: a }))[0]).filter(Boolean);
    this.quick = [...best, 'hand'].slice(0, QUICK_MAX);
    Sfx.success();
    toast(`<u class="pk">1</u> ${this.quick.map(id => iconHtml(itemDef(id))).join(' ')}`);
  },
  // ✨ 자동장착: 직업에 맞는 무기 중에서 고르고, 나머지 자리는 다 합쳐 제일 센 것으로 (바꿀 것이 없을 때까지 한 자리씩 견준다)
  autoWear() {
    const mine = this.gear.map(g => ({ id: `g:${g.u}`, g, slot: baseDef(g.b).slot })), cls = CLASSES[this.cls];
    const fit = mine.filter(x => x.slot === 'weapon' && (!cls || cls.weapons.includes(x.g.b)));
    const best = { ...this.equip };
    if (fit.length && !fit.some(x => x.id === best.weapon)) best.weapon = fit[0].id;
    for (let n = 0, ch = true; ch && n < 6; n++) {
      ch = false;
      for (const { slot } of WEAR_SLOTS) for (const x of slot === 'weapon' && fit.length ? fit : mine.filter(m => m.slot === slot)) {
        if (x.id !== best[slot] && this.gearPower({ ...best, [slot]: x.id }) > this.gearPower(best) + 1e-6) { best[slot] = x.id; ch = true; }
      }
    }
    const n = WEAR_SLOTS.filter(w => best[w.slot] !== this.equip[w.slot]).length;
    if (!n) { Sfx.soft(); toast(tr('✨ 벌써 제일 좋은 것을 입었어요!', '✨ Already wearing the best!')); return; }
    this.markStats();
    this.equip = best;
    if (best.weapon) this.picked = this.lastWeapon = this.pouchPick.weapon = gearOf(best.weapon).b;
    this.bagSel = null;
    Sfx.success();
    toast(`✨ ${tr(`${n}개 갈아입었어요`, `Changed ${n}`)} ${this.statDiffText(this.statFlash.before)}`);
  },
  toggleQuick(id) {
    const ids = this.quickIds(), on = ids.includes(id);
    if (!on && ids.length >= QUICK_MAX) { Sfx.soft(); toast(tr(`1번에는 ${QUICK_MAX}개까지 넣을 수 있어요. 하나를 먼저 빼 주세요`, `Pocket 1 holds up to ${QUICK_MAX}. Take one out first`)); return; }
    if (on && ids.length === 1) { Sfx.soft(); toast(tr('하나는 있어야 해요', 'Keep at least one')); return; }
    this.quick = on ? ids.filter(x => x !== id) : [...ids, id];
    Sfx.click();
  },
  // 1번: 다른 것을 들고 있으면 무기로 돌아오고, 무기를 들고 있으면 다음 무기로 (장착도 바뀐다)
  quickTap() {
    if (pouchOf(this.held) !== 'weapon') { Sfx.click(); this.setWeapon(this.pouchPick.weapon === 'hand' ? 'hand' : gearOf(this.equip.weapon) ? gearOf(this.equip.weapon).b : 'hand'); return; }
    const ids = this.quickIds(), cur = this.weapon === 'hand' ? 'hand' : this.equip.weapon, id = ids[(ids.indexOf(cur) + 1) % ids.length];
    if (id === cur) { Sfx.soft(); toast(tr('🎒 가방에서 1번에 넣을 무기를 골라요', '🎒 Choose weapons for pocket 1 in your bag')); return; }
    Sfx.click();
    if (id === 'hand') { this.setWeapon('hand'); return; }
    this.equip.weapon = id;
    this.setWeapon(gearOf(id).b, gearDef(id));
  },
  pouchPick: {}, // 주머니 칸마다 마지막에 든 것

  // 그 칸에서 지금 보여 줄 것 (들고 있으면 그것, 아니면 마지막에 든 것)
  pouchShow(key) {
    const ids = this.pouchIds(key), held = this.held;
    if (pouchOf(held) === key) return held;
    if (ids.includes(this.pouchPick[key])) return this.pouchPick[key];
    return key === 'weapon' ? this.weapon : ids[0] || null;
  },

  // 주머니 칸을 눌렀다 (1~4 키): 그 칸의 것을 든다. 이미 그 칸의 것을 들고 있으면 같은 칸의 다음 것
  pouchTap(k) {
    const p = POUCH[k], ids = this.pouchIds(p.key), cur = this.held;
    if (p.key === 'weapon') { this.quickTap(); return; }
    if (!ids.length) {
      Sfx.soft();
      toast(`${p.icon} ${tr(`${p.ko} 칸이 비어 있어요`, `No ${p.en.toLowerCase()} yet`)}`);
      return;
    }
    const id = pouchOf(cur) === p.key ? ids[(ids.indexOf(cur) + 1) % ids.length] : this.pouchShow(p.key);
    Sfx.click();
    if (id !== cur) this.setWeapon(id);
  },

  // Q: 지금 든 칸의 다음 것
  pouchNext() { this.pouchTap(Math.max(0, POUCH.findIndex(p => p.key === pouchOf(this.held)))); },

  // 다른 사람에게 줄 수 있는 것: 손 말고 가진 무기 전부, 가방 것 전부, 입고 있는 옷/방패
  giftIds() {
    // 장비(무기, 옷)는 각자 것이라 주지 않는다
    return Object.keys(ITEMS).filter(id => ITEMS[id].kind !== 'heart' && !ITEMS[id].slot && this.inventory[id] > 0);
  },
  owns(id) { return this.giftIds().includes(id); },
  // 하나 빼기 (주려고). 가방에 없으면 입고 있던 것을 벗어서
  takeOne(id) {
    if (this.inventory[id] > 0) {
      if (!--this.inventory[id]) delete this.inventory[id];
      if (this.picked === id && !this.inventory[id]) this.picked = this.lastWeapon;
    } else return false;
    this.renderInventory();
    return true;
  },

  // 옷 입기: 가방에서 꺼내 입는다 (그 곳에 입고 있던 것은 가방으로)
  wear(id, sound = true) {
    const def = itemDef(id);
    if (!def || !def.slot || !def.gear) return;
    const old = this.equip[def.slot];
    this.equip[def.slot] = id;
    if (def.slot === 'weapon') { this.picked = this.lastWeapon = def.gear.b; this.renderInventory(); } // 무기는 바로 손에
    if (sound) Sfx.success();
  },

  // 능력치 값 (공격 = 무기 힘 x 10 x 공격%, 나머지는 %)
  statVals(equip) {
    const st = this.statsFor(equip), g = gearOf(equip.weapon), pow = g ? WEAPONS[g.b].power : WEAPONS.hand.power;
    const c = CLASSES[this.cls], off = c && g && !c.weapons.includes(g.b);
    return { ...st, atk: Math.round(pow * CONFIG.HP_SHOW * (1 + st.atk / 100) * (off ? 0.6 : 1)) };
  },
  // 가방 능력치 표: 고른 장비가 있으면 "지금 → 입으면", 방금 바꿨으면 바뀐 만큼 반짝
  statRows() {
    const cur = this.statVals(this.equip), sel = this.bagSel, sd = sel && isGear(sel) && !Object.values(this.equip).includes(sel) && itemDef(sel);
    const next = sd ? this.statVals({ ...this.equip, [sd.slot]: sel }) : null;
    const fl = this.statFlash && performance.now() - this.statFlash.at < 1500 ? this.statFlash.before : null;
    const fmt = (k, v) => (k === 'atk' ? `${v}` : `${v}%`);
    return STATS.map(x => {
      const v = cur[x.key];
      let tail = '', cls = v ? 'on' : '';
      if (next && next[x.key] !== v) {
        const up = next[x.key] > v;
        tail = `<em class="${up ? 'up' : 'down'}">${up ? '▲' : '▼'}${fmt(x.key, next[x.key])}</em>`;
      } else if (fl && fl[x.key] !== v) {
        const d = v - fl[x.key];
        cls += d > 0 ? ' flash-up' : ' flash-down';
        tail = `<em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</em>`;
      }
      return v || tail || x.key === 'atk' ? `<div class="st ${cls}" title="${tr(x.ko, x.en)}"><span>${x.icon}</span><b>${fmt(x.key, v)}</b>${tail}</div>` : ''; // 없는 능력치는 안 보인다
    }).join('');
  },
  // 입은 것 바꾸기 전 능력치를 기억 (바꾼 뒤 가방 표에서 차이가 반짝, 알림에도 차이)
  markStats() { this.statFlash = { before: this.statVals(this.equip), at: performance.now() }; },
  statDiffText(before) {
    const now = this.statVals(this.equip);
    return STATS.filter(x => now[x.key] !== before[x.key]).map(x => {
      const d = now[x.key] - before[x.key];
      return `<span style="color:${d > 0 ? '#2e7d32' : '#c62828'}">${x.icon}${d > 0 ? '+' : ''}${d}</span>`;
    }).join(' ');
  },

  // 💎 입지 않은 전리품 장비 (좋은 등급 먼저)
  looseGear() {
    const on = new Set(Object.values(this.equip));
    return (this.gear || []).filter(g => !on.has(`g:${g.u}`)).sort((a, b) => b.r - a.r || gearValue(gearDef(`g:${b.u}`)) - gearValue(gearDef(`g:${a.u}`)));
  },
  // 지금 그 곳에 입은 것보다 좋은지 (능력치 합)
  better(id) {
    const d = itemDef(id), w = d && this.equip[d.slot], wd = w && itemDef(w);
    return !!d && w !== id && gearValue(d) > gearValue(wd);
  },
  // 💎 주운 장비를 가방에 (꽉 차면 false)
  addGear(g) {
    if (this.looseGear().length >= GEAR_MAX) return false;
    this.gear.push(g);
    return true;
  },
  // 🔨 분해 (⚒️ 마을 대장간에서만): 장비가 소중한돌이 된다
  // 분해하면 나오는 것: 등급마다 소중한돌만
  salvOut(list) {
    const got = {};
    for (const g of list) for (const [t, n] of Object.entries(SALVAGE[g.r])) got[t] = (got[t] || 0) + n;
    return got;
  },
  // 분해할 수 있는 장비: 입은 것과 1번에 넣은 무기는 빼고
  salvable() { const keep = new Set([...Object.values(this.equip), ...this.quickIds()]); return this.gear.filter(g => !keep.has(`g:${g.u}`)); },
  salvage(ids) {
    const list = this.salvable().filter(g => ids.includes(`g:${g.u}`));
    if (!list.length) return null;
    const got = this.salvOut(list);
    this.gear = this.gear.filter(g => !list.includes(g));
    for (const [t, n] of Object.entries(got)) { this.inventory[t] = (this.inventory[t] || 0) + n; this.seen.add(t); }
    Sfx.gain();
    return got;
  },

  // 벗기: 가방으로
  takeOff(slot) {
    const id = this.equip[slot];
    if (!id) return false;
    if (this.looseGear().length >= GEAR_MAX) { Sfx.soft(); toast(tr('🎒 가방에 빈칸이 없어요', '🎒 No empty space in the bag')); return false; }
    delete this.equip[slot];
    if (slot === 'weapon') { this.picked = 'hand'; this.renderInventory(); }
    Sfx.pickup();
    return true;
  },

  setWeapon(id, gear = null) {
    this.picked = id;
    if (WEAPONS[id]) this.lastWeapon = id;
    if (pouchOf(id)) this.pouchPick[pouchOf(id)] = id;
    this.closeBag(false);
    this.renderInventory();
    const def = gear || WEAPONS[id] || ITEMS[id];
    toast(`${iconHtml(def)} ${gear ? `<b class="rar-name rar${gear.rar}">${itemNames(def).main}</b>` : itemNames(def).main}`);
  },

  // ---------- 🎒 가방 (B / 주머니 옆 🎒): 왼쪽 내 모습 + 입는 곳, 오른쪽 쓰임별 아이템. 누르면 아래에 설명과 버튼 하나 ----------
  get bagOpen() { return !$('#bag-panel').classList.contains('hidden'); },

  setBag(open) {
    if (open === this.bagOpen) return;
    if (open) {
      if (this.state !== 'play') return;
      Input.reset();
      this.closeTalk(false);
      this.bagSel = null;
      this.renderBag();
    }
    $('#bag-panel').classList.toggle('hidden', !open);
    $('#btn-bag').classList.toggle('on', open);
  },

  closeBag(sound = true) {
    if (!this.bagOpen) return;
    this.setBag(false);
    if (sound) Sfx.click();
  },

  renderBag() {
    const panel = $('#bag-panel');
    const has = t => this.inventory[t] > 0, of = kind => Object.keys(ITEMS).filter(t => ITEMS[t].kind === kind && !ITEMS[t].tile && has(t));
    const gears = this.looseGear().map(g => `g:${g.u}`), quick = this.quickIds();
    // 탭 하나에 한 종류씩. pk: 아래 주머니 1~4 와 같은 번호
    const pic = (icon, emoji) => iconHtml({ icon, emoji });
    const tabs = [
      { key: 'gear', icon: pic('SHIELD', '🛡️'), ko: '장비', en: 'Gear', pk: 'weapon', ids: gears },
      { key: 'block', icon: iconHtml(ITEMS.brick), ko: '블록', en: 'Blocks', pk: 'block', ids: Object.keys(ITEMS).filter(t => ITEMS[t].tile && has(t)) },
      { key: 'food', icon: pic('APPLE', '🍎'), ko: '음식', en: 'Food', pk: 'food', ids: of('food') },
      { key: 'potion', icon: pic('POTION_R', '⚗️'), ko: '물약', en: 'Potions', pk: 'potion', ids: of('potion') },
      { key: 'material', icon: pic('LOG', '🪵'), ko: '재료', en: 'Items', ids: of('material') },
    ];
    this.bagTabs = tabs.map(t => t.key);
    const tab = tabs.find(t => t.key === this.bagTab) || tabs[0];
    this.bagTab = tab.key;
    const num = k => POUCH.findIndex(p => p.key === k) + 1, tag = k => `<u class="pk">${num(k)}</u>`;
    const gearTab = tab.key === 'gear';
    this.bagCells = [...new Set([...(gearTab ? [...WEAR_SLOTS.map(w => `slot:${w.slot}`), 'hand'] : []), ...tab.ids])];
    if (!this.bagCells.includes(this.bagSel)) this.bagSel = null;
    // 입는 곳을 누르면 거기 맞는 장비만 또렷하게, 장비를 누르면 들어갈 자리가 반짝
    const selSlot = this.bagSel && this.bagSel.startsWith('slot:') ? this.bagSel.slice(5) : null, goSlot = isGear(this.bagSel) ? (itemDef(this.bagSel) || {}).slot : null;
    const cell = id => {
      const sel = id === this.bagSel ? ' sel' : '';
      if (id.startsWith('slot:')) {
        const w = WEAR_SLOTS.find(x => x.slot === id.slice(5)), on = this.equip[w.slot], od = on && itemDef(on);
        return `<button class="bag-cell wear-cell d-${w.slot}${on ? ' on' : ' empty'}${od && od.gear ? ` rar${od.rar}` : ''}${sel}${goSlot === w.slot ? ' go' : ''}" data-cell="${id}" aria-label="${tr(w.ko, w.en)}">${od ? iconHtml(od) + enhBadge(gearOf(on)) : `<span class="shade">${pic(w.pic, '')}</span>`}${w.slot === 'weapon' && quick.includes(on) ? tag('weapon') : ''}</button>`;
      }
      // 칸에는 글씨가 없다: 등급은 바탕색, 왼쪽 위 ▲ 더 좋은 것, 왼쪽 아래 주머니 번호, 오른쪽 아래 개수 / 강화
      const def = itemDef(id), name = itemNames(def).main;
      if (def.gear) return `<button class="bag-cell rar${def.rar}${sel}${selSlot && def.slot !== selSlot ? ' dim' : ''}" data-cell="${id}" aria-label="${name}">${iconHtml(def)}${enhBadge(gearOf(id))}${quick.includes(id) ? tag('weapon') : ''}${this.better(id) ? '<em class="up"></em>' : ''}</button>`;
      return `<button class="bag-cell${sel}" data-cell="${id}" aria-label="${name}">${iconHtml(def)}<b>${this.inventory[id]}</b>${pouchOf(id) && this.pouchShow(pouchOf(id)) === id ? tag(pouchOf(id)) : ''}</button>`;
    };
    // 1번으로 번갈아 드는 무기 줄 (차례대로. 누르면 고르고 아래에서 넣기 / 빼기)
    const now = this.weapon === 'hand' ? 'hand' : this.equip.weapon;
    const quickRow = !gearTab ? '' : `<div class="bag-quick">${tag('weapon')}${quick.map(id => {
      const d = itemDef(id), c = id === this.equip.weapon ? 'slot:weapon' : id;
      return `<button class="quick-cell${d.gear ? ` rar${d.rar}` : ''}${id === now ? ' now' : ''}${this.bagSel === c ? ' sel' : ''}" data-cell="${c}">${iconHtml(d)}</button>`;
    }).join('<small>▸</small>')}${quick.includes('hand') ? '' : `<button class="quick-cell off${this.bagSel === 'hand' ? ' sel' : ''}" data-cell="hand">${iconHtml(WEAPONS.hand)}</button>`}<button class="bag-auto" data-x="quick" aria-label="${tr('자동으로 고르기', 'Auto pick')}">✨</button></div>`;
    // 칸 수는 늘 같다: 남은 자리는 빈칸으로 보인다
    const total = gearTab ? GEAR_MAX : Math.max(BAG_CELLS, Math.ceil(tab.ids.length / 6) * 6), free = Math.max(0, total - tab.ids.length);
    const oldList = panel.querySelector('.bag-items'), keep = oldList && oldList.dataset.tab === tab.key ? oldList.scrollTop : 0;
    // 창 두 개: 왼쪽 내 몸 (장비 탭에서만), 오른쪽 가방 (크기와 자리는 늘 같다)
    const me = !gearTab ? '' : `<div class="bag-me">
        <div class="bag-doll">${WEAR_SLOTS.map(w => cell(`slot:${w.slot}`)).join('')}<div class="doll-body"><canvas class="bag-look"></canvas></div></div>
        <div class="bag-lv"><button class="bag-cls" data-x="cls" aria-label="${tr('직업 바꾸기', 'Change class')}">${CLASSES[this.cls] ? CLASSES[this.cls].emoji : '❔'}</button>
          <div class="bag-xp"><i style="width:${this.level >= LEVEL_MAX ? 100 : Math.round(this.xp / xpNeed(this.level) * 100)}%"></i><span>Lv ${this.level}</span></div>
          <button class="bag-auto" data-x="wear" aria-label="${tr('자동 장착', 'Auto-equip')}">✨</button></div>
        <div class="bag-stats">${this.statRows()}</div></div>`;
    panel.innerHTML = `${me}<div class="bag-win t-${tab.key}">
        <div class="bag-top"><div class="bag-tabs">${tabs.map(t => `<button class="bag-tab t-${t.key}${t === tab ? ' on' : ''}" data-tab="${t.key}" aria-label="${tr(t.ko, t.en)}">${t.icon}${t.pk ? tag(t.pk) : ''}${t.key === 'gear' && gears.length >= GEAR_MAX ? '<em class="full"></em>' : ''}</button>`).join('')}</div><button class="bag-close" aria-label="close">✖</button></div>
        <div class="bag-folder">${quickRow}<div class="bag-items" data-tab="${tab.key}"><div class="bag-cells sq g-${gearTab ? 'gear' : 'item'}">${tab.ids.map(cell).join('')}${'<span class="bag-empty"></span>'.repeat(free)}</div></div></div>
        <div class="bag-info">${this.bagInfo()}</div></div>`;
    panel.querySelector('.bag-items').scrollTop = keep;
    panel.querySelectorAll('[data-tab]:not(.bag-items)').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.setBagTab(b.dataset.tab); }));
    panel.querySelectorAll('[data-cell]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.bagPress(b, e); }));
    panel.querySelectorAll('[data-act]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.bagAct(b.dataset.act); }));
    panel.querySelector('.bag-close').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.closeBag(); });
    panel.querySelectorAll('[data-x]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const x = b.dataset.x; if (x === 'cls') this.changeClass(); else { if (x === 'quick') this.autoQuick(); else this.autoWear(); this.renderInventory(); } }));
    // 내 모습 (입은 옷, 손에 든 것까지)
    if (!gearTab) return;
    const c = panel.querySelector('.bag-look'), dpr = Math.min(window.devicePixelRatio || 1, 2), saved = Render.ctx;
    c.width = 130 * dpr;
    c.height = 208 * dpr; // 왕관까지 들어가게
    Render.ctx = c.getContext('2d');
    Render.ctx.setTransform(130 / 30 * dpr, 0, 0, 130 / 30 * dpr, 0, 0);
    Render.drawCharacter({ x: 15, y: 39, dir: 'down', moving: false, walkT: 0, swingT: 0 }, Multi.myLook(), this.held, '', false, null, wornList(this.equip));
    Render.ctx = saved;
  },

  bagTab: 'gear',
  setBagTab(key) {
    if (key === this.bagTab) return;
    this.bagTab = key;
    this.bagSel = null;
    Sfx.click();
    this.renderBag();
  },

  // 고른 칸의 아이템 id (입는 곳이면 입은 옷, 비었으면 null)
  bagItem() {
    const sel = this.bagSel;
    return !sel ? null : sel.startsWith('slot:') ? this.equip[sel.slice(5)] || null : sel;
  },

  quickAct(id) { return this.quickIds().includes(id) ? ['quick', '1️⃣', '1번에서 빼기', 'Out of pocket 1'] : ['quick', '1️⃣', '1번에 넣기', 'Into pocket 1']; },
  // 아래 설명 줄: 큰 그림 + 이름 + 하는 일 + 버튼 (입기 / 벗기 / 들기 / 먹기 / 마시기)
  bagInfo() {
    const sel = this.bagSel, id = this.bagItem();
    if (!sel) return '';
    if (!id) {
      const w = WEAR_SLOTS.find(x => x.slot === sel.slice(5));
      return `<span class="bag-info-icon shade">${iconHtml({ icon: w.pic, emoji: '' })}</span><div class="bag-info-text"><b>${tr(w.ko, w.en)}</b></div>`;
    }
    const def = itemDef(id), { main, sub } = itemNames(def), acts = [];
    if (sel.startsWith('slot:')) acts.push(['off', '👕', '벗기', 'Take off']);
    if (def.gear) {
      // 💎 전리품: 등급 + 능력치 + 지금 입은 것과 비교 (⬆ 초록 / ⬇ 빨강)
      const worn = !sel.startsWith('slot:') && this.equip[def.slot], wd = worn && itemDef(worn), cmp = [];
      if (!sel.startsWith('slot:')) {
        for (const x of STATS) {
          const d = (def.stats[x.key] || 0) - ((wd && wd.stats && wd.stats[x.key]) || 0);
          if (d) cmp.push(`<span class="${d > 0 ? 'up' : 'down'}">${x.icon}${d > 0 ? '▲' : '▼'}${Math.abs(d)}</span>`);
        }
        acts.push(def.slot === 'weapon' ? ['wear', '✋', '들기', 'Hold'] : ['wear', '👕', '입기', 'Put on']);
      }
      if (def.slot === 'weapon') acts.push(this.quickAct(id));
      const R = RARITY[def.rar];
      return `<span class="bag-info-icon rar${def.rar}">${iconHtml(def)}</span>
      <div class="bag-info-text"><b class="rar-name rar${def.rar}">${main}</b> <small>${tr(R.ko, R.en)}</small><p>${def.power ? `${'⭐'.repeat(def.power)} ` : ''}${STATS.filter(x => def.stats[x.key]).map(x => `<span>${x.icon}+${def.stats[x.key]}%</span>`).join(' ')}</p>${cmp.length ? `<p class="bag-cmp">${cmp.join(' ')}</p>` : ''}</div>
      <div class="bag-acts">${acts.map(([act, icon, ko, en]) => `<button class="big-btn bag-act" data-act="${act}"><span>${icon}</span>${tr(ko, en)}</button>`).join('')}</div>`;
    }
    else if (def.slot) acts.push(['wear', def.kind === 'gear' ? '🛡️' : '👕', def.kind === 'gear' ? '끼우기' : '입기', 'Put on']);
    if (!sel.startsWith('slot:') && pouchOf(id)) { const n = POUCH.findIndex(p => p.key === pouchOf(id)) + 1; acts.push(['hold', '✋', `${n}번에 들기`, `Hold (${n})`]); }
    if (id === 'hand') acts.push(this.quickAct(id));
    if (def.kind === 'food') acts.push(['eat', '😋', '먹기', 'Eat']);
    if (def.kind === 'potion') acts.push(['drink', '🧪', '마시기', 'Drink']);
    return `<span class="bag-info-icon">${iconHtml(def)}</span>
      <div class="bag-info-text"><b>${main}</b>${sub ? ` <small>${sub}</small>` : ''}<p>${itemDesc(id)}</p></div>
      <div class="bag-acts">${acts.map(([act, icon, ko, en]) => `<button class="big-btn bag-act" data-act="${act}"><span>${icon}</span>${tr(ko, en)}</button>`).join('')}</div>`;
  },

  // 가방 칸을 눌렀다: 그대로 떼면 고르기, 끌면 그림이 손가락 아래에 붙어 따라온다 (가방은 흐려진다)
  // 가방 밖이나 멀리(90px) 가서 떼면 그 자리 땅에 놓는다. 제자리 근처에서 떼면 그만둔다
  bagPress(b, e) {
    const cell = b.dataset.cell, id = cell.startsWith('slot:') ? this.equip[cell.slice(5)] : cell;
    if (!id || id === 'hand' || isGear(id) || this.state !== 'play') { this.bagSelect(cell); return; }
    const x0 = e.clientX, y0 = e.clientY, panel = $('#bag-panel');
    let ghost = null;
    try { b.setPointerCapture(e.pointerId); } catch { /* 미지원 */ }
    const inPanel = (x, y) => [...panel.children].some(w => { const r = w.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
    const far = (x, y) => Math.hypot(x - x0, y - y0) > 90;
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 12) return;
      if (!ghost) {
        ghost = document.createElement('div');
        ghost.className = 'bag-ghost';
        ghost.innerHTML = iconHtml(WEAPONS[id] || ITEMS[id]);
        document.body.appendChild(ghost);
        panel.classList.add('dragging');
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
    };
    const end = ev => {
      b.removeEventListener('pointermove', move);
      b.removeEventListener('pointerup', end);
      b.removeEventListener('pointercancel', end);
      if (!ghost) { if (ev.type === 'pointerup') this.bagSelect(cell); return; }
      ghost.remove();
      panel.classList.remove('dragging');
      if (ev.type !== 'pointerup' || (inPanel(ev.clientX, ev.clientY) && !far(ev.clientX, ev.clientY))) return;
      // 손가락 아래 땅에 놓는다
      const rc = Render.canvas.getBoundingClientRect();
      const wx = Render.camX + (ev.clientX - rc.left) / Render.scale, wy = Render.camY + (ev.clientY - rc.top) / Render.scale;
      if (Toss.throw(id, wx, wy, true)) {
        if (this.bagSel === cell) this.bagSel = null;
        this.renderBag();
      } else Sfx.soft();
    };
    b.addEventListener('pointermove', move);
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
  },

  // 가방에서 하나 눌렀다: 고르고 이름을 읽어 준다
  bagSelect(id) {
    if (id === this.bagSel && isGear(id)) { this.bagAct('wear'); return; } // 고른 장비를 한 번 더 누르면 바로 입는다
    if (id.startsWith('slot:')) this.bagTab = 'gear'; // 입는 곳을 누르면 갈아입을 장비를 보여 준다
    this.bagSel = id;
    Sfx.click();
    const item = this.bagItem();
    if (item) {
      const def = itemDef(item);
      if (Store.settings.lang === 'en') Speech.speak(def.en, 'en'); else Speech.speak(def.ko, 'ko');
    }
    this.renderBag();
  },

  bagAct(act) {
    const id = this.bagItem();
    if (!id) return;
    if (act === 'off' || act === 'wear') {
      this.markStats();
      if (act === 'off') { if (this.takeOff(this.bagSel.slice(5))) this.bagSel = id; }
      else { this.wear(id); this.bagSel = `slot:${itemDef(id).slot}`; }
    } // 바뀐 능력치는 왼쪽 내 몸 창에서 반짝인다 (알림은 칸을 가려서 안 띄운다)
    else if (act === 'quick') this.toggleQuick(id);
    else if (act === 'hold') { Sfx.click(); this.setWeapon(id); return; }
    else if (act === 'drink') this.drink(id);
    else if (act === 'eat') {
      if (this.hearts >= Game.maxHearts) { Sfx.soft(); toast(tr('HP 가 가득해요!', 'HP is full!')); return; }
      const def = ITEMS[id];
      this.inventory[id]--;
      if (!this.inventory[id]) delete this.inventory[id];
      this.hearts = Math.min(Game.maxHearts, this.hearts + def.heal);
      toast(`${iconHtml(def)} ${itemNames(def).main} HP +${def.heal}`);
      Sfx.pickup();
      this.renderHearts();
    }
    this.renderInventory();
  },

  // 가방 키보드: ←→↑↓ 고르기, Enter/스페이스 첫 버튼, B/Esc 닫기
  bagKey(code) {
    const cells = this.bagCells || [], i = cells.indexOf(this.bagSel);
    if (code === 'Escape' || code === 'KeyB') { this.closeBag(); return; }
    // 1~4: 그 번호의 탭 (장비 / 블록 / 음식 / 물약), Tab / Q: 다음 탭
    const d = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code), tabs = this.bagTabs || [];
    if (d >= 0) { this.setBagTab(['gear', 'block', 'food', 'potion'][d]); return; }
    if (code === 'Tab' || code === 'KeyQ') { this.setBagTab(tabs[(tabs.indexOf(this.bagTab) + 1) % tabs.length]); return; }
    if (['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'].includes(code)) this.bagSelect(cells[(i + 1) % cells.length]);
    else if (['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(code)) this.bagSelect(cells[(i - 1 + cells.length) % cells.length]);
    else if (code === 'Enter' || code === 'Space') {
      const btn = $('#bag-panel [data-act]');
      if (btn) this.bagAct(btn.dataset.act); else Sfx.soft();
    }
  },

  // 주운 것 알리기: 머리 위에 [그림] +1 (여럿이면 위로 쌓인다) + 반짝 소리 + 이름 읽기 (잠깐 사이에 주운 것은 한 번에)
  showGain(def, text, color) {
    const now = performance.now();
    this.gainStack = now - (this.gainAt || 0) < 700 ? (this.gainStack || 0) + 1 : 0;
    this.gainAt = now;
    const icon = def.tile || def.icon ? itemIcon(def, 24) : { emoji: def.emoji };
    Floaters.add(Player.x, Player.y - 46 - this.gainStack * 20, `${itemNames(def).main} ${text}`, 12, { icon, life: 1.8, color });
    Sfx.gain();
    (this.gainNames = this.gainNames || []).push(itemNames(def).main);
    clearTimeout(this.gainTimer);
    this.gainTimer = setTimeout(() => {
      const names = [...new Set(this.gainNames)];
      this.gainNames = [];
      if (this.state !== 'play') return;
      const en = Store.settings.lang === 'en';
      Speech.speak(en ? `Got ${names.join(', ')}!` : `${names.join(', ')}!`, en ? 'en' : 'ko');
    }, 450);
  },

  addItem(type) {
    Player.happyT = Math.max(Player.happyT, 1.1); // 주우면 기쁜 얼굴
    if (baseDef(type) && baseDef(type).slot) {
      // 받은 무기/옷 (예전 기기에서 온 선물): 보통 등급 장비로
      if (this.addGear(makeGear(0, type))) this.showGain(baseDef(type), '+1');
      this.renderInventory();
      return;
    }
    const def = ITEMS[type];
    this.seen.add(type);
    if (def.kind === 'heart') {
      this.hearts = Math.min(Game.maxHearts, this.hearts + CONFIG.HEART_HEAL);
      this.showGain(def, `HP +${CONFIG.HEART_HEAL}`, "#e53935");
      this.renderHearts();
      return;
    }
    // 다쳤을 때 음식을 주우면 바로 먹는다
    if (def.kind === 'food' && type !== 'cake' && this.hearts < Game.maxHearts) {
      this.hearts = Math.min(Game.maxHearts, this.hearts + (def.heal || 20));
      this.showGain(def, `😋 HP +${def.heal || 20}`, '#e53935');
      this.renderHearts();
      return;
    }
    this.inventory[type] = (this.inventory[type] || 0) + 1;
    this.showGain(def, '+1');
    this.renderInventory(type);
  },

  // 손에 든 것이 바뀌거나 가방이 바뀌면: ✋ 버튼 그림, 아래 주머니 4칸, (열려 있으면) 가방
  renderInventory(bumpType) {
    if (this.quests && this.quests.some(q => q.k === 'bring' || q.k === 'build')) Quests.render();
    this.renderAction();
    this.renderPouch(bumpType);
    if (this.bagOpen) this.renderBag();
  },

  // 큰 단추: 손에 든 것 + 누르면 하는 일 (때리기 / 놓기 / 던지기 / 마시기, 마을 사람 옆에서는 열기)
  renderAction() {
    const town = Town.near && !Monsters.anyInFront(), seed = !town && this.seedTile();
    const line = this.fish ? (this.fish.bite ? 'pull' : 'wait') : null, k = town ? 'town' : line || (seed ? (CROP_TILES.has(World.tile(seed.x, seed.y)) ? 'pick' : GROWING.has(World.tile(seed.x, seed.y)) ? 'grow' : 'plant') : pouchOf(this.held) || 'weapon'), key = `${k}|${this.held}|${Store.settings.lang}`;
    if (key === this.actionKey) return;
    this.actionKey = key;
    const [ko, en] = { town: ['열기', 'Open'], weapon: ['때리기', 'Hit'], block: ['놓기', 'Place'], food: ['던지기', 'Throw'], plant: ['심기', 'Plant'], pick: ['거두기', 'Pick'], grow: ['자라는 중', 'Growing'], wait: ['기다려요', 'Wait'], pull: ['당기기!', 'Pull!'], potion: ['마시기', 'Drink'] }[k];
    $('#btn-action').innerHTML = `${town ? '💬' : line ? '🎣' : iconHtml(WEAPONS[this.held] || ITEMS[this.held])}<em class="act-lab">${tr(ko, en)}</em>`;
  },

  renderPouch(bump) {
    const el = $('#pouch'), held = this.held;
    el.innerHTML = '';
    POUCH.forEach((p, k) => {
      const ids = this.pouchIds(p.key), id = this.pouchShow(p.key), on = pouchOf(held) === p.key;
      const btn = document.createElement('button');
      btn.className = `pouch-slot${on ? ' on' : ''}${id ? '' : ' empty'}${(p.key === 'weapon' ? this.quickIds() : ids).length > 1 ? ' more' : ''}${bump && pouchOf(bump) === p.key ? ' bump' : ''}`;
      btn.setAttribute('aria-label', p.en);
      btn.innerHTML = (id ? `${iconHtml(WEAPONS[id] || ITEMS[id])}${ITEMS[id] ? `<b>${this.inventory[id]}</b>` : ''}` : `<span class="pouch-empty">${p.icon}</span>`) + `<i>${k + 1}</i>`;
      btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.pouchTap(k); });
      el.appendChild(btn);
    });
  },
};

// ============================================================
// Social — 💬 말풍선 / 🦘 점프 / 🎁 주기 / 😋 먹기: 모든 캐릭터가 쓸 수 있다 (🤝 놀아주기도 같은 것을 쓴다).
//          말풍선은 다른 사람 화면에도 뜨고, 가까이 있으면 소리로 읽어 준다 (글자 읽기 연습)
// ============================================================
const SAY_WORDS = [
  ['안녕!', 'Hi!'], ['같이 가자!', "Let's go!"], ['이리 와!', 'Come here!'], ['고마워!', 'Thank you!'],
  ['최고야!', 'Awesome!'], ['도와줘!', 'Help me!'], ['사랑해!', 'I love you!'], ['내가 지켜줄게!', "I'll protect you!"],
  ['잡아 봐라~', 'Catch me!'], ['선물이야!', 'For you!'],
];
const SAY_EMOJI = ['😊', '😆', '👍', '💕', '👋', '🎉', '😮', '😢'];
const SAY_SEC = 3;
const BUDDY_DEFAULT = '지율';
const BUDDY_LEASH = 5; // 🤝 놀아주기: 아이에게서 이 칸 수보다 멀어지면 하던 일을 두고 아이에게 간다 // 🤝 놀아주기를 켜면 처음 골라져 있는 사람
const SAY_MAX = 20; // 글자 수 (직접 쓰는 말도 20글자까지)
const JUMP_SEC = 0.45;
const tr = (ko, en) => (Store.settings.lang === 'en' ? en : ko);
const sayLang = text => (/[가-힣]/.test(text) ? 'ko' : 'en');

// 💬 대화 기록: 같은 서버 사람들이 한 말. 아래 가운데 줄에 최근 3줄, 넓은 대화 창에 전부
const Chat = {
  log: [],
  add(name, text, mine, far = false) {
    this.log.push({ name: name || '?', text, mine, far });
    if (this.log.length > 60) this.log.shift();
    this.render();
  },
  line(m) {
    const div = document.createElement('div');
    div.className = `chat-line${m.mine ? ' mine' : ''}${m.far ? ' far' : ''}`;
    const b = document.createElement('b');
    b.textContent = `${m.name}:`;
    b.style.color = m.mine ? '#90caf9' : '#ffe082';
    div.append(b, document.createTextNode(m.text));
    return div;
  },
  render() {
    const box = $('#chat-box');
    if (box) box.replaceChildren(...this.log.slice(-3).map(m => this.line(m)));
    // 새 말이 오면 12초만 보이고 사라진다 (지난 말은 💬 에서)
    if (box && this.log.length) { box.classList.add('show'); clearTimeout(this.hideT); this.hideT = setTimeout(() => box.classList.remove('show'), 12000); }
    const full = document.querySelector('#talk-panel .talk-log');
    if (full) {
      full.replaceChildren(...this.log.map(m => { const d = this.line(m); d.querySelector('b').style.color = m.mine ? '#1565c0' : '#c62828'; return d; }));
      full.scrollTop = full.scrollHeight;
    }
  },
};

const Social = {
  // 🔊 음성 ON/OFF: 모든 사람의 말풍선을 소리로 읽어 줄지 (이 기기에만 저장, 처음엔 ON)
  voiceOn: Store.get('bc.sayVoice', true) !== false,

  initVoice() {
    const btn = $('#btn-voice');
    const show = () => {
      btn.classList.toggle('on', this.voiceOn);
      btn.innerHTML = `${this.voiceOn ? '🗣️' : '🤐'}<span>${tr('음성', 'Voice')} ${this.voiceOn ? 'ON' : 'OFF'}</span>`;
    };
    btn.addEventListener('click', () => {
      this.voiceOn = !this.voiceOn;
      Store.set('bc.sayVoice', this.voiceOn);
      if (!this.voiceOn) window.speechSynthesis?.cancel(); // 읽던 것도 멈춘다
      show();
      toast(this.voiceOn ? '🗣️ ON' : '🤐 OFF');
    });
    show();
  },
  // 📖 단어 ON/OFF: 단어 카드를 낼지 (어른은 끄고 논다). 탭마다 기억하고, 새 탭은 이 기기에서 마지막으로 고른 것 (처음엔 ON)
  wordsOn: (TabStore.get('bc.words', null) ?? Store.get('bc.words', true)) !== false,

  initWords() {
    $('#btn-kid').addEventListener('click', () => Game.toggleKid());
    $('#btn-book').addEventListener('click', () => { $('#volume-pop').classList.add('hidden'); Game.setBook(!Game.bookOpen); });
    $('#book-panel').addEventListener('click', e => {
      if (e.target.closest('#btn-book-dl')) { Book.download(); return; }
      if (e.target.id === 'book-panel' || e.target.closest('#btn-book-close')) Game.setBook(false);
    });
    const btn = $('#btn-words');
    const show = () => {
      btn.classList.toggle('on', this.wordsOn);
      btn.innerHTML = `📖<span>${tr('단어', 'Words')} ${this.wordsOn ? 'ON' : 'OFF'}</span>`;
    };
    btn.addEventListener('click', () => {
      this.wordsOn = !this.wordsOn;
      TabStore.set('bc.words', this.wordsOn);
      Store.set('bc.words', this.wordsOn);
      show();
      toast(`📖 ${this.wordsOn ? 'ON' : 'OFF'}`);
    });
    show();
  },
  // voice: 내 기기에서도 읽어 줄지 (🤝 놀아주기가 저절로 하는 말은 내 기기에서는 읽지 않는다)
  say(text, voice = true) {
    Player.sayText = String(text).slice(0, SAY_MAX);
    Player.sayT = SAY_SEC;
    Player.saySeq = (Date.now() % 1e8) + Math.random(); // 다른 사람이 새 말인지 알아보게
    Chat.add(Game.playerName, Player.sayText, true);
    if (voice && Game.state === 'play' && this.voiceOn) Speech.speak(Player.sayText, sayLang(Player.sayText));
  },

  emote(icon) {
    Player.emote = icon;
    Player.emoteT = 1.6;
  },

  jump() {
    if (Player.jumpT > 0 || Game.state !== 'play') return false;
    Player.jumpT = JUMP_SEC;
    Sfx.jump();
    return true;
  },

  // 가까이 있는 사람 (r 칸 안, 가장 가까운)
  nearPeer(r) {
    let best = null, bd = r * T;
    for (const p of Multi.activePeers()) {
      const d = Math.hypot(p.x - Player.x, p.y - Player.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },

  // 가진 것 하나 (무기, 옷, 재료, 블록, 먹이, 물약 무엇이든. 안 고르면 손에 든 것)를 그 사람 발밑에 놓아 준다 (그 사람이 줍는다)
  lastGive: null,
  give(to, id = Game.heldBlock || Game.heldFood || Game.heldPotion) {
    if (!id || !to || !Game.takeOne(id)) return false;
    const dx = Player.x - to.x, dy = Player.y - to.y, d = Math.hypot(dx, dy) || 1;
    let x = to.x + dx / d * 0.3 * T, y = to.y + dy / d * 0.3 * T;
    if (!World.canStand(x, y, 6)) { x = to.x; y = to.y; }
    this.lastGive = { type: id, x, y, at: performance.now() }; // 내가 도로 줍지 않게
    if (Multi.isGuest) Multi.send('drop', 'H', id, Math.round(x), Math.round(y));
    else Items.add(id, x, y, { dropped: true });
    Floaters.add(to.x, to.y - 36, '🎁', 18);
    Sfx.pickup();
    Game.renderInventory();
    return true;
  },

  // 나를 따라오는 동물 하나를 그 사람에게 (그 사람을 따라간다). 준 동물을 돌려준다
  givePet(to) {
    const m = to && Monsters.list.find(mm => mm.owner === Multi.sid);
    if (!m) return null;
    if (Multi.isGuest) Multi.send('givePet', 'H', m.id, to.sid);
    else Monsters.give(m, Multi.sid, to.sid);
    Floaters.add(m.x, m.y - 30, '🎁', 18);
    Sfx.pickup();
    return m;
  },
};

// 🤝 놀아주기가 아이 곁에 짓는 것. 한 줄이 맵 한 줄 (W: 벽 - 바위/벽돌/나무, T: 나무, f: 꽃, D: 문(있으면), .: 빈칸)
const BUDDY_PROJECTS = {
  house: { emoji: '🏠', plan: [
    'WWWWWW',
    'W.f..W',
    'W..f.W',
    'W....W',
    'WWD.WW',
  ] },
  heart: { emoji: '💚', plan: [ // 하트숲: 아래 끝이 열려 있어서 안으로 들어갈 수 있다
    '.TT.TT.',
    'T..T..T',
    'T.f.f.T',
    '.T.f.T.',
    '..T.T..',
  ] },
  maze: { emoji: '🌀', plan: [ // 위 왼쪽으로 들어가서 아래 오른쪽으로 나온다
    'W.WWWWW',
    'W...W.W',
    'WWW.W.W',
    'W...W.W',
    'W.WWW.W',
    'W.....W',
    'WWWWW.W',
  ] },
  castle: { emoji: '🏰', plan: [ // 탑이 뾰족뾰족한 성 (가운데 문)
    'W.W.W.W',
    'WWWWWWW',
    'W.....W',
    'W..f..W',
    'WWWDWWW',
  ] },
  smile: { emoji: '😊', plan: [ // 나무 동그라미 안에 꽃으로 웃는 얼굴 (아래로 들어간다)
    '.TTTTT.',
    'T.....T',
    'T.f.f.T',
    'T.....T',
    'Tf...fT',
    'T.fff.T',
    '.TT.TT.',
  ] },
  garden: { emoji: '🌸', plan: [ // 꽃 동그라미 (가운데 나무 한 그루)
    '.fff.',
    'f...f',
    'f.T.f',
    'f...f',
    '.f.f.',
  ] },
};
// 칸 글자 → 놓을 수 있는 블록 (앞에 있는 것부터)
const BUDDY_CELL = { W: ['brick', 'sapling'], T: ['sapling'], f: ['flower'], D: ['gate'] }; // 묘목은 자라서 나무
// 캐서 얻는 블록 → 맵 칸
const BUDDY_DIG = { sapling: TILE.TREE, flower: TILE.FLOWER }; // 나무를 캐면 묘목이 나온다

// ============================================================
// Buddy — 🤝 놀아주기: 내 캐릭터가 저절로 아이(가장 가까운 다른 사람) 곁에서 논다.
//         아이 둘레 몬스터 사냥, 초식동물 꼬시기, 꽃/나무 캐서 둘레에 심기, 떨어진 것 줍기, 따라다니며 😊👋.
//         켜져 있는 동안 다른 사람은 절대 맞지 않는다 (Multi.hitPeers). 키/조이스틱을 쓰면 그동안은 내가 움직인다.
//         카드는 띄우지 않고(잡은 수만 센다), 집 문에 닿아도 제작대를 열지 않는다
// ============================================================
const Buddy = {
  on: false,
  vec: { x: 0, y: 0 }, // 이번 프레임에 가고 싶은 쪽 (Input.vector 가 쓴다)
  task: null, // { kind: 'hunt' | 'tame' | 'gather' | 'build' | 'collect' | 'follow', until, ... }
  thinkT: 0,
  chatT: 3,
  restT: 0, // 일 하나를 끝내고 잠깐 따라다니기만 하는 시간
  backT: 0, // 맞거나 때린 뒤 잠깐 물러서는 시간
  eatT: 0,
  said: {}, // 말 → 다시 해도 되는 시각
  reactAt: {}, // 반응 → 다시 해도 되는 시각
  watchFrom: 0, // 이 시각 뒤에 바뀐 것만 반응한다 (켜자마자 옛것에 반응하지 않게)
  kidPets: null,
  nearIds: null,
  killCheck: 0,
  lastKill: 0,
  lastSt: '',
  kidPlaced: null,
  gifted: new Set(), // 내가 아이에게 준 동물 (꼬셨다고 반응하지 않게)
  mazes: [], // 다 지은 미로 (숨바꼭질)
  friendHit: false,
  meHit: false,
  path: [],
  pathKey: '',
  pathT: 0,
  stuck: { x: 0, y: 0, t: 0 },
  home: null, // 혼자일 때 머무는 곳
  project: null, // 짓는 중 { kind, cells: [{ x, y, ch, tries }] }
  projectN: 0, // 다음에 지을 것 (집 → 하트숲 → 미로 차례로)
  projectT: 0, // 다 지은 뒤 다음 것을 시작하기까지 쉬는 시간

  // who: 놀아줄 사람 이름 (그 이름의 사람만 따라다닌다)
  toggle(who) {
    this.on = !this.on;
    this.target = this.on ? who || null : null;
    // 이름은 단추 아래에 잠깐만 (단추는 그림만)
    const tag = $('#btn-buddy span');
    tag.textContent = this.on ? `🤝 ${this.target || tr('놀아주기', 'Play buddy')}` : '🤝 OFF';
    tag.classList.add('show');
    clearTimeout(this.tagT);
    this.tagT = setTimeout(() => tag.classList.remove('show'), 2500);
    this.task = null;
    this.path = [];
    this.home = { x: Player.x, y: Player.y };
    this.project = null;
    this.projectT = 5;
    this.watchFrom = performance.now() + 2000;
    this.said = {};
    this.reactAt = {};
    $('#btn-buddy').classList.toggle('on', this.on);
    // (켰는지/누구와인지는 단추 아래 이름표로 보여 준다)
    if (this.on) this.emote('👋');
    else Game.picked = Game.lastWeapon;
    Game.renderInventory();
  },

  emote(icon) {
    Player.emote = icon;
    Player.emoteT = 1.6;
  },

  // 같이 놀 아이: 가장 가까운, 놀고 있는 다른 사람 (없으면 null)
  friend() {
    let best = null, bd = Infinity;
    for (const p of Multi.visiblePeers()) {
      if (this.target && p.name !== this.target) continue; // 고른 사람만 (없으면 켠 곳 둘레에서 논다)
      const d = Math.hypot(p.x - Player.x, p.y - Player.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  },

  // 놀이의 가운데: 아이 (혼자면 켰을 때 있던 곳)
  anchor() { return this.friend() || this.home; },

  dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); },

  update(dt) {
    this.vec = { x: 0, y: 0 };
    if (Game.state !== 'play') return;
    const f = this.friend();
    if (f && f.hitT > 0 && !this.friendHit && this.dist(f, Player) < 10 * T) { this.emote('😠'); this.thinkT = 0; }
    this.friendHit = !!(f && f.hitT > 0);
    // 내가 맞았다: 잠깐 물러선다 (사람처럼)
    if (Player.hitT > 0 && !this.meHit) this.backT = randFloat(0.4, 0.8);
    this.meHit = Player.hitT > 0;
    this.backT -= dt;
    this.thinkT -= dt;
    this.restT -= dt;
    this.projectT -= dt;
    if (f) this.watch(f);
    // 🚪 아이가 다른 맵으로 갔다: 사람처럼 그쪽 문까지 걸어가서 넘어간다 (순간이동하지 않는다. CLAUDE.md 규칙 1)
    if (f && this.otherMap(f)) {
      const p = this.portalToward(World.stageAtPx(f.x, f.y));
      if (p) { this.goTo((p.x + 0.5) * T, (p.y + 0.5) * T, 2); this.talk('door', [['기다려! 나도 갈게!', 'Wait! Coming!']], 20); return; }
    }
    // 먹을 것은 아이에게 양보한다: 떨어진 하트/먹이는 줍지 않고, 내 가방 것도 하트가 2개 이하일 때만 먹는다.
    // 아이가 다쳤으면 (하트 3개 이하) 내 물약/먹이를 갖다 준다
    this.eatT -= dt;
    if (this.eatT <= 0 && (!this.task || !['hunt', 'gift'].includes(this.task.kind))) {
      const gift = f && f.hearts <= (f.mh || CONFIG.MAX_HEARTS) * 0.5 && (Game.inventory.redpot > 0 ? 'redpot' : Game.edible());
      if (gift) {
        this.eatT = 8;
        this.start('gift', { item: gift }, 10);
        this.talk('heal', [['이거 먹고 힘내!', 'Here, eat this!'], ['아프지 마! 이거 줄게', "Don't be hurt! For you"]], 8);
      } else if (Game.hearts <= Game.maxHearts * 0.35 && Game.eatOne()) {
        this.eatT = 6;
        this.emote('😋');
      }
    }
    if (this.thinkT <= 0) { this.thinkT = 0.4; this.think(); }
    if (this.task && performance.now() > this.task.until) {
      const t = this.task;
      if (t.kind === 'tag') Social.say(t.phase === 'chase' ? tr('헥헥, 못 잡겠다~', "Phew, you're fast!") : tr('나 잡아 봐~', 'Catch me~'), false);
      if (t.kind === 'hide' && t.hidden) Social.say(tr('여기 있지롱!', "I'm here!"), false);
      this.done();
    }
    if (this.task) this[this.task.kind](this.task, dt);
    this.checkStuck(dt);
    // 가끔 아이를 보며 😊
    this.chatT -= dt;
    if (this.chatT <= 0) {
      this.chatT = randFloat(5, 9);
      if (f && this.dist(f, Player) < 4 * T && !(this.task && this.task.kind === 'hunt')) {
        if (Math.random() < 0.3) this.talk('chat', [['같이 놀자!', "Let's play!"], ['재밌다!', 'This is fun!'], ['뭐 하고 놀까?', 'What should we do?'], ['사랑해!', 'I love you!']], 25);
        else this.emote(['😊', '👋', '🎵', '😆', '👍'][Math.floor(Math.random() * 5)]);
      }
    }
  },

  done(icon) {
    if (icon) this.emote(icon);
    // 짓는 중에는 쉬지 않고 이어서 (가끔만 아이 곁으로)
    this.restT = this.task && this.task.project ? (Math.random() < 0.4 ? randFloat(2, 4) : 0) : randFloat(2, 5);
    this.task = null;
    this.path = [];
    if (Game.heldBlock || Game.heldFood) { Game.picked = Game.lastWeapon; Game.renderInventory(); }
  },

  start(kind, data, sec) {
    this.task = { kind, ...data, until: performance.now() + sec * 1000 };
    this.path = [];
  },

  // 할 일 고르기: 아이 둘레 몬스터 > 너무 멀면 따라가기 > (쉬는 시간이 아니면) 꼬시기/캐기/심기/줍기 > 따라다니기
  think() {
    const a = this.anchor(), me = Player;
    const t = this.task;
    // 위험: 아이 둘레 몬스터가 먼저 (아이에게 가까운 순), 그다음 나를 쫓는 몬스터
    // (아이에게 가는 길에는 바로 붙은 것만 상대한다)
    const near = this.dist(a, me) < 5 * T ? 3 : 1.2; // 아이가 멀면 내 몸에 붙은 것만 상대하고 아이에게 간다
    const threats = Monsters.list.filter(m => !m.def.calm && !m.owner && (this.dist(m, a) < 4 * T || this.dist(m, me) < near * T));
    const threat = threats.sort((x, y) => this.dist(x, a) - this.dist(y, a))[0];
    if (threat) {
      if (!t || t.kind !== 'hunt' || (t.m !== threat && this.dist(threat, a) < this.dist(t.m, a) - T)) {
        const guard = a !== this.home && this.dist(threat, a) < this.dist(threat, me);
        this.start('hunt', { m: threat }, 20);
        this.emote(guard ? '🛡️' : Math.random() < 0.5 ? '💪' : '⚔️');
        if (guard) this.talk('guard', [['내가 지켜줄게!', "I'll protect you!"], ['내 뒤에 있어!', 'Stay behind me!']], 15);
      }
      return;
    }
    // 아이가 멀어지면 하던 일 (캐기/짓기/꼬시기)은 두고 따라간다 (술래잡기/숨바꼭질은 빼고)
    if (t && !['follow', 'tag', 'hide', 'guide', 'gift'].includes(t.kind) && a !== this.home && this.dist(a, me) > BUDDY_LEASH * T) {
      this.done();
      this.start('follow', {}, 4);
      return;
    }
    if (t && t.kind !== 'follow') return;
    // ❤️ 내가 다쳤으면 가까운(7칸 안) 하트를 먹으러 간다 (아이가 다쳐서 가까이 있으면 양보)
    if (Game.hearts < Game.maxHearts) {
      const h = Items.list.filter(it => it.type === 'heart' && !Items.pending.has(it.id) && this.dist(it, me) < 7 * T && this.dist(it, a) < BUDDY_LEASH * T && this.mayTake(it))
        .sort((x, y) => this.dist(x, me) - this.dist(y, me))[0];
      if (h) { this.start('heart', { it: h }, 10); this.emote('❤️'); return; }
    }
    // 3탄 🧭 미로: 아이가 미로 안에 있으면 "따라와!" 하고 앞장서서 보물 상자까지 길을 알려 준다
    const kid = this.friend();
    if (kid && this.inMaze(kid) && (this.reactAt.guide || 0) < performance.now()) {
      this.start('guide', {}, 120);
      this.emote('🧭');
      this.talk('guide', [['따라와! 길 알려 줄게', "Follow me! I'll show you the way"]], 20);
      return;
    }
    // 아이 곁에 붙어 있는다 (짓는 중에는 재료를 캐러 조금 더 멀리까지)
    if (this.dist(a, me) > (this.project ? 4 : 3) * T || this.restT > 0) { if (!t) this.start('follow', {}, 4); return; }

    // 아이가 짓던 곳에서 멀어졌으면 (가운데가 7칸 밖) 그만두고, 나중에 아이 곁에서 새로 짓는다
    if (this.project && a !== this.home) {
      const pr = this.project, cx = (pr.ox + pr.w / 2) * T, cy = (pr.oy + pr.h / 2) * T;
      if (Math.hypot(a.x - cx, a.y - cy) > 5 * T) { this.project = null; this.projectT = 8; }
    }
    // 짓는 중이면 대부분 그걸 이어서 한다
    if (!this.project && this.projectT <= 0) this.startProject(a);
    if (this.project && Math.random() < 0.6 && this.projectStep(a)) return;

    const choices = [];
    const myPets = Monsters.list.filter(m => m.owner === Multi.sid).length;
    // 좋아하는 음식을 가진 동물만 (없으면 🍬 사탕)
    const liked = m => [m.def.likes, 'cake'].find(id => id && Game.inventory[id] > 0);
    const wild = Monsters.list.filter(m => Monsters.tameable(m) && !m.owner && this.dist(m, a) < 5 * T && liked(m))
      .sort((x, y) => this.dist(x, me) - this.dist(y, me))[0];
    const food = wild && liked(wild);
    if (food && wild && myPets < 3) choices.push(['tame', { m: wild, food }, 12]);
    const dig = (Game.inventory.flower || 0) < 4 && this.findTile(a, [TILE.FLOWER], 4);
    if (dig) choices.push(['gather', { tx: dig.x, ty: dig.y, tile: TILE.FLOWER }, 10]);
    if (Game.inventory.flower > 0 || (Game.inventory.torch > 0 && DARK_REGIONS.has(World.regionAtPx(Player.x, Player.y)))) {
      choices.push(['build', { block: this.pickBlock(), left: randInt(2, 3) }, 14]);
    }
    // 아이 곁에 떨어진 것: 줍지 않고 옆에 가서 👉 (아이가 줍게)
    const f = this.friend();
    const item = f && Items.list.filter(it => this.dist(it, f) < 4 * T && this.dist(it, f) > 1.5 * T)
      .sort((x, y) => this.dist(x, f) - this.dist(y, f))[0];
    if (item) choices.push(['show', { it: item }, 6]);
    // 2탄: 아이 곁 네잎클로버를 찾아서 옆에 가서 👉 (뽑는 건 아이가)
    const lucky = f && Monsters.nearLucky(f.x, f.y, 4);
    if (lucky && this.dist(lucky, f) > 1.2 * T) choices.push(['show', { it: { ...lucky, lucky: true } }, 8], ['show', { it: { ...lucky, lucky: true } }, 8]);
    // 선물: 따라오는 동물 (아이 동물이 3마리보다 적으면), 꽃/먹이가 넉넉하면 하나
    if (f) {
      const kidPets = Monsters.list.filter(m => m.owner === f.sid).length;
      if (myPets > 0 && kidPets < 3) choices.push(['gift', { pet: true }, 10]);
      const keep = id => ({ food: 2, material: 2, block: id === 'flower' ? 5 : 2, potion: 0, wear: 0, gear: 0 }[ITEMS[id].kind] ?? 99);
      const extras = Object.keys(ITEMS).filter(id => ITEMS[id].kind !== 'heart' && Game.inventory[id] > keep(id));
      const extra = extras[Math.floor(Math.random() * extras.length)];
      if (extra) choices.push(['gift', { item: extra }, 15], ['gift', { item: extra }, 15]);
      // 숨바꼭질: 아이 가까이 지어 둔 미로가 있으면
      const mz = this.mazes.find(z => Math.hypot((z.ox + z.w / 2) * T - f.x, (z.oy + z.h / 2) * T - f.y) < 10 * T);
      if (mz && (this.reactAt.hide || 0) < performance.now()) { choices.push(['hide', { maze: mz }, 45]); }
    }
    if (choices.length && Math.random() < 0.7) {
      const [kind, data, sec] = choices[Math.floor(Math.random() * choices.length)];
      this.start(kind, data, sec);
      this.emote({ tame: '🍎', gather: '🌷', build: '🌷', show: '👀', gift: '🎁', hide: '🙈' }[kind]);
      if (kind === 'hide') this.reactAt.hide = performance.now() + 90000;
      if (kind === 'tame') this.talk('tame', [['친구 데려올게!', "I'll bring a friend!"]], 20);
      if (kind === 'show') this.talk('show', [['여기 있어! 주워 봐!', 'Look! Pick it up!']], 15);
    } else if (!t) this.start('follow', {}, randFloat(3, 6));
  },

  // ---------- 짓기: 집 / 하트숲 / 미로 ----------
  // 아이에게서 3~5칸 떨어진, 거의 다 비어 있는 풀밭을 골라 시작한다 (아이가 서 있는 칸은 넣지 않는다)
  startProject(a) {
    if (isMaze(World.stageAtPx(a.x, a.y))) { this.projectT = 10; return; } // 미로 탄: 길을 막지 않게 짓지 않는다
    const kinds = Object.keys(BUDDY_PROJECTS), kind = kinds[this.projectN % kinds.length];
    const plan = BUDDY_PROJECTS[kind].plan, w = plan[0].length, h = plan.length;
    const ax = Math.floor(a.x / T), ay = Math.floor(a.y / T);
    let best = null;
    for (let n = 0; n < 60; n++) {
      const ang = Math.random() * Math.PI * 2, r = randFloat(3, 5);
      const ox = Math.round(ax + Math.cos(ang) * r - w / 2), oy = Math.round(ay + Math.sin(ang) * r - h / 2);
      if (ax >= ox - 1 && ax <= ox + w && ay >= oy - 1 && ay <= oy + h) continue; // 아이 자리와 겹친다
      let ok = 0, bad = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const tt = World.tile(ox + x, oy + y);
          const free = (tt === TILE.GRASS || tt === TILE.SAND) && !(ox + x === World.door.x && oy + y > World.door.y && oy + y <= World.door.y + 4);
          if (plan[y][x] === '.') {
            if (BLOCKING.has(tt) || tt === TILE.DOOR) bad++;
            // 테두리의 빈칸은 드나드는 곳: 바깥쪽 칸이 막혀 있으면 안 된다
            const out = [[x === 0, -1, 0], [x === w - 1, 1, 0], [y === 0, 0, -1], [y === h - 1, 0, 1]].filter(o => o[0]);
            if (out.some(([, dx, dy]) => BLOCKING.has(World.tile(ox + x + dx, oy + y + dy)))) bad += 3;
          } else if (free) ok++; else bad++;
        }
      }
      if (bad <= 2 && (!best || bad < best.bad)) best = { ox, oy, bad };
      if (best && best.bad === 0) break;
    }
    if (!best) { this.projectT = 10; return; } // 자리가 없다: 잠깐 뒤 다시
    const cells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (plan[y][x] !== '.') cells.push({ x: best.ox + x, y: best.oy + y, ch: plan[y][x], tries: 0 });
    // 벽/나무 먼저, 꽃/문은 나중에. 가까운 것부터 차례로 이어지게
    cells.sort((p, q) => ('fD'.includes(p.ch) - 'fD'.includes(q.ch)) || (p.y - q.y) || (p.x - q.x));
    this.project = { kind, cells, ox: best.ox, oy: best.oy, w, h };
    this.projectN++;
    this.emote(BUDDY_PROJECTS[kind].emoji);
    this.talk('build', [{ house: ['집 지어 줄게!', "I'll build a house!"], heart: ['하트숲 만들자!', "Let's make a heart forest!"], maze: ['미로 만들어 줄게!', "I'll make a maze!"],
      castle: ['성 지어 줄게!', "I'll build a castle!"], smile: ['웃는 얼굴 만들어 볼까?', "Let's make a smiley face!"], garden: ['꽃밭 만들어 줄게!', "I'll make a flower garden!"] }[kind]], 5);
    console.log('[Buddy] 짓기 시작', kind, best);
  },

  // 다음 칸 하나: 블록이 있으면 놓으러, 없으면 캐러 간다. 할 게 있으면 true
  projectStep(a) {
    const pr = this.project;
    const done = c => {
      const tt = World.tile(c.x, c.y), want = BUDDY_CELL[c.ch].map(id => TILE[ITEMS[id].tile]);
      if (want.includes(TILE.SAPLING)) want.push(TILE.TREE); // 다 자란 나무도 된 것
      return want.includes(tt) || c.tries >= 5;
    };
    const left = pr.cells.filter(c => !done(c));
    if (!left.length) { this.finishProject(); return false; }
    const now = performance.now();
    const fail = c => { c.tries++; c.wait = now + 3000; }; // 아이가 서 있는 등 막혔다: 3초 뒤 다시 (5번까지)
    for (const c of left) {
      if (c.wait > now) continue;
      const ids = BUDDY_CELL[c.ch];
      const block = ids.find(id => Game.inventory[id] > 0);
      // 재료는 몇 개씩 모아 와서 한꺼번에 놓는다 (하나씩 왔다 갔다 하지 않게)
      const need = left.filter(o => BUDDY_CELL[o.ch] === ids).length;
      const have = ids.reduce((n, id) => n + (Game.inventory[id] || 0), 0);
      const canDig = ids.some(id => BUDDY_DIG[id] !== undefined);
      pr.gathering = canDig && (have === 0 || (pr.gathering && have < Math.min(4, need)));
      if (block && !pr.gathering) {
        if (!this.canPlaceAt(block, c.x, c.y)) { fail(c); continue; }
        this.start('build', { block, left: 1, target: { x: c.x, y: c.y }, stand: this.standNear(c.x, c.y), cell: c, project: true }, 12);
        if (!this.task.stand) { fail(c); this.task = null; continue; }
        return true;
      }
      // 재료 캐기 (문은 캘 수 없으니 그냥 빈칸으로 둔다, 꽃은 둘레에 없으면 건너뛴다)
      const tiles = ids.map(id => BUDDY_DIG[id]).filter(v => v !== undefined);
      const spot = tiles.length && this.findTile(a, tiles, 4, true);
      if (!spot && block) { pr.gathering = false; return this.projectStep(a); } // 더 캘 게 없다: 있는 것부터 놓는다
      if (spot) {
        this.start('gather', { tx: spot.x, ty: spot.y, tile: World.tile(spot.x, spot.y), project: true }, 15);
        return true;
      }
      c.tries = 5;
    }
    return false;
  },

  finishProject() {
    const { kind, ox, oy, w, h } = this.project;
    if (kind === 'maze') this.mazes.push({ ox, oy, w, h });
    this.talk('built', [{ house: ['집 다 지었다! 들어가 봐!', 'House done! Go inside!'], heart: ['하트숲 완성!', 'Heart forest done!'], maze: ['미로 완성! 들어가 봐!', 'Maze done! Go in!'],
      castle: ['성 완성! 들어가 봐!', 'Castle done! Go in!'], smile: ['웃는 얼굴 완성! 😊', 'Smiley face done! 😊'], garden: ['꽃밭 완성! 예쁘지?', 'Flower garden done! Pretty?'] }[kind]], 5);
    this.project = null;
    this.projectT = randFloat(25, 45);
    this.emote('🎉');
    Floaters.add(Player.x, Player.y - 40, BUDDY_PROJECTS[kind].emoji, 26);
    Sfx.success();
    console.log('[Buddy] 다 지었다', kind);
  },

  // 내가 지은 칸 (캐지 않는다)
  inProject(x, y) {
    const pr = this.project;
    return pr && x >= pr.ox && x < pr.ox + pr.w && y >= pr.oy && y < pr.oy + pr.h;
  },

  // 심을 블록: 꽃 > 묘목 > (늪/미로처럼 어두우면) 횃불 > 벽돌
  pickBlock() {
    const swamp = DARK_REGIONS.has(World.regionAtPx(Player.x, Player.y));
    const order = swamp ? ['torch', 'flower', 'sapling'] : ['flower', 'sapling', 'torch', 'brick'];
    return order.find(id => Game.inventory[id] > 0) || null;
  },

  // a 둘레 r 칸 안에서 types 인 칸 (갈 수 있는 곳 옆에 있는 것) 중 가까운 것
  // natural: 처음부터 맵에 있던 것만 (사람이 놓은 것, 짓고 있는 곳은 건드리지 않는다)
  findTile(a, types, r, natural = false) {
    const cx = Math.floor(a.x / T), cy = Math.floor(a.y / T);
    let best = null, bd = Infinity;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (!types.includes(World.tile(x, y)) || !World.diggable(x, y)) continue;
        if (natural && (World.tiles[y * World.w + x] !== World.base[y * World.w + x] || this.inProject(x, y))) continue;
        if (!this.standNear(x, y)) continue;
        const d = Math.hypot(x - cx, y - cy) + Math.random();
        if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    return best;
  },

  // (tx, ty) 옆에 설 수 있는 칸 (내게서 가까운 것)
  standNear(tx, ty) {
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: tx + dx, y: ty + dy }))
      .filter(c => this.walkable(c.x, c.y));
    opts.sort((p, q) => Math.hypot(p.x * T - Player.x, p.y * T - Player.y) - Math.hypot(q.x * T - Player.x, q.y * T - Player.y));
    return opts[0] || null;
  },

  walkable(x, y) {
    const tt = World.tile(x, y);
    return !BLOCKING.has(tt) && tt !== TILE.DOOR && !World.portalAt.has(y * World.w + x) && World.canStand(x * T + T / 2, y * T + T / 2); // 🚪 문은 갈 곳일 때만 밟는다
  },
  // 아이가 걸어서는 못 가는 다른 맵에 있다 (미로 4개는 서로 길로 이어져 있어서 한 맵으로 본다)
  otherMap(f) { return this.otherMapOf(Player, f); },
  otherMapOf(a0, b0) {
    const a = World.stageAtPx(a0.x, a0.y), b = World.stageAtPx(b0.x, b0.y);
    return a !== b && !(isMaze(a) && isMaze(b));
  },
  // 지금 맵에서 to 맵으로 가려면 밟을 첫 🚪 문 (문 하나 = 1). 🧭🌴🏔️ 미로는 한 묶음이고 🌊 바다 미로와는 걸어서 이어진다 (멀어서 3).
  // 그래서 🏝️ 섬에서 절벽 미로로 갈 때는 배로 바다 미로를 다 걷지 않고 마을을 거쳐 간다
  portalToward(to, here = World.stageAtPx(Player.x, Player.y)) {
    const node = st => (isMaze(st) && st !== MAP.SEA ? MAP.MAZE : st), from = node(here), want = node(to);
    const best = new Map([[from, { d: 0, p: null }]]), q = [from];
    const go = (n, d, p) => { const o = best.get(n); if (!o || d < o.d) { best.set(n, { d, p }); q.push(n); } };
    for (let i = 0; i < q.length; i++) {
      const n = q[i], { d, p } = best.get(n);
      for (const g of World.portals || []) if (node(g.map) === n) go(node(g.toMap), d + 1, p || g);
      if (n === MAP.SEA) go(MAP.MAZE, d + 3, p); else if (n === MAP.MAZE) go(MAP.SEA, d + 3, p);
    }
    return (best.get(want) || {}).p || null;
  },

  // ---------- 움직이기: 칸 단위 길 찾기 (나무/물을 돌아간다) ----------
  goTo(x, y, near = 6) {
    const d = Math.hypot(x - Player.x, y - Player.y);
    if (d < near) return true;
    const gx = Math.floor(x / T), gy = Math.floor(y / T), key = `${gx},${gy}`;
    this.pathT -= 1 / 60;
    if (key !== this.pathKey || this.pathT <= 0 || !this.path.length) {
      this.pathKey = key;
      this.pathT = 1;
      this.path = this.findPath(Math.floor(Player.x / T), Math.floor(Player.y / T), gx, gy);
    }
    // 다음 칸 가운데로 (마지막 칸이면 목표 지점으로)
    while (this.path.length > 1) {
      const n = this.path[0];
      if (Math.hypot(n.x * T + T / 2 - Player.x, n.y * T + T / 2 - Player.y) < 5) this.path.shift(); else break;
    }
    const n = this.path.length > 1 ? { x: this.path[0].x * T + T / 2, y: this.path[0].y * T + T / 2 } : { x, y };
    const dx = n.x - Player.x, dy = n.y - Player.y, l = Math.hypot(dx, dy) || 1;
    this.vec = { x: dx / l, y: dy / l };
    return false;
  },

  // 너비 우선 길 찾기 (맵 전체). 못 찾으면 [] → 곧장 간다
  // wet: 얕은 물(끊어진 다리)도 지나갈 수 있다고 본다 (길 안내용)
  findPath(sx, sy, gx, gy, wet = false) {
    if (sx === gx && sy === gy) return [];
    const W = World.w, prev = new Map(), q = [[sx, sy]];
    prev.set(sy * W + sx, -1);
    const goalOk = !BLOCKING.has(World.tile(gx, gy));
    for (let qi = 0; qi < q.length; qi++) {
      const [x, y] = q[qi];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * W + nx;
        if (prev.has(k) || nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= World.h - 1) continue;
        const goal = nx === gx && ny === gy;
        if (!(goal && goalOk) && !this.walkable(nx, ny) && !(wet && World.tile(nx, ny) === TILE.WATER)) continue;
        prev.set(k, y * W + x);
        if (goal) {
          const out = [];
          for (let c = k; c !== sy * W + sx; c = prev.get(c)) out.unshift({ x: c % W, y: Math.floor(c / W) });
          return out;
        }
        q.push([nx, ny]);
      }
    }
    return [];
  },

  // 가려는데 2초 동안 거의 못 움직였으면 그 일은 그만
  checkStuck(dt) {
    const s = this.stuck;
    if (!this.vec.x && !this.vec.y) { s.t = 0; return; }
    if (Math.hypot(Player.x - s.x, Player.y - s.y) > 8) { s.x = Player.x; s.y = Player.y; s.t = 0; return; }
    s.t += dt;
    if (s.t > 2) { s.t = 0; this.done(); }
  },

  face(x, y) {
    const dx = x - Player.x, dy = y - Player.y;
    Player.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  },

  hold(id) {
    if (Game.picked === id) return;
    Game.picked = id;
    Game.renderInventory();
  },

  // ---------- 할 일 ----------
  follow(t) {
    const a = this.anchor();
    if (!t.spot || performance.now() > t.spotAt) {
      const ang = Math.random() * Math.PI * 2, r = randFloat(1.2, 2) * T;
      t.spot = { x: Math.cos(ang) * r, y: Math.sin(ang) * r };
      t.spotAt = performance.now() + randFloat(2500, 4500);
    }
    if (this.goTo(a.x + t.spot.x, a.y + t.spot.y, 10)) {
      this.vec = { x: 0, y: 0 };
      // 사람처럼: 대개 아이를 보다가 가끔 두리번, 가끔 콩
      if (!t.lookAt || performance.now() > t.lookAt) {
        t.lookAt = performance.now() + randFloat(1200, 3000);
        t.look = Math.random() < 0.35 ? DIRS[Math.floor(Math.random() * 4)] : null;
        if (Math.random() < 0.12) Social.jump();
      }
      if (t.look) Player.dir = t.look; else this.face(a.x, a.y);
    }
  },

  // 싸우기: 아이를 노리는 몬스터는 아이와 몬스터 사이로 끼어들어 막는다 (🛡️).
  // 사람처럼: 휘두르는 틈을 두고, 맞으면 잠깐 물러서고, 하트가 적으면 도망친다 (아이가 바로 위험하면 그래도 싸운다)
  hunt(t) {
    const m = t.m, a = this.anchor(), kid = a !== this.home ? a : null;
    const leave = kid && this.dist(kid, Player) > (BUDDY_LEASH + 1) * T && this.dist(m, kid) > 3 * T; // 아이가 멀어졌다: 아이에게
    if (leave) { this.done(); this.start('follow', {}, 4); return; }
    if (!Monsters.list.includes(m) || (this.dist(m, a) > 5 * T && this.dist(m, Player) > 3 * T)) {
      if (Monsters.list.includes(m)) { this.done(); return; }
      this.done(kid && this.dist(kid, Player) < 6 * T ? (Math.random() < 0.5 ? '👍' : '😎') : '👍');
      if (kid) this.start('follow', { spot: null }, 3); // 이겼으면 아이 곁으로 돌아가 뽐내기
      return;
    }
    this.hold(Game.lastWeapon);
    const dMe = this.dist(m, Player), dKid = kid ? this.dist(m, kid) : Infinity;
    const kidDanger = dKid < 2.2 * T;
    const strong = m.def.boss || Game.hearts <= Game.maxHearts * 0.35;

    // 하트가 적으면 (용은 3개 이하): 아이가 당장 위험할 때만 싸운다.
    // 몬스터가 가까우면 반대쪽 (가능하면 아이 쪽)으로 도망치고, 떨어지면 아이 곁에서 몬스터를 지켜본다
    if (Game.hearts <= Game.maxHearts * (m.def.boss ? 0.5 : 0.35) && !kidDanger) {
      if (dMe < (t.fleeing ? 5 : 3.5) * T) {
        if (!t.fleeing) {
          t.fleeing = true;
          if (!t.fled) { this.emote(Math.random() < 0.5 ? '😱' : '💦'); this.talk('flee', [['으악! 도망가자!', 'Yikes! Run!']], 15); }
          t.fled = true;
        }
        const ax = Player.x - m.x, ay = Player.y - m.y, l = Math.hypot(ax, ay) || 1;
        let gx = Player.x + ax / l * 4 * T, gy = Player.y + ay / l * 4 * T;
        if (kid) { gx = (gx * 2 + kid.x) / 3; gy = (gy * 2 + kid.y) / 3; }
        this.goTo(gx, gy, 6);
        return;
      }
      t.fleeing = false;
      const c = kid || this.home, ax = c.x - m.x, ay = c.y - m.y, l = Math.hypot(ax, ay) || 1;
      if (this.goTo(c.x + ax / l * 0.9 * T, c.y + ay / l * 0.9 * T, 8)) this.vec = { x: 0, y: 0 };
      this.face(m.x, m.y);
      return;
    }
    t.fleeing = false;

    // 맞았거나 방금 때렸으면 잠깐 물러섰다가 다시
    if (this.backT > 0 && !kidDanger) {
      const ax = Player.x - m.x, ay = Player.y - m.y, l = Math.hypot(ax, ay) || 1;
      this.vec = { x: ax / l, y: ay / l };
      this.face(m.x, m.y);
      return;
    }

    // 닿으면 먼저 친다
    this.face(m.x, m.y);
    const [fx, fy] = FACING[Player.dir];
    const reach = Math.hypot(m.x - (Player.x + fx * 0.5 * T), m.y - (Player.y + fy * 0.5 * T)) < CONFIG.ATTACK_RANGE * T + Monsters.radius(m) - 2;
    if (!reach) {
      // 아이를 노리는데 아직 아이와 거리가 있고 내가 더 멀다: 아이 앞(몬스터 쪽)에 막아선다. 가까우면 곧장 달려든다
      if (kid && dKid < dMe && dKid > 2.5 * T) {
        if (!t.guarded) { t.guarded = true; this.emote('🛡️'); }
        const gx = kid.x - m.x, gy = kid.y - m.y, l = Math.hypot(gx, gy) || 1;
        const k = Math.min(1.6 * T, l * 0.6);
        if (this.goTo(kid.x - gx / l * k, kid.y - gy / l * k, 6)) this.vec = { x: 0, y: 0 }; // 자리 잡고 기다린다
        return;
      }
      if (kid && kidDanger && !t.guarded) { t.guarded = true; this.emote('🛡️'); }
      this.goTo(m.x, m.y, 4);
      return;
    }
    if (Player.swingT <= 0 && performance.now() > (t.nextSwing || 0)) {
      Player.swingT = 0.25;
      t.nextSwing = performance.now() + randFloat(350, 650); // 사람처럼 휘두르는 틈
      Sfx.swing();
      if (Math.random() > 0.15) Monsters.attack(); // 가끔 헛손질
      // 센 몬스터는 치고 빠지기
      if (strong && Math.random() < 0.5) this.backT = randFloat(0.3, 0.5);
    }
  },

  tame(t) {
    const m = t.m;
    if (!Monsters.list.includes(m) || !Game.inventory[t.food]) { this.done(); return; }
    if (m.owner) { this.done(m.owner === Multi.sid ? '💕' : ''); return; }
    const kid = this.friend();
    if (kid && this.dist(m, kid) > (BUDDY_LEASH + 1) * T) { this.done(); return; } // 아이에게서 멀리 도망갔다: 두고 돌아간다
    // 4칸쯤 떨어져서 던진다 (가까이 가면 도망간다). 던진 먹이는 동물 쪽으로 휘어 날아간다
    if (this.dist(m, Player) < 4.2 * T) {
      this.vec = { x: 0, y: 0 };
      this.face(m.x, m.y);
      if (Player.swingT <= 0.1 && !Monsters.arrows.some(a => a.food)) {
        Player.swingT = 0.25;
        this.hold(t.food);
        Game.throwFood(m);
      }
      return;
    }
    this.goTo(m.x, m.y, 8);
  },

  gather(t) {
    if (!World.diggable(t.tx, t.ty) || World.tile(t.tx, t.ty) !== t.tile) { this.done(t.project ? '' : '😄'); return; }
    const s = t.stand || (t.stand = this.standNear(t.tx, t.ty));
    if (!s) { this.done(); return; }
    if (!this.goTo(s.x * T + T / 2, s.y * T + T / 2, 5)) return;
    this.hold(Game.lastWeapon);
    this.face(t.tx * T + T / 2, t.ty * T + T / 2);
    const f = Game.frontTile();
    if (Player.swingT <= 0.1 && f.x === t.tx && f.y === t.ty) {
      Player.swingT = 0.25;
      Sfx.swing();
      Game.digAt(t.tx, t.ty);
    }
  },

  // 아이 둘레 2칸쯤에 하나씩 심는다
  build(t) {
    if (!Game.inventory[t.block] || t.left <= 0) { this.done(t.project ? '' : '🌷'); return; }
    if (t.project && !this.canPlaceAt(t.block, t.target.x, t.target.y)) { t.cell.tries++; t.cell.wait = performance.now() + 3000; this.done(); return; }
    const a = this.anchor();
    if (!t.target || !this.canPlaceAt(t.block, t.target.x, t.target.y)) {
      t.target = this.buildSpot(a, t.block);
      t.stand = t.target && this.standNear(t.target.x, t.target.y);
      if (!t.target || !t.stand) { this.done(); return; }
    }
    if (!this.goTo(t.stand.x * T + T / 2, t.stand.y * T + T / 2, 5)) return;
    this.hold(t.block);
    this.face(t.target.x * T + T / 2, t.target.y * T + T / 2);
    const spot = Game.placeTile();
    if (Player.swingT <= 0.1 && spot && spot.x === t.target.x && spot.y === t.target.y && !Game.busy) {
      Player.swingT = 0.25;
      Game.place();
      t.left--;
      t.target = null;
    }
  },

  canPlaceAt(block, x, y) {
    const keep = Game.picked;
    Game.picked = block;
    const ok = Game.canPlace(x, y);
    Game.picked = keep;
    return ok;
  },

  buildSpot(a, block) {
    const cx = Math.floor(a.x / T), cy = Math.floor(a.y / T), list = [];
    for (let y = cy - 3; y <= cy + 3; y++) {
      for (let x = cx - 3; x <= cx + 3; x++) {
        const r = Math.hypot(x - cx, y - cy);
        if (r < 1.8 || r > 3.2) continue; // 아이 바로 옆은 비워 둔다 (길을 막지 않게)
        if (Monsters.safeZone(x * T + T / 2, y * T + T / 2) && block !== 'flower') continue; // 집 앞은 꽃만
        if (this.canPlaceAt(block, x, y) && this.standNear(x, y)) list.push({ x, y });
      }
    }
    return list[Math.floor(Math.random() * list.length)] || null;
  },

  // ---------- 아이 따라 하기 / 반응 ----------
  // 말하기 (같은 말은 cool 초 동안 다시 하지 않는다). 내 기기에서는 읽지 않고, 아이 기기에서 읽어 준다
  talk(key, lines, cool = 12) {
    const now = performance.now();
    if ((this.said[key] || 0) > now) return;
    this.said[key] = now + cool * 1000;
    const [ko, en] = lines[Math.floor(Math.random() * lines.length)];
    Social.say(tr(ko, en), false);
  },

  // 아이가 한 일을 알아보고 반응한다: 카드를 끝냄, 동물을 꼬심, 몬스터를 잡음, 캐기, 놓기
  watch(f) {
    const now = performance.now();
    if (now < this.watchFrom) {
      this.kidPets = null;
      this.nearIds = null;
      this.lastSt = f.st;
      return;
    }
    if (this.lastSt === 'card' && f.st === 'play') this.react('card', f);
    this.lastSt = f.st;
    // 아이를 따라가는 동물이 새로 생김 (내가 준 것은 빼고)
    const pets = Monsters.list.filter(m => m.owner === f.sid);
    if (this.kidPets) for (const m of pets) if (!this.kidPets.has(m.id) && !this.gifted.has(m.id)) this.react('tame', f);
    this.kidPets = new Set(pets.map(m => m.id));
    // 아이 곁 몬스터가 없어짐 → 아이가 잡았다 (내가 잡은 것이 아니면)
    const near = Monsters.list.filter(m => !m.def.calm && !m.owner && this.dist(m, f) < 3 * T);
    if (this.nearIds) for (const id of this.nearIds) if (!Monsters.list.some(m => m.id === id)) this.killCheck = now + 1200;
    this.nearIds = new Set(near.map(m => m.id));
    if (this.killCheck && now > this.killCheck) {
      this.killCheck = 0;
      if (now - this.lastKill > 2500) this.react('kill', f);
    }
    // 아이 곁에서 칸이 바뀜 (내가 바꾼 것은 빼고)
    for (const ch of World.recent) {
      if (ch.seen) continue;
      ch.seen = true;
      if (ch.mine || ch.at < this.watchFrom || now - ch.at > 3000) continue;
      const x = ch.i % World.w, y = Math.floor(ch.i / World.w);
      if (Math.hypot(x * T + T / 2 - f.x, y * T + T / 2 - f.y) > 2.5 * T) continue;
      const placed = Object.keys(ITEMS).find(id => ITEMS[id].tile && TILE[ITEMS[id].tile] === ch.to);
      if (placed && (PLACE_ON.has(ch.from) || ch.from === TILE.WATER)) this.react('place', f, { x, y, block: placed });
      else if (ch.from === TILE.TREE || ch.from === TILE.ROCK) this.react('dig', f, { x, y, tile: ch.from });
      else if (ch.from === TILE.FLOWER) this.react('flower', f);
    }
  },

  react(kind, f, at) {
    const t = this.task;
    if (t && ['hunt', 'tag', 'hide', 'eat'].includes(t.kind)) return;
    const now = performance.now();
    if ((this.reactAt[kind] || 0) > now) return;
    this.reactAt[kind] = now + { card: 3, tame: 5, kill: 5, dig: 20, place: 12, flower: 25 }[kind] * 1000;
    const lines = {
      card: [['잘했어!', 'Great job!'], ['우와! 잘 읽네!', 'Great reading!']],
      tame: [['우와! 귀엽다!', 'So cute!'], ['친구 생겼네!', 'A new friend!']],
      kill: [['최고야!', 'Awesome!'], ['멋지다!', 'Cool!']],
      dig: [['같이 캐자!', "Let's dig!"], ['나도 도와줄게!', "I'll help!"]],
      place: [['멋지다!', 'Nice!'], ['나도 놓을래!', 'Me too!']],
      flower: [['꽃 예쁘다!', 'Pretty flower!']],
    }[kind];
    this.talk(kind, lines, 4);
    this.emote({ card: '👏', tame: '🎉', kill: '👍', dig: '💪', place: '👏', flower: '🌷' }[kind]);
    Social.jump();
    if (kind === 'dig') {
      // 같은 것을 아이 곁에서 하나 캐 준다
      const spot = this.findTile(f, [at.tile], 4, true);
      if (spot) { this.start('gather', { tx: spot.x, ty: spot.y, tile: at.tile }, 12); return; }
    }
    if (kind === 'place' && Game.inventory[at.block] > 0) {
      // 아이가 놓은 것 옆에 이어서 놓는다 (방금 놓은 두 칸이 이어지는 쪽으로)
      const last = this.kidPlaced;
      this.kidPlaced = { x: at.x, y: at.y };
      const dirs = last && Math.abs(last.x - at.x) + Math.abs(last.y - at.y) === 1 ? [[at.x - last.x, at.y - last.y]] : [];
      dirs.push(...[[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => Math.random() - 0.5));
      for (const [dx, dy] of dirs) {
        const x = at.x + dx, y = at.y + dy;
        if (Math.floor(f.x / T) === x && Math.floor(f.y / T) === y) continue;
        if (!this.canPlaceAt(at.block, x, y)) continue;
        const stand = this.standNear(x, y);
        if (stand) { this.start('build', { block: at.block, left: 1, target: { x, y }, stand, project: true, cell: { tries: 0 } }, 10); return; }
      }
    }
    if (kind !== 'flower') this.start('cheer', {}, 2.5);
  },

  // 아이 곁으로 가서 콩콩 (박수)
  cheer(t) {
    const f = this.friend();
    if (!f) { this.done(); return; }
    if (this.dist(f, Player) < 1.8 * T || this.goTo(f.x, f.y, 1.4 * T)) {
      this.vec = { x: 0, y: 0 };
      this.face(f.x, f.y);
      if (Player.jumpT <= 0 && !t.again) { t.again = true; Social.jump(); }
    }
  },

  onKill() {
    this.lastKill = performance.now();
    this.emote('👍');
    this.talk('win', [['물리쳤다!', 'Got it!'], ['이제 괜찮아!', "You're safe!"]], 10);
  },

  // ---------- 술래잡기: 아이가 때리면 "아야!" 하고 도망, 또 맞으면 이번엔 내가 잡으러 간다 ----------
  onHit(from) {
    const f = this.friend();
    if (!f || from.sid !== f.sid) return;
    const t = this.task;
    if (t && t.kind === 'hunt') return;
    if (t && t.kind === 'tag' && t.phase === 'run') {
      this.emote('😵');
      Social.say(tr('잡혔다! 이번엔 내가 잡는다!', 'You got me! My turn!'), false);
      t.phase = 'chase';
      t.until = performance.now() + 8000;
      return;
    }
    if (t && t.kind === 'tag') return;
    this.emote('😆');
    Social.say(tr('아야! 잡아 봐라~', 'Ouch! Catch me~'), false);
    Social.jump();
    this.start('tag', { phase: 'run', ang: Math.random() < 0.5 ? 0.7 : -0.7 }, 10);
  },

  tag(t) {
    const f = this.friend();
    if (!f) { this.done(); return; }
    const d = this.dist(f, Player);
    if (t.phase === 'run') {
      // 아이에게서 3~5칸을 두고 둘레를 돌며 도망 (너무 멀리는 안 간다)
      if (d < 3.5 * T) {
        const a = Math.atan2(Player.y - f.y, Player.x - f.x) + t.ang;
        this.goTo(f.x + Math.cos(a) * 4.5 * T, f.y + Math.sin(a) * 4.5 * T, 8);
      } else {
        this.vec = { x: 0, y: 0 };
        this.face(f.x, f.y);
        if (Player.emoteT <= 0) this.emote(Math.random() < 0.5 ? '😝' : '😆');
      }
      return;
    }
    // 내가 술래: 따라가서 닿으면 잡았다 (때리지 않는다)
    if (this.goTo(f.x, f.y, 0.9 * T)) {
      Social.say(tr('잡았다!', 'Got you!'), false);
      Social.jump();
      this.done('🙌');
    }
  },

  inMaze(p) { return !!World.mazeIn(World.stageAtPx(p.x, p.y)); },

  // ---------- 🧭 미로 길 안내: 아이 자리에서 보물 상자까지 길을 찾아, 아이보다 몇 칸 앞에 서서 부른다 ----------
  // 아이가 막다른 길로 가도 길은 아이 자리에서 다시 찾으니까, 나는 언제나 맞는 길 쪽에서 "이쪽이야!" 한다
  guide(t) {
    const f = this.friend(), mz = f && World.mazeIn(World.stageAtPx(f.x, f.y)), goal = mz && mz.goal, now = performance.now();
    if (!f || !goal) { this.done(); return; }
    // 다 왔다: 상자는 아이가 열게
    if (Math.hypot(f.x - (goal.x * T + T / 2), f.y - (goal.y * T + T / 2)) < 2.5 * T) {
      Social.say(tr('보물 상자다! 열어 봐!', 'Treasure! Open it!'), false);
      Social.jump();
      this.reactAt.guide = now + 60000; // 입구로 돌아간 뒤 잠깐은 혼자 해 보게
      this.done('🎉');
      return;
    }
    // 아이 자리 → 보물 상자 옆 칸까지 길 (아이가 칸을 옮기거나 1초마다 다시)
    const fx = Math.floor(f.x / T), fy = Math.floor(f.y / T), key = `${fx},${fy}`;
    if (key !== t.key || now > (t.routeAt || 0)) {
      const end = this.standNear(goal.x, goal.y) || goal;
      t.route = this.findPath(fx, fy, end.x, end.y, true); // 6탄: 끊어진 다리(얕은 물)도 길로 본다
      t.key = key;
      t.routeAt = now + 1000;
    }
    if (!t.route.length) { this.done(); return; }
    const calls = [['따라와!', 'Follow me!'], ['이쪽이야!', 'This way!'], ['여기야 여기!', 'Over here!']];
    const d = this.dist(f, Player);
    // 내가 아이 길 위에 있는지 (벽은 1칸이라 바로 옆 칸이면 같은 길)
    const bx = Math.floor(Player.x / T), by = Math.floor(Player.y / T);
    const onRoute = t.route.some(c => Math.abs(c.x - bx) + Math.abs(c.y - by) <= 1);
    // 너무 앞섰다: 멈춰서 아이를 보며 부른다
    if (onRoute && d > 5 * T) {
      this.vec = { x: 0, y: 0 };
      this.face(f.x, f.y);
      this.talk('call', calls, 6);
      if (Player.emoteT <= 0) this.emote('👋');
      return;
    }
    // 바로 앞이 끊어진 다리면: 그 앞에서 "다리 놓자!" (내가 물에 못 들어가니까)
    const gap = t.route.findIndex(c => World.tile(c.x, c.y) === TILE.WATER);
    if (gap >= 0 && gap <= 5) {
      const stop = t.route[Math.max(0, gap - 1)];
      if (this.goTo(stop.x * T + T / 2, stop.y * T + T / 2, 6)) { this.vec = { x: 0, y: 0 }; this.face(f.x, f.y); }
      this.talk('bridge', [['여기 다리를 놓자! 🌉', "Let's put a bridge here! 🌉"]], 8);
      return;
    }
    // 아이보다 4칸 앞 길 위로 (끊어진 다리 앞까지만)
    const n = t.route[Math.min(4, gap >= 0 ? gap - 1 : Infinity, t.route.length - 1)];
    if (this.goTo(n.x * T + T / 2, n.y * T + T / 2, 6)) {
      this.vec = { x: 0, y: 0 };
      this.face(f.x, f.y);
    }
    if (d > 2.5 * T) this.talk('call', calls, 6);
  },

  // ---------- 숨바꼭질: 지어 둔 미로 안쪽에 숨어서 기다린다 ----------
  hide(t) {
    const f = this.friend();
    if (!f) { this.done(); return; }
    if (!t.spot) {
      const plan = BUDDY_PROJECTS.maze.plan, mz = t.maze;
      let best = null;
      for (let y = 1; y < plan.length - 1; y++) {
        for (let x = 1; x < plan[0].length - 1; x++) {
          if (plan[y][x] !== '.' || !this.walkable(mz.ox + x, mz.oy + y)) continue;
          const far = Math.abs(x - 1) + y; // 입구(위 왼쪽)에서 먼 곳
          if (!best || far > best.far) best = { x: mz.ox + x, y: mz.oy + y, far };
        }
      }
      if (!best) { this.done(); return; }
      t.spot = best;
      Social.say(tr('숨바꼭질 하자! 미로에서 찾아봐~', 'Hide and seek! Find me in the maze~'), false);
    }
    if (!t.hidden) {
      if (this.goTo(t.spot.x * T + T / 2, t.spot.y * T + T / 2, 4)) { t.hidden = true; this.emote('🤫'); }
      return;
    }
    this.vec = { x: 0, y: 0 };
    if (this.dist(f, Player) < 1.4 * T) {
      Social.say(tr('찾았다! 잘 찾네!', 'You found me!'), false);
      Social.jump();
      this.done('🎉');
    }
  },

  // ---------- 선물: 따라오는 동물이나 꽃/먹이를 아이에게 ----------
  gift(t) {
    const f = this.friend();
    if (!f) { this.done(); return; }
    if (this.dist(f, Player) > 2 * T) { this.goTo(f.x, f.y, 1.5 * T); return; } // 2칸 안이면 준다
    this.vec = { x: 0, y: 0 };
    this.face(f.x, f.y);
    if (t.pet) {
      const m = Social.givePet(f);
      if (m) this.gifted.add(m.id);
    } else if (Game.owns(t.item)) {
      Social.give(f, t.item);
    }
    Social.say(tr('선물이야!', 'For you!'), false);
    Social.jump();
    this.done('🎁');
  },

  // 하트가 아이보다 적을 때: 떨어진 하트/먹이를 하나 주우러 간다
  eat(t) {
    const it = t.it;
    if (!Items.list.includes(it)) { this.done('😋'); this.talk('yum', [['냠냠!', 'Yum!']], 5); return; }
    this.goTo(it.x, it.y, 3);
  },

  // 내가 주워도 되는 것: 없다 (떨어진 것은 모두 아이에게 양보)
  // 놀아주기 중에는 아이에게 양보하지만, ❤️ 하트는 아이가 다치지 않았거나 멀리(4칸 밖) 있으면 내가 먹는다
  mayTake(it) {
    if (it.type !== 'heart') return false;
    const f = this.friend();
    return !f || f.hearts >= (f.mh || CONFIG.MAX_HEARTS) || this.dist(f, it) > 4 * T;
  },

  // 떨어진 것 옆에 가서 아이를 보며 👉 (아이가 주우면 😄)
  // 떨어진 하트 먹으러 가기 (밟으면 Items.pickup 이 줍는다)
  heart(t) {
    if (!Items.list.includes(t.it) || Game.hearts >= Game.maxHearts || !this.mayTake(t.it)) { this.done(Items.list.includes(t.it) ? '' : '😋'); return; }
    this.goTo(t.it.x, t.it.y, 2);
  },

  show(t) {
    const it = t.it, f = this.friend();
    const gone = it.lucky ? World.tiles[it.i] !== TILE.LUCKY : !Items.list.includes(it);
    if (gone || !f) { this.done('😄'); return; }
    if (it.lucky) this.talk('lucky', [['여기 네잎클로버!', 'A lucky clover here!'], ['여기 봐! 잎이 네 개야!', 'Look! Four leaves!']], 10);
    if (this.goTo(it.x + (f.x > it.x ? 0.8 : -0.8) * T, it.y, 8)) {
      this.vec = { x: 0, y: 0 };
      this.face(f.x, f.y);
      if (Player.emoteT <= 0) this.emote('👉');
    }
  },
};

// 콘솔 디버깅용: BC.Judge.judge('나무', ['나모']), BC.Game.enterHome() 등
window.BC = { CONFIG, Store, Words, Judge, Speech, Card, Craft, World, Items, Monsters, Player, Multi, Game, Buddy, Social, Cinema };

Game.init();
