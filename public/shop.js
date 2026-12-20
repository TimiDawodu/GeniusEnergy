const $=(selector,root=document)=>root.querySelector(selector);
const esc=(x='')=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=value=>'₦'+Number(value).toLocaleString('en-NG');
const stages={submitted:'Order placed',ready:'Stock confirmed',paid:'Payment confirmed',dispatched:'Dispatched',completed:'Completed',cancelled:'Cancelled'};
const store={
  get(key){try{return localStorage.getItem(key)}catch{return null}},
  put(key,value){try{localStorage.setItem(key,value)}catch{}}
};
function parse(key,fallback){
  try{return JSON.parse(store.get(key))??fallback}catch{return fallback}
}
function getBasket(){
  const rows=parse('ge-cart',[]);
  return Array.isArray(rows)?rows.filter(row=>row&&typeof row.sku==='string'&&Number.isInteger(row.quantity)&&row.quantity>0&&row.quantity<=25).slice(0,40):[];
}
let basket=getBasket();
function paintCount(){
  const count=$('#cart-count');
  if(!count) return;
  const qty=basket.reduce((n,row)=>n+row.quantity,0);
  count.textContent=qty;
  count.hidden=qty===0;
}
function saveBasket(){
  store.put('ge-cart',JSON.stringify(basket));
  paintCount();
}
paintCount();
addEventListener('storage',event=>{
  if(event.key!=='ge-cart') return;
  basket=getBasket();
  paintCount();
  paintCart?.();
});

async function api(path,{method='GET',data,token}={}){
  const headers={};
  if(data) headers['Content-Type']='application/json';
  if(token) headers.Authorization='Bearer '+token;
  const response=await fetch(path,{method,headers,body:data?JSON.stringify(data):undefined});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error??'Please try again.');
  return result;
}
let announcement;
for(const button of document.querySelectorAll('[data-add-product]')){
  button.addEventListener('click',()=>{
    const feedback=$('#shop-feedback');
    const sku=button.dataset.addProduct;
    const row=basket.find(line=>line.sku===sku);
    clearTimeout(announcement);
    if(row?.quantity>=25||(!row&&basket.length>=40)){
      feedback.textContent='This cart has reached its quantity limit.';
    }else{
      if(row) row.quantity++;
      else basket.push({sku,quantity:1});
      saveBasket();
      const link=document.createElement('a');
      link.href='/cart';link.textContent='View cart';
      feedback.replaceChildren(document.createTextNode('Added to cart. '),link);
      button.textContent='Added';
      setTimeout(()=>{button.textContent='Add to cart'},1000);
    }
    announcement=setTimeout(()=>feedback.replaceChildren(),4500);
  });
}

