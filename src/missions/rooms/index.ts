import type { RoomDefinition, RoomTheme } from '../../types/models';

/**
 * Mantiqiy o‘lcham: 960×540. Devor yuqorida, pol pastda.
 * Har bir missiya o‘z joyida o‘tadi — joylashuv, pol, devor, yog‘och tusi va jihozlar farq qiladi.
 */
const WALL = 170;
const WALKABLE = { x: 30, y: 190, width: 900, height: 335 };

const base: Pick<RoomTheme, 'wall' | 'wallTrim' | 'floor' | 'floorLine' | 'window'> = {
  wall: 0xe7ecef,
  wallTrim: 0xc9d3da,
  floor: 0xd8c7ae,
  floorLine: 0xc9b597,
  window: 0xbfe3f5,
};

/** 1-missiya: yorug‘ ochiq ofis — eman pol, adaçayı yashil aksent, kitob javoni va katta derazalar */
export const officeRoom: RoomDefinition = {
  id: 'office',
  sign: 'Ochiq ofis',
  theme: { ...base, floorStyle: 'oak', wallColor: '#e6ebe1', accent: 0x4f8a6b, wainscot: null, computer: 'monitor', desk: 'oak', rug: 'ikat' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 200, y: 450 },
  sides: [
    { side: 'left', kind: 'window', z: 3.6, width: 3 },
    { side: 'right', kind: 'corkBoard', z: 3.4, width: 1.9 },
  ],
  decor: [
    { kind: 'window', rect: { x: 400, y: 30, width: 150, height: 95 } },
    { kind: 'window', rect: { x: 580, y: 30, width: 150, height: 95 } },
    { kind: 'bookcase', rect: { x: 36, y: 172, width: 100, height: 24 }, solid: true },
    { kind: 'clock', rect: { x: 290, y: 48, width: 46, height: 46 } },
    { kind: 'floatingShelf', rect: { x: 748, y: 60, width: 66, height: 50 } },
    { kind: 'pendant', rect: { x: 420, y: 282, width: 20, height: 20 } },
    { kind: 'pendant', rect: { x: 510, y: 282, width: 20, height: 20 } },
    { kind: 'cooler', rect: { x: 296, y: 176, width: 34, height: 74 }, solid: true },
    { kind: 'planter', rect: { x: 600, y: 176, width: 130, height: 26 }, solid: true },
    { kind: 'rug', rect: { x: 330, y: 360, width: 280, height: 120 } },
    { kind: 'desk', rect: { x: 360, y: 260, width: 220, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 450, y: 330, width: 40, height: 26 } },
    { kind: 'desk', rect: { x: 660, y: 380, width: 200, height: 64 }, solid: true },
    { kind: 'olive', rect: { x: 55, y: 430, width: 50, height: 75 }, solid: true },
    { kind: 'monstera', rect: { x: 878, y: 245, width: 44, height: 65 }, solid: true },
  ],
};

/** 2-missiya: qabulxona — tosh plitka, terrakota aksent, reykali devor va kutish zonasi */
export const lobbyRoom: RoomDefinition = {
  id: 'lobby',
  sign: 'Qabulxona',
  theme: { ...base, floorStyle: 'stone', wallColor: '#ecdfd0', accent: 0xc0714f, wainscot: null, computer: 'allInOne', desk: 'walnut', rug: 'stripe' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 110, y: 470 },
  sides: [
    { side: 'left', kind: 'glass', z: 4, width: 3.6 },
    { side: 'right', kind: 'window', z: 3.6, width: 2.8 },
  ],
  decor: [
    { kind: 'slats', rect: { x: 40, y: 0, width: 280, height: 170 } },
    { kind: 'window', rect: { x: 370, y: 25, width: 200, height: 105 } },
    { kind: 'wallArt', rect: { x: 610, y: 45, width: 90, height: 70 } },
    { kind: 'clock', rect: { x: 740, y: 46, width: 46, height: 46 } },
    { kind: 'floatingShelf', rect: { x: 820, y: 50, width: 90, height: 60 } },
    { kind: 'pendant', rect: { x: 150, y: 290, width: 20, height: 20 } },
    { kind: 'pendant', rect: { x: 250, y: 290, width: 20, height: 20 } },
    { kind: 'cooler', rect: { x: 880, y: 186, width: 34, height: 74 }, solid: true },
    { kind: 'counter', rect: { x: 80, y: 250, width: 240, height: 70 }, solid: true },
    { kind: 'table', rect: { x: 600, y: 250, width: 110, height: 40 }, solid: true },
    { kind: 'rug', rect: { x: 370, y: 360, width: 240, height: 130 } },
    { kind: 'desk', rect: { x: 750, y: 330, width: 180, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 820, y: 400, width: 40, height: 26 } },
    { kind: 'sofa', rect: { x: 600, y: 462, width: 200, height: 55 }, solid: true },
    { kind: 'olive', rect: { x: 336, y: 205, width: 48, height: 65 }, solid: true },
  ],
};

