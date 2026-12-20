import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimate, ownerSummary, parseAppliances, parsePlanHint } from '../public/planner.js';
import { budgetSteps, solarEstimate } from '../public/solar.js';

const load = (overrides={})=>({name:'Fan',watts:100,qty:1,hours:6,essential:true,concurrent:true,surge:1,...overrides});
const needs = (overrides={})=>({location:'Ikeja, Lagos',budget:350000,backup:5,loads:[load()],...overrides});
test('ranks within-budget runtime matches and includes installed allowances',()=>{
  const plan=estimate(needs());
  assert.equal(plan.results[0].id,'meco-1');
  assert.equal(plan.results[0].supportsBackup,true);
  assert.equal(plan.results[0].inBudget,true);
  assert.equal(plan.daily,.6);
  assert.equal(plan.results.find(r=>r.id==='home').total,2250000);
});
test('handles startup surges, load stacking and out-of-budget alternatives',()=>{
  const plan=estimate(needs({budget:60000,loads:[load({name:'Fridge',watts:150,surge:3}),load({watts:55,qty:2})]}));
  assert.equal(plan.continuous,260);
  assert.equal(plan.startup,560);
  assert.equal(plan.results.find(r=>r.id==='meco-1').supportsLoad,false);
  assert.equal(plan.results[0].inBudget,false);
});
test('rejects invalid input and plans without essentials',()=>{
  for(const value of [null,needs({budget:-50}),needs({loads:[load({essential:false})]}),needs({loads:[load({watts:Infinity})]})]) assert.equal(estimate(value),null);
});
test('handles common quantity phrases without matching fragments',()=>{
  assert.deepEqual(parseAppliances('2 fans, a laptop and three lights').map(r=>[r.key,r.qty]),[['lights',3],['fan',2],['laptop',1]]);
  assert.equal(parseAppliances('space').length,0);
});
test('owner estimates respond to ageing and actual average load',()=>{
  const young=ownerSummary({capacity:5,load:500,ageMonths:0,observed:7});
  const old=ownerSummary({capacity:5,load:1000,ageMonths:60,observed:3});
  assert.deepEqual(young,{low:6.5,high:8.5,observed:7});
  assert(old.high<young.high/2);
});

test('handles commercial caps and plainly stated budgets',()=>{
  assert.equal(budgetSteps.at(-1),1000000000);
  assert(budgetSteps.includes(500000000));
  assert.deepEqual(parsePlanHint('Budget ₦500 million, backup for 12 hours'),{budget:500000000,backup:12});
  const commercial=estimate(needs({budget:1000000000,loads:[load({watts:100000,surge:2})]}));
  assert.equal(commercial.commercial.inverterKw,200);
  assert.equal(commercial.commercial.budget,1000000000);
  assert.equal(estimate(needs({budget:1000000001})),null);
});
test('solar periods scale correctly, savings are capped and no-area arrays yield zero',()=>{
  const data={panel:'mono450',area:30,sunHours:4.2,tariff:225,bill:45000,selfUse:70};
  const month=solarEstimate({...data,period:'month'});
  const day=solarEstimate({...data,period:'day'});
  const year=solarEstimate({...data,period:'year'});
  assert.equal(day.quantity,15);
  assert.equal(month.generation,day.generation*30);
  assert.equal(year.savings,45000*365/30);
  assert.equal(solarEstimate({...data,area:0,period:'day'}).generation,0);
  assert.equal(solarEstimate({...data,area:-5,period:'day'}),null);
});
