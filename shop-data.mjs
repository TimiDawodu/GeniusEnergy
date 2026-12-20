import { catalog, categoryNames } from './data.mjs';

const slug = word=>word.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const productSku = (category,name,spec)=>[category,slug(name),slug(spec)].join(':');
export const listings = Object.fromEntries(Object.entries(catalog).flatMap(([category,items])=>
  items.map(([name,spec,price,from=false])=>{
    const sku=productSku(category,name,spec);
    return [sku,{sku,name,spec,price,from,category:categoryNames[category],categoryId:category}];
  })
));
export const products = Object.fromEntries(Object.entries(listings).filter(([,item])=>
  Number.isInteger(item.price)&&item.price>0&&!item.from
));
export const stockStates = {
  confirm:'Check availability',
  available:'Available when last checked',
  backorder:'Available to order from supplier',
  unavailable:'Currently unavailable'
};
export const orderStates = {
  submitted:'Order placed',
  ready:'Stock confirmed',
  paid:'Payment confirmed',
  dispatched:'Dispatched',
  completed:'Completed',
  cancelled:'Cancelled'
};
