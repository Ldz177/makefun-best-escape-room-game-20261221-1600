// Twelve room themes. A theme is a palette + a set of named props; the
// generator dresses the same lock-chain skeleton in a different room each time,
// so a library, a submarine cabin and a clockmaker's shop all play differently
// on the eye even when the underlying chain rhymes.
export const THEMES = [
  { id:'library', name:'The Locked Library', keeper:'the librarian',
    wall:'#3d2c4e', wallHi:'#5a4470', floor:'#4a2f22', floorHi:'#6b4630',
    trim:'#c9a45c', accent:'#e8c877', glow:'#ffd98a', sky:'#1b2447',
    props:['bookshelf','painting','clock','desk','rug','plant'],
    flavor:'Dust, leather and a smell of rain on old paper.' },
  { id:'observatory', name:'The Star Observatory', keeper:'the astronomer',
    wall:'#16264a', wallHi:'#27406e', floor:'#232a3d', floorHi:'#36415c',
    trim:'#8fb6d9', accent:'#bfe0ff', glow:'#cfe8ff', sky:'#060d24',
    props:['telescope','starchart','clock','desk','rug','plant'],
    flavor:'The dome is shut. The stars are still doing their rounds.' },
  { id:'submarine', name:'Cabin No. 9, Below the Sea', keeper:'the captain',
    wall:'#173d42', wallHi:'#22606a', floor:'#1d2b33', floorHi:'#2e4550',
    trim:'#d9a441', accent:'#ffd166', glow:'#ffe3a3', sky:'#062a3a',
    props:['porthole','painting','clock','desk','rug','plant'],
    flavor:'Something vast and patient slides past the porthole.' },
  { id:'clockshop', name:"The Clockmaker's Shop", keeper:'the clockmaker',
    wall:'#4a3320', wallHi:'#6e4e2e', floor:'#3a2818', floorHi:'#573c24',
    trim:'#e0b45c', accent:'#ffd98a', glow:'#ffdf9e', sky:'#2a1c10',
    props:['bookshelf','painting','clock','desk','rug','plant'],
    flavor:'Four hundred clocks, and not one of them agrees.' },
  { id:'greenhouse', name:'The Midnight Greenhouse', keeper:'the gardener',
    wall:'#1e4634', wallHi:'#2d6a4c', floor:'#2c3a26', floorHi:'#43573a',
    trim:'#b7d977', accent:'#d8f3a5', glow:'#eaffc4', sky:'#0a2418',
    props:['plant','painting','clock','desk','rug','bookshelf'],
    flavor:'The orchids are awake. They are watching you back.' },
  { id:'theatre', name:'The Velvet Theatre Box', keeper:'the usher',
    wall:'#571f2e', wallHi:'#7d2c42', floor:'#3d1a24', floorHi:'#5c2836',
    trim:'#e5c15c', accent:'#ffd98a', glow:'#ffe9b0', sky:'#200a14',
    props:['painting','bookshelf','clock','desk','rug','plant'],
    flavor:'The play ended hours ago. Nobody told the chandelier.' },
  { id:'laboratory', name:'The Alchemist Laboratory', keeper:'the alchemist',
    wall:'#243b3a', wallHi:'#35605c', floor:'#26302e', floorHi:'#3b4a46',
    trim:'#7fd1c0', accent:'#a8ecdc', glow:'#d2fff2', sky:'#0c2226',
    props:['bookshelf','starchart','clock','desk','rug','plant'],
    flavor:'Something green is bubbling. It has opinions.' },
  { id:'train', name:'The Night Train, Car 7', keeper:'the conductor',
    wall:'#3a2a4a', wallHi:'#55406c', floor:'#33241f', floorHi:'#4e382e',
    trim:'#c9a45c', accent:'#e8c877', glow:'#ffd98a', sky:'#10162e',
    props:['porthole','painting','clock','desk','rug','plant'],
    flavor:'The train is moving. The door, rudely, is not.' },
  { id:'bakery', name:'The Baker at 4 A.M.', keeper:'the baker',
    wall:'#6b4a2f', wallHi:'#8f6540', floor:'#4a3421', floorHi:'#6b4c30',
    trim:'#f0c987', accent:'#ffe0ae', glow:'#fff0d0', sky:'#2e1e12',
    props:['bookshelf','painting','clock','desk','rug','plant'],
    flavor:'Warm bread, cold lock. One of these is a problem.' },
  { id:'museum', name:'Gallery of Small Hours', keeper:'the curator',
    wall:'#2e3448', wallHi:'#454f6e', floor:'#3a3630', floorHi:'#575046',
    trim:'#d8d2c0', accent:'#f2ecd8', glow:'#fff6da', sky:'#141a2e',
    props:['painting','bookshelf','clock','desk','rug','plant'],
    flavor:'Every portrait here is looking at the same door.' },
  { id:'lighthouse', name:'The Lighthouse Keeper', keeper:'the keeper',
    wall:'#274156', wallHi:'#3a607e', floor:'#2c3438', floorHi:'#45545c',
    trim:'#f2b04e', accent:'#ffd166', glow:'#ffe9b0', sky:'#08182c',
    props:['porthole','starchart','clock','desk','rug','plant'],
    flavor:'The lamp turns without you. The stairs do not.' },
  { id:'toyshop', name:'The Toymaker After Closing', keeper:'the toymaker',
    wall:'#5c3550', wallHi:'#80496e', floor:'#42302c', floorHi:'#5f4740',
    trim:'#f2a65a', accent:'#ffc98a', glow:'#ffe3c4', sky:'#241228',
    props:['bookshelf','painting','clock','desk','rug','plant'],
    flavor:'A music box plays three notes, then thinks better of it.' },
];

