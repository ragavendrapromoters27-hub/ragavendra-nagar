// The real buildings around the site, traced from the promoter's top-down drone photo (DJI_20260914054900_0180_D, 1600 px
// wide copy); wall colours and floors read off the oblique photo. Positions are good to a few metres; heights are indicative.
// Houses standing on the layout's own plots are in plotHouses: the site draws them see-through, and only while the plot is sold.
const r1 = v => Math.round(v * 10) / 10;
/** photo pixel -> layout metres, fitted to the site's plots, the 30 ft road and the highway */
export const px = (x, y) => [r1(-38 + (x - 580) * 0.333), r1(8.84 + (y - 659) * 0.335)];

const CONC = '#aaa79f', WHITE = '#f1f2f1', METAL = '#c3ccd6';
// [x0, y0, x1, y1 (photo pixels), floors, wall, roof, type]
const HOUSES = [
  // west of the site
  [387, 440, 408, 478, 2, '#8fdcc0', '#7fcfb4'], [422, 441, 451, 479, 2, '#e9e4da', CONC], [453, 440, 480, 476, 2, '#efe6d2', '#b9c4d8'],
  [390, 423, 430, 438, 1, '#d9cfc8', '#b9a8a4', 'shed'], [510, 412, 536, 433, 2, '#f0e0b8', '#b95a5a'], [512, 445, 545, 471, 2, '#ead9d0', CONC],
  [563, 437, 620, 464, 2, '#f4efe2', '#b8975a'], [586, 383, 618, 428, 2, '#cfcac0', CONC], [590, 471, 619, 511, 2, '#eeeae4', CONC],
  [584, 533, 614, 558, 1, '#aeaaa2', CONC],
  // (this compound is set 12 px north of the photo: the plan puts the entrance road, and so road B, a little further north)
  [352, 595, 366, 636, 1, WHITE, '#eef1f4', 'shed'], [386, 593, 405, 636, 1, WHITE, '#eef1f4', 'shed'], [407, 588, 444, 636, 1, '#e4e0d8', CONC], [445, 615, 484, 636, 1, '#e4e0d8', CONC],
  // (the second one stands 29 px north of the photo, at the corner of the 30 ft road and road B, so the welcome arch is seen clearly: client, December 2026)
  [398, 680, 436, 728, 2, '#f3efe6', CONC], [439, 661, 482, 697, 1, '#dcdadb', '#b9bcc4'],
  // between the west road and the 30 ft road
  [641, 436, 674, 453, 2, '#e7c9c2', CONC], [678, 387, 708, 420, 2, '#8edcd2', CONC], [713, 381, 748, 418, 2, '#a6e0d6', CONC],
  [700, 425, 748, 446, 2, '#5fcfd0', '#8db9c4'], [641, 460, 670, 478, 2, '#eed3cc', CONC], [682, 463, 694, 474, 1, '#e8c0b8', '#a83038'], [701, 453, 732, 476, 2, '#f3c65a', WHITE],
  [641, 482, 673, 489, 1, '#58c4b4', '#3fae9c', 'shed'], [642, 490, 690, 506, 1, '#bfe3df', CONC], [701, 481, 730, 504, 2, '#3fcfc8', CONC], [731, 482, 749, 502, 1, '#3fcfc8', '#a04a48'], [641, 536, 676, 557, 1, '#e9c9a8', '#a9c4da'],
  [641, 564, 674, 577, 1, '#ece6da', CONC], [695, 532, 748, 556, 1, '#a39d95', '#8f8a82'], [696, 559, 739, 577, 1, '#f1c4b6', CONC],
  // east of the 30 ft road
  [777, 402, 802, 450, 2, WHITE, '#f4f5f5'], [804, 405, 832, 446, 2, '#e3e8ec', '#dfe3e6'], [836, 400, 860, 447, 2, '#ecd0c4', '#8a4f4d'],
  [777, 453, 801, 498, 2, '#e6e8ea', '#9aa5b0'], [806, 460, 833, 498, 2, '#e4e6e6', CONC],
  [779, 526, 803, 554, 2, '#7fb9e0', '#8ec3e6'], [779, 556, 803, 577, 2, '#c58ad6', '#b884c6'], [812, 524, 835, 540, 1, '#73807f', '#5c7d7c', 'shed'],
  [810, 544, 829, 571, 2, '#e6e0d8', '#a0504c'], [838, 540, 860, 573, 2, '#ead9d2', CONC], [867, 532, 891, 571, 2, '#f4f4f2', '#8e3038'],
  [897, 534, 920, 571, 2, WHITE, '#f4f5f5'], [928, 538, 949, 570, 2, '#f1cfc0', CONC], [777, 341, 807, 379, 2, '#f3f3f0', CONC],
  [864, 337, 902, 376, 1, '#f0d9a0', '#c0403a'], [903, 335, 943, 374, 1, '#d8dce2', '#98a4b4'], [936, 316, 966, 333, 1, '#7fa9cf', '#5b93cc', 'shed'],
  [921, 393, 949, 444, 2, '#c3ccd4', '#dfe6ec', 'shed'], [924, 456, 954, 498, 3, '#f4f4f6', WHITE],
  // north
  [516, 148, 550, 189, 2, '#eef0ee', '#a9cbd8'], [553, 142, 586, 185, 2, '#f0f2f4', '#7888a6'], [517, 200, 548, 236, 2, '#e6e2da', CONC],
  [590, 211, 616, 236, 1, '#e3ddd6', CONC], [625, 190, 645, 235, 2, '#f0e8e2', '#a8323c'], [646, 192, 659, 235, 1, '#8f7fb8', '#7d6ba4'],
  [693, 162, 742, 193, 2, '#f0f2f4', '#b3c4d4'], [692, 196, 742, 227, 2, '#f0f2f4', '#b3c4d4'], [768, 128, 798, 176, 2, WHITE, '#f4f5f5'],
  [801, 118, 834, 176, 2, '#f3dca2', '#f4f1e8'], [778, 179, 810, 194, 2, '#e8eaee', '#c2ccd8'], [776, 196, 812, 214, 2, '#e2a0a0', '#b04048'],
  [775, 243, 818, 268, 2, '#f2f2ee', '#f4f4f0'], [776, 271, 820, 300, 2, '#7fae7c', '#8b9a9c'],
  [515, 278, 545, 310, 2, '#f1a968', '#d8b0a0'], [549, 260, 576, 308, 2, '#f0f0ec', '#eeeeea'], [588, 262, 621, 306, 2, '#ecebea', '#e8e8e6'],
  [624, 268, 656, 304, 2, '#f4f4f4', '#dfe8f0'], [660, 276, 682, 300, 1, '#e9c8b8', CONC], [517, 313, 549, 358, 2, '#e2e2de', CONC],
  [551, 320, 585, 358, 2, '#c4e6d6', '#8fc4ae'], [589, 322, 612, 356, 2, '#ecd6c6', '#a8434a'], [659, 310, 694, 352, 2, '#f0aca4', '#c0454c'],
  [546, 60, 580, 105, 2, '#eef0f2', '#b0b8c4'], [582, 60, 617, 98, 2, '#f0e8e6', '#b04a50'], [619, 8, 650, 55, 2, '#cfeaf0', '#f2f4f4'],
  [686, 55, 720, 95, 1, '#ecd9d4', '#b8727a'], [754, 60, 790, 92, 1, '#f1ead8', '#b84a50'], [783, 0, 820, 46, 2, WHITE, '#f4f5f5'], [878, 62, 912, 96, 1, '#bfc4c8', METAL, 'shed'],
  // the next street, further north
  [714, -48, 745, -10, 2, '#efece8', '#6e4a48'], [745, -90, 778, -56, 2, WHITE, '#f1efee'], [812, -90, 848, -60, 2, '#f1efee', '#b03a40'],
  [868, -72, 903, -16, 2, '#f1e9e6', '#b03a40'], [936, -68, 968, -18, 2, '#f1f1f1', '#b03a40'], [1036, -70, 1062, -26, 2, '#d5d2cc', CONC],
  [1100, -80, 1132, -28, 2, '#efe6d4', '#b03a40'], [1007, -8, 1037, 37, 2, '#e8dcc0', CONC], [1013, 41, 1046, 88, 2, '#f1ede6', '#b4474b'],
  [1105, -8, 1140, 28, 2, '#e6d9d2', '#b8322e'], [1080, 32, 1118, 84, 3, '#f3f3f3', '#b03a40'], [1122, 34, 1152, 74, 2, '#ead9c8', '#8a4f4d'], [1176, 106, 1210, 154, 2, '#cfccc5', CONC],
  [50, 185, 78, 226, 2, '#b9b6ae', CONC], [82, 185, 110, 226, 2, '#b9b6ae', CONC], [243, 2, 272, 38, 2, '#b9b6ae', CONC],
  [368, 323, 398, 364, 1, '#5fb39c', '#3c9a84', 'shed'],
  // Subhash college, west of the playground
  [62, 380, 100, 735, 4, '#e2a99a', CONC, 'block'],
  // the service block behind the convention centre, and the sheds to the south-east
  [952, 383, 968, 436, 2, '#d8d6d0', CONC, 'block'], [958, 438, 985, 561, 2, '#d8d6d0', CONC, 'block'],
  [1060, 730, 1142, 795, 2, '#b8b2a8', '#57534e', 'shed'], [1143, 723, 1172, 792, 2, '#e8e8e6', '#e4e4e2'], [1175, 723, 1322, 790, 2, '#aab2c0', '#3b4a70', 'shed'],
];
// big halls and annexes standing at an angle: [centre x, y, length, depth, height m, wall, roof, type]
const TILT = 9.3;
const HALLS = [
  [1069, 383, 152, 77, 10, '#eee8d8', '#cdd6e0', 'hall'], [1092, 508, 152, 80, 10, '#eee8d8', '#cdd6e0', 'hall'],
  [981, 394, 24, 80, 6.5, '#b9cde0', '#7ea6d0', 'shed'], [992, 458, 22, 32, 6, '#b9cde0', '#7ea6d0', 'shed'], [1013, 526, 20, 76, 6, '#a9afb6', '#80868e', 'shed'],
  [1075, 443, 116, 25, 5, '#d9c9b8', '#7b5a4c', 'shed'],
];
export const buildings = [
  ...HOUSES.map(([x0, y0, x1, y1, f, wall, roof, t = 'house']) => ({ t, c: px((x0 + x1) / 2, (y0 + y1) / 2), s: [r1((x1 - x0) * 0.333), r1((y1 - y0) * 0.335)], h: r1(f * 3.2), wall, roof })),
  ...HALLS.map(([x, y, w, d, h, wall, roof, t]) => ({ t, c: px(x, y), s: [r1(w * 0.333), r1(d * 0.335)], a: TILT, h, wall, roof })),
  { t: 'tower', c: [-21.3, -21.1], s: [5.6, 5.6], h: 14, wall: '#f2efe8', roof: '#d98a45' },
];
// plot number: [wall, roof, side the door faces]
export const plotHouses = {
  1: ['#e4e1da', '#8d8a84', 'N'], 2: ['#f1f2f1', '#f4f5f5', 'N'], 3: ['#eceadd', '#d9d7cf', 'N'], 4: ['#e2d6cc', '#a3acb6', 'N'], 5: ['#eef1f5', '#c3cfdd', 'N'],
  6: ['#ecd3cb', '#aaa79f', 'N'], 7: ['#ecd9d2', '#b03a40', 'N'], 8: ['#f0e0a0', '#aaa79f', 'W'], 9: ['#f1f3f6', '#9fb0c6', 'W'],
};
export const grounds = [
  { k: 'tar', poly: [[1150, 322], [1310, 268], [1320, 372], [1400, 372], [1388, 480], [1372, 590], [1356, 655], [1030, 678], [985, 600], [975, 345]].map(p => px(...p)) },
  { k: 'earth', poly: [[112, 372], [362, 335], [345, 480], [318, 640], [322, 705], [118, 735]].map(p => px(...p)) },
];
export const treeLines = [
  { k: 'palm', step: 5, pts: [[990, 692], [1360, 692]].map(p => px(...p)) },
  { k: 'broad', step: 6, pts: [[352, 390], [338, 480], [300, 560], [292, 650]].map(p => px(...p)) },
  { k: 'broad', step: 7, pts: [[400, 120], [480, 130]].map(p => px(...p)) },
  { k: 'broad', step: 7, pts: [[478, 180], [482, 330]].map(p => px(...p)) },
  { k: 'broad', step: 8, pts: [[830, 235], [940, 240]].map(p => px(...p)) },
];

