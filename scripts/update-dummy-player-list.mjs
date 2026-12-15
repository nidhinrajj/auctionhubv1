import XLSX from 'xlsx';

const roles=['Batsman','Bowler','All-Rounder','Wicketkeeper'];
const batting=['Right-hand','Left-hand'];
const bowling=['Right-arm pace','Left-arm pace','Right-arm spin','Left-arm spin','N/A'];
const cities=['Watford','London','Hertfordshire','Birmingham','Leicester','Manchester','Reading','Luton'];
const experience=['Beginner','Club','Experienced','Senior'];
const playerNames=['Abiraj','Ali','Anoop','Anosh','Arjun','Arun S','Arun Hari','Aswin','Basil','Bibin','Dominic','Eldho Jacob','Gopal','Ijaz','Jabitty','Jees','Jijo','Jimmy','Jimmy Lalu','Jishad','Jose','Jubin','Justin','Libin','Libin Joseph','Maneesh','Midhun','Mujeeb','Nidhin','Nithin K','Ramzan','Rinesh','Rosin','Royal','Shibin Joy','Shibin Stephen','Sumesh','Suraj','Vaishak','Vishnu PC'];
const playerImages={'Abiraj':'Abiraj.jpg','Ali':'Alibhai.jpg','Anoop':'Anoop.jpg','Anosh':'Anosh.jpg','Arjun':'Arjun.jpg','Arun S':'ArunScaria.jpg','Arun Hari':'ArunHari.jpg','Aswin':'Aswin.jpg','Basil':'Basil.jpg','Bibin':'Bibin.jpg','Dominic':'Dominic.jpg','Eldho Jacob':'Eldho.jpg','Gopal':'Gopal.jpg','Ijaz':'Ijaz.jpg','Jabitty':'Jibin.jpg','Jees':'Jees.jpg','Jijo':'Jijo.jpg','Jimmy':'Jimmy.jpg','Jimmy Lalu':'JimmyLalu.jpg','Jishad':'Jishad.jpg','Jose':'Jose.jpg','Jubin':'Jubin.jpg','Justin':'Justin.jpg','Libin':'LibinKB.jpg','Libin Joseph':'LibinJoseph.jpg','Maneesh':'Maneesh.jpg','Midhun':'Midhun.jpg','Mujeeb':'Mujeeb.jpg','Nidhin':'Nidhin.jpg','Nithin K':'NithinK.jpg','Ramzan':'Ramzan.jpg','Rinesh':'Rinesh.jpg','Rosin':'Rosin.jpg','Royal':'Royal.jpg','Shibin Joy':'ShibinJoy.jpg','Shibin Stephen':'ShibinStephen.jpg','Sumesh':'Sumesh.jpg','Suraj':'Suraj.jpg','Vaishak':'Vaisakh.jpg','Vishnu PC':'VishnuPC.jpg'};

const rows=playerNames.map((name,i)=>({
  'Player Name':name,
  'Base Price':1000,
  'Role':roles[i%roles.length],
  'Batting Style':batting[i%2],
  'Bowling Style':bowling[i%bowling.length],
  'Age':20+(i%17),
  'Location':cities[i%cities.length],
  'Experience':experience[i%experience.length],
  'Image':playerImages[name]||`player-${String((i%12)+1).padStart(2,'0')}.svg`
}));

const workbook=XLSX.utils.book_new();
const sheet=XLSX.utils.json_to_sheet(rows);
sheet['!cols']=[{wch:22},{wch:12},{wch:16},{wch:16},{wch:18},{wch:8},{wch:16},{wch:14},{wch:24}];
XLSX.utils.book_append_sheet(workbook,sheet,'Players');
try{
 XLSX.writeFile(workbook,'public/dummy-player-list.xlsx');
 console.log(`Updated public/dummy-player-list.xlsx with ${rows.length} players`);
}catch(error){
 const fallback='public/dummy-player-list-new.xlsx';
 XLSX.writeFile(workbook,fallback);
 console.log(`The original workbook is open and locked. Wrote ${rows.length} players to ${fallback}. Close Excel and rerun npm run update:dummy-players.`);
}
