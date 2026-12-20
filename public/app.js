import { appliances, estimate, parseAppliances, parsePlanHint } from './planner.js?v=4';
import { requestStages, evidenceKinds, evidenceStates } from './after-sales.js?v=4';
import { budgetSteps, nearestBudgetIndex, solarEstimate, sunlight } from './solar.js?v=4';

const $ = (selector,node=document)=>node.querySelector(selector);
const $$ = (selector,node=document)=>[...node.querySelectorAll(selector)];
const money = n=>'₦'+Number(n).toLocaleString('en-NG');
const num = (n,places=1)=>Number(n).toLocaleString('en-NG',{maximumFractionDigits:places});
const esc = (value='')=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formValues = form=>Object.fromEntries(new FormData(form).entries());
const storage = {
  get(key,session=false){try{return (session?sessionStorage:localStorage).getItem(key)}catch{return null}},
  set(key,value,session=false){try{(session?sessionStorage:localStorage).setItem(key,value)}catch{}}
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
async function api(path,{method='GET',data,token}={}){
  const headers={};
  if(data) headers['Content-Type']='application/json';
  if(token) headers.Authorization='Bearer '+token;
  const response=await fetch(path,{method,headers,body:data?JSON.stringify(data):undefined});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error||'The service is temporarily unavailable.');
  return result;
}
function bindForm(form,perform) {
  const state=$('.form-status',form);
  const button=$('button[type=submit]',form);
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(button.disabled) return;
    button.disabled=true;
    state.textContent='Saving…';
    try { await perform(formValues(form),state); }
    catch(e){state.textContent=e.message||'Try again in a moment.';}
    finally {button.disabled=false;}
  });
}

const menu=$('.menu-toggle');
const nav=$('#navigation');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('is-open',open);
}
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')==='false'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus();}
});
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.header')&&menu.getAttribute('aria-expanded')==='true') setMenu(false);});
matchMedia('(min-width:871px)').addEventListener('change',e=>{if(e.matches) setMenu(false);});

const hero=$('.hero-picture');
if(hero){
  let frame;
  function update(){
    if(frame) return;
    frame=requestAnimationFrame(()=>{
      frame=undefined;
      hero.style.setProperty('--parallax',reduce.matches?'0px':Math.min(scrollY*.09,28)+'px');
    });
  }
  window.addEventListener('scroll',update,{passive:true});
  reduce.addEventListener('change',update);
  update();
}
for(const carousel of $$('[data-carousel]')){
  const track=$('[data-carousel-track]',carousel);
  const previous=$('[data-prev]',carousel);
  const next=$('[data-next]',carousel);
  const move=direction=>{
    const card=track.firstElementChild;
    track.scrollBy({left:direction*(card.offsetWidth+parseFloat(getComputedStyle(track).columnGap)),behavior:reduce.matches?'instant':'smooth'});
  };
  function update(){
    previous.setAttribute('aria-disabled',String(track.scrollLeft<=1));
    next.setAttribute('aria-disabled',String(track.scrollLeft+track.clientWidth>=track.scrollWidth-1));
  }
  previous.addEventListener('click',()=>move(-1));
  next.addEventListener('click',()=>move(1));
  track.addEventListener('scroll',update,{passive:true});
  new ResizeObserver(update).observe(track);
  update();
}
for(const picker of $$('[data-budget-picker]')){
  const range=$('[data-budget-range]',picker);
  const lastIndex=Number(range.max);
  const exact=$('[name=budget]',picker);
  function setAmount(amount,index=nearestBudgetIndex(amount)){
    range.value=index;
    range.setAttribute('aria-valuetext',money(amount));
    range.style.setProperty('--fill',100*index/lastIndex+'%');
    $('output',picker).textContent=money(amount);
    $$('[data-budget-value]',picker).forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.budgetValue)===amount)));
    if(exact&&exact.valueAsNumber!==amount) exact.value=amount;
    if(!exact){
      $('#preview-example').textContent=amount<299000?'Explore portable power for small essentials.':amount<2250000?'Compare portable systems and smaller backup options.':amount<20000000?'Compare home and business packages.':'Scope a site-specific commercial installation.';
      $('.planner-preview .button').href='/planner?budget='+amount;
    }
  }
  range.addEventListener('input',()=>setAmount(budgetSteps[range.valueAsNumber],range.valueAsNumber));
  exact?.addEventListener('input',()=>{if(exact.validity.valid)setAmount(exact.valueAsNumber);});
  $$('[data-budget-value]',picker).forEach(button=>button.addEventListener('click',()=>setAmount(Number(button.dataset.budgetValue))));
  setAmount(Number(picker.dataset.amount));
}