/** 3-missiya: tungi ofis — to‘q ko‘k gilam, shahar chiroqlari, iliq chiroq burchagi */
export const nightOfficeRoom: RoomDefinition = {
  id: 'office-night',
  sign: 'Tungi navbat',
  theme: {
    wall: 0x56627a,
    wallTrim: 0x434e63,
    floor: 0x8a7d6c,
    floorLine: 0x7a6e5f,
    window: 0x1d2a4a,
    night: true,
    floorStyle: 'carpet',
    carpetColor: '#4a587a',
    wallColor: '#56648a',
    accent: 0x8fa2e8,
    wainscot: 0x3d4a6c,
    computer: 'laptop',
    desk: 'walnut',
    rug: 'stripe',
  },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 500, y: 450 },
  sides: [
    { side: 'left', kind: 'shelves', z: 3.4, width: 2.4 },
    { side: 'right', kind: 'window', z: 3.6, width: 3 },
  ],
  decor: [
    { kind: 'window', rect: { x: 390, y: 25, width: 170, height: 105 } },
    { kind: 'window', rect: { x: 590, y: 25, width: 170, height: 105 } },
    { kind: 'cabinet', rect: { x: 40, y: 160, width: 70, height: 100 }, solid: true },
    { kind: 'clock', rect: { x: 290, y: 48, width: 46, height: 46 } },
    { kind: 'bookcase', rect: { x: 800, y: 172, width: 120, height: 24 }, solid: true },
    { kind: 'rug', rect: { x: 380, y: 370, width: 230, height: 120 } },
    { kind: 'desk', rect: { x: 180, y: 280, width: 230, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 280, y: 350, width: 40, height: 26 } },
    { kind: 'desk', rect: { x: 640, y: 300, width: 200, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 690, y: 370, width: 40, height: 26 } },
    { kind: 'floorLamp', rect: { x: 480, y: 205, width: 30, height: 24 }, solid: true },
    { kind: 'armchair', rect: { x: 540, y: 200, width: 60, height: 44 }, solid: true },
    { kind: 'monstera', rect: { x: 55, y: 430, width: 50, height: 75 }, solid: true },
  ],
};

/** 4-missiya: ish joyi va kofe burchagi — terrazzo pol, g‘isht devor, iliq xantal aksent */
export const coffeeRoom: RoomDefinition = {
  id: 'coffee',
  sign: 'Kofe burchagi',
  theme: { ...base, floorStyle: 'terrazzo', wallColor: '#f0e4d0', accent: 0xd08c3a, wainscot: null, computer: 'laptop', desk: 'oak', rug: 'round' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 420, y: 470 },
  sides: [
    { side: 'left', kind: 'window', z: 3.6, width: 3 },
    { side: 'right', kind: 'brick', z: 3.7, width: 7.34 },
  ],
  decor: [
    { kind: 'brick', rect: { x: 620, y: 0, width: 340, height: 170 } },
    { kind: 'window', rect: { x: 330, y: 30, width: 150, height: 95 } },
    { kind: 'clock', rect: { x: 230, y: 46, width: 46, height: 46 } },
    { kind: 'floatingShelf', rect: { x: 80, y: 50, width: 110, height: 60 } },
    { kind: 'wallArt', rect: { x: 515, y: 45, width: 80, height: 70 } },
    { kind: 'pendant', rect: { x: 220, y: 302, width: 20, height: 20 } },
    { kind: 'desk', rect: { x: 120, y: 280, width: 220, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 210, y: 350, width: 40, height: 26 } },
    { kind: 'kitchen', rect: { x: 640, y: 175, width: 250, height: 75 }, solid: true },
    { kind: 'fridge', rect: { x: 895, y: 172, width: 42, height: 88 }, solid: true },
    { kind: 'bistro', rect: { x: 540, y: 390, width: 110, height: 50 }, solid: true },
    { kind: 'planter', rect: { x: 400, y: 180, width: 130, height: 26 }, solid: true },
    { kind: 'rug', rect: { x: 300, y: 385, width: 220, height: 130 } },
    { kind: 'monstera', rect: { x: 45, y: 440, width: 50, height: 70 }, solid: true },
    { kind: 'olive', rect: { x: 878, y: 440, width: 50, height: 70 }, solid: true },
  ],
};

