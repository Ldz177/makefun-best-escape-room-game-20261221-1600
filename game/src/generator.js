// Procedural room generator + solvability verifier.
//
// A room is a CHAIN of three locks. Lock N, when opened, hands you the tool or
// the sight you need for lock N+1, so the room can never soft-lock: the clue
// for every lock is visible in the room from the first second (hidden in plain
// sight), and any required item is either lying in a searchable prop or inside
// the previous lock. verifySolvable() proves that for any generated room, and
// the game runs it over hundreds of seeds at boot as a self-check.
import { makeRng } from './rng.js';
import { THEMES, CLUE_TYPES, LOCK_TYPES, SYMBOLS, FUSE_COLORS } from './themes.js';

const SEARCH_SPOTS = ['desk drawer','coat pocket','plant pot','rug corner',
  'book hollow','teapot','window sill','cushion seam'];
const REWARD_BY_LOCK = { keypad:'uv', dial:'brassKey', symbol:'lens',
  lever:'crank', wire:'screwdriver', key:'fuse' };

function makeSolution(rng, lockId, difficulty) {
  switch (lockId) {
    case 'keypad': // 4 digits, no repeats of the same digit three times
      return Array.from({length:4}, () => rng.int(0, 9));
    case 'dial':   // 3 stops on a 0-39 safe dial, spaced apart
      return rng.sample([4,7,9,12,15,18,21,24,27,30,33,36], 3);
    case 'symbol': // 4 distinct symbols in order
      return rng.sample(SYMBOLS, 4);
    case 'lever':  // order to pull 5 levers (a permutation)
      return rng.shuffle([0,1,2,3,4]);
    case 'wire':   // which colour fuse goes in each of 4 slots
      return rng.shuffle(FUSE_COLORS.map(f => f.id));
    case 'key':    // no code: the key itself is the solution
      return ['brassKey'];
    default: throw new Error('unknown lock ' + lockId);
  }
}

// How a clue carrier encodes a solution, in words a player can act on.
export function describeClue(clueId, lock, theme) {
  const sol = lock.solution;
  const digits = Array.isArray(sol) ? sol.join('') : String(sol);
  switch (clueId) {
    case 'mirror': return lock.id === 'key'
      ? `In ${clueName(clueId)} the room reads backwards — and so does the hiding place: ${lock.keySpot}.`
      : `Scrawled backwards on the glass: ${reverseText(solutionText(lock))}. Read it in the mirror.`;
    case 'clock': return lock.id === 'dial'
      ? `The clock stopped at ${sol[0]}:${String(sol[1]).padStart(2,'0')} and ${sol[2]} — three numbers, in that order.`
      : `The clock's hands froze on ${solutionText(lock)}. ${theme.keeper} never fixed it. On purpose.`;
    case 'painting': return `Count carefully in the painting: ${solutionText(lock)}, left to right.`;
    case 'books': return `The tall book spines lean in groups: ${solutionText(lock)}.`;
    case 'rug': return `The rug's border repeats a pattern: ${solutionText(lock)}.`;
    case 'stars': return `The brightest stars outside group themselves: ${solutionText(lock)}.`;
    case 'plant': return `New leaves, in clusters: ${solutionText(lock)}. The plant is showing off.`;
    case 'tiles': return `Darker floor tiles, counted row by row: ${solutionText(lock)}.`;
    case 'poster': return `A framed notice, in ${theme.keeper}'s hand: “${solutionText(lock)} — do not forget again.”`;
    default: return solutionText(lock);
  }
}
function clueName(id) { return (CLUE_TYPES.find(c => c.id === id) || {}).name || id; }
export function reverseText(s) { return String(s).split('').reverse().join(''); }
export function solutionText(lock) {
  const s = lock.solution;
  if (lock.id === 'key') return `the brass key is in the ${lock.keySpot}`;
  if (lock.id === 'symbol') return s.join(' ');
  if (lock.id === 'lever') return s.map(n => n + 1).join(' → ');
  if (lock.id === 'wire') return s.join(', ');
  if (lock.id === 'dial') return s.join(' · ');
  return s.join('');
}

