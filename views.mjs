import { cartMarkup,statusMarkup } from './shop-views.mjs';
import { listings,productSku,products,stockStates } from './shop-data.mjs';
import { catalog, categoryNames, catalogueBrands, articles } from './data.mjs';
import { budgetPicker, solarCalculator, toolLinks } from './energy-views.mjs';
import { minimumBudget, maximumBudget } from './public/solar.js';
import { appliances, systems } from './public/planner.js';

export const escape = (value='') => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const naira = n => '₦'+n.toLocaleString('en-NG');
const mark = '<span class="mark" aria-hidden="true"></span>';
const brand = `<a href="/" class="brand" aria-label="Genius Energy home">${mark}<span>Genius<span class="brand-energy"> Energy</span></span></a>`;
const arrow = '<span aria-hidden="true">↗</span>';
const link = (label,href,kind='green') => `<a class="button ${kind}" href="${href}">${label}${arrow}</a>`;
const photo = (name,alt='',cls='') => `<img class="${cls}" src="/assets/${name}.webp" alt="${alt}" loading="lazy" decoding="async">`;
const nav = [['Solutions','/solutions'],['Calculator','/calculator'],['How it works','/how-it-works'],['For owners','/owners'],['Insights','/insights']];
const bottom = `<footer class="footer"><div class="footer-intro"><h2>Put reliable power<br>to work.</h2>${link('Plan my system','/planner','lime')}</div><div class="footer-grid"><div>${brand}<p>Alternative and backup energy for Nigeria.</p></div><div><strong>Explore</strong><a href="/solutions">Shop equipment</a><a href="/cart">Cart</a><a href="/calculator">Solar calculator</a><a href="/planner">Backup planner</a><a href="/how-it-works">How it works</a></div><div><strong>Resources</strong><a href="/owners">For owners</a><a href="/insights">Insights</a><a href="/faq">Frequently asked questions</a></div><div><strong>Genius Energy</strong><a href="/about">About us</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a></div></div><div class="footer-end"><span>Genius Energy · A Genius Africa business</span><span>Made for Nigeria</span></div></footer>`;
function layout({title,path,body,description='Explore solar, wind, batteries, portable power, biogas and EV solutions for homes, businesses and farms in Nigeria.',status=200}) {
  const active = href=>path===href||path.startsWith(href+'/')?' aria-current="page"':'';
  return {status,html:`<!DOCTYPE html><html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)} | Genius Energy</title><meta name="description" content="${escape(description)}"><meta name="theme-color" content="#ffffff"><link rel="icon" href="/assets/icon.svg" type="image/svg+xml"><link rel="preload" href="/assets/manrope.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/styles.css?v=5"><link rel="stylesheet" href="/energy.css?v=6"><link rel="stylesheet" href="/shop.css?v=6"><script type="module" src="/app.js?v=6"></script><script type="module" src="/shop.js?v=5"></script></head><body><a class="skip" href="#main">Skip to content</a><header class="header"><div class="header-inner">${brand}<button class="menu-toggle" aria-expanded="false" aria-controls="navigation" type="button"><span></span><span></span><span class="sr-only">Menu</span></button><nav id="navigation" aria-label="Main navigation">${nav.map(([name,href])=>`<a href="${href}"${active(href)}>${name}</a>`).join('')}<a class="mobile-planner" href="/planner"${active('/planner')}>Plan my system</a><a class="mobile-contact" href="/contact"${active('/contact')}>Contact</a></nav><div class="header-actions"><a class="cart-link" href="/cart"${active('/cart')}>Cart <span id="cart-count" hidden>0</span></a><a class="contact-link" href="/contact"${active('/contact')}>Contact</a>${link('Plan my system','/planner','lime')}</div></div></header><main id="main">${body}</main>${bottom}</body></html>`};
}
const intro = (label,title,deck,extra='') => `<div class="page-intro"><p class="section-label">${label}</p><h1>${title}</h1><p class="deck">${deck}</p>${extra}</div>`;
const serviceCards = [
  ['Solar & battery backup','Plan power for your home, business or farm.','packages','kit-studio-dark'],
  ['Portable power','From everyday power banks to plug-in backup stations.','portable','portable-studio-dark'],
  ['Wind energy','Explore small wind and wind–solar systems suited to your site.','wind','wind-field'],
  ['EVs & charging','Enquire about electric vehicles and home, workplace or fleet charging.','ev','ev-charging']
];
const cardList = () => serviceCards.map(([title,desc,category,img])=>`<a class="service-card" href="/solutions?category=${category}">${photo(img)}<div><h3>${title}</h3><p>${desc}</p><span class="round-arrow" aria-hidden="true">↗</span></div></a>`).join('');
const brandShelf=()=>`<section class="section brand-shelf" id="brands" data-carousel><div class="section-heading"><div><h2>Brands in our catalogue.</h2><p class="deck">Find equipment by manufacturer.</p></div><div class="actions"><button type="button" class="circle" data-prev aria-label="Previous brands">←</button><button type="button" class="circle" data-next aria-label="Next brands">→</button></div></div><div class="brand-shelf-grid" data-carousel-track tabindex="0" role="region" aria-label="Catalogue brands">${Object.entries(catalogueBrands).map(([id,item])=>`<a href="/solutions?brand=${id}">${item.logo?`<img src="/assets/brands/${item.logo}.png" alt="${item.name}" width="210" height="65" loading="lazy" decoding="async">`:`<strong>${item.name}</strong>`}<span>${item.label}</span></a>`).join('')}</div></section>`;
const articleCard = a=>`<article class="article-card">${photo(a.image)}<div><p class="article-meta"><span>${a.category}</span><span>${a.time}</span></p><h3><a href="/insights/${a.id}">${a.title}</a></h3><p>${a.deck}</p><a class="text-link" href="/insights/${a.id}" aria-label="Read article: ${a.title}">Read article ${arrow}</a></div></article>`;
const processSteps = [
  ['Tell us what needs power','Set your budget in naira, add your appliances and choose how long you need backup.'],
  ['Compare your options','See estimated runtime, simultaneous load and equipment prices. Check where your budget falls short.'],
  ['Confirm the installation','Request a quote with your chosen setup. We confirm stock, scope, final price and timing before booking.'],
  ['Check how it performs','After installation, log changes in runtime and request a free monthly check-in. Get a separate price for any on-site work.']
];
const timeline = () => `<ol class="timeline">${processSteps.map(([t,d])=>`<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;
const faq = [
  ['Planning', [['How do I know what I can power?','Enter your appliances, budget and target backup time in the planner. Mark which appliances must stay on and which run together. Check actual wattages and startup loads against the labels before choosing a setup.'],['Can I use the planner without buying?','Yes. You can compare estimates and request a quote when you are ready.']]],
  ['Pricing & installation', [['Is the estimate the final installed price?','The planner uses indicative catalogue prices. Installed options include a provisional allowance. Final labour, materials, protection, stock, warranty and timing are confirmed in your quote.'],['Can I order outside Lagos?','Send your location and preferred setup. Delivery and installation coverage are confirmed individually.']]],
  ['Ownership & support', [['Can I add a system I bought elsewhere?','Yes. Add the equipment, what you paid and a real outage session to get a private summary.'],['How is my report shared?','Your report is private. Use your recovery link to open it on another device. Public benchmarks require reviewed evidence and opt-in sharing, which are planned for a later release.'],['How do monthly check-ins work?','You can log changes in runtime or a fault from your private report. Submit a support request if you need help. Any on-site charges are confirmed separately.']]]
];
const faqList = groups=>groups.map(([group,questions])=>`<section class="faq-group"><h2>${group}</h2><div>${questions.map(([q,a])=>`<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`).join('')}</div></section>`).join('');
const powerStories=[
  ['Wind','Power where the wind is right.','Explore small wind and hybrid systems sized for your site.','wind-field','/solutions?category=wind'],
  ['Solar','Make daylight work for you.','Pair solar generation with battery backup for the hours you need.','house','/solutions?category=packages'],
  ['EV charging','Charge where you park.','Find charging options for homes, workplaces and fleets.','ev-charging','/solutions?category=ev']
];
const storyCopy=([label,title,copy,,url])=>`<h3>${title}</h3><p>${copy}</p>${link('Explore '+label.toLowerCase(),url,'outline')}`;
const powerChapter=()=>`<section class="section power-chapter" aria-label="Energy for the way you use it">
  <div class="power-chapter-inner" data-power-chapter><div class="power-chapter-copy"><h2>Energy for the way you use it.</h2>
    <div class="chapter-tabs" role="tablist" aria-label="Energy examples">${powerStories.map(([label],i)=>`<button id="chapter-tab-${i}" type="button" role="tab" aria-selected="${i===0}" aria-controls="chapter-panel-${i}" tabindex="${i===0?0:-1}">${label}</button>`).join('')}</div>
    ${powerStories.map((story,i)=>`<div class="chapter-panel" id="chapter-panel-${i}" role="tabpanel" aria-labelledby="chapter-tab-${i}" ${i===0?'':'hidden'}>${storyCopy(story)}</div>`).join('')}</div>
    <div class="chapter-stack" aria-hidden="true">${powerStories.map(([,,,img],i)=>`<div class="chapter-image" data-layer="${i}">${photo(img)}</div>`).join('')}</div>
  </div>
  <div class="chapter-stories">
    <h2>Energy for the way you use it.</h2>
    ${powerStories.map(story=>`<article class="chapter-story"><div>${photo(story[3])}<p class="chapter-story-label">${story[0]}</p></div><div class="chapter-story-copy">${storyCopy(story)}</div></article>`).join('')}
  </div>
</section>`;
const home = () => `<section class="hero" aria-labelledby="hero-heading">
  <picture class="hero-picture"><source media="(max-width: 640px)" srcset="/assets/hero-mobile.webp"><img src="/assets/hero.webp" alt="" fetchpriority="high" width="1536" height="1024"></picture>
  <div class="hero-copy">
  <p class="hero-label">Alternative and backup energy for Nigeria</p>
  <h1 id="hero-heading">Power on<br><em>your terms.</em></h1>
  <p>Explore solar, wind, battery backup, portable power and EV solutions for homes, businesses and farms.</p>
  <div class="actions">${link('Plan my system','/planner','lime')}${link('Explore solutions','/solutions','outline')}</div></div>
</section>
<section class="section services" id="solutions"><div class="section-heading"><div><h2>Explore energy solutions.</h2></div>${link('Browse all equipment','/solutions','outline')}</div><div class="service-grid">${cardList()}</div><div class="solution-links"><a href="/solutions?category=powerbanks">Power banks</a><a href="/solutions?category=biogas">Biogas</a><a href="/solutions?category=pumps">Water pumps</a><a href="/solutions?category=other">More energy solutions</a></div></section>
${brandShelf()}
${powerChapter()}
<section class="section home-planner"><div><p class="section-label">Energy planner</p><h2>Find out what your budget can power.</h2><p>Add the appliances you use and see how long a setup could keep them running.</p>${link('Open the planner','/planner','lime')}</div><div class="planner-preview">${budgetPicker(2500000,'home')}<p id="preview-example">Explore a home backup package within this budget.</p>${link('Use this budget','/planner?budget=2500000','mint')}<a class="commercial-budget-link" href="/contact">Planning a project over ₦100 million? Talk to us.</a></div></section>
<section class="section process"><div class="section-heading"><div><p class="section-label">How it works</p><h2>From your first plan<br>to power at home.</h2></div>${link('See the process','/how-it-works','outline')}</div>${timeline()}</section>
<section class="section journal" data-carousel><div class="section-heading"><div><p class="section-label">Insights</p><h2>Know your power.</h2></div><div class="actions"><button type="button" class="circle" data-prev aria-label="Previous article">←</button><button type="button" class="circle" data-next aria-label="Next article">→</button></div></div><div class="article-track" data-carousel-track tabindex="0" role="region" aria-label="Energy articles">${articles.map(articleCard).join('')}</div></section>
<section class="section owner-banner" data-motion-section><div><p class="section-label">For system owners</p><h2>Already using backup power?</h2><p>Track your runtime and keep a private record of what you paid, wherever you bought your setup.</p></div>${link('Add my setup','/owners','green')}</section>`;
const featured = [
  ['panels','Solar modules','Mono and bifacial modules from 450 W to 620 W.','array-studio-dark','450–620 W','Choose panel output and model the generation your usable roof space could support. Check dimensions, voltage and mounting requirements before ordering.'],
  ['batteries','Battery storage','Modular storage for daytime use and overnight backup.','storage-studio-dark','2.56–16 kWh','Battery capacity, reserve and conversion losses determine how long essential loads run. Confirm the inverter, battery voltage and communications compatibility.'],
  ['portable','Portable power','Compact plug-in power for essential devices.','portable-studio-dark','200–1,000 W','Choose by rated output, startup demand and expected runtime. Field and USB loads vary by model.'],
  ['packages','Complete systems','Home, business and custom commercial installations.','kit-studio-dark','On-site assessment','Compare inverter, battery and solar packages. For larger sites, provide a load profile and usable array area to scope the system.']
];
function equipmentShowcase() {
  return `<section class="equipment-gallery" id="equipment" aria-labelledby="equipment-heading"><div class="gallery-head"><div><p class="section-label">Equipment</p><h2 id="equipment-heading">Explore the system.</h2></div><div class="gallery-controls"><button type="button" data-gallery-prev aria-label="Previous equipment">←</button><button type="button" data-gallery-next aria-label="Next equipment">→</button></div></div>
    <div class="gallery-track" tabindex="0" role="region" aria-label="Equipment gallery">${featured.map(([id,title,desc,img,spec,detail])=>`<article class="gallery-card"><div><h3>${title}</h3><p>${desc}</p></div><div class="gallery-image">${photo(img,'Illustrative rendering of '+title.toLowerCase())}</div><div class="gallery-card-foot"><span>${spec}</span><button type="button" data-equipment="${id}" aria-haspopup="dialog" aria-controls="equipment-dialog">Details <span aria-hidden="true">+</span></button></div><template data-equipment-content="${id}"><article><h2 id="equipment-detail-title">${title}</h2>${photo(img,'Illustrative rendering of '+title.toLowerCase())}<p>${detail}</p><div class="actions">${link('Browse '+categoryNames[id].toLowerCase(),'/solutions?category='+id,'lime')}${link(id==='panels'?'Estimate savings':'Size my backup',id==='panels'?'/calculator':'/planner','outline')}</div></article></template></article>`).join('')}</div>
    <dialog class="equipment-dialog" id="equipment-dialog" aria-labelledby="equipment-detail-title"><button data-dialog-close type="button" aria-label="Close equipment details">×</button><div data-dialog-content></div></dialog>
  </section>`;
}
const productPath=sku=>'/products/'+encodeURIComponent(sku);
const stockLabel=terms=>stockStates[terms?.stock]??stockStates.confirm;
function productTerms(terms,compact=false){
  const date=terms?.updated?.slice(0,10);
  return `<dl class="product-terms${compact?' product-terms-compact':''}">
    <div><dt>Stock</dt><dd>${stockLabel(terms)}${date&&!compact?` <small>· Updated ${escape(date)}</small>`:''}</dd></div>
    <div><dt>Warranty</dt><dd>${escape(terms?.warranty || 'Coverage and duration to be confirmed for the exact model.')}</dd></div>
    <div><dt>Delivery</dt><dd>${escape(terms?.delivery || 'Fee and lead time depend on your location and are confirmed before payment.')}</dd></div>
  </dl>`;
}
function productActions(item,terms){
  const buyable=Object.hasOwn(products,item.sku)&&terms?.stock!=='unavailable';
  const description=item.name+' · '+item.spec;
  return `<div class="product-actions">${buyable?`<button type="button" class="button lime" data-add-product="${escape(item.sku)}" aria-label="Add ${escape(description)} to cart">Add to cart</button>`:''}<a class="text-link" href="/contact?type=quote&amp;product=${encodeURIComponent(description)}">${terms?.stock==='unavailable'?'Ask about availability':'Request a quote'} ${arrow}</a></div>`;
}
const productPrice=item=>item.price?(item.from?'From ':'')+naira(item.price):'Price on request';
function productPage(item,terms,onlinePayment) {
  const buyable=Object.hasOwn(products,item.sku)&&terms?.stock!=='unavailable';
  return intro(escape(item.category),escape(item.name),escape(item.spec))+`
    <section class="section panel product-detail" aria-label="Price and buying information">
      <a class="text-link" href="/solutions?category=${item.categoryId}">Back to ${escape(item.category.toLowerCase())}</a>
      <h2>${productPrice(item)}</h2>
      ${productTerms(terms)}
      <p>${buyable?(onlinePayment?'Pay via Bachs from your order after we confirm stock and the delivered total.':'Place an order to confirm stock and your delivered total. The team will follow up with payment details.'):'Request a quote for the exact model, warranty, availability and delivery.'}</p>
      ${productActions(item,terms)}
      <p id="shop-feedback" class="shop-feedback" role="status" aria-live="polite"></p>
    </section>`;
}
function solutionPage(query,terms) {
  const chosen = Object.hasOwn(catalog,query.get('category'))?query.get('category'):'all';
  const brandId=Object.hasOwn(catalogueBrands,query.get('brand'))?query.get('brand'):null;
  const selected=brandId?catalogueBrands[brandId]:null;
  const full=chosen==='all'&&!selected;
  const entries=Object.entries(catalog).filter(([id])=>selected||chosen==='all'||id===chosen).map(([id,items])=>[id,selected?items.filter(([name])=>name.toLowerCase().startsWith(brandId+' ')):items]).filter(([,items])=>items.length);
  const title=selected?selected.name:categoryNames[chosen];
  return (full?'<div class="page-intro equipment-intro"><h1>Energy equipment.</h1><p class="deck">Explore solar, wind, portable power, biogas and EV solutions.</p></div>':intro('Solutions',title+'.',chosen==='ev'&&!selected?'Tell us what you need to drive or charge. We’ll confirm suitable options, availability and pricing.':'Compare configurations, prices, and buying information for each model.'))+
    (full?`<div class="section catalogue-showcase">${equipmentShowcase()}</div>${brandShelf()}`:'')+
    `<div class="section catalog"><nav class="filters" aria-label="Product categories">${[['all','All products'],...Object.entries(categoryNames)].map(([id,name])=>`<a href="${id==='all'?'/solutions':'/solutions?category='+id}"${chosen===id&&!selected?' aria-current="true"':''}>${name}</a>`).join('')}</nav>${entries.map(([id,items])=>`<section class="catalog-group"><h2>${categoryNames[id]}</h2><div class="catalog-grid">${items.map(([name,spec])=>{
    const item=listings[productSku(id,name,spec)];
    return `<article><h3><a href="${productPath(item.sku)}">${escape(name)}</a></h3><p>${escape(spec)}</p><strong>${productPrice(item)}</strong>${productTerms(terms[item.sku],true)}${productActions(item,terms[item.sku])}</article>`;
  }).join('')}</div></section>`).join('')}<div id="shop-feedback" class="shop-feedback" role="status" aria-live="polite"></div><p class="muted">Catalogue reference from 15 November 2026. Delivery, wiring, labour and accessories are included when listed in the final quote.</p><div class="actions catalogue-cta">${link('Size a complete system','/planner','lime')}${link('Estimate solar savings','/calculator','outline')}</div></div>`;
}
const field = (label,name,type='text',props='') => `<label class="field">${label}<input type="${type}" name="${name}" ${props}></label>`;
function planner(query) {
  const requested = Number(query.get('budget'));
  const budget = Number.isInteger(requested)&&requested>=minimumBudget&&requested<=maximumBudget?requested:2500000;
  return `<div class="energy-shell backup-shell">${toolLinks('backup')}
    <div class="energy-workspace"><form id="planner-form" class="form energy-inputs">
    <h1>Build your <span>power plan.</span></h1><p class="workspace-deck">Compare equipment, running loads and battery runtime for your home or business.</p>
    ${budgetPicker(budget,'planner')}
    <div class="fields">${field('Your location','location','text','placeholder="e.g. Ikeja, Lagos" required minlength="2" maxlength="100" autocomplete="address-level2"')}${field('Target backup (hours)','backup','number','required min="1" max="72" value="4"')}</div>
    <div class="needs-note"><label class="field">Describe your needs<textarea name="phrase" rows="2" maxlength="400" placeholder="e.g. 4 lights, two fans and a laptop for 6 hours"></textarea></label><button id="parse-needs" class="button outline" type="button">Find appliances</button><p id="parse-status" aria-live="polite"></p></div>
    <fieldset class="loads-fieldset"><legend>Appliances</legend><p>Review wattage, startup and usage hours. Mark essential appliances and devices you expect to run together.</p><div id="loads"></div><div class="actions"><label>Appliance preset <select id="appliance-select">${appliances.map(a=>`<option value="${a.key}">${a.name}</option>`).join('')}<option value="custom">Custom appliance or group</option></select></label><button class="button outline" id="add-load" type="button">Add appliance</button></div></fieldset>
    <button class="energy-cta" type="submit"><span>Compare setups</span><span class="cta-switch" aria-hidden="true"><i></i></span></button><p id="planner-status" role="status"></p>
    </form><section class="planner-results energy-output" id="planner-results" aria-labelledby="results-title"><h2 id="results-title" tabindex="-1">Your power estimate</h2><p class="workspace-deck">Add your location and compare setups to see your power requirements.</p><div class="solar-stats">${['Simultaneous load','Essential backup load','Estimated daily use'].map(label=>`<article class="solar-stat"><h3>${label}</h3><strong aria-label="Awaiting inputs">–</strong></article>`).join('')}</div></section></div></div>`;
}
function contact(query) {
  const kind = ['quote','checkin','support'].includes(query.get('type'))?query.get('type'):'general';
  const product = escape((query.get('product')??'').slice(0,150));
  const titles = {quote:'Request a quote.',checkin:'Request a check-in.',support:'Get help with your system.',general:'Let’s talk power.'};
  const support = kind==='support';
  const order = (query.get('order')??'').match(/^[0-9a-f]{18}$/)?.[0];
  const plan = query.get('setup')==='commercial'?{id:'commercial',name:'Commercial site assessment'}:systems.find(system=>system.id===query.get('setup'));
  return intro('Contact',titles[kind],'Tell us where you are and what you need. Our team can use your details to confirm next steps.')+`
  <div class="section contact-layout"><form id="contact-form" class="form panel"><h2>Your details</h2>
    <input type="hidden" name="kind" value="${kind}"><input type="hidden" name="setup" value="${plan?.id??''}">
    <div class="fields">${field('Full name','name','text','required maxlength="100" autocomplete="name"')}${field('Email address','email','email','required maxlength="180" autocomplete="email"')}${field('Phone number','phone','tel','maxlength="35" autocomplete="tel"')}${field('City and state','location','text','required maxlength="100" autocomplete="address-level2"')}</div>
    <p id="carried-plan" class="notice" ${!plan?'hidden':''}>${plan?'Selected setup: '+plan.name:''}</p>
    ${support&&order?`<input type="hidden" name="order" value="${order}"><p class="notice">Order reference <strong>${order}</strong></p>`:''}
    ${support?`<label class="field">What needs attention?<select name="issue"><option value="">Choose a topic (optional)</option><option>Unexpected costs or billing</option><option>Delivery or installation delay</option><option>Lower generation or shorter backup</option><option>Equipment fault or warranty</option><option>Something else</option></select></label><p class="fine" id="support-details">Include your equipment model or order reference, when the issue began, and any error code or performance reading. Keep private recovery links and payment details out of the message.</p>`:''}
    <label class="field">${support?'Describe the issue':'What can we help with?'}<textarea name="message" rows="4" maxlength="${support?1900:2000}" ${support?'aria-describedby="support-details"':''} required>${product}</textarea></label>
    <p class="fine">We use these details to respond to your request. <a href="/privacy">Privacy information</a></p><button type="submit" class="button lime">Send request ${arrow}</button><p class="form-status" role="status"></p>
  </form><aside class="contact-aside forest">${support?`<h2>Follow your support request</h2><p>Save the private tracking link you receive after sending. Reopen it to see the latest status and any update the team has added.</p>${link('Open owner tools','/owners','glass')}`:`<h2>From request to installation</h2><ol class="quote-steps"><li>Review your load, budget and location</li><li>Confirm availability and schedule a site assessment if needed</li><li>Agree scope, final price and appointment</li><li>Install and arrange the first check-in</li></ol><p>Remote monthly check-ins are free. We confirm the cost of any on-site work separately before booking.</p>${link('Read the FAQ','/faq','glass')}`}</aside></div>`;
}
const owners = () => intro('For owners','Make sense of your setup.','Add your equipment and a real outage session. Get a private comparison with a modelled range and track changes over time.')+`
 <div class="section owner-layout"><form id="owner-form" class="form panel"><h2>Add your setup</h2>
 <div class="fields">${field('Inverter or power station model','model','text','required maxlength="150"')}${field('Installation month','installed','month','required')}${field('Area or city','location','text','required maxlength="100"')}${field('Nominal battery capacity (kWh)','capacity','number','required min=".1" max="50000" step=".01"')}${field('Amount paid (₦)','price','number','min="0" max="1000000000" step="1"')}${field('Average outage load (W)','load','number','required min="1" max="10000000" step="1"')}${field('Observed runtime (hours)','observed','number','required min=".1" max="168" step=".1"')}<label class="field">Charging during your session<select name="charging"><option value="none">None</option><option value="solar">Solar</option><option value="grid">Grid</option><option value="both">Solar and grid</option></select></label></div>
 <label class="field">What did the price include?<textarea name="scope" rows="2" maxlength="600" placeholder="e.g. equipment, installation and delivery"></textarea></label>
 <p class="fine">This creates a private report. You can add warranty details afterwards. <a href="/privacy">Privacy information</a></p><button type="submit" class="button lime">Create private report ${arrow}</button><p class="form-status" role="status"></p>
 </form><aside class="contact-aside mint"><h2>Your report follows your setup.</h2><p>See how your observed run compares with your battery’s estimated range and log a new session each month. Save your recovery link for access on another device.</p><a href="/owners/report" id="resume-report" class="button outline">Open last report ${arrow}</a></aside></div>`;