// Nine clue carriers: where a code hides in plain sight.
export const CLUE_TYPES = [
  { id:'mirror',  name:'the tall mirror',    verb:'Read it in the mirror — backwards.' },
  { id:'clock',   name:'the wall clock',     verb:'The hands are pointing at the answer.' },
  { id:'painting',name:'the painting',       verb:'Count what the painter bothered to paint.' },
  { id:'books',   name:'the book spines',    verb:'The tall books are keeping a secret.' },
  { id:'rug',     name:'the woven rug',      verb:'The pattern repeats — except where it counts.' },
  { id:'stars',   name:'the window stars',   verb:'Bright stars spell it, if you squint.' },
  { id:'plant',   name:'the potted plant',   verb:'Leaves grow in numbers here.' },
  { id:'tiles',   name:'the floor tiles',    verb:'Some tiles are darker for a reason.' },
  { id:'poster',  name:'the framed notice',  verb:'The keeper wrote it down. Carelessly.' },
];

// Six lock families. Each room chains three of them.
export const LOCK_TYPES = [
  { id:'keypad', name:'Keypad Lock',    blurb:'Four digits. The mirror knows them.' },
  { id:'dial',   name:'Safe Dial',      blurb:'Three numbers, turned in order.' },
  { id:'symbol', name:'Symbol Lock',    blurb:'Press the signs in the right order.' },
  { id:'lever',  name:'Lever Sequence', blurb:'Five levers. Only one song opens it.' },
  { id:'wire',   name:'Fuse Panel',     blurb:'Seat the coloured fuses correctly.' },
  { id:'key',    name:'Brass Key Lock', blurb:'Find the key. It is hiding somewhere rude.' },
];

export const SYMBOLS = ['☀','☾','★','♞','⚓','♣','♦','✿'];
export const SYMBOL_NAMES = { '☀':'sun','☾':'moon','★':'star','♞':'knight',
  '⚓':'anchor','♣':'clover','♦':'diamond','✿':'flower' };
export const FUSE_COLORS = [
  { id:'red', hex:'#e5484d' }, { id:'gold', hex:'#f2b04e' },
  { id:'teal', hex:'#2ec4b6' }, { id:'violet', hex:'#9b7ede' },
];
export const ITEMS = {
  uv:        { name:'UV Torch',     icon:'🔦', desc:'Reveals writing only the keeper can see.' },
  brassKey:  { name:'Brass Key',    icon:'🗝', desc:'Heavy, warm, and exactly door-shaped.' },
  screwdriver:{ name:'Screwdriver', icon:'🪛', desc:'Opens panels that pretend to be walls.' },
  fuse:      { name:'Spare Fuse',   icon:'⚡', desc:'A fuse looking for a panel to save.' },
  crank:     { name:'Iron Crank',   icon:'⚙', desc:'Turns things that have forgotten how.' },
  lens:      { name:'Mirror Lens',  icon:'🪞', desc:'Reads backwards writing forwards.' },
};
export const COMBINATIONS = THEMES.length * LOCK_TYPES.length * CLUE_TYPES.length; // 12 × 6 × 9 = 648