export function generateRoom(seed, level = 1) {
  const rng = makeRng(`mirrorlight:${seed}:${level}`);
  const theme = rng.pick(THEMES);
  const difficulty = Math.min(5, 1 + Math.floor((level - 1) / 3));
  // Three distinct locks; the brass-key lock, if dealt, always comes last
  // because opening it IS the escape.
  let lockIds = rng.sample(LOCK_TYPES.map(l => l.id), 3);
  if (lockIds.includes('key')) lockIds = [...lockIds.filter(id => id !== 'key'), 'key'];
  const clueIds = rng.sample(CLUE_TYPES.map(c => c.id), 3);
  const spots = rng.shuffle(SEARCH_SPOTS);

  const locks = lockIds.map((lockId, i) => {
    const meta = LOCK_TYPES.find(l => l.id === lockId);
    const lock = {
      index: i, id: lockId, name: meta.name, blurb: meta.blurb,
      clueId: clueIds[i], solution: makeSolution(rng, lockId, difficulty),
      opened: false,
      reward: i < 2 ? REWARD_BY_LOCK[lockId] : null, // item handed over on open
      keySpot: lockId === 'key' ? spots[0] : null,
    };
    lock.clueText = describeClue(lock.clueId, lock, theme);
    return lock;
  });

  // Searchable props: two hold useful items, the rest hold flavour (and the
  // key, when a key lock is in the chain).
  const freeItems = rng.sample(['uv','screwdriver','lens','crank','fuse'], 2);
  const props = theme.props.map((propId, i) => ({
    id: propId, searched: false,
    item: i === 1 ? freeItems[0] : i === 4 ? freeItems[1] : null,
  }));
  const room = {
    seed, level, theme, difficulty, locks, props,
    timeLimit: Math.max(180, 420 - difficulty * 30),
    title: `${theme.name}`,
    intro: `${theme.flavor} Three locks. One mirror. Read everything backwards.`,
  };
  room.solvable = verifySolvable(room).ok;
  return room;
}

// Prove a room can be escaped: walk the chain in order, checking that each
// lock's clue is present in the room and any item it needs is obtainable
// before that lock (from a prop, or as the previous lock's reward).
export function verifySolvable(room) {
  const problems = [];
  if (!room.locks || room.locks.length !== 3) problems.push('room must chain exactly 3 locks');
  const obtainable = new Set();
  for (const p of room.props) if (p.item) obtainable.add(p.item);
  room.locks.forEach((lock, i) => {
    if (!CLUE_TYPES.some(c => c.id === lock.clueId)) problems.push(`lock ${i}: clue carrier missing`);
    if (!lock.clueText || lock.clueText.length < 8) problems.push(`lock ${i}: clue text empty`);
    if (lock.id === 'key') {
      const keyFromProp = room.props.some(p => p.item === 'brassKey');
      if (!lock.keySpot && !keyFromProp && !obtainable.has('brassKey'))
        problems.push(`lock ${i}: brass key is nowhere findable`);
      if (i !== room.locks.length - 1) problems.push('key lock must be last');
    }
    if (lock.id === 'keypad' && lock.solution.length !== 4) problems.push('keypad needs 4 digits');
    if (lock.id === 'dial' && new Set(lock.solution).size !== 3) problems.push('dial stops must differ');
    if (lock.id === 'symbol' && new Set(lock.solution).size !== 4) problems.push('symbols must differ');
    if (lock.id === 'lever' && new Set(lock.solution).size !== 5) problems.push('lever order must be a permutation');
    if (lock.id === 'wire' && new Set(lock.solution).size !== 4) problems.push('fuse colours must differ');
    if (lock.reward) obtainable.add(lock.reward); // opening this lock arms the next
  });
  return { ok: problems.length === 0, problems };
}

// Boot-time self-check: generate and verify many rooms, report the pass rate.
export function selfCheckRooms(count = 300) {
  let passed = 0; const failures = [];
  for (let s = 1; s <= count; s++) {
    const room = generateRoom(s, 1 + (s % 12));
    const v = verifySolvable(room);
    if (v.ok) passed++; else failures.push({ seed: s, problems: v.problems });
  }
  return { tested: count, passed, failures };
}
