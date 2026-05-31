import fs from 'fs';

const lines = JSON.parse(fs.readFileSync('src/data/lines.json', 'utf8'));
const ratpBuses = lines.filter(l => l.mode === 'bus' && l.operator === 'RATP');
console.log("RATP bus sample:", JSON.stringify(ratpBuses.slice(0, 10), null, 2));