const solar=$('#solar-form');
if(solar){
  let period='month';
  let firstUpdate=true;
  const animated=new WeakMap();
  function showNumber(selector,target,format){
    const el=$(selector);
    const previous=animated.get(el);
    if(previous) cancelAnimationFrame(previous.frame);
    if(!previous||reduce.matches||firstUpdate){
      el.textContent=format(target);
      animated.set(el,{value:target});
      return;
    }
    const start=performance.now();
    const from=previous.value;
    const update=now=>{
      const t=Math.min(1,(now-start)/220);
      const value=from+(target-from)*(1-(1-t)**3);
      el.textContent=format(value);
      animated.set(el,{value,frame:t<1?requestAnimationFrame(update):undefined});
    };
    requestAnimationFrame(update);
  }
  function recalculate(){
    const data=formValues(solar);
    $('#solar-share-value').textContent=data.share+'%';
    $('#solar-share').style.setProperty('--fill',data.share+'%');
    const inputs={panel:data.panel,area:Number(data.area),sunHours:Number(data.sun),tariff:Number(data.tariff),bill:Number(data.bill),selfUse:Number(data.share),period};
    const result=solarEstimate(inputs);
    const lowerShare=Math.max(0, inputs.selfUse-20);
    $('.solar-scenario').hidden=lowerShare===inputs.selfUse;
    $('#solar-lower-share').textContent=lowerShare+'%';
    if(!result||!solar.checkValidity()){
      $('.solar-scenario').hidden=true;
      for(const selector of ['#solar-lower-savings','#solar-savings','#solar-generation','#solar-panels','#solar-kw','#solar-daily']){
        const el=$(selector);
        const previous=animated.get(el);
        if(previous) cancelAnimationFrame(previous.frame);
        animated.delete(el);
        el.textContent='–';
      }
      $('#solar-status').textContent='Check the input ranges to update your estimate.';
      return;
    }
    const lower=solarEstimate({...inputs,selfUse:lowerShare});
    showNumber('#solar-lower-savings',lower.savings,value=>money(Math.round(value)));
    showNumber('#solar-savings',result.savings,value=>money(Math.round(value)));
    showNumber('#solar-generation',result.generation,value=>num(value)+' kWh');
    showNumber('#solar-panels',result.quantity,value=>num(Math.round(value),0));
    showNumber('#solar-kw',result.systemKw,value=>num(value,2)+' kWp');
    showNumber('#solar-daily',result.daily,value=>num(value)+' kWh');
    const status=result.quantity===0?'Increase the usable area to fit a panel.':'Based on a '+({day:'typical day',month:'30-day month',year:'365-day year'}[period])+'.';
    if($('#solar-status').textContent!==status) $('#solar-status').textContent=status;
    firstUpdate=false;
  }
  $('[name=region]',solar).addEventListener('change',event=>{
    const selected=event.target.value;
    if(selected!=='custom') $('[name=sun]',solar).value=sunlight[selected].hours;
    recalculate();
  });
  solar.addEventListener('input',event=>{
    if(event.target.name==='region') return;
    if(event.target.name==='sun') $('[name=region]',solar).value='custom';
    recalculate();
  });
  solar.addEventListener('submit',event=>event.preventDefault());
  const controls=$$('[data-period]');
  function selectPeriod(button){
    period=button.dataset.period;
    controls.forEach(c=>c.setAttribute('aria-pressed',String(c===button)));
    recalculate();
  }
  controls.forEach((button,index)=>{
    button.addEventListener('click',()=>selectPeriod(button));
    button.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const target=controls[(index+controls.length+(event.key==='ArrowLeft'?-1:1))%controls.length];
      selectPeriod(target);target.focus();
    });
  });
  recalculate();
}

