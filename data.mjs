export const categoryNames = {
  portable:'Portable power', panels:'Solar panels', inverters:'Inverters',
  batteries:'Batteries', packages:'Solar packages', fans:'Solar fans',
  lighting:'Solar lighting', pumps:'Water pumps', biogas:'Biogas', wind:'Wind energy',
  powerbanks:'Power banks', ev:'EVs and charging', other:'Other energy solutions'
};
export const catalog = {
  portable:[
    ['itel Power Go Pro','320 Wh · 200 W',159000],['itel Power Tank','1 kWh · 500 W',329000],['itel Power Tank + solar panel','1 kWh · 500 W + 410 W panel',429000],['MECO Solar Generator','1 kWh · 500 W',299000],['MECO Solar Generator','2 kWh',619000],['itel Power Tank 2K','2 kWh · 1,000 W',675000],['itel Power Tank 2K + solar panel','2 kWh · 1,000 W + 620 W panel',899000]
  ],
  panels:[['Monocrystalline panel','450 W',89000],['Monocrystalline panel','550 W',129000],['Bifacial panel','585 W',119000],['N-type bifacial panel','620 W',139000]],
  inverters:[['itel inverter','1.5 kW · 24 V',270000],['itel inverter','2.5 kW · 24 V',335000],['itel inverter','3.5 kW',525000],['itel inverter','5 kVA',585000],['Growatt hybrid inverter','6 kW',720000],['SRNE inverter','10 kW',1590000],['SRNE inverter','12 kW',1750000]],
  batteries:[['LiFePO₄ lithium battery','2.56 kWh',620000],['LiFePO₄ lithium battery','5.12 kWh',1050000],['Lithium battery','10 kWh',1990000],['Lithium battery','16 kWh',2550000],['Tubular battery','12 V · 220 Ah',285000]],
  packages:[['Home package','4.2 kVA inverter + 5 kWh battery',2050000],['Home package with panels','4.2 kVA inverter + 5 kWh battery + solar panels',3350000],['Business package','8.5 kVA inverter + 10 kWh battery',3250000],['Business package with panels','8.5 kVA inverter + 10 kWh battery + solar panels',5250000],['Larger commercial systems','Designed to requirement',null]],
  fans:[['DC solar ceiling fan','12-inch · 15 W',29900],['Solar standing fan','16-inch',69900],['Solar standing fan','18-inch',89900],['AC/DC ceiling fan','56-inch',89000],['Solar mist fan','Model-dependent',155000]],
  lighting:[['All-in-one solar streetlight','100 W class',59000],['Felicity D2 streetlight','60 W',210000],['Felicity A3 streetlight','100 W',350000],['Felicity D2 streetlight','120 W',415000],['Felicity D2 streetlight','150 W',455000],['Solar floodlight','50 W',25000],['Solar floodlight','100 W',105000]],
  pumps:[['Solar water pump','0.5 HP',330000],['Solar water pump','1 HP',420000],['Solar water pump','1.5 HP',490000],['Solar water pump','2 HP',560000],['Grundfos solar pumping systems','Model-dependent',null]],
  biogas:[['ERWAP portable biodigester','2.5 m³',750000],['Household biodigester','Installed system',850000,true],['Farm and commercial biodigesters','5 m³ and above',null]],
  powerbanks:[['Power bank enquiry','USB-C, travel and higher-capacity options',null]],
  ev:[['Electric vehicle enquiry','Vehicle type and intended use',null],['Home and workplace charging','Charger and electrical supply assessment',null],['Fleet charging','Site capacity, duty cycle and charging schedule',null]],
  other:[['Micro-hydro systems','Flow and head assessment',null],['Biomass cookstoves','Household and institutional enquiries',null],['Solar water heating','Domestic and commercial enquiries',null],['Commercial battery storage','Sized to your load and site',null],['Solar refrigeration','Cold storage and refrigeration requirements',null]],
  wind:[['Vertical-axis wind turbine','1 kW · 48 V class',2350000,true],['Vertical-axis wind turbine','5 kW · 48 V class',7000000,true],['Wind and solar hybrid','Designed to site',null]]
};
export const catalogueBrands = {
  itel:{logo:'itel',name:'itel', label:'Portable power and inverters'},
  meco:{logo:'meco',name:'MECO', label:'Portable power stations'},
  growatt:{logo:'growatt',name:'Growatt', label:'Hybrid inverters'},
  srne:{logo:'srne',name:'SRNE', label:'Inverters'},
  felicity:{logo:'felicity',name:'Felicity', label:'Solar streetlights'},
  grundfos:{logo:'grundfos',name:'Grundfos', label:'Solar water pumping'},
  erwap:{logo:'erwap',name:'ERWAP', label:'Biodigesters'}
};
export const articles = [
  { id:'what-can-your-budget-power', title:'What can your solar budget actually power?', category:'Planning', image:'house', time:'3 min read', deck:'Start with the devices you need during an outage and work back to the system size.', sections:[
    ['Make a list of essentials','Write down what needs to stay on during a power cut. Check the wattage on each appliance label and note how many hours you typically use it. For fridges and pumps, ask for the startup rating as well.'],
    ['Work out which appliances overlap','A system that can run a fan and lights for hours might still shut down when a fridge starts. Mark the devices you expect to use at the same time so your inverter can handle the load.'],
    ['Compare the whole installation','Ask for separate prices for equipment, protective devices, mounting, cabling and labour. Ask which costs are fixed and which depend on a site visit.']
  ]},
  { id:'battery-runtime', title:'Why battery runtime changes from day to day', category:'Battery backup', image:'battery', time:'3 min read', deck:'Capacity, load, battery age and charging conditions all shape what you get from a charge.', sections:[
    ['Start with usable energy','A battery’s advertised capacity is its nominal capacity. A reserve and conversion losses reduce the amount available to your appliances. Battery temperature and age can also affect the result.'],
    ['Keep a short log','Record the average load, the start and end times, and whether the array or grid supplied any power. For a fair comparison, use sessions that ran similar loads under similar conditions.'],
    ['Check a change in conditions','An extra device, a cloudy afternoon or a change to the inverter’s reserve setting can explain a shorter session. Check those first and contact support if problems persist.']
  ]},
  { id:'before-installation', title:'What to ask before your solar installation', category:'Installation', image:'installer', time:'4 min read', deck:'Get the scope, equipment and after-sales arrangements in writing before you book.', sections:[
    ['Confirm what the quote covers','Review the exact equipment models, labour, protection, delivery and exclusions. Ask whether a site assessment could change the layout or the price.'],
    ['Check the handover','Ask the installer to show you basic operation, normal readings, and how to find warranty and support details. Keep the invoice and warranty documents somewhere accessible.'],
    ['Check the savings assumptions','Ask which tariff, shading and daytime usage the estimate assumes. Compare the likely bill reduction with the full installed cost and maintenance. Ask for a lower-use estimate if your daytime load varies.'],
    ['Plan for follow-up','Ask who handles equipment warranty claims and who covers installation workmanship. Keep the promised timeline, warranty terms and contact details in writing. If performance drops, save dated readings and the ticket reference so you can follow the case.']
  ], sources:[
    ['FTC guidance on buying home solar','https://consumer.ftc.gov/articles/solar-power-your-home'],
    ['CFPB report on solar financing disclosures','https://www.consumerfinance.gov/data-research/research-reports/issue-spotlight-solar-financing/'],
    ['Customer complaints and company responses on BBB','https://www.bbb.org/us/ca/san-francisco/profile/solar-energy-contractors/sunrun-inc-1116-312886/complaints']
  ]}
];
