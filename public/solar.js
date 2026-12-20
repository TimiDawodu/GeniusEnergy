export const budgetSteps = [
  50000,100000,150000,250000,500000,750000,1000000,1500000,2000000,2500000,
  3000000,4000000,5000000,7500000,10000000,15000000,20000000,30000000,
  50000000,75000000,100000000,150000000,250000000,350000000,500000000,750000000,1000000000
];
export const minimumBudget = budgetSteps[0];
export const maximumBudget = budgetSteps.at(-1);
export const periods = { day:1, month:30, year:365 };
export const solarPanels = {
  mono450:{name:'450 W monocrystalline', watts:450, area:2.0},
  mono550:{name:'550 W monocrystalline', watts:550, area:2.6},
  bifacial585:{name:'585 W bifacial', watts:585, area:2.6},
  bifacial620:{name:'620 W N-type bifacial', watts:620, area:2.8}
};
export const sunlight = {
  coastal:{name:'Coastal and humid south',hours:4.2},
  middle:{name:'Middle Belt and inland south',hours:4.8},
  north:{name:'Northern Nigeria',hours:5.5},
  custom:{name:'Use my own assumption',hours:4.5}
};
function inRange(value,min,max){return Number.isFinite(value)&&value>=min&&value<=max;}
export function solarEstimate({panel,area,sunHours,tariff,bill,selfUse,period}) {
  if (!Object.hasOwn(solarPanels,panel)||!Object.hasOwn(periods,period)||
      !inRange(area,0,1000000)||!inRange(sunHours,1,9)||!inRange(tariff,0,5000)||
      !inRange(bill,0,1000000000)||!inRange(selfUse,0,100)) return null;
  const { watts, area:panelArea }=solarPanels[panel];
  const quantity=Math.floor(area/panelArea);
  const systemKw=quantity*watts/1000;
  const daily=systemKw*sunHours*.78;
  const days=periods[period];
  const potential=daily*days*selfUse/100*tariff;
  return {
    quantity,systemKw,daily,generation:daily*days,savings:Math.min(potential,bill*days/30)
  };
}
export function nearestBudgetIndex(value) {
  return budgetSteps.reduce((best,n,i)=>Math.abs(n-value)<Math.abs(budgetSteps[best]-value)?i:best,0);
}