const cart=$('#cart-items');
const form=$('#shop-order-form');
let catalogue,terms;
let paintCart;
if(cart&&form){
  const status=$('.form-status',form);
  function showSubtotal(){
    const subtotal=basket.reduce((sum,item)=>sum+(catalogue[item.sku]?.price??0)*item.quantity,0);
    $('#cart-subtotal').textContent=money(subtotal);
  }
  paintCart=()=>{
    if(!catalogue) return;
    const previous=basket.length;
    basket=basket.filter(row=>Object.hasOwn(catalogue,row.sku));
    if(previous!==basket.length) saveBasket();
    form.hidden=basket.length===0;
    const unavailable=basket.some(({sku})=>terms[sku]?.stock==='unavailable');
    $('button[type=submit]',form).disabled=unavailable;
    $('#cart-state').textContent=unavailable?'Remove unavailable items to place your order: '+basket.filter(({sku})=>terms[sku]?.stock==='unavailable').map(({sku})=>catalogue[sku].name+' · '+catalogue[sku].spec).join(', ')+'.':'';
    cart.innerHTML=basket.length?basket.map(({sku,quantity})=>{
      const item=catalogue[sku];
      return `<article class="cart-line" data-sku="${esc(sku)}"><div><h3>${esc(item.name)}</h3><p>${esc(item.spec)} · ${money(item.price)} each</p></div><div class="cart-controls"><label>Quantity <input class="quantity" type="number" min="1" max="25" step="1" value="${quantity}" aria-label="Quantity for ${esc(item.name+' · '+item.spec)}"></label><strong data-line-total>${money(item.price*quantity)}</strong><button type="button" class="cart-remove">Remove</button></div></article>`;
    }).join(''):'<p>Your cart is empty.</p>';
    showSubtotal();
  };
  api('/api/shop/catalogue').then(data=>{
    ({products:catalogue,terms}=data);
    $('#checkout-payment').textContent=data.onlinePayment
      ? 'Pay via Bachs from your order once the delivered total is confirmed.'
      : 'Our team will follow up with payment details once the delivered total is confirmed.';
    paintCart();
  }).catch(e=>{cart.textContent=e.message;});
  cart.addEventListener('change',event=>{
    const input=event.target.closest('.quantity');
    if(!input) return;
    const line=input.closest('[data-sku]');
    const row=basket.find(item=>item.sku===line.dataset.sku);
    if(!row) return;
    if(input.validity.valid&&Number.isInteger(input.valueAsNumber)) row.quantity=input.valueAsNumber;
    input.value=row.quantity;
    $('[data-line-total]',line).textContent=money(catalogue[row.sku].price*row.quantity);
    saveBasket();
    showSubtotal();
  });
  cart.addEventListener('click',event=>{
    const button=event.target.closest('.cart-remove');
    if(!button) return;
    const line=button.closest('[data-sku]');
    basket=basket.filter(row=>row.sku!==line.dataset.sku);
    saveBasket();paintCart();
    ($('.cart-remove',cart)||$('.cart-panel .text-link')).focus();
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=$('button[type=submit]',form);
    if(!basket.length||button.disabled) return;
    button.disabled=true;
    status.textContent='Placing your order…';
    const values=Object.fromEntries(new FormData(form).entries());
    const fingerprint=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({...values,cart:basket})))));
    const draft=parse('ge-order-draft',{});
    const token=draft.fingerprint===fingerprint?draft.token:randomToken();
    store.put('ge-order-draft',JSON.stringify({fingerprint,token}));
    try{
      const order=await api('/api/shop/orders',{method:'POST',data:{...values,cart:basket,token}});
      const privateKey=order.id+'.'+token;
      store.put('ge-order',privateKey);
      store.put('ge-order-draft','');
      basket=[];saveBasket();
      location.assign('/order#'+privateKey);
    }catch(e){
      status.textContent=e.message;
      button.disabled=false;
    }
  });
}
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
function randomToken(){
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

const orderView=$('#shop-order-status');
if(orderView){
  const params=new URLSearchParams(location.search);
  const returnFromPayment=params.get('payment')==='return';
  const returnedId=params.has('payment')?params.get('order'):null;
  const latest=store.get('ge-order');
  const saved=returnedId?(store.get('ge-order:'+returnedId)||(latest?.startsWith(returnedId+'.')?latest:null)):latest;
  const key=location.hash.slice(1)||saved||'';
  const recovery=key.match(/^([a-f0-9]{18})\.([a-f0-9]{64})$/);
  if(!recovery){
    orderView.innerHTML='<p>Open the private link from your order confirmation to see its status.</p><a class="button green" href="/solutions">Browse the catalogue</a>';
  }else{
    const [,id,token]=recovery;
    if(location.hash||params.has('payment')) history.replaceState(null,'','/order');
    const endpoint='/api/shop/orders/'+id;
    api(endpoint,{token}).then(order=>{
      store.put('ge-order',key);
      store.put('ge-order:'+id,key);
      draw(order);
      if(returnFromPayment&&order.paymentAvailable&&order.paymentStarted) verify();
    }).catch(e=>{orderView.textContent=e.message;});
    async function verify(){
      try{draw(await api(endpoint+'/verify',{method:'POST',token}));}
      catch(e){$('#order-message').textContent=e.message;}
    }
    function draw(order){
      orderView.innerHTML=`<h2>${stages[order.status]}</h2><p>Order reference <strong>${esc(order.id)}</strong></p>
      ${order.note?`<p class="notice">${esc(order.note)}</p>`:''}
      <ul class="shop-order-lines">${order.items.map(item=>`<li><span>${item.quantity} × ${esc(item.name)} · ${esc(item.spec)}</span><strong>${money(item.quantity*item.price)}</strong></li>`).join('')}</ul>
      <div class="cart-total"><span>Equipment subtotal</span><strong>${money(order.subtotal)}</strong></div>
      <div class="cart-total"><span>Delivery</span><strong>${order.shipping===null?'To be confirmed':money(order.shipping)}</strong></div>
      ${order.shipping!==null?`<div class="cart-total cart-final"><span>Order total</span><strong>${money(order.subtotal+order.shipping)}</strong></div>`:''}
      <p>${order.status==='submitted'?'Your order is saved. We’ll confirm availability, warranty and delivery before payment.':order.status==='ready'&&!order.paymentAvailable?'Stock is confirmed. Our team will contact you to arrange payment.':''}</p>
      <div class="actions">${order.paymentAvailable?'<button id="shop-pay" type="button" class="button lime">Pay securely</button>':''}${order.paymentAvailable&&order.paymentStarted?'<button id="shop-verify" type="button" class="button outline">Check payment</button>':''}<button id="copy-order" type="button" class="button outline">Copy order link</button><a class="button outline" href="/contact?type=support&amp;order=${esc(order.id)}">Get help with this order</a></div>
      <p id="order-message" role="status"></p>`;
      $('#shop-pay')?.addEventListener('click',async event=>{
        const button=event.currentTarget;
        button.disabled=true;
        $('#order-message').textContent='Opening secure payment…';
        try{const result=await api(endpoint+'/payment',{method:'POST',token});location.assign(result.url);}
        catch(e){$('#order-message').textContent=e.message;button.disabled=false;}
      });
      $('#shop-verify')?.addEventListener('click',verify);
      $('#copy-order').addEventListener('click',async()=>{
        const url=location.origin+'/order#'+key;
        const status=$('#order-message');
        try{await navigator.clipboard.writeText(url);status.textContent='Private order link copied.';}
        catch{
          const field=document.createElement('input');field.value=url;field.readOnly=true;field.setAttribute('aria-label','Private order link');status.replaceChildren(field);field.select();
        }
      });
    }
  }
}

const manager=$('#staff-catalogue');
if(manager){
  api('/api/admin/catalogue').then(({listings,terms,states})=>{
    manager.innerHTML=`<form class="form">
      <label class="field">Product or service<select name="sku">${Object.values(listings).map(item=>`<option value="${esc(item.sku)}">${esc(item.category+' · '+item.name+' · '+item.spec)}</option>`).join('')}</select></label>
      <label class="field">Stock status<select name="stock">${Object.entries(states).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select></label>
      <label class="field">Warranty<textarea name="warranty" rows="2" maxlength="420" placeholder="Provider, duration and coverage"></textarea></label>
      <label class="field">Delivery<textarea name="delivery" rows="2" maxlength="420" placeholder="Areas served, expected lead time and fees"></textarea></label>
      <p class="fine">Enter confirmed information for the selected model. Blank fields show that details will be confirmed before payment.</p>
      <button type="submit" class="button lime">Save product information</button><p class="form-status" role="status"></p>
    </form>`;
    const editor=$('form',manager);
    const selected=$('[name=sku]',editor);
    const status=$('.form-status',editor);
    const save=$('button',editor);
    function showTerms(){
      const current=terms[selected.value]??{};
      $('[name=stock]',editor).value=current.stock??'confirm';
      $('[name=warranty]',editor).value=current.warranty??'';
      $('[name=delivery]',editor).value=current.delivery??'';
      status.textContent='';
    }
    selected.addEventListener('change',showTerms);
    showTerms();
    editor.addEventListener('submit',async event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(editor));
      save.disabled=true;
      selected.disabled=true;
      status.textContent='Saving product information…';
      try{
        terms[data.sku]=await api('/api/admin/catalogue',{method:'PATCH',data});
        showTerms();
        status.textContent='Product information saved.';
      }catch(error){status.textContent=error.message;}
      finally{save.disabled=false;selected.disabled=false;}
    });
  }).catch(error=>{manager.textContent=error.message;});
}
const inbox=$('#staff-shop-orders');
if(inbox) loadOrders();
async function loadOrders(){
  try{
    const {orders}=await api('/api/admin/orders');
    inbox.innerHTML=orders.map(order=>`<article class="staff-record"><h3>${esc(order.buyer.name)}</h3>
      <p>${stages[order.status]} · ${esc(order.created.slice(0,10))} · ${esc(order.id)}</p>
      <p>${esc(order.buyer.email)} · ${esc(order.buyer.phone)} · ${esc(order.buyer.location)}</p>
      <ul class="shop-order-lines">${order.items.map(item=>`<li><span>${item.quantity} × ${esc(item.name)} · ${esc(item.spec)}</span><strong>${money(item.quantity*item.price)}</strong></li>`).join('')}</ul>
      <p>Equipment subtotal ${money(order.subtotal)}${order.shipping===null?'':' · Delivery '+money(order.shipping)}</p>
      ${order.transitions.length?`<form class="form" data-shop-order="${esc(order.id)}">
      <div class="fields"><label class="field">Next status<select name="status">${order.transitions.map(status=>`<option value="${status}">${stages[status]}</option>`).join('')}</select></label>
      ${order.transitions.includes('ready')?`<label class="field">Delivery charge (₦)<input type="number" name="shipping" min="0" max="10000000" step="1" value="${order.shipping??''}"></label>`:''}</div>
      <label class="field">Message visible to the customer<textarea name="note" rows="2" maxlength="600" placeholder="Confirm stock, expected dispatch and who handles the warranty. Record any exclusions.">${esc(order.note)}</textarea></label>
      <button class="button lime" type="submit">Update order</button><p class="form-status" role="status"></p></form>`:''}</article>`).join('')||'<p>No shop orders yet.</p>';
    for(const action of inbox.querySelectorAll('form[data-shop-order]')){
      const state=$('[name=status]',action),shipping=$('[name=shipping]',action);
      const tighten=()=>{if(shipping) shipping.required=state.value==='ready';};
      tighten();state.addEventListener('change',tighten);
      action.addEventListener('submit',async event=>{
        event.preventDefault();
        const status=$('.form-status',action),button=$('button[type=submit]',action);
        button.disabled=true;
        status.textContent='Updating order…';
        try{
          const values=Object.fromEntries(new FormData(action).entries());
          await api('/api/admin/orders/'+action.dataset.shopOrder,{method:'PATCH',data:{...values,shipping:values.shipping?Number(values.shipping):null}});
          await loadOrders();
        }catch(e){status.textContent=e.message;button.disabled=false;}
      });
    }
  }catch(e){inbox.textContent=e.message;}
}