const planner=$('#planner-form');
if(planner){
  const loads=$('#loads');
  const status=$('#planner-status');
  const results=$('#planner-results');
  function addLoad(item) {
    if(loads.children.length>=20){status.textContent='You can add up to 20 appliance rows.';return;}
    const row=document.createElement('div');
    row.className='load-row';
    row.innerHTML=`
      <label class="field">Appliance<input class="load-name" value="${esc(item.name)}" required maxlength="70"></label>
      <label class="field">Watts<input class="load-watts" type="number" min="1" max="1000000" value="${item.watts}" required></label>
      <label class="field">Qty<input class="load-qty" type="number" min="1" max="100" value="${item.qty??1}" required></label>
      <label class="field">Hours/day<input class="load-hours" type="number" min="1" max="24" value="${item.hours}" required></label>
      <div class="checks"><label class="surge-label">Startup × <input class="load-surge" type="number" min="1" max="6" step=".1" value="${item.surge??1}" required></label><label><input class="load-essential" type="checkbox" ${item.essential===false?'':'checked'}> Essential</label><label><input class="load-concurrent" type="checkbox" ${item.concurrent===false?'':'checked'}> Runs together</label><button type="button" aria-label="Remove ${esc(item.name||'appliance')}">Remove</button></div>`;
    $('.checks button',row).addEventListener('click',()=>{const target=row.nextElementSibling||row.previousElementSibling;row.remove();(target?$('.load-name',target):$('#add-load')).focus();});
    loads.append(row);
    return row;
  }
  function collectNeeds(){
    const values=formValues(planner);
    return {location:values.location,budget:Number(values.budget),backup:Number(values.backup),loads:$$('.load-row',loads).map(row=>({
      name:$('.load-name',row).value,watts:$('.load-watts',row).valueAsNumber,qty:$('.load-qty',row).valueAsNumber,hours:$('.load-hours',row).valueAsNumber,
      essential:$('.load-essential',row).checked,concurrent:$('.load-concurrent',row).checked,surge:$('.load-surge',row).valueAsNumber
    }))};
  }
  const presets = appliances.filter(a=>['lights','fan','router'].includes(a.key));
  presets.forEach(a=>addLoad({...a,qty:a.key==='lights'?4:1}));
  $('#add-load').addEventListener('click',()=>{
    const item=appliances.find(a=>a.key===$('#appliance-select').value)||{name:'',watts:100,hours:4,surge:3};
    const row=addLoad(item);
    if(row) $('.load-name',row).focus();
  });
  $('#parse-needs').addEventListener('click',()=>{
    const found=parseAppliances($('[name=phrase]',planner).value);
    if(found.length) {loads.replaceChildren();found.forEach(addLoad);}
    const hint=parsePlanHint($('[name=phrase]',planner).value);
    if(hint.budget){
      const field=$('[name=budget]',planner);field.value=hint.budget;field.dispatchEvent(new Event('input',{bubbles:true}));
    }
    if(hint.backup) $('[name=backup]',planner).value=hint.backup;
    const notes=[found.length?`Found ${found.length} appliance types.`:'No preset appliances matched.',hint.budget?`Budget ${money(hint.budget)}.`:'',hint.backup?`Backup ${hint.backup} hours.`:'','Review the inputs before comparing.'];
    $('#parse-status').textContent=notes.filter(Boolean).join(' ');
  });
  planner.addEventListener('submit',event=>{
    event.preventDefault();
    const needs=collectNeeds();
    const sizing=estimate(needs);
    if(!sizing){status.textContent='Enter a location and include at least one essential appliance.';return;}
    status.textContent='';
    const recommended=sizing.results.slice(0,3);
    const best=recommended[0];
    const match=recommended.some(row=>row.supportsLoad&&row.supportsBackup&&row.inBudget);
    const commercial=needs.budget>=20000000||!sizing.results.some(row=>row.supportsLoad&&row.supportsBackup);
    const assess=sizing.commercial;
    const packageList=recommended.map((row,index)=>{
      const difference=row.total-needs.budget;
      const load=row.supportsLoad?'Fits your load':'Startup or running load exceeds rating';
      const backup=row.supportsBackup?'Meets backup target':'Falls short of backup target';
      return `<article class="result-card"><div class="result-card-top"><div><p>${row.type}</p><h3>${row.name}</h3></div>${index===0&&match?'<span class="match-label">Recommended</span>':''}</div>
        <strong>${money(row.total)}</strong><p>${difference>0?money(difference)+' above budget':money(Math.abs(difference))+' budget remaining'} · ${num(row.runtime)} h at ${num(sizing.essentialWatts,0)} W</p>
        <div class="cost-meter" role="img" aria-label="${num(row.total/needs.budget*100,0)} percent of budget"><span style="width:${Math.min(100,row.total/needs.budget*100)}%"></span></div>
        <p>${load} · ${backup}</p>
        <details class="assumptions"><summary>Itemised estimate and terms</summary><dl class="cost-lines">${row.items.map(([label,price])=>`<div><dt>${label}</dt><dd>${money(price)}</dd></div>`).join('')}
        <div><dt>Installation</dt><dd>${row.setup===null?'Plug-in setup':money(row.setup)+' allowance'}</dd></div><div><dt>Estimated total</dt><dd>${money(row.total)}</dd></div>
        <div><dt>Output used for sizing</dt><dd>${num(row.watts,0)} W</dd></div><div><dt>Battery assumed usable</dt><dd>${num(row.usable,2)} kWh</dd></div><div><dt>Installation timing</dt><dd>${row.setup===null?'Plug-in after delivery':'Confirmed after site assessment'}</dd></div><div><dt>Lifespan and warranty</dt><dd>Confirm exact models and supplier terms</dd></div><div><dt>Price and stock</dt><dd>Catalogue dated 15 Nov 2026 · confirm in quote</dd></div></dl></details>
        <div class="actions"><a class="button lime quote-setup" href="/contact?type=quote&setup=${row.id}" data-id="${row.id}">Request this quote <span aria-hidden="true">↗</span></a><button class="button glass simulate-setup" type="button" data-id="${row.id}" aria-pressed="${index===0}">Simulate</button></div></article>`;
    }).join('');
    results.innerHTML=`
      <div class="energy-output-top"><h2 id="results-title" tabindex="-1">Your power estimate</h2></div>
      <p class="workspace-deck">${match?'Ranked for your running load, startup demand, backup target and budget.':'No listed package meets all your load, runtime and budget targets. Review the closest options.'}</p>
      <div class="results-metrics"><div><span>Simultaneous load</span><strong>${num(sizing.continuous,0)} W</strong></div><div><span>Startup load</span><strong>${num(sizing.startup,0)} W</strong></div><div><span>Daily use</span><strong>${num(sizing.daily,2)} kWh</strong></div></div>
      ${commercial?`<article class="result-card site-assessment"><h3>Scope a commercial system</h3><p>Budget ${money(needs.budget)}. Indicative starting scope: ${num(assess.inverterKw,0)} kW inverter capacity and ${num(assess.batteryKwh,0)} kWh nominal battery storage. Final equipment, solar array, engineering, installation and cost require a site assessment.</p><a class="button lime quote-setup" href="/contact?type=quote&setup=commercial" data-id="commercial">Request a site assessment <span aria-hidden="true">↗</span></a></article>`:''}
      <div class="simulation"><div class="simulation-heading"><h3>Outage simulation</h3><div class="periods simulation-modes" role="group" aria-label="Power scenario"><button class="sim-mode" type="button" data-mode="day" aria-pressed="false">Daylight</button><button class="sim-mode" type="button" data-mode="night" aria-pressed="true">Outage</button></div></div>
      <p id="sim-setup">${best.name} · ${num(best.usable,2)} usable kWh</p><div class="power-flow" aria-label="Power flow"><span id="sim-source">Battery</span><span class="flow-line" aria-hidden="true"></span><span>Essentials · ${num(sizing.essentialWatts,0)} W</span></div>
      <label for="sim-hours">Hours in this scenario</label> <output id="sim-output" for="sim-hours">0 h · 100% remaining</output>
      <input id="sim-hours" type="range" min="0" max="${Math.max(24,needs.backup)}" step=".5" value="0" style="--fill:0%">
      <div class="sim-battery" aria-hidden="true"><div></div></div>
      <label id="sim-solar-label" class="field" hidden>Usable solar input (W)<input id="sim-solar" type="number" min="0" max="1000000" step="1" value="0"></label>
      <p id="sim-note">Continuous essential load with no grid or solar input.</p></div>
      <div class="result-packages">${packageList}</div>
      <p class="results-footnote">Sizing assumes 80% usable depth of discharge, 90% conversion efficiency, and 15% running-load headroom. Confirm surge, inverter/battery compatibility and installation scope on site.</p>`;
    let active=best;
    let mode='night';
    const slider=$('#sim-hours',results);
    const input=$('#sim-solar',results);
    const modes=$$('.sim-mode',results);
    const updateBattery=()=>{
      const hour=slider.valueAsNumber;
      slider.style.setProperty('--fill',100*hour/Number(slider.max)+'%');
      const watts=mode==='day'&&input.validity.valid?(input.valueAsNumber||0):0;
      const net=(sizing.essentialWatts-watts)*hour/1000;
      const charge=Math.max(0,Math.min(100,Math.round((1-net/active.usable)*100)));
      $('#sim-output',results).textContent=`${num(hour)} h · ${charge}% remaining`;
      $('.sim-battery',results).style.setProperty('--charge',charge+'%');
      $('#sim-source',results).textContent=watts>0?'Solar + battery':'Battery';
    };
    slider.addEventListener('input',updateBattery);
    input.addEventListener('input',updateBattery);
    modes.forEach(button=>button.addEventListener('click',()=>{
      mode=button.dataset.mode;
      modes.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      $('#sim-solar-label',results).hidden=mode==='night';
      $('#sim-note',results).textContent=mode==='day'?'Uses the solar input you enter throughout the selected period.':'Continuous essential load with no grid or solar input.';
      updateBattery();
    }));
    $$('.simulate-setup',results).forEach(button=>button.addEventListener('click',()=>{
      active=recommended.find(row=>row.id===button.dataset.id);
      $$('.simulate-setup',results).forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      $('#sim-setup',results).textContent=`${active.name} · ${num(active.usable,2)} usable kWh`;
      updateBattery();
      slider.focus();
    }));
    $$('.quote-setup',results).forEach(anchor=>anchor.addEventListener('click',()=>storage.set('genius-plan',JSON.stringify({needs,setup:anchor.dataset.id}),true)));
    $('#results-title').focus();
  });
}

