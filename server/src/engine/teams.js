// All teams and players are made up. Skill numbers only steer the simulator.
// bat: 0..1 batting skill, bowl: 0..1 bowling skill (0 = does not bowl)
const team = (id, name, colour, players) => ({
  id, name, colour,
  players: players.map(([n, bat, bowl]) => ({ name: n, bat, bowl })),
});

export const TEAMS = [
  team('RAN', 'Ranchi Rhinos', '#b4232a', [
    ['Aarush Mahto', .82, 0], ['Devang Oraon', .78, 0], ['Kunal Besra', .88, 0],
    ['Ritvik Sahay', .8, .3], ['Nishant Kerketta', .72, 0], ['Farhan Quddus', .66, .62],
    ['Tejas Lakra', .55, .66], ['Omkar Tudu', .4, .72], ['Samar Vaidya', .25, .8],
    ['Yuvan Toppo', .18, .84], ['Ibrahim Sheikhani', .1, .78]]),
  team('MUM', 'Mumbai Monsoon', '#1559a8', [
    ['Advait Parulekar', .84, 0], ['Rohaan Wadkar', .77, 0], ['Vihaan Dabholkar', .9, 0],
    ['Kabir Merchantwala', .74, .35], ['Sahil Gawande', .7, 0], ['Neel Kothavale', .68, .6],
    ['Pranit Shirke', .5, .68], ['Zubin Daruwala', .38, .7], ['Arnav Bhosekar', .24, .82],
    ['Melvin Dcruze', .2, .79], ['Harsh Tambolkar', .1, .83]]),
  team('CHE', 'Chennai Comets', '#c77700', [
    ['Karthikeyan Elango', .83, 0], ['Surya Narasimman', .79, 0], ['Aravind Selvakumar', .87, 0],
    ['Dhruv Ramaseshan', .76, .3], ['Joel Thangaraj', .73, 0], ['Vikraman Iyyappan', .65, .64],
    ['Nithin Chezhiyan', .52, .67], ['Praveen Murugadoss', .42, .71], ['Ashwath Kumaran', .28, .8],
    ['Imran Basheeruddin', .16, .82], ['Gokul Anbazhagan', .1, .81]]),
  team('KOL', 'Kolkata Kingfishers', '#0f7a5c', [
    ['Anirban Ghoshal', .8, 0], ['Soumik Lahiri', .81, 0], ['Debayan Mitter', .86, 0],
    ['Rehan Mallik', .77, .33], ['Arko Sanyal', .71, 0], ['Tanmoy Bairagi', .67, .61],
    ['Subhro Pakrashi', .54, .65], ['Nayan Haldar', .39, .73], ['Ishaan Chakladar', .26, .79],
    ['Faiz Mondal', .17, .83], ['Bidyut Sarkhel', .1, .8]]),
];

export const teamById = (id) => TEAMS.find((t) => t.id === id);
export const VENUES = ['Birsa Oval, Ranchi', 'Seaface Ground, Mumbai', 'Marina Park, Chennai', 'Hooghly Gardens, Kolkata'];
