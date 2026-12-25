// Every team in the Match Centre: 20 international men's sides, 4 women's sides and two made-up leagues.
// Squads of 15 (an XI and 4 on the bench) are built from the team id with seeded random numbers,
// so the same made-up players appear on every visit. Logos are drawn in code (components/TeamBadge.jsx).
import { hash, intBetween, pick, seeded } from '../engine/rng.js';
import { POOLS } from './names.js';

// id, name, 3-letter code, colours, home venue, name pool, strength (1-100, how good the side is)
const INTL = [
  ['IND', 'India', 'IND', '#1f5fbf', '#ff8a1f', 'ahm', 'southAsia', 88],
  ['AUS', 'Australia', 'AUS', '#f2c230', '#0b6e4f', 'mel', 'anglo', 88],
  ['ENG', 'England', 'ENG', '#1d3c78', '#d22a3c', 'lon', 'anglo', 85],
  ['RSA', 'South Africa', 'RSA', '#0a7d46', '#ffc72c', 'jhb', 'africa', 84],
  ['NZL', 'New Zealand', 'NZL', '#1b1d22', '#c9ced8', 'wel', 'kiwi', 83],
  ['PAK', 'Pakistan', 'PAK', '#0b6b3a', '#b6f2c9', 'lah', 'pak', 82],
  ['SRI', 'Sri Lanka', 'SRI', '#1b3f8f', '#ffcf33', 'col', 'lanka', 76],
  ['BAN', 'Bangladesh', 'BAN', '#006a4e', '#e03a3e', 'dha', 'bangla', 74],
  ['WIN', 'West Indies', 'WIN', '#7a1131', '#f2b632', 'bgt', 'caribbean', 75],
  ['AFG', 'Afghanistan', 'AFG', '#1c5bbf', '#d6262f', 'sha', 'afghan', 77],
  ['IRE', 'Ireland', 'IRE', '#2e9e4f', '#e9f5ec', 'dub', 'anglo', 64],
  ['ZIM', 'Zimbabwe', 'ZIM', '#d4202a', '#ffd200', 'har', 'africa', 62],
  ['NED', 'Netherlands', 'NED', '#ff7a00', '#1d2f6f', 'ams', 'dutch', 63],
  ['SCO', 'Scotland', 'SCO', '#1a2f6b', '#a99be0', 'edi', 'scots', 60],
  ['NEP', 'Nepal', 'NEP', '#c8102e', '#2b4fa8', 'ktm', 'nepal', 56],
  ['UAE', 'United Arab Emirates', 'UAE', '#a5122a', '#1d8a4a', 'dxb', 'gulf', 55],
  ['USA', 'United States', 'USA', '#1b2a5c', '#e03140', 'hou', 'americas', 57],
  ['CAN', 'Canada', 'CAN', '#d52b1e', '#f5f5f5', 'tor', 'americas', 52],
  ['OMA', 'Oman', 'OMA', '#db161b', '#1f8a3c', 'mus', 'gulf', 54],
  ['NAM', 'Namibia', 'NAM', '#1a5bab', '#e8322f', 'win', 'africa', 58],
];
const WOMEN = [
  ['INW', 'India Women', 'INW', '#2a6fd6', '#ff9b3d', 'mum', 'southAsia', 82],
  ['ENW', 'England Women', 'ENW', '#20438a', '#e2344a', 'brs', 'anglo', 83],
  ['AUW', 'Australia Women', 'AUW', '#f5c93a', '#0d7a58', 'syd', 'anglo', 88],
  ['NZW', 'New Zealand Women', 'NZW', '#24272e', '#bfc6d2', 'auk', 'kiwi', 79],
];
// Made-up leagues. Each squad has 4 overseas players (tagged), at most 4 of them play.
const LEAGUE = [
  ['MUM', 'Mumbai Mavericks', 'MUM', '#0a4ba0', '#f4c430', 'mum', 'southAsia', 81, 'KPL'],
  ['DEL', 'Delhi Dynamos', 'DEL', '#d7263d', '#13235b', 'del', 'southAsia', 79, 'KPL'],
  ['CHE', 'Chennai Chargers', 'CHE', '#f7c600', '#1e4fa3', 'che', 'southAsia', 82, 'KPL'],
  ['KKR', 'Kolkata Knights-Riders', 'KKR', '#4b2a84', '#e5b84b', 'kol', 'southAsia', 80, 'KPL'],
  ['SYD', 'Sydney Strikers', 'SYD', '#d21f78', '#1b1b2f', 'syd', 'anglo', 80, 'BBA'],
  ['MLM', 'Melbourne Meteors', 'MLM', '#1e9e5a', '#0c2a1c', 'mel', 'anglo', 79, 'BBA'],
  ['PER', 'Perth Panthers', 'PER', '#f26b21', '#2a1408', 'per', 'anglo', 78, 'BBA'],
  ['BRI', 'Brisbane Blaze', 'BRI', '#0fa3b1', '#ff5a36', 'bri', 'anglo', 81, 'BBA'],
];