const contact=$('#contact-form');
if(contact){
  let plan;
  try{plan=JSON.parse(storage.get('genius-plan',true))}catch{}
  const setup=$('[name=setup]',contact).value;
  if(!setup||setup!==plan?.setup) plan=null;
  if(plan){
    $('[name=location]',contact).value=plan.needs.location;
    $('[name=message]',contact).value='Please quote for the selected setup and confirm installation requirements.';
    $('#carried-plan').textContent+=' · '+money(plan.needs.budget)+' budget · '+plan.needs.backup+' h target backup';
  }
  bindForm(contact,async(values,status)=>{
    const {issue,order,...request}=values;
    request.message=[issue,order?'Order reference: '+order:'',request.message].filter(Boolean).join('\n');
    const receipt=await api('/api/requests',{method:'POST',data:{...request,...(plan?{needs:plan.needs}:{})}});
    const tracking=document.createElement('a');
    tracking.href='/contact/request#'+receipt.id+'.'+receipt.token;
    tracking.textContent='Track this request';
    status.replaceChildren(document.createTextNode('Request saved. Your reference is '+receipt.id+'. '),tracking);
    contact.reset();
    if(plan) storage.set('genius-plan','',true);
    plan=null;
  });
}

const owner=$('#owner-form');
if(owner){
  const saved=storage.get('genius-report');
  const resume=$('#resume-report');
  if(saved) resume.href='/owners/report#'+saved;
  else resume.hidden=true;
  $('[name=installed]',owner).max=new Date().toISOString().slice(0,7);
  bindForm(owner,async values=>{
    const data={...values,capacity:Number(values.capacity),price:values.price?Number(values.price):null,load:Number(values.load),observed:Number(values.observed)};
    const created=await api('/api/reports',{method:'POST',data});
    const key=created.id+'.'+created.token;
    storage.set('genius-report',key);
    location.assign('/owners/report#'+key);
  });
}
const report=$('#owner-report');
if(report){
  let key=location.hash.slice(1)||storage.get('genius-report')||'';
  const matches=key.match(/^([a-f0-9]{18})\.([a-f0-9]{64})$/);
  if(!matches) report.innerHTML='<p>Open your recovery link to access a saved report.</p><a class="button green" href="/owners">Add a setup</a>';
  else {
    const [,id,token]=matches;
    const endpoint='/api/reports/'+id;
    if(location.hash) history.replaceState(null,'','/owners/report');
    api(endpoint,{token}).then(draw).catch(error=>{report.innerHTML=`<p>${esc(error.message)}</p><a class="button green" href="/owners">Add a setup</a>`;});
    function draw({report:record,assumptions,sessions,evidence=[]}){
      storage.set('genius-report',key);
      const warranty=record.warranty??{};
      const last=sessions[0]??record;
      const valueChange=sessions.length?last.observed-(sessions[1]?.observed??record.observed):0;
      const belowRange=last.charging==='none'&&last.observed<assumptions.low;
      report.innerHTML=`
        <h2>${esc(record.model)}</h2><p>${esc(record.location)} · Installed ${esc(record.installed)} · ${num(record.capacity,2)} kWh nominal</p>
        <p>${record.price===null?'':`Owner-reported price <strong>${money(record.price)}</strong>${record.scope?' · '+esc(record.scope):''}`}</p>
        <div class="notice"><p>Most recent observed runtime <strong>${num(assumptions.observed)} h</strong></p><p>Modelled runtime <strong>${num(assumptions.low)}–${num(assumptions.high)} h</strong> · based on a 65–85% usable energy range adjusted for age.</p><p>${(sessions[0]?.charging??record.charging)==='none'?'The model assumes continuous load with no charging.':'The recorded session included charging. The model assumes no charging, so the two runtimes may differ.'}</p></div>
        <div class="actions"><button type="button" class="button outline" id="copy-link">Copy private recovery link</button><a class="button outline" href="/contact?type=support">Ask for support</a></div><p id="copy-status" role="status"></p>
        <section class="owner-advice" aria-label="Maintenance and support"><h3>Maintenance and support</h3><p>${belowRange?'The latest no-charge session was below your modelled range. Check the actual load, battery reserve setting and changes in conditions, then request a second opinion if it persists.':'Use a similar load for each check-in so changes are easier to compare. Keep inverter and battery vents clear and follow the manufacturer’s inspection schedule.'}</p>${valueChange!==0?`<p>The latest session ran ${num(Math.abs(valueChange))} h ${valueChange>0?'longer':'shorter'} than the previous recorded session. Check charging and load before comparing.</p>`:''}<div class="actions"><a class="button outline" href="/contact?type=support">Request a second opinion</a><button class="button outline" id="add-reminder" type="button">Download monthly reminder</button></div></section>
        <details class="assumptions owner-file-controls"><summary>Warranty details</summary><form id="warranty-form" class="form">
          <div class="fields"><label class="field">Warranty provider<input name="provider" maxlength="140" value="${esc(warranty.provider??'')}"></label><label class="field">Expires<input type="date" name="expires" value="${esc(warranty.expires??'')}"></label></div>
          <label class="field">Coverage notes<textarea name="notes" maxlength="600" rows="2">${esc(warranty.notes??'')}</textarea></label>
          <button class="button lime" type="submit">Save warranty details</button><p class="form-status" role="status"></p>
        </form></details>
        <details class="assumptions owner-file-controls"><summary>Private evidence and documents</summary><p>Before upload, cover account numbers, addresses and payment details. A reviewed document can support a specific claim. It stays private.</p>
          <form id="evidence-form" class="form"><div class="fields"><label class="field">Document type<select name="kind">${Object.entries(evidenceKinds).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label><label class="field">JPG, PNG or PDF (up to 4 MB)<input type="file" name="document" accept="image/jpeg,image/png,application/pdf" required></label></div><button type="submit" class="button lime">Upload for private review</button><p class="form-status" role="status"></p></form>
          <ul id="owner-evidence-list" class="session-list">${evidence.map(e=>`<li><strong>${evidenceKinds[e.kind]}</strong> · ${evidenceStates[e.status]} · ${esc(e.created.slice(0,10))} <button class="button outline" type="button" data-file-id="${esc(e.id)}">Download</button></li>`).join('')}</ul>
        </details>
        <details id="checkin" class="assumptions owner-file-controls"><summary>Log a monthly check-in</summary><form id="checkin-form" class="form">
          <div class="fields"><label class="field">Average load (W)<input type="number" name="load" min="1" max="10000000" required></label><label class="field">Runtime (hours)<input type="number" name="observed" min=".1" max="168" step=".1" required></label>
          <label class="field">Charging<select name="charging"><option value="none">None</option><option value="solar">Solar</option><option value="grid">Grid</option><option value="both">Solar and grid</option></select></label>
          <label class="field">Request a free follow-up?<select id="followup" name="followup"><option value="no">No</option><option value="yes">Yes</option></select></label></div>
          <label id="followup-email" class="field" hidden>Email for follow-up<input type="email" name="email" maxlength="180"></label>
          <label class="field">Notes or faults<textarea name="note" rows="2" maxlength="600"></textarea></label>
          <button type="submit" class="button lime">Save check-in</button><p class="form-status" role="status"></p>
        </form></details>
        <h3>Runtime history</h3><ul class="session-list">${[...sessions,{...record,created:record.created}].map(s=>`<li><strong>${esc(s.created.slice(0,10))}</strong> · ${num(s.observed)} h at ${num(s.load,0)} W · ${s.charging==='none'?'No charging':esc(s.charging)+' charging'}${s.note?' · '+esc(s.note):''}</li>`).join('')}</ul>`;
      $('#add-reminder').addEventListener('click',()=>{
        const next=new Date();next.setUTCDate(next.getUTCDate()+30);
        const dt=next.toISOString().slice(0,10).replaceAll('-','');
        const stamp=new Date().toISOString().replaceAll(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
        const calendar=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Genius Energy//Check-in//EN','BEGIN:VEVENT','UID:genius-energy-'+id,'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+dt,'RRULE:FREQ=MONTHLY','SUMMARY:Genius Energy battery check-in','DESCRIPTION:Log your latest battery runtime and average load.','END:VEVENT','END:VCALENDAR'].join('\r\n');
        downloadBlob(new Blob([calendar],{type:'text/calendar'}),'genius-energy-check-in.ics');
      });
      bindForm($('#warranty-form'),async(data,status)=>{
        const updated=await api(endpoint+'/warranty',{method:'POST',token,data});
        record.warranty=updated.warranty;
        status.textContent='Warranty details saved.';
      });
      const evidenceForm=$('#evidence-form');
      bindForm(evidenceForm,async(values,status)=>{
        const document=values.document;
        if(!(document instanceof File)||!document.size||document.size>4194304) throw new Error('Choose a JPG, PNG or PDF of up to 4 MB.');
        const uploaded=await fetch(endpoint+'/evidence',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':document.type,'X-Evidence-Kind':values.kind},body:document});
        const file=await uploaded.json();
        if(!uploaded.ok) throw new Error(file.error||'The upload failed.');
        evidence.unshift({id:file.id,kind:values.kind,status:file.status,created:new Date().toISOString()});
        const list=$('#owner-evidence-list');
        const row=window.document.createElement('li');
        row.innerHTML=`<strong>${evidenceKinds[values.kind]}</strong> · ${evidenceStates[file.status]} <button class="button outline" type="button" data-file-id="${esc(file.id)}">Download</button>`;
        list.prepend(row);
        evidenceForm.reset();
        status.textContent='File saved privately for review.';
      });
      $('#owner-evidence-list').addEventListener('click',async event=>{
        const control=event.target.closest('[data-file-id]');
        if(!control) return;
        const status=$('.form-status',evidenceForm);
        try{await downloadEvidence(endpoint+'/evidence/'+control.dataset.fileId,token);status.textContent='File downloaded.';}
        catch(e){status.textContent=e.message;}
      });
      $('#copy-link').addEventListener('click',async()=>{
        const url=location.origin+'/owners/report#'+key;
        try{await navigator.clipboard.writeText(url);$('#copy-status').textContent='Private recovery link copied.';}
        catch{
          const input=document.createElement('input');input.readOnly=true;input.value=url;input.setAttribute('aria-label','Private recovery link');
          $('#copy-status').replaceChildren(input);input.select();
        }
      });
      $('#followup').addEventListener('change',event=>{
        const enabled=event.target.value==='yes';
        $('#followup-email').hidden=!enabled;
        $('#followup-email input').required=enabled;
      });
      bindForm($('#checkin-form'),async values=>{
        const result=await api(endpoint+'/sessions',{method:'POST',token,data:{...values,load:Number(values.load),observed:Number(values.observed)}});
        draw(result);
        $('#copy-status').textContent='Check-in saved.'+(values.followup==='yes'?' Follow-up request received.':'');
      });
    }
  }
}

const gallery=$('.equipment-gallery');
if(gallery){
  const track=$('.gallery-track',gallery);
  const previous=$('[data-gallery-prev]',gallery);
  const next=$('[data-gallery-next]',gallery);
  const dialog=$('#equipment-dialog',gallery);
  let opener;
  const move=direction=>track.scrollBy({left:direction*($('.gallery-card',track).offsetWidth+12),behavior:reduce.matches?'instant':'smooth'});
  function updateGallery(){
    previous.disabled=track.scrollLeft<=1;
    next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-1;
  }
  previous.addEventListener('click',()=>move(-1));
  next.addEventListener('click',()=>move(1));
  track.addEventListener('scroll',updateGallery,{passive:true});
  new ResizeObserver(updateGallery).observe(track);
  $$('[data-equipment]',gallery).forEach(button=>button.addEventListener('click',()=>{
    opener=button;
    const source=$('[data-equipment-content="'+button.dataset.equipment+'"]',gallery);
    $('[data-dialog-content]',dialog).replaceChildren(source.content.cloneNode(true));
    dialog.showModal();
    $('[data-dialog-close]',dialog).focus();
  }));
  dialog.addEventListener('close',()=>opener?.focus());
  $('[data-dialog-close]',dialog).addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog) dialog.close();});
  if(matchMedia('(hover: hover) and (pointer: fine)').matches){
    $$('.gallery-card',gallery).forEach(card=>{
      card.addEventListener('pointermove',event=>{
        if(reduce.matches) return;
        const r=card.getBoundingClientRect();
        card.style.setProperty('--tilt-x',((event.clientY-r.top)/r.height-.5)*-8+'deg');
        card.style.setProperty('--tilt-y',((event.clientX-r.left)/r.width-.5)*8+'deg');
      });
      card.addEventListener('pointerleave',()=>{
        card.style.removeProperty('--tilt-x');card.style.removeProperty('--tilt-y');
      });
    });
  }
  updateGallery();
}
if(!reduce.matches){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('in-view');observer.unobserve(entry.target);}
  }),{threshold:.25});
  $$('[data-motion-section]').forEach(section=>observer.observe(section));
}

