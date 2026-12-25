// Venues (made-up stadium names in real cities), the 10 made-up sponsors and the series.

// pitch: flat (runs), green (seam), dry (spin), balanced, slow
export const VENUES = {
  ahm: { name: 'Sabarmati Krik Arena', city: 'Ahmedabad', pitch: 'flat' },
  mum: { name: 'Marine Drive Oval', city: 'Mumbai', pitch: 'flat' },
  del: { name: 'Yamuna Park Stadium', city: 'Delhi', pitch: 'slow' },
  che: { name: 'Coromandel Ground', city: 'Chennai', pitch: 'dry' },
  kol: { name: 'Hooghly Riverside Stadium', city: 'Kolkata', pitch: 'balanced' },
  mel: { name: 'Yarra Bowl', city: 'Melbourne', pitch: 'balanced' },
  syd: { name: 'Harbourline Oval', city: 'Sydney', pitch: 'dry' },
  per: { name: 'Swan Valley Park', city: 'Perth', pitch: 'green' },
  bri: { name: 'Sunshine Coast Dome', city: 'Brisbane', pitch: 'green' },
  lon: { name: 'Thames Bank Ground', city: 'London', pitch: 'green' },
  brs: { name: 'Avon Gorge Park', city: 'Bristol', pitch: 'balanced' },
  jhb: { name: 'Highveld Krik Park', city: 'Johannesburg', pitch: 'green' },
  wel: { name: 'Windy Harbour Oval', city: 'Wellington', pitch: 'green' },
  auk: { name: 'Waitemata Park', city: 'Auckland', pitch: 'flat' },
  lah: { name: 'Ravi Garden Stadium', city: 'Lahore', pitch: 'flat' },
  col: { name: 'Lotus Pond Stadium', city: 'Colombo', pitch: 'dry' },
  dha: { name: 'Buriganga Stadium', city: 'Dhaka', pitch: 'slow' },
  bgt: { name: 'Coral Bay Oval', city: 'Bridgetown', pitch: 'balanced' },
  sha: { name: 'Desert Rose Stadium', city: 'Sharjah', pitch: 'slow' },
  dub: { name: 'Liffey Green', city: 'Dublin', pitch: 'green' },
  har: { name: 'Msasa Ground', city: 'Harare', pitch: 'balanced' },
  ams: { name: 'Polder Park', city: 'Amstelveen', pitch: 'green' },
  edi: { name: 'Castle Rock Oval', city: 'Edinburgh', pitch: 'green' },
  ktm: { name: 'Himalaya Krik Ground', city: 'Kathmandu', pitch: 'slow' },
  dxb: { name: 'Palm Crescent Stadium', city: 'Dubai', pitch: 'balanced' },
  hou: { name: 'Lone Star Krik Park', city: 'Houston', pitch: 'flat' },
  tor: { name: 'Maple Leaf Oval', city: 'Toronto', pitch: 'balanced' },
  mus: { name: 'Al Hajar Ground', city: 'Muscat', pitch: 'slow' },
  win: { name: 'Kalahari Park', city: 'Windhoek', pitch: 'flat' },
};

// 10 made-up sponsors. shape: how the SVG logo is drawn (components/SponsorLogo.jsx).
export const SPONSORS = [
  { id: 'zippay', name: 'ZipPay', bg: '#5b2bd9', fg: '#ffffff', accent: '#25e2b4', shape: 'bolt', tag: 'Pay in a zip' },
  { id: 'novacola', name: 'NovaCola', bg: '#d7141a', fg: '#ffffff', accent: '#ffd5d5', shape: 'wave', tag: 'Fizz the moment' },
  { id: 'thunder', name: 'Thunder Tyres', bg: '#14161c', fg: '#ffd400', accent: '#ffd400', shape: 'tyre', tag: 'Grip every turn' },
  { id: 'bluewave', name: 'BlueWave Telecom', bg: '#0a5cd8', fg: '#ffffff', accent: '#6fd3ff', shape: 'signal', tag: 'Always in range' },
  { id: 'apex', name: 'Apex Cement', bg: '#6b7280', fg: '#ffffff', accent: '#ffb020', shape: 'peak', tag: 'Built to last' },
  { id: 'fitfuel', name: 'FitFuel', bg: '#18a34a', fg: '#ffffff', accent: '#d9ff4a', shape: 'leaf', tag: 'Fuel your game' },
  { id: 'orbit', name: 'Orbit Motors', bg: '#0f172a', fg: '#e2e8f0', accent: '#38bdf8', shape: 'orbit', tag: 'Drive beyond' },
  { id: 'pixelphone', name: 'PixelPhone', bg: '#111827', fg: '#ffffff', accent: '#f472b6', shape: 'pixel', tag: 'Every moment, sharper' },
  { id: 'skyjet', name: 'SkyJet Airways', bg: '#0284c7', fg: '#ffffff', accent: '#fde047', shape: 'jet', tag: 'Fly the world' },
  { id: 'goldleaf', name: 'GoldLeaf Tea', bg: '#14532d', fg: '#facc15', accent: '#facc15', shape: 'cup', tag: 'The champion brew' },
];
export const sponsorById = (id) => SPONSORS.find((s) => s.id === id) || SPONSORS[0];
// Special moments always belong to the same sponsor.
export const MOMENT_SPONSORS = { six: 'pixelphone', timeout: 'fitfuel', potm: 'orbit', highlights: 'skyjet', powered: 'zippay' };
// Shirt sponsor for each team (the chest badge in 3D).
export const shirtSponsor = (teamId) => SPONSORS[[...teamId].reduce((a, c) => a + c.charCodeAt(0), 0) % SPONSORS.length];