/** 5-missiya: majlis xonasi — gilam, reykali devor, shisha to‘siq, bayram sharlari va televizor */
export const meetingRoom: RoomDefinition = {
  id: 'meeting',
  sign: 'Majlis xonasi',
  theme: { ...base, floorStyle: 'carpet', carpetColor: '#837d92', wallColor: '#ebe5ee', accent: 0x7c5cc4, wainscot: null, desk: 'walnut' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 470, y: 470 },
  sides: [
    { side: 'left', kind: 'slats', z: 3.7, width: 7.3 },
    { side: 'right', kind: 'art', z: 3.6, width: 2.6 },
  ],
  decor: [
    { kind: 'panelWall', rect: { x: 455, y: 0, width: 200, height: 170 } },
    { kind: 'window', rect: { x: 265, y: 30, width: 165, height: 95 } },
    { kind: 'tv', rect: { x: 470, y: 40, width: 170, height: 92 } },
    { kind: 'glassWall', rect: { x: 670, y: 12, width: 260, height: 158 } },
    { kind: 'meetingTable', rect: { x: 330, y: 236, width: 300, height: 84 }, solid: true },
    { kind: 'balloons', rect: { x: 668, y: 198, width: 40, height: 30 } },
    { kind: 'balloons', rect: { x: 880, y: 205, width: 40, height: 30 } },
    { kind: 'planter', rect: { x: 60, y: 178, width: 60, height: 26 }, solid: true },
    { kind: 'monstera', rect: { x: 40, y: 430, width: 50, height: 80 }, solid: true },
    { kind: 'olive', rect: { x: 880, y: 420, width: 50, height: 80 }, solid: true },
  ],
};

/** 6-missiya: moliya bo‘limi — yong‘oq pol va mebel, to‘q choy rang panel, devordagi ekran */
export const financeRoom: RoomDefinition = {
  id: 'finance',
  sign: 'Moliya bo‘limi',
  theme: { ...base, floorStyle: 'walnut', wallColor: '#dfe9e7', accent: 0x2f7f86, wainscot: null, computer: 'monitor', desk: 'walnut', rug: 'stripe' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 480, y: 460 },
  sides: [
    { side: 'left', kind: 'panels', z: 3.7, width: 6.6 },
    { side: 'right', kind: 'window', z: 3.6, width: 3.2 },
  ],
  decor: [
    { kind: 'panelWall', rect: { x: 530, y: 0, width: 250, height: 170 } },
    { kind: 'tv', rect: { x: 565, y: 40, width: 180, height: 92 } },
    { kind: 'window', rect: { x: 300, y: 30, width: 200, height: 95 } },
    { kind: 'clock', rect: { x: 75, y: 48, width: 46, height: 46 } },
    { kind: 'bookcase', rect: { x: 800, y: 172, width: 130, height: 24 }, solid: true },
    { kind: 'desk', rect: { x: 540, y: 262, width: 230, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 620, y: 332, width: 40, height: 26 } },
    { kind: 'rug', rect: { x: 520, y: 365, width: 280, height: 120 } },
    { kind: 'desk', rect: { x: 160, y: 380, width: 200, height: 64 }, solid: true },
    { kind: 'planter', rect: { x: 330, y: 178, width: 140, height: 26 }, solid: true },
    { kind: 'olive', rect: { x: 878, y: 430, width: 50, height: 75 }, solid: true },
    { kind: 'cabinet', rect: { x: 40, y: 160, width: 70, height: 100 }, solid: true },
  ],
};