function downloadBlob(blob,name){
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download=name;anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function downloadEvidence(path,token){
  const response=await fetch(path,{headers:token?{Authorization:'Bearer '+token}:{}});
  if(!response.ok) throw new Error('This file could not be downloaded.');
  const name=response.headers.get('content-disposition')?.match(/filename="([a-z]+\.(?:jpg|png|pdf))"/)?.[1]||'genius-energy-evidence';
  downloadBlob(await response.blob(),name);
}

const tracker=$('#request-tracker');
if(tracker){
  const key=location.hash.slice(1)||storage.get('genius-tracking')||'';
  const match=key.match(/^([a-f0-9]{18})\.([a-f0-9]{64})$/);
  if(!match) tracker.innerHTML='<p>Open the private tracking link from your request confirmation.</p><a class="button lime" href="/contact">Contact Genius Energy</a>';
  else{
    const [,id,token]=match;
    history.replaceState(null,'','/contact/request');
    api('/api/requests/'+id,{token}).then(receipt=>{
      storage.set('genius-tracking',key);
      const active=Object.keys(requestStages).indexOf(receipt.status);
      tracker.innerHTML=`<h2>${requestStages[receipt.status]}</h2><p>Reference ${esc(receipt.id)} · Updated ${esc((receipt.updated??receipt.created).slice(0,10))}</p>
       ${receipt.update_note?`<p class="notice">${esc(receipt.update_note)}</p>`:''}
       <ol class="tracking-timeline">${Object.entries(requestStages).filter(([stage])=>stage!=='closed'||receipt.status==='closed').map(([stage,label],index)=>`<li class="${index<=active?'reached':''}" ${stage===receipt.status?'aria-current="step"':''}>${label}</li>`).join('')}</ol>
       <div class="actions"><a class="button outline" href="/contact">Contact Genius Energy</a><button id="copy-request" class="button outline" type="button">Copy private tracking link</button></div><p id="track-status" role="status"></p>`;
      $('#copy-request').addEventListener('click',async()=>{
        const url=location.origin+'/contact/request#'+key;
        const target=$('#track-status');
        try{await navigator.clipboard.writeText(url);target.textContent='Private link copied.';}
        catch{const field=document.createElement('input');field.value=url;field.readOnly=true;field.setAttribute('aria-label','Private tracking link');target.replaceChildren(field);field.select();}
      });
    }).catch(e=>{tracker.textContent=e.message;});
  }
}

const staff=$('#staff-workspace');
if(staff){
  async function renderRequests(before=''){
    const list=$('#staff-requests');
    try{
      const data=await api('/api/admin/requests'+(before?'?before='+encodeURIComponent(before):''));
      list.innerHTML=data.requests.map(row=>`<article class="staff-record"><h3>${esc(row.data.name??'Owner check-in')}</h3><p>${esc(row.data.kind)} · ${esc(row.created.slice(0,10))} · ${esc(row.id)}</p>
        <p>${esc(row.data.email??'')} ${esc(row.data.location??'')}</p><p>${esc(row.data.message??row.data.session?.note??'')}</p>
        ${row.data.estimate?`<p>${esc(row.data.estimate.name)} · ${money(row.data.needs.budget)} budget</p>`:''}
        <form class="form" data-request-id="${esc(row.id)}"><label class="field">Stage<select name="status">${Object.entries(requestStages).map(([id,label])=>`<option value="${id}" ${id===row.status?'selected':''}>${label}</option>`).join('')}</select></label>
        <label class="field">Update visible to the customer<textarea name="note" maxlength="600" rows="2">${esc(row.update_note)}</textarea></label><button class="button lime" type="submit">Save update</button><p class="form-status" role="status"></p></form></article>`).join('')||'<p>No requests yet.</p>';
      if(data.next){
        const next=document.createElement('button');next.type='button';next.className='button outline';next.textContent='Older requests';next.addEventListener('click',()=>renderRequests(data.next));list.append(next);
      }
      $$('form[data-request-id]',list).forEach(form=>bindForm(form,async(values,status)=>{
        await api('/api/admin/requests/'+form.dataset.requestId,{method:'PATCH',data:values});status.textContent='Request updated.';
      }));
    }catch(error){list.textContent=error.message;}
  }
  async function renderEvidence(){
    const list=$('#staff-evidence');
    try{
      const data=await api('/api/admin/evidence');
      list.innerHTML=data.evidence.map(item=>`<article class="staff-record"><h3>${evidenceKinds[item.kind]}</h3><p>${esc(item.created.slice(0,10))}</p>
        <button class="button outline" type="button" data-report-id="${esc(item.report_id)}" data-staff-file="${esc(item.id)}">Download for review</button>
        <form class="form" data-evidence-id="${esc(item.id)}"><label class="field">Evidence status<select name="status">${Object.entries(evidenceStates).map(([id,label])=>`<option value="${id}" ${item.status===id?'selected':''}>${label}</option>`).join('')}</select></label>
        <button class="button lime" type="submit">Save review</button><p class="form-status" role="status"></p></form></article>`).join('')||'<p>No files awaiting review.</p>';
      $$('[data-staff-file]',list).forEach(button=>button.addEventListener('click',async()=>{
        try{await downloadEvidence('/api/reports/'+button.dataset.reportId+'/evidence/'+button.dataset.staffFile);}
        catch(error){$('.form-status',button.parentElement).textContent=error.message;}
      }));
      $$('form[data-evidence-id]',list).forEach(form=>bindForm(form,async(values,status)=>{
        await api('/api/admin/evidence/'+form.dataset.evidenceId,{method:'PATCH',data:values});status.textContent='Evidence review saved.';
      }));
    }catch(error){list.textContent=error.message;}
  }
  renderRequests();renderEvidence();
}