// The XI in batting order. Index 4 is the wicketkeeper (the 3D field always gives player 5 the gloves).
const XI_ROLES = [
  ['Batter', 'opener'], ['Batter', 'opener'], ['Batter', 'top'], ['Batter', 'middle'], ['Wicketkeeper', 'keeper'],
  ['All-rounder', 'pace'], ['All-rounder', 'spin'], ['Bowler', 'spin'], ['Bowler', 'pace'], ['Bowler', 'pace'], ['Bowler', 'pace'],
];
const BENCH_ROLES = [['Batter', 'middle'], ['All-rounder', 'pace'], ['Bowler', 'spin'], ['Bowler', 'pace']];
const PACE = ['Right-arm fast', 'Right-arm fast-medium', 'Left-arm fast', 'Right-arm medium', 'Left-arm medium-fast'];
const SPIN = ['Right-arm off-break', 'Slow left-arm orthodox', 'Right-arm leg-break', 'Left-arm wrist-spin'];
const OVERSEAS_POOLS = { southAsia: ['anglo', 'africa', 'caribbean', 'kiwi', 'afghan'], anglo: ['southAsia', 'africa', 'caribbean', 'afghan', 'pak'] };
const clamp = (n) => Math.max(8, Math.min(97, Math.round(n)));

function makeSquad(id, pool, strength, women, league) {
  const rnd = seeded(hash('squad', id));
  const used = new Set(); const squad = [];
  const roles = [...XI_ROLES.map((r) => [...r, false]), ...BENCH_ROLES.map((r) => [...r, true])];
  // League sides: 4 overseas players, 3 in the XI (spots 2, 5 and 8) and 1 on the bench.
  const overseasAt = league ? new Set([2, 5, 8, 12]) : new Set();
  roles.forEach(([role, kind, bench], k) => {
    const overseas = overseasAt.has(k);
    const region = overseas ? pick(rnd, OVERSEAS_POOLS[pool] || ['anglo']) : pool;
    const P = POOLS[region];
    let name; let tries = 0;
    do { name = `${pick(rnd, women ? P.f : P.m)} ${pick(rnd, P.s)}`; tries += 1; } while (used.has(name) && tries < 40);
    used.add(name);
    const star = (overseas ? 6 : 0) + (k < 3 ? 2 : 0);
    const isBat = role === 'Batter' || role === 'Wicketkeeper'; const isBowl = role === 'Bowler';
    const bat = clamp(isBat ? strength + star + intBetween(rnd, -9, 7) : role === 'All-rounder' ? strength - 8 + intBetween(rnd, -8, 8) : 18 + intBetween(rnd, 0, 22));
    const bowl = clamp(isBowl ? strength + star + intBetween(rnd, -9, 7) : role === 'All-rounder' ? strength - 10 + intBetween(rnd, -8, 8) : 10 + intBetween(rnd, 0, 18));
    squad.push({
      id: `${id}-${k + 1}`, name, team: id, role, bench, overseas, nation: overseas ? region : null,
      bat, bowl, battingStyle: rnd() < 0.27 ? 'Left-hand bat' : 'Right-hand bat',
      bowlingType: kind === 'spin' ? pick(rnd, SPIN) : kind === 'pace' ? pick(rnd, PACE) : isBat && rnd() < 0.3 ? pick(rnd, SPIN) : '—',
      spin: kind === 'spin', pace: kind === 'pace',
      look: { skin: intBetween(rnd, 0, 5), hair: intBetween(rnd, 0, 5), beard: !women && rnd() < 0.4, shade: intBetween(rnd, 0, 3) },
    });
  });
  return squad;
}

const build = (row, extra) => {
  const [id, name, code, primary, secondary, home, pool, strength, league] = row;
  const women = extra.gender === 'women';
  return { id, name, code, primary, secondary, home, strength, league: league || null, gender: extra.gender, kind: extra.kind,
    squad: makeSquad(id, pool, strength, women, !!league) };
};

export const TEAMS = Object.fromEntries([
  ...INTL.map((r) => build(r, { gender: 'men', kind: 'International' })),
  ...WOMEN.map((r) => build(r, { gender: 'women', kind: 'International' })),
  ...LEAGUE.map((r) => build(r, { gender: 'men', kind: 'Domestic' })),
].map((t) => [t.id, t]));

export const teamList = () => Object.values(TEAMS);
export const playerById = (id) => TEAMS[id?.split('-')[0]]?.squad.find((p) => p.id === id) || null;
// The playing XI (bench players left out).
export const playingXI = (teamId) => TEAMS[teamId].squad.filter((p) => !p.bench);