// type: World Cup / T20 World Cup / Champions Trophy / Bilateral / Women's Series / League
export const SERIES = {
  wc26: { id: 'wc26', name: 'Krik World Cup 2026', short: 'Krik WC', type: 'World Cup', format: 'ODI', kind: 'International', gender: 'men', season: '2026', sponsor: 'skyjet' },
  t20wc: { id: 't20wc', name: 'Krik T20 World Cup 2026-27', short: 'T20 WC', type: 'T20 World Cup', format: 'T20', kind: 'International', gender: 'men', season: '2026-27', sponsor: 'pixelphone', table: true },
  ct26: { id: 'ct26', name: 'Krik Champions Trophy 2026-27', short: 'Champions Trophy', type: 'Champions Trophy', format: 'ODI', kind: 'International', gender: 'men', season: '2026-27', sponsor: 'orbit' },
  engsa: { id: 'engsa', name: 'England tour of South Africa 2026-27', short: 'ENG in RSA', type: 'Bilateral', format: 'TEST', kind: 'International', gender: 'men', season: '2026-27', sponsor: 'goldleaf' },
  irezim: { id: 'irezim', name: 'Zimbabwe tour of Ireland, T20I Series', short: 'ZIM in IRE', type: 'Bilateral', format: 'T20', kind: 'International', gender: 'men', season: '2026', sponsor: 'thunder' },
  league2: { id: 'league2', name: 'Krik World Cup League 2', short: 'WC League 2', type: 'Bilateral', format: 'ODI', kind: 'International', gender: 'men', season: '2026-27', sponsor: 'apex', table: true },
  gulf10: { id: 'gulf10', name: 'Himalaya–Gulf T10 Cup', short: 'Gulf T10', type: 'Bilateral', format: 'T10', kind: 'International', gender: 'men', season: '2026-27', sponsor: 'zippay' },
  amer: { id: 'amer', name: 'Canada tour of USA, T20I Series', short: 'CAN in USA', type: 'Bilateral', format: 'T20', kind: 'International', gender: 'men', season: '2026-27', sponsor: 'bluewave' },
  indengw: { id: 'indengw', name: 'England Women tour of India, T20I Series', short: 'ENGW in IND', type: "Women's Series", format: 'T20', kind: 'International', gender: 'women', season: '2026-27', sponsor: 'fitfuel' },
  ausnzw: { id: 'ausnzw', name: 'Trans-Tasman Women’s 100-Ball Series', short: 'AUSW v NZW', type: "Women's Series", format: '100B', kind: 'International', gender: 'women', season: '2026-27', sponsor: 'novacola' },
  kpl: { id: 'kpl', name: 'KPL 2026-27', short: 'KPL', type: 'League', format: 'T20', kind: 'Domestic', gender: 'men', season: '2026-27', sponsor: 'novacola', table: true, league: 'KPL' },
  bba: { id: 'bba', name: 'BBA 2026-27', short: 'BBA', type: 'League', format: 'T20', kind: 'Domestic', gender: 'men', season: '2026-27', sponsor: 'bluewave', table: true, league: 'BBA' },
};
export const SERIES_TYPES = ['World Cup', 'T20 World Cup', 'Champions Trophy', 'Bilateral', "Women's Series", 'League'];