/** 7-missiya: server xonasi — ko‘tarma pol, shkaflar qatori, qizil ogohlantirish chiroqlari */
export const serverRoom: RoomDefinition = {
  id: 'server',
  sign: 'Server xonasi',
  theme: {
    wall: 0x3f4656,
    wallTrim: 0x323847,
    floor: 0x6f7480,
    floorLine: 0x5f6470,
    window: 0x18203a,
    night: true,
    floorStyle: 'raised',
    wallColor: '#465069',
    accent: 0xe05a55,
    wainscot: null,
    computer: 'monitor',
    desk: 'black',
  },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 620, y: 460 },
  sides: [
    { side: 'left', kind: 'lightBars', z: 3.8, width: 5 },
    { side: 'right', kind: 'glass', z: 3.8, width: 5 },
  ],
  decor: [
    { kind: 'cabinet', rect: { x: 40, y: 160, width: 70, height: 100 }, solid: true },
    { kind: 'cabinet', rect: { x: 118, y: 160, width: 70, height: 100 }, solid: true },
    { kind: 'serverRack', rect: { x: 350, y: 172, width: 180, height: 38 }, solid: true },
    { kind: 'serverRack', rect: { x: 545, y: 172, width: 180, height: 38 }, solid: true },
    { kind: 'serverRack', rect: { x: 868, y: 172, width: 62, height: 38 }, solid: true },
    { kind: 'clock', rect: { x: 770, y: 48, width: 46, height: 46 } },
    { kind: 'desk', rect: { x: 360, y: 270, width: 220, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 450, y: 340, width: 40, height: 26 } },
    { kind: 'table', rect: { x: 740, y: 250, width: 110, height: 40 }, solid: true },
    { kind: 'serverRack', rect: { x: 870, y: 400, width: 60, height: 38 }, solid: true },
  ],
};

/** 8-missiya: kafe — yong‘oq pol, g‘isht devor, peshtaxta va kichik stollar */
export const cafeRoom: RoomDefinition = {
  id: 'cafe',
  sign: 'Kafe · Mehmon',
  theme: { ...base, floorStyle: 'walnut', wallColor: '#f3e6d6', accent: 0xb5573a, wainscot: null, computer: 'laptop', desk: 'oak' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 470, y: 470 },
  sides: [
    { side: 'left', kind: 'window', z: 3.5, width: 4.2 },
    { side: 'right', kind: 'shelves', z: 2.9, width: 2.4 },
  ],
  decor: [
    { kind: 'brick', rect: { x: 470, y: 0, width: 490, height: 170 } },
    { kind: 'window', rect: { x: 60, y: 30, width: 180, height: 100 } },
    { kind: 'window', rect: { x: 270, y: 30, width: 180, height: 100 } },
    { kind: 'wallArt', rect: { x: 495, y: 45, width: 80, height: 70 } },
    { kind: 'clock', rect: { x: 600, y: 48, width: 46, height: 46 } },
    { kind: 'pendant', rect: { x: 180, y: 312, width: 20, height: 20 } },
    { kind: 'pendant', rect: { x: 270, y: 312, width: 20, height: 20 } },
    { kind: 'pendant', rect: { x: 685, y: 410, width: 20, height: 20 } },
    { kind: 'planter', rect: { x: 90, y: 178, width: 340, height: 26 }, solid: true },
    { kind: 'table', rect: { x: 120, y: 290, width: 220, height: 60 }, solid: true },
    { kind: 'kitchen', rect: { x: 640, y: 175, width: 250, height: 75 }, solid: true },
    { kind: 'fridge', rect: { x: 895, y: 172, width: 42, height: 88 }, solid: true },
    { kind: 'bistro', rect: { x: 640, y: 390, width: 110, height: 50 }, solid: true },
    { kind: 'bistro', rect: { x: 180, y: 440, width: 110, height: 50 }, solid: true },
    { kind: 'sofa', rect: { x: 760, y: 462, width: 170, height: 55 }, solid: true },
    { kind: 'floorLamp', rect: { x: 890, y: 400, width: 30, height: 26 }, solid: true },
    { kind: 'monstera', rect: { x: 45, y: 300, width: 50, height: 70 }, solid: true },
  ],
};

