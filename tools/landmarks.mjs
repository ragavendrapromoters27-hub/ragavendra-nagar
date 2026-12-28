// Landmarks the client asked for (Edit Works PDF, December 2026), in layout metres (x east, z south of the site's middle).
// Hare Krishna Hall, Siwalik School, IMA Hall, SV Matric School and the festival ground were checked on Google Maps;
// the bus stop and Arulmigu Mariamman Sweets are placed as drawn in the client's PDF. Models are indicative.
const B = (x, z, y, r, colors) => ({ t: 'balloon', c: [x, z], y, r, colors });
export const landmarkModels = [
  { t: 'block', c: [-243, -22], s: [34, 13], h: 9.6, wall: '#f1e3c2', roof: '#b9b4a8' },            // SV Matric School
  { t: 'block', c: [278, 116], s: [38, 14], h: 9.6, a: 17, wall: '#f3ead6', roof: '#b9b4a8' },       // Siwalik School
  { t: 'hall', c: [490, 108], s: [32, 22], h: 9, a: 8, wall: '#efe4cf', roof: '#c9803f' },           // IMA Hall
  { t: 'stall', c: [-321, -207], s: [15, 10], h: 5, wall: '#fff3e2', roof: '#e0567f' },              // Arulmigu Mariamman Sweets
  { t: 'busstop', c: [151, 177], s: [12, 4], h: 3.6, a: 63, wall: '#1f6fc2', roof: '#1f4f8c' },      // Sakthi Mill Bus Stop
  // the balloons: in the field right beside the Western Bypass, across from the site (client, December 2026)
  B(-22, 104, 8, 11, ['#e4572e', '#f3a712', '#2a9d8f', '#f1e9da']),
  B(-58, 92, 14, 8, ['#c1121f', '#fdf0d5']),
  B(12, 94, 16, 8, ['#2b59c3', '#ffd166', '#ef476f']),
  B(-92, 98, 3, 9, ['#f9c74f', '#f94144', '#277da1']),
  B(-56, 122, 2, 8, ['#ffffff', '#2a9d8f', '#d62828']),
  B(16, 122, 10, 7, ['#7b2cbf', '#ffc6ff', '#ffffff']),
];
// arrow: also gets an arrow with its travel time at the screen edge while it is off screen
export const landmarkNames = [
  { label: '💧 Overhead Water Tank', p: [-21.3, -21.1], y: 15, only3d: true },
  { label: 'Entrance Arch', p: [-63.6, 40.5], y: 12 },
  { label: '🏫 SV Matric School', p: [-243, -22] },
  { label: '🏛️ Hare Krishna Event Hall', p: [168, 42] },
  { label: '🏫 Siwalik School', p: [278, 116] },
  { label: '🏛️ IMA Hall', p: [490, 108] },
  { label: '🍬 Arulmigu Mariamman Sweets', p: [-321, -207] },
  { label: '🚌 Sakthi Mill Bus Stop', p: [151, 177], arrow: true, phoneName: '🚌 Bus Stop' },
  { label: '🎈 TNIBF', p: [-26, 136] },
  { label: '🎈 Tamil Nadu International Balloon Festival 2014 – 2026', p: [-135, 150] },
].map(l => ({ ...l, wide: !l.only3d, mark: true }));   // only3d: seen close in, 3D view only
