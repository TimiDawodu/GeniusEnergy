import { minimumBudget, maximumBudget } from './solar.js';

export const appliances = [
  { key:'lights', name:'LED lighting', watts:12, surge:1, hours:6, aliases:['light','lights','bulb','bulbs'] },
  { key:'fan', name:'Standing fan', watts:55, surge:1.5, hours:8, aliases:['fan','fans'] },
  { key:'tv', name:'Television', watts:90, surge:1, hours:4, aliases:['tv','tvs','television'] },
  { key:'router', name:'Wi-Fi router', watts:12, surge:1, hours:8, aliases:['router','wifi','wi-fi'] },
  { key:'laptop', name:'Laptop', watts:65, surge:1, hours:5, aliases:['laptop','laptops'] },
  { key:'fridge', name:'Refrigerator', watts:150, surge:3, hours:8, aliases:['fridge','fridges','refrigerator'] },
  { key:'freezer', name:'Freezer', watts:180, surge:3, hours:7, aliases:['freezer','freezers'] },
  { key:'ac', name:'Air conditioner', watts:1100, surge:2.5, hours:4, aliases:['ac','air conditioner'] },
];
export const systems = [
  { id:'power-go', name:'itel Power Go Pro', type:'Portable', equipment:159000, watts:200, surge:200, kwh:.32, solar:0, setup:null, items:[['Portable power station',159000]] },
  { id:'meco-1', name:'MECO Solar Generator', type:'Portable', equipment:299000, watts:500, surge:500, kwh:1, solar:0, setup:null, items:[['Portable power station',299000]] },
  { id:'tank-2', name:'itel Power Tank 2K', type:'Portable', equipment:675000, watts:1000, surge:1000, kwh:2, solar:0, setup:null, items:[['Portable power station',675000]] },
  { id:'home', name:'Home backup package', type:'Installed', equipment:2050000, watts:3300, surge:3300, kwh:5, solar:0, setup:200000, items:[['4.2 kVA inverter + 5 kWh battery',2050000]] },
  { id:'home-solar', name:'Home solar package', type:'Installed', equipment:3350000, watts:3300, surge:3300, kwh:5, solar:1, setup:300000, items:[['4.2 kVA inverter, 5 kWh battery + panels',3350000]] },
  { id:'business', name:'Business backup package', type:'Installed', equipment:3250000, watts:6800, surge:6800, kwh:10, solar:0, setup:350000, items:[['8.5 kVA inverter + 10 kWh battery',3250000]] },
  { id:'business-solar', name:'Business solar package', type:'Installed', equipment:5250000, watts:6800, surge:6800, kwh:10, solar:1, setup:500000, items:[['8.5 kVA inverter, 10 kWh battery + panels',5250000]] },
];
const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function validNeeds(needs) {
  return needs && typeof needs.location==='string' && needs.location.trim().length>=2 && needs.location.length<=100 &&
    whole(needs.budget,minimumBudget,maximumBudget) && whole(needs.backup,1,72) && Array.isArray(needs.loads) &&
    needs.loads.length>0 && needs.loads.length<=20 && needs.loads.every(row =>
      typeof row.name==='string' && row.name.trim().length>=1 && row.name.length<=70 &&
      whole(row.watts,1,1000000) && whole(row.qty,1,100) && whole(row.hours,1,24) &&
      typeof row.essential==='boolean' && typeof row.concurrent==='boolean' &&
      typeof row.surge==='number' && Number.isFinite(row.surge) && row.surge>=1 && row.surge<=6
    ) && needs.loads.some(row=>row.essential);
}
export function estimate(needs) {
  if (!validNeeds(needs)) return null;
  const active = needs.loads.filter(row=>row.concurrent);
  const continuous = needs.loads.reduce((peak,row)=>Math.max(peak,row.watts*(row.concurrent?row.qty:1)),active.reduce((sum,row)=>sum+row.watts*row.qty,0));
  const startup = needs.loads.reduce((peak,row)=>Math.max(peak,row.concurrent?continuous+row.watts*row.qty*(row.surge-1):row.watts*row.surge),continuous);
  const daily = needs.loads.reduce((sum,row)=>sum+row.watts*row.qty*row.hours,0)/1000;
  const essentials = needs.loads.filter(row=>row.essential);
  const essentialWatts = essentials.reduce((sum,row)=>sum+row.watts*row.qty,0);
  const energyAtTarget = essentials.reduce((sum,row)=>sum+row.watts*row.qty*Math.min(row.hours,needs.backup),0)/1000;
  const results = systems.map(system=>{
    const usable = system.kwh*.8*.9;
    const runtime = usable*1000/essentialWatts;
    const total = system.equipment+(system.setup??0);
    const supportsLoad = system.watts>=continuous*1.15 && system.surge>=startup;
    const supportsBackup = usable>=energyAtTarget && runtime>=needs.backup;
    return {...system,usable,runtime,total,supportsLoad,supportsBackup,inBudget:total<=needs.budget};
  }).sort((a,b)=>Number(b.supportsLoad&&b.supportsBackup)-Number(a.supportsLoad&&a.supportsBackup)
      || Number(b.supportsLoad)-Number(a.supportsLoad) || Number(b.inBudget)-Number(a.inBudget)
      || (a.supportsLoad&&a.supportsBackup ? a.total-b.total : Math.min(b.runtime,needs.backup)-Math.min(a.runtime,needs.backup))
      || a.total-b.total);
  const commercial = {
    id:'commercial', name:'Commercial site assessment', type:'Engineered to order',
    inverterKw:Math.ceil(Math.max(continuous*1.15,startup)/1000),
    batteryKwh:Math.ceil(Math.max(energyAtTarget,essentialWatts*needs.backup/1000)/.72),
    dailyKwh:daily, budget:needs.budget
  };
  return {continuous,startup,daily,essentialWatts,energyAtTarget,results,commercial};
}
export function parseAppliances(phrase) {
  const quantities = {a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6};
  return appliances.flatMap(item=>{
    const match = phrase.match(new RegExp(`\\b(?:(\\d+|a|an|one|two|three|four|five|six)\\s+)?(?:${item.aliases.join('|')})\\b`,'i'));
    if (!match) return [];
    return [{...item,qty:Math.min(100,Math.max(1,quantities[match[1]?.toLowerCase()]??(Number(match[1])||1))),essential:true,concurrent:true}];
  });
}
export function parsePlanHint(phrase) {
  const backup=phrase.match(/(?:for|backup for|lasts?)\s+(\d{1,2})\s*(?:hours?|hrs?)\b/i);
  const budget=phrase.match(/(?:₦|\bNGN\s*|budget(?:\s+of|\s+is)?\s*[:=]?\s*)([\d,.]+)\s*(billion|million|thousand|bn|m|k)?\b/i);
  const scale={billion:1e9,bn:1e9,million:1e6,m:1e6,thousand:1e3,k:1e3};
  const amount=budget&&Math.round(Number(budget[1].replaceAll(',',''))*(scale[budget[2]?.toLowerCase()]??1));
  return {budget:whole(amount,minimumBudget,maximumBudget)?amount:null,backup:backup&&whole(Number(backup[1]),1,72)?Number(backup[1]):null};
}
export function ownerSummary({capacity,load,ageMonths,observed}) {
  const reduction=Math.min(.3,ageMonths*.0015);
  return {low:capacity*(1-reduction)*.65*1000/load,high:capacity*(1-reduction)*.85*1000/load,observed};
}