/** 9-missiya: dam olish xonasi — yashil devor, divan va dumaloq gilam atrofida suhbat zonasi */
export const loungeRoom: RoomDefinition = {
  id: 'lounge',
  sign: 'Dam olish xonasi',
  theme: { ...base, floorStyle: 'oak', wallColor: '#e4ebf0', accent: 0x3f7fa6, wainscot: null, computer: 'laptop', desk: 'walnut', rug: 'round' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 400, y: 470 },
  sides: [
    { side: 'left', kind: 'window', z: 3.5, width: 3.4 },
    { side: 'right', kind: 'art', z: 3.8, width: 2.6 },
  ],
  decor: [
    { kind: 'window', rect: { x: 90, y: 30, width: 200, height: 95 } },
    { kind: 'mossWall', rect: { x: 520, y: 26, width: 230, height: 84 } },
    { kind: 'clock', rect: { x: 838, y: 14, width: 46, height: 46 } },
    { kind: 'bookcase', rect: { x: 800, y: 172, width: 130, height: 24 }, solid: true },
    { kind: 'desk', rect: { x: 90, y: 270, width: 210, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 175, y: 340, width: 40, height: 26 } },
    { kind: 'rug', rect: { x: 470, y: 290, width: 330, height: 215 } },
    { kind: 'sofa', rect: { x: 520, y: 240, width: 230, height: 55 }, solid: true },
    { kind: 'coffeeTable', rect: { x: 575, y: 360, width: 130, height: 46 }, solid: true },
    { kind: 'armchair', rect: { x: 462, y: 345, width: 58, height: 50 }, solid: true },
    { kind: 'floorLamp', rect: { x: 770, y: 250, width: 30, height: 26 }, solid: true },
    { kind: 'pendant', rect: { x: 185, y: 292, width: 20, height: 20 } },
    { kind: 'monstera', rect: { x: 45, y: 430, width: 50, height: 75 }, solid: true },
    { kind: 'olive', rect: { x: 438, y: 180, width: 46, height: 60 }, solid: true },
  ],
};

/** 10-missiya: hujjatlar arxivi — qutilar bilan to‘la javonlar, ish stoli va tarmoq printeri */
export const archiveRoom: RoomDefinition = {
  id: 'archive',
  sign: 'Hujjatlar arxivi',
  theme: { ...base, floorStyle: 'carpet', carpetColor: '#8b8272', wallColor: '#ece6d8', accent: 0x9a6b3f, wainscot: 0x6d7f6a, computer: 'monitor', desk: 'oak', rug: 'stripe' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 430, y: 470 },
  sides: [
    { side: 'left', kind: 'window', z: 3.6, width: 2.6 },
    { side: 'right', kind: 'shelves', z: 3.4, width: 3.4 },
  ],
  decor: [
    { kind: 'archiveShelf', rect: { x: 440, y: 172, width: 155, height: 24 }, solid: true },
    { kind: 'archiveShelf', rect: { x: 607, y: 172, width: 155, height: 24 }, solid: true },
    { kind: 'archiveShelf', rect: { x: 774, y: 172, width: 155, height: 24 }, solid: true },
    { kind: 'window', rect: { x: 120, y: 30, width: 125, height: 95 } },
    { kind: 'clock', rect: { x: 370, y: 48, width: 46, height: 46 } },
    { kind: 'cabinet', rect: { x: 40, y: 160, width: 70, height: 100 }, solid: true },
    { kind: 'desk', rect: { x: 150, y: 280, width: 230, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 250, y: 350, width: 40, height: 26 } },
    { kind: 'pendant', rect: { x: 220, y: 302, width: 20, height: 20 } },
    { kind: 'table', rect: { x: 690, y: 385, width: 170, height: 44 }, solid: true },
    { kind: 'rug', rect: { x: 400, y: 390, width: 240, height: 115 } },
    { kind: 'olive', rect: { x: 50, y: 430, width: 50, height: 75 }, solid: true },
  ],
};

