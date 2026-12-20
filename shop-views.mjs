export const cartMarkup = `<section class="section cart-layout">
  <div class="panel cart-panel"><h2>Your items</h2><div id="cart-items"><p>Loading your cart…</p></div><p id="cart-state" class="form-status" role="status"></p><p><a class="text-link" href="/solutions">Continue shopping</a></p></div>
  <form id="shop-order-form" class="form panel cart-checkout" hidden><h2>Place your order</h2>
    <div class="cart-total"><span>Equipment subtotal</span><strong id="cart-subtotal">₦0</strong></div>
    <div class="cart-total"><span>Delivery</span><span>To be confirmed</span></div>
    <p class="fine">The subtotal covers equipment. If you need installation, <a href="/contact?type=quote">request an installed quote</a>. Review the confirmed total, stock and warranty on your private order before paying.</p>
    <p class="fine" id="checkout-payment"></p>
    <p class="fine"><a href="/insights/before-installation">What to check before buying</a></p>
    <label class="field">Full name<input type="text" name="name" autocomplete="name" required minlength="2" maxlength="120"></label>
    <label class="field">Email address<input type="email" name="email" autocomplete="email" required maxlength="180"></label>
    <label class="field">Phone number<input type="tel" name="phone" autocomplete="tel" required minlength="7" maxlength="40"></label>
    <label class="field">Delivery city and state<input type="text" name="location" autocomplete="address-level2" placeholder="e.g. Ikeja, Lagos" required minlength="2" maxlength="150"></label>
    <button class="button lime" type="submit">Place order</button>
    <p class="fine"><a href="/privacy">Privacy information</a></p>
    <p class="form-status" role="status"></p>
  </form>
  <noscript><p>Enable JavaScript to use the cart.</p></noscript>
</section>`;
export const statusMarkup = `<section class="section panel shop-order-status" id="shop-order-status" aria-live="polite"><p>Opening your order…</p></section>`;