const motion=matchMedia('(prefers-reduced-motion: reduce)');
const chapter=$('[data-power-chapter]');
if(chapter){
  const chapterSection=chapter.closest('.power-chapter');
  const smallScreen=matchMedia('(max-width: 870px)');
  const tabs=[...chapter.querySelectorAll('[role=tab]')];
  const panels=[...chapter.querySelectorAll('[role=tabpanel]')];
  let selected=-1,frame,manual=false;
  function select(index,focus=false){
    if(selected===index){if(focus)tabs[index].focus();return;}
    selected=index;
    chapterSection.dataset.active=String(index);
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(i===index));
      tab.tabIndex=i===index?0:-1;
      panels[i].hidden=i!==index;
    });
    if(focus) tabs[index].focus();
  }
  function scrollFrame(){
    frame=undefined;
    if(smallScreen.matches||motion.matches||manual) return;
    const bounds=chapterSection.getBoundingClientRect();
    if(bounds.top>innerHeight||bounds.bottom<0) return;
    const start=innerHeight*.72;
    const distance=Math.max(bounds.height*.72,380);
    const progress=Math.max(0,Math.min(.999,(start-bounds.top)/distance));
    select(Math.floor(progress*tabs.length));
    chapter.style.setProperty('--layer-lift',Math.round(progress*18)+'px');
  }
  function queue(){if(frame===undefined)frame=requestAnimationFrame(scrollFrame);}
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>{manual=true;select(index);});
    tab.addEventListener('keydown',event=>{
      const next={ArrowRight:(index+1)%tabs.length,ArrowLeft:(index+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();manual=true;select(next,true);
    });
  });
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting) manual=false;
    else queue();
  }).observe(chapterSection);
  motion.addEventListener('change',()=>{chapter.style.removeProperty('--layer-lift');queue();});
  select(0);queue();
}