/** 11-missiya: kirish nazorati — turniket, qo‘riqlash peshtaxtasi va server xonasi eshigi */
export const entranceRoom: RoomDefinition = {
  id: 'entrance',
  sign: 'Kirish nazorati',
  theme: { ...base, floorStyle: 'stone', wallColor: '#dde4ec', accent: 0x3a62a8, wainscot: null, computer: 'allInOne', desk: 'white', rug: 'stripe' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 330, y: 470 },
  sides: [
    { side: 'left', kind: 'glass', z: 3.8, width: 5 },
    { side: 'right', kind: 'panels', z: 3.7, width: 6.6 },
  ],
  decor: [
    { kind: 'panelWall', rect: { x: 60, y: 0, width: 290, height: 170 } },
    { kind: 'tv', rect: { x: 125, y: 38, width: 160, height: 82 } },
    { kind: 'window', rect: { x: 400, y: 30, width: 180, height: 95 } },
    { kind: 'clock', rect: { x: 720, y: 48, width: 46, height: 46 } },
    { kind: 'counter', rect: { x: 90, y: 262, width: 240, height: 70 }, solid: true },
    { kind: 'table', rect: { x: 610, y: 190, width: 120, height: 36 }, solid: true },
    { kind: 'turnstile', rect: { x: 430, y: 296, width: 250, height: 44 }, solid: true },
    { kind: 'rug', rect: { x: 440, y: 385, width: 230, height: 115 } },
    { kind: 'planter', rect: { x: 400, y: 178, width: 170, height: 26 }, solid: true },
    { kind: 'sofa', rect: { x: 735, y: 458, width: 185, height: 55 }, solid: true },
    { kind: 'olive', rect: { x: 878, y: 330, width: 46, height: 65 }, solid: true },
    { kind: 'monstera', rect: { x: 45, y: 430, width: 50, height: 75 }, solid: true },
  ],
};

/** 12-missiya: kechki uy — yong‘oq pol, iliq chiroqlar, divan atrofidagi mehmonxona */
export const homeRoom: RoomDefinition = {
  id: 'home',
  sign: 'Uy · Kechqurun',
  theme: {
    wall: 0x7d6656,
    wallTrim: 0x66523f,
    floor: 0x7a5a42,
    floorLine: 0x6a4d38,
    window: 0x1d2a4a,
    night: true,
    floorStyle: 'walnut',
    wallColor: '#a98a72',
    accent: 0xe0975a,
    wainscot: null,
    computer: 'laptop',
    desk: 'walnut',
    rug: 'ikat',
    envIntensity: 0.18,
  },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 520, y: 480 },
  sides: [
    { side: 'left', kind: 'window', z: 3.6, width: 2.8 },
    { side: 'right', kind: 'shelves', z: 3.6, width: 2.6 },
  ],
  decor: [
    { kind: 'floatingShelf', rect: { x: 140, y: 55, width: 150, height: 60 } },
    { kind: 'window', rect: { x: 350, y: 25, width: 180, height: 105 } },
    { kind: 'wallArt', rect: { x: 575, y: 45, width: 80, height: 66 } },
    { kind: 'wallArt', rect: { x: 680, y: 45, width: 80, height: 66 } },
    { kind: 'clock', rect: { x: 60, y: 48, width: 46, height: 46 } },
    { kind: 'bookcase', rect: { x: 820, y: 172, width: 110, height: 24 }, solid: true },
    { kind: 'desk', rect: { x: 110, y: 280, width: 210, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 190, y: 350, width: 40, height: 26 } },
    { kind: 'rug', rect: { x: 520, y: 325, width: 300, height: 150 } },
    { kind: 'sofa', rect: { x: 560, y: 240, width: 220, height: 55 }, solid: true },
    { kind: 'coffeeTable', rect: { x: 605, y: 360, width: 130, height: 46 }, solid: true },
    { kind: 'floorLamp', rect: { x: 500, y: 245, width: 30, height: 26 }, solid: true },
    { kind: 'floorLamp', rect: { x: 880, y: 310, width: 30, height: 26 }, solid: true },
    { kind: 'armchair', rect: { x: 820, y: 345, width: 58, height: 50 }, solid: true },
    { kind: 'monstera', rect: { x: 48, y: 430, width: 50, height: 75 }, solid: true },
    { kind: 'olive', rect: { x: 350, y: 180, width: 46, height: 60 }, solid: true },
  ],
};

