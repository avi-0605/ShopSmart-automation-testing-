/* ==========================================================================
   ShopSmart — Demo checkout
   No real payment is processed and no real order is stored.
   ========================================================================== */

(function () {
  'use strict';

  var FIELDS = [
    { id: 'checkout-fullname', label: 'Full name' },
    { id: 'checkout-email', label: 'Email address', type: 'email' },
    { id: 'checkout-phone', label: 'Phone number' },
    { id: 'checkout-address', label: 'Address' },
    { id: 'checkout-city', label: 'City' },
    { id: 'checkout-state', label: 'State / region' },
    { id: 'checkout-zip', label: 'ZIP / postal code' },
    { id: 'checkout-country', label: 'Country' }
  ];

  var els = {};

  function summaryItem(item) {
    return (
      '<div class="checkout-item">' +
      '<img src="' +
      App.escapeHtml(item.thumbnail) +
      '" alt="' +
      App.escapeHtml(item.title) +
      '" />' +
      '<div class="checkout-item-info">' +
      '<span class="checkout-item-title">' +
      App.escapeHtml(item.title) +
      '</span>' +
      '<span class="checkout-item-meta">Qty ' +
      item.quantity +
      ' · ' +
      App.formatCurrency(item.price) +
      ' each</span>' +
      '</div>' +
      '<span class="checkout-item-price">' +
      App.formatCurrency(item.price * item.quantity) +
      '</span>' +
      '</div>'
    );
  }

  function renderSummary() {
    var items = Cart.get();
    var totals = Cart.totals();

    els.items.innerHTML = items.map(summaryItem).join('');
    els.subtotal.textContent = App.formatCurrency(totals.subtotal);
    els.shipping.textContent = totals.shipping === 0 ? 'Free' : App.formatCurrency(totals.shipping);
    els.total.textContent = App.formatCurrency(totals.total);

    var placeOrder = document.getElementById('place-order');
    if (placeOrder && !items.length) placeOrder.disabled = true;
  }

  function clearFieldErrors() {
    FIELDS.forEach(function (field) {
      var input = document.getElementById(field.id);
      if (input) input.removeAttribute('aria-invalid');
    });
    els.error.hidden = true;
    els.error.textContent = '';
  }

  function validate() {
    var missing = [];
    var invalidEmail = false;
    var firstInvalid = null;

    FIELDS.forEach(function (field) {
      var input = document.getElementById(field.id);
      if (!input) return;

      var value = input.value.trim();

      if (!value) {
        input.setAttribute('aria-invalid', 'true');
        missing.push(field.label);
        if (!firstInvalid) firstInvalid = input;
        return;
      }

      if (field.type === 'email' && !input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        invalidEmail = true;
        if (!firstInvalid) firstInvalid = input;
        return;
      }

      input.removeAttribute('aria-invalid');
    });

    if (missing.length) {
      els.error.hidden = false;
      els.error.textContent =
        'Please complete the following field' +
        (missing.length > 1 ? 's' : '') +
        ': ' +
        missing.join(', ') +
        '.';
    } else if (invalidEmail) {
      els.error.hidden = false;
      els.error.textContent = 'Please enter a valid email address.';
    }

    if (firstInvalid) firstInvalid.focus();
    return missing.length === 0 && !invalidEmail;
  }

  function paymentLabel() {
    var selected = document.querySelector('input[name="payment"]:checked');
    if (!selected) return 'Cash on delivery';
    return selected.value === 'card' ? 'Card on delivery (demo)' : 'Cash on delivery';
  }

  async function placeOrder(event) {
    event.preventDefault();
    clearFieldErrors();

    if (!Cart.count()) {
      els.error.hidden = false;
      els.error.textContent = 'Your cart is empty. Add a product before checking out.';
      return;
    }

    if (!validate()) return;

    var items = Cart.get();
    var totals = Cart.totals();
    var customer = {
      fullName: document.getElementById('checkout-fullname').value.trim(),
      email: document.getElementById('checkout-email').value.trim(),
      phone: document.getElementById('checkout-phone').value.trim(),
      address: document.getElementById('checkout-address').value.trim(),
      city: document.getElementById('checkout-city').value.trim(),
      state: document.getElementById('checkout-state').value.trim(),
      zip: document.getElementById('checkout-zip').value.trim(),
      country: document.getElementById('checkout-country').value.trim()
    };

    var session = Auth.get();
    var userId = session && session.user && session.user.id ? session.user.id : 1;

    App.setButtonLoading(els.placeOrder, true, 'Placing order…');

    var synced = false;
    try {
      await Api.addCart({
        userId: userId,
        products: items.map(function (item) {
          return { id: Number(item.id), quantity: Number(item.quantity) };
        })
      });
      synced = true;
    } catch (error) {
      synced = false;
    }

    var orderNumber = 'SS-' + String(Date.now()).slice(-8);

    try {
      localStorage.setItem(
        'shopsmart_last_order',
        JSON.stringify({
          orderNumber: orderNumber,
          total: totals.total,
          email: customer.email,
          placedAt: new Date().toISOString()
        })
      );
    } catch (error) {
      /* The receipt is a convenience only. */
    }

    Cart.clear();
    App.setButtonLoading(els.placeOrder, false);

    els.layout.hidden = true;
    els.success.hidden = false;

    document.getElementById('order-number').textContent = orderNumber;
    document.getElementById('order-email').textContent = customer.email;
    document.getElementById('order-name').textContent = customer.fullName;
    document.getElementById('order-payment').textContent = paymentLabel();
    document.getElementById('order-total').textContent = App.formatCurrency(totals.total);

    var syncNote = document.getElementById('checkout-sync-note');
    syncNote.textContent = synced
      ? 'Demo cart request accepted by DummyJSON (writes are simulated, not stored).'
      : 'DummyJSON demo sync was unavailable, but this confirmation still demonstrates the checkout flow.';

    els.success.scrollIntoView({ block: 'start' });
    App.toast('Order ' + orderNumber + ' placed (demo).', 'success');
  }

  function init() {
    if (!document.getElementById('checkout-form')) return;

    els.layout = document.getElementById('checkout-layout');
    els.items = document.getElementById('checkout-items');
    els.subtotal = document.getElementById('checkout-subtotal');
    els.shipping = document.getElementById('checkout-shipping');
    els.total = document.getElementById('checkout-total');
    els.error = document.getElementById('checkout-error');
    els.success = document.getElementById('order-success');
    els.placeOrder = document.getElementById('place-order');

    var items = Cart.get();

    if (!items.length) {
      if (els.layout) els.layout.hidden = true;
      if (els.success) els.success.hidden = true;
      var empty = document.getElementById('checkout-empty');
      if (empty) empty.hidden = false;
      return;
    }

    renderSummary();

    document.getElementById('checkout-form').addEventListener('submit', placeOrder);

    FIELDS.forEach(function (field) {
      var input = document.getElementById(field.id);
      if (!input) return;
      input.addEventListener('input', function () {
        input.removeAttribute('aria-invalid');
        if (els.error && !els.error.hidden) {
          els.error.hidden = true;
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
