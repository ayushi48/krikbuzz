// The 20 demo fixtures: 12 international, 8 domestic. Times are set when the matches are (re)started:
//  live:     started `progress` of the way through, so it is mid-match when you open the site
//  inMin:    starts in that many minutes (a countdown you can watch reach zero)
//  at:       [days from today, 'HH:MM' IST]  (in the past = already played, so it is shown as completed)
export const FIXTURES = [
  { id: 'm01', no: 48, series: 'wc26', label: 'Final', format: 'ODI', home: 'IND', away: 'AUS', venue: 'ahm', light: 'Day-night', weather: 'Clear, 31°C', live: 0.22 },
  { id: 'm02', no: 2, series: 'engsa', label: '2nd Test', format: 'TEST', home: 'ENG', away: 'RSA', venue: 'jhb', light: 'Day', weather: 'Sunny, 26°C', live: 0.38 },
  { id: 'm03', no: 21, series: 't20wc', label: 'Group B', format: 'T20', home: 'NZL', away: 'PAK', venue: 'wel', light: 'Night', weather: 'Breezy, 17°C', live: 0.35 },
  { id: 'm04', no: 9, series: 'ct26', label: 'Group A', format: 'ODI', home: 'SRI', away: 'BAN', venue: 'col', light: 'Day-night', weather: 'Humid, 29°C', inMin: 3 },
  { id: 'm05', no: 22, series: 't20wc', label: 'Group B', format: 'T20', home: 'WIN', away: 'AFG', venue: 'bgt', light: 'Night', weather: 'Warm, 28°C', inMin: 9 },
  { id: 'm06', no: 2, series: 'irezim', label: '2nd T20I', format: 'T20', home: 'IRE', away: 'ZIM', venue: 'dub', light: 'Day', weather: 'Overcast, 14°C', at: [-1, '15:30'] },
  { id: 'm07', no: 41, series: 'league2', label: 'Match 41', format: 'ODI', home: 'NED', away: 'SCO', venue: 'ams', light: 'Day', weather: 'Cloudy, 16°C', at: [-2, '14:00'] },
  { id: 'm08', no: 3, series: 'gulf10', label: 'Match 3', format: 'T10', home: 'NEP', away: 'UAE', venue: 'ktm', light: 'Night', weather: 'Cool, 12°C', at: [0, '-3h'] },
  { id: 'm09', no: 1, series: 'amer', label: '1st T20I', format: 'T20', home: 'USA', away: 'CAN', venue: 'hou', light: 'Night', weather: 'Clear, 24°C', at: [1, '19:30'] },
  { id: 'm10', no: 42, series: 'league2', label: 'Match 42', format: 'ODI', home: 'OMA', away: 'NAM', venue: 'mus', light: 'Day-night', weather: 'Hot, 33°C', at: [2, '14:00'] },
  { id: 'm11', no: 3, series: 'indengw', label: '3rd T20I', format: 'T20', home: 'INW', away: 'ENW', venue: 'mum', light: 'Night', weather: 'Humid, 30°C', live: 0.55 },
  { id: 'm12', no: 1, series: 'ausnzw', label: '1st Match', format: '100B', home: 'AUW', away: 'NZW', venue: 'syd', light: 'Day-night', weather: 'Sunny, 27°C', inMin: 5 },
  { id: 'm13', no: 1, series: 'kpl', label: 'Match 1', format: 'T20', home: 'MUM', away: 'DEL', venue: 'mum', light: 'Night', weather: 'Humid, 30°C', at: [-2, '19:30'] },
  { id: 'm14', no: 2, series: 'kpl', label: 'Match 2', format: 'T20', home: 'CHE', away: 'KKR', venue: 'che', light: 'Night', weather: 'Warm, 29°C', at: [-1, '19:30'] },
  { id: 'm15', no: 3, series: 'kpl', label: 'Match 3', format: 'T20', home: 'MUM', away: 'CHE', venue: 'mum', light: 'Night', weather: 'Clear, 28°C', live: 0.3 },
  { id: 'm16', no: 4, series: 'kpl', label: 'Match 4', format: 'T20', home: 'DEL', away: 'KKR', venue: 'del', light: 'Night', weather: 'Hazy, 22°C', inMin: 15 },
  { id: 'm17', no: 1, series: 'bba', label: 'Match 1', format: 'T20', home: 'SYD', away: 'MLM', venue: 'syd', light: 'Night', weather: 'Clear, 23°C', at: [-1, '13:45'] },
  { id: 'm18', no: 2, series: 'bba', label: 'Match 2', format: 'T10', home: 'PER', away: 'BRI', venue: 'per', light: 'Day-night', weather: 'Sunny, 32°C', at: [0, '-5h'] },
  { id: 'm19', no: 3, series: 'bba', label: 'Match 3', format: 'T20', home: 'SYD', away: 'BRI', venue: 'bri', light: 'Night', weather: 'Muggy, 27°C', live: 0.15 },
  { id: 'm20', no: 4, series: 'bba', label: 'Match 4', format: 'T10', home: 'MLM', away: 'PER', venue: 'mel', light: 'Day-night', weather: 'Mild, 21°C', at: [1, '13:40'] },
];
export const fixtureById = (id) => FIXTURES.find((f) => f.id === id);

// ---- Dates in Indian time (IST = UTC+5:30) ----
const IST = 5.5 * 3600e3;
// A time on a day relative to today, in IST. hhmm '19:30', or '-3h' for 3 hours before now.
export function istTime(now, dayOffset, hhmm) {
  if (hhmm.endsWith('h')) return now + Number(hhmm.slice(0, -1)) * 3600e3;
  const d = new Date(now + IST); const [h, m] = hhmm.split(':').map(Number);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + dayOffset, h, m) - IST;
}
const fmt = (opts) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...opts });
const dayFmt = fmt({ weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = fmt({ hour: 'numeric', minute: '2-digit', hour12: true });
// "Sat, 27 Dec · 7:30 PM IST"
export const istLabel = (t) => `${dayFmt.format(t)} · ${timeFmt.format(t).toUpperCase()} IST`;
export const istDay = (t) => dayFmt.format(t);
// Today / Tomorrow / Yesterday / "Sat, 27 Dec"
export function dayGroup(t, now = Date.now()) {
  const day = (x) => Math.floor((x + IST) / 86400e3);
  const d = day(t) - day(now);
  return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : istDay(t);
}
export const dayIndex = (t) => Math.floor((t + IST) / 86400e3);
