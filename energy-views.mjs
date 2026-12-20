import { minimumBudget, maximumBudget, nearestBudgetIndex, solarPanels, sunlight } from './public/solar.js';

const money=n=>'₦'+n.toLocaleString('en-NG');
const periods=[['day','Day'],['month','Month'],['year','Year']];
const homeBudgetLimit=100000000;
const budgetPresets=[2500000,25000000,homeBudgetLimit,500000000];

export function budgetPicker(amount,context){
  const home=context==='home';
  const limit=home?homeBudgetLimit:maximumBudget;
  const lastIndex=nearestBudgetIndex(limit);
  const index=nearestBudgetIndex(amount);
  const id=context+'-budget';
  return `<div class="budget-picker" data-budget-picker data-amount="${amount}">
   <div class="budget-top"><label for="${id}">Project budget</label><output id="${id}-value" for="${id}">${money(amount)}</output></div>
   <input type="range" id="${id}" data-budget-range min="0" max="${lastIndex}" step="1" value="${index}" aria-valuetext="${money(amount)}" style="--fill:${100*index/lastIndex}%">
   <div class="budget-ends"><span>₦50k</span><span>${home?'₦100M':'₦1B · Large commercial'}</span></div>
   <div class="budget-presets" aria-label="Budget presets">${budgetPresets.filter(value=>value<=limit).map(value=>`<button type="button" data-budget-value="${value}" aria-pressed="${value===amount}">${'₦'+value/1e6+'M'}</button>`).join('')}</div>
   ${context==='planner'?`<label class="field exact-budget">Exact budget in naira<input name="budget" type="number" inputmode="numeric" min="${minimumBudget}" max="${maximumBudget}" required step="1" value="${amount}"></label>`:''}
  </div>`;
}
export function toolLinks(selected){
  return `<nav class="energy-nav" aria-label="Energy tools"><a href="/calculator" ${selected==='solar'?'aria-current="page"':''}>Solar savings</a><a href="/planner" ${selected==='backup'?'aria-current="page"':''}>Backup planner</a></nav>`;
}
const stats=[
 ['savings','Estimated bill savings','₦0','The value of solar used on site, capped at the electricity bill.'],
 ['generation','Solar generation','0.0 kWh','Estimated generation after a 22% system-loss allowance.'],
 ['panels','Panels that fit','0','Usable area divided by approximate module area and rounded down.'],
];
export function solarCalculator(){
  return `<div class="energy-shell solar-shell">${toolLinks('solar')}
  <div class="energy-workspace">
    <section class="energy-inputs"><h1>Estimate your <span>solar savings.</span></h1><p class="workspace-deck">See how roof space, sunlight and your electricity tariff affect what solar could save.</p>
      <form id="solar-form" class="solar-form">
        <label class="field">Solar panel<select name="panel">${Object.entries(solarPanels).map(([id,item])=>`<option value="${id}">${item.name}</option>`).join('')}</select></label>
        <div class="fields"><label class="field">Sunlight region<select name="region">${Object.entries(sunlight).map(([id,item])=>`<option value="${id}">${item.name}</option>`).join('')}</select></label><label class="field">Peak sun hours per day<input type="number" name="sun" min="1" max="9" step=".1" value="4.2" required></label></div>
        <div class="fields"><label class="field">Usable roof area (m²)<input type="number" name="area" min="0" max="1000000" step=".1" value="30" required></label><label class="field">Electricity tariff (₦ per kWh)<input type="number" name="tariff" min="0" max="5000" step=".01" value="225" required></label></div>
        <label class="field">Monthly electricity bill (₦)<input type="number" name="bill" min="0" max="1000000000" step="1" value="45000" required></label>
        <label class="field solar-share">Share of generation you use on site <output id="solar-share-value" for="solar-share">70%</output><input id="solar-share" type="range" name="share" min="0" max="100" value="70" style="--fill:70%"></label>
        <details class="assumptions"><summary>How the estimate works</summary><p>Regional sunlight values are editable starting assumptions. The model uses 78% system efficiency and does not include export income. Your roof layout, shading, tariff and actual daytime use determine the result.</p></details>
      </form>
    </section>
    <section class="energy-output" aria-labelledby="solar-results-title"><div class="energy-output-top"><h2 id="solar-results-title">Your estimate</h2><div class="periods" role="group" aria-label="Estimate period">${periods.map(([id,label])=>`<button type="button" data-period="${id}" aria-pressed="${id==='month'}">${label}</button>`).join('')}</div></div>
      <div class="solar-stats">${stats.map(([id,label,value,help])=>`<article class="solar-stat"><div class="stat-top"><h3>${label}</h3><details class="stat-help"><summary aria-label="About ${label.toLowerCase()}">?</summary><p>${help}</p></details></div><strong id="solar-${id}">${value}</strong>${id==='savings' ? '<p class="solar-scenario">If you use <span id="solar-lower-share">50%</span> of generation on site, estimated savings are <strong id="solar-lower-savings">₦0</strong>.</p>' : ''}</article>`).join('')}</div>
      <div class="solar-facts"><div><span>Array capacity</span><strong id="solar-kw">0 kWp</strong></div><div><span>Daily yield</span><strong id="solar-daily">0 kWh</strong></div></div>
      <p class="solar-disclaimer">This estimates electricity-bill savings before equipment, installation, maintenance or financing costs. Actual savings depend on your site and usage.</p>
      <p id="solar-status" class="workspace-deck" role="status">Estimates update as you change the inputs.</p>
      <a class="energy-cta" href="/planner"><span>Size my backup system</span><span class="cta-switch" aria-hidden="true"><i></i></span></a>
    </section>
  </div></div>`;
}