// ---- the strip between plots 1-7 and the Pollachi - Palakkad highway (from the same photos) ----
// The highway itself comes from OpenStreetMap, a few metres off the photo in places, so the canal's west end and the
// poles are set against that road (layout metres) instead of straight from the pixels.
export const canal = {
  dry: false,   // drawn with water (client, December 2026); true: a dry bed
  w: 2, pts: [[-245, 45], [-215, 38.8], [-185, 36.4], [-152, 34], [-118, 35], ...[[400, 736], [500, 735], [560, 730], [640, 727], [760, 726], [860, 717], [950, 711], [1050, 708], [1355, 704]].map(p => px(...p))],
  culverts: [{ c: [-64.2, 34.2], s: [11, 5] }],
};
export const ebLine = { h: 9, pts: [[-211, 42.2], [-151.9, 38.4], [-98, 43.2], [-44.3, 52.9], [18, 63.8], [80, 73.2], [138, 72.6], [192, 69.4]] };
export const trees = [   // [kind, photo x, photo y, scale]
  ['broad', 572, 716, 0.6], ['broad', 606, 716, 0.85], ['bush', 628, 717, 1], ['bush', 648, 716, 1.2], ['broad', 668, 717, 0.65], ['palm', 706, 717, 0.55], ['bush', 735, 717, 1],
  ['broad', 548, 780, 0.75], ['bush', 745, 783, 1.9], ['broad', 802, 750, 0.8], ['broad', 795, 803, 0.6], ['broad', 835, 826, 0.95],
  ['broad', 815, 700, 0.8], ['broad', 845, 705, 0.75], ['broad', 865, 698, 1], ['broad', 885, 692, 1.1], ['broad', 905, 700, 0.9], ['broad', 930, 700, 0.95], ['broad', 950, 692, 1],
  ['broad', 872, 735, 1], ['broad', 892, 742, 0.8], ['broad', 915, 733, 0.7],
  ['broad', 858, 797, 0.9], ['broad', 893, 795, 1], ['broad', 910, 802, 0.8], ['broad', 870, 818, 1.2], ['broad', 912, 818, 1.2], ['broad', 890, 832, 0.8], ['broad', 955, 825, 0.95], ['broad', 928, 845, 0.8],
  ['broad', 360, 735, 0.75], ['broad', 384, 743, 0.7], ['broad', 345, 755, 0.6],
].map(([k, x, y, s]) => [k, ...px(x, y), s]);
// bushes scattered over an area: n of them
export const scrub = [
  { n: 34, poly: [[345, 740], [482, 742], [482, 770], [345, 768]] }, { n: 7, poly: [[440, 729], [480, 729], [480, 732], [440, 732]] },
  { n: 26, poly: [[506, 738], [568, 734], [575, 785], [506, 782]] }, { n: 7, poly: [[506, 718], [560, 716], [560, 724], [506, 727]] },
  { n: 22, poly: [[575, 737], [705, 733], [705, 805], [575, 790]] }, { n: 10, poly: [[706, 732], [712, 732], [712, 815], [706, 815]] },
  { n: 20, poly: [[820, 728], [960, 720], [965, 840], [840, 830]] }, { n: 10, poly: [[230, 757], [335, 750], [335, 765], [230, 768]] },
].map(a => ({ ...a, poly: a.poly.map(p => px(...p)) }));