const report = () => intro('For owners','Your private report.','Review your system and track what changes.')+`<section id="owner-report" class="section panel report" aria-live="polite"><p>Opening report…</p></section>`;
const process = () => intro('How it works','From sizing to switch-on.','Tell us what needs to stay on and what you can spend. We’ll help you compare the options and confirm the work before installation.')+`<section class="section process-page mint">${timeline()}</section><section class="section owner-banner"><div><h2>Put your appliances into a plan.</h2><p>Get an estimate in naira and see which setups can handle your load.</p></div>${link('Start the planner','/planner','green')}</section>`;
const about = () => intro('About Genius Energy','Better decisions about power.','Genius Energy helps homes, businesses and farms in Nigeria find renewable, backup and mobility solutions, from power banks and batteries to solar, wind, biogas and EV charging.')+`<section class="section about-layout">${photo('installer','Solar installer inspecting equipment')}<div class="forest"><h2>Know what you’re buying.</h2><p>The planner connects appliance loads, backup needs and current catalogue assumptions. Owners can keep a private record of real runtime and what they paid.</p><h2>Stay in control after installation.</h2><p>Track performance over time, request monthly check-ins and get help when something changes.</p>${link('Talk to us','/contact','lime')}</div></section>`;
const privacy = () => intro('Genius Energy','Privacy information','How information entered on this website is used.')+`<div class="section prose"><h2>Quote and support requests</h2><p>We store your contact details and requests so the team can reply and fulfil orders. If online payment is available for your order, the payment provider handles payment details. Please leave out payment details and other sensitive information.</p><h2>Private owner reports</h2><p>Reports are accessible through a private recovery link. Treat this link as a password. Warranty records and uploaded evidence are private. Authorised staff can review evidence you submit. You can download a reminder to add to your own calendar. Contact us to request deletion or correction.</p><h2>On this device</h2><p>Your browser stores the last report’s recovery link for convenience. Clear site data on a shared device after use.</p>${link('Contact Genius Energy','/contact','green')}</div>`;
const requestTracker=()=>intro('Your request','Track your request.','See the last update on your quote or support request.')+`<section class="section report panel" id="request-tracker" aria-live="polite"><p>Opening your request…</p></section>`;
const staffPage=()=>intro('Genius Energy','Staff workspace.','Review incoming requests, update customers and review private evidence.')+`<section class="section staff-workspace" id="staff-workspace"><div class="panel"><h2>Requests</h2><div id="staff-requests"><p>Loading requests…</p></div></div><div class="panel"><h2>Evidence review</h2><div id="staff-evidence"><p>Loading evidence…</p></div></div><div class="panel staff-shop"><h2>Catalogue information</h2><div id="staff-catalogue"><p>Loading catalogue…</p></div></div><div class="panel staff-shop"><h2>Shop orders</h2><div id="staff-shop-orders"><p>Loading orders…</p></div></div></section>`;
export function render(path,query,{terms={},onlinePayment=false}={}) {
  if(path.startsWith('/products/')){
    const sku=path.slice('/products/'.length);
    if(Object.hasOwn(listings,sku)){
      const item=listings[sku];
      return layout({path,title:item.name,body:productPage(item,terms[sku],onlinePayment)});
    }
  }
  let title,body;
  switch(path) {
    case '/': title='Alternative and backup energy in Nigeria';body=home();break;
    case '/solutions': title='Solutions';body=solutionPage(query,terms);break;
    case '/cart': title='Shopping cart';body=intro('Shop','Your cart.','Review equipment and delivery details before placing your order.')+cartMarkup;break;
    case '/order': title='Track your order';body=intro('Shop','Your order.','Check equipment availability, delivery and payment status.')+statusMarkup;break;
    case '/calculator': title='Solar savings calculator';body=solarCalculator();break;
    case '/planner': title='Energy planner';body=planner(query);break;
    case '/how-it-works': title='How it works';body=process();break;
    case '/owners': title='For owners';body=owners();break;
    case '/owners/report': title='Private report';body=report();break;
    case '/staff': title='Staff workspace';body=staffPage();break;
    case '/contact/request': title='Track your request';body=requestTracker();break;
    case '/contact': title='Contact';body=contact(query);break;
    case '/about': title='About';body=about();break;
    case '/faq': title='Frequently asked questions';body=intro('Help','Frequently asked questions.','Answers about our planner, installation and owner reports.')+`<div class="section faq-list">${faqList(faq)}</div>`;break;
    case '/privacy': title='Privacy';body=privacy();break;
    case '/insights': title='Insights';body=intro('Insights','Make sense of solar.','Practical guides on choosing, installing and living with solar and battery backup.')+`<div class="section insight-grid">${articles.map(articleCard).join('')}</div>`;break;
    default: {
      const article=articles.find(item=>path==='/insights/'+item.id);
      if (article) {
        title=article.title;
        body=intro(article.category+' · '+article.time,article.title,article.deck)+`<article class="section prose">${photo(article.image)}${article.sections.map(([t,p])=>`<h2>${t}</h2><p>${p}</p>`).join('')}${article.sources?`<h2>Sources</h2><ul>${article.sources.map(([label,url])=>`<li><a href="${url}">${label}</a></li>`).join('')}</ul>`:''}${link('Back to insights','/insights','outline')}</article>`;
        break;
      }
      return layout({path,title:'Page unavailable',body:intro('404','This page is unavailable.','Continue to the homepage or explore the planner.',link('Go to homepage','/')),status:404});
    }
  }
  return layout({title,path,body});
}