/** 13-missiya: raqamli laboratoriya — oq stollar, to‘q gilam, ko‘rsatkichlar ekrani va kichik server */
export const labRoom: RoomDefinition = {
  id: 'lab',
  sign: 'Raqamli laboratoriya',
  theme: {
    ...base,
    floorStyle: 'carpet',
    carpetColor: '#5d6880',
    wallColor: '#eceef4',
    accent: 0xe0705a,
    wainscot: null,
    computer: 'allInOne',
    desk: 'white',
    rug: 'round',
  },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 600, y: 470 },
  sides: [
    { side: 'left', kind: 'lightBars', z: 3.8, width: 5 },
    { side: 'right', kind: 'glass', z: 3.8, width: 5 },
  ],
  decor: [
    { kind: 'panelWall', rect: { x: 390, y: 0, width: 230, height: 170 } },
    { kind: 'tv', rect: { x: 420, y: 38, width: 170, height: 88 } },
    { kind: 'window', rect: { x: 655, y: 30, width: 180, height: 95 } },
    { kind: 'clock', rect: { x: 290, y: 48, width: 46, height: 46 } },
    { kind: 'serverRack', rect: { x: 868, y: 172, width: 62, height: 38 }, solid: true },
    { kind: 'planter', rect: { x: 660, y: 178, width: 170, height: 26 }, solid: true },
    { kind: 'cabinet', rect: { x: 40, y: 160, width: 70, height: 100 }, solid: true },
    { kind: 'desk', rect: { x: 380, y: 262, width: 230, height: 64 }, solid: true },
    { kind: 'chair', rect: { x: 495, y: 332, width: 40, height: 26 } },
    { kind: 'desk', rect: { x: 95, y: 380, width: 200, height: 64 }, solid: true },
    { kind: 'rug', rect: { x: 400, y: 375, width: 200, height: 130 } },
    { kind: 'armchair', rect: { x: 800, y: 430, width: 58, height: 50 }, solid: true },
    { kind: 'olive', rect: { x: 880, y: 330, width: 46, height: 65 }, solid: true },
  ],
};

/** 14-missiya: vokzal kutish zali — tosh pol, jadval ekrani, o‘rindiqlar va jomadonlar */
export const stationRoom: RoomDefinition = {
  id: 'station',
  sign: 'Vokzal · Kutish zali',
  theme: { ...base, floorStyle: 'stone', wallColor: '#dfe6e4', accent: 0x2b5d8a, wainscot: 0x9fb4bd, computer: 'monitor', desk: 'white' },
  wallHeight: WALL,
  walkable: WALKABLE,
  spawn: { x: 340, y: 480 },
  sides: [
    { side: 'left', kind: 'window', z: 3.7, width: 4.6 },
    { side: 'right', kind: 'window', z: 3.7, width: 4.6 },
  ],
  decor: [
    { kind: 'tv', rect: { x: 110, y: 32, width: 200, height: 84 } },
    { kind: 'clock', rect: { x: 345, y: 40, width: 56, height: 56 } },
    { kind: 'window', rect: { x: 430, y: 25, width: 160, height: 95 } },
    { kind: 'window', rect: { x: 610, y: 25, width: 160, height: 95 } },
    { kind: 'wallArt', rect: { x: 820, y: 45, width: 80, height: 66 } },
    { kind: 'counter', rect: { x: 90, y: 256, width: 240, height: 70 }, solid: true },
    { kind: 'planter', rect: { x: 400, y: 178, width: 130, height: 26 }, solid: true },
    { kind: 'desk', rect: { x: 540, y: 260, width: 180, height: 60 }, solid: true },
    { kind: 'table', rect: { x: 785, y: 198, width: 120, height: 38 }, solid: true },
    { kind: 'coffeeTable', rect: { x: 415, y: 396, width: 115, height: 42 }, solid: true },
    { kind: 'benchRow', rect: { x: 640, y: 440, width: 250, height: 46 }, solid: true },
    { kind: 'suitcase', rect: { x: 590, y: 455, width: 34, height: 26 }, solid: true },
    { kind: 'suitcase', rect: { x: 375, y: 400, width: 30, height: 24 }, solid: true },
    { kind: 'olive', rect: { x: 48, y: 430, width: 48, height: 75 }, solid: true },
  ],
};
