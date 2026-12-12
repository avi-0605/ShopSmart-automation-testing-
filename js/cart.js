/* ==========================================================================
   ShopSmart — Cart (LocalStorage is the source of truth)
   DummyJSON /carts/add is used as a best-effort demo sync only.
   ========================================================================== */

(function () {
  'use strict';

  var CART_KEY = 'shopsmart_cart';
  var LAST_SYNC_KEY = 'shopsmart_demo_cart_id';
  var FREE_SHIPPING_THRESHOLD = 50;
  var SHIPPING_FEE = 4.99;
  var MAX_QTY = 99;

  function read() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      var items = JSON.parse(raw);
      if (!Array.isArray(items)) return [];
      return items.filter(function (item) {
        return item && item.id !== undefined && Number(item.price) >= 0;
      });
    } catch (error) {
      return [];
    }
  }

  function write(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch (error) {
      App.toast('The cart could not be saved in this browser.', 'error');
    }
    document.dispatchEvent(new CustomEvent('cart:updated', { detail: items }));
    updateBadge();
  }

  function stockOf(item) {
    var stock = Number(item.stock);
    if (!stock || stock < 1) return MAX_QTY;
    return Math.min(stock, MAX_QTY);
  }

  function add(product, quantity) {
    var qty = Math.max(1, Math.floor(Number(quantity) || 1));
    var items = read();
    var index = items.findIndex(function (item) {
      return String(item.id) === String(product.id);
    });

    if (index > -1) {
      var existing = items[index];
      existing.quantity = Math.min(
        stockOf(existing),
        existing.quantity + qty
      );
    } else {
      items.push({
        id: product.id,
        title: product.title,
        price: Number(product.price) || 0,
        thumbnail: product.thumbnail || '',
        brand: product.brand || '',
        stock: Number(product.stock) || MAX_QTY,
        quantity: Math.min(stockOf(product), qty)
      });
    }

    write(items);
    return items;
  }

  function setQuantity(id, quantity) {
    var items = read();
    var item = items.find(function (entry) {
      return String(entry.id) === String(id);
    });
    if (!item) return items;

    var next = Math.floor(Number(quantity) || 1);
    item.quantity = Math.max(1, Math.min(stockOf(item), next));
    write(items);
    return items;
  }

  function remove(id) {
    var items = read().filter(function (item) {
      return String(item.id) !== String(id);
    });
    write(items);
    return items;
  }

  function clear() {
    write([]);
  }

  function count() {
    return read().reduce(function (total, item) {
      return total + (Number(item.quantity) || 0);
    }, 0);
  }

  function totals() {
    var items = read();
    var subtotal = items.reduce(function (sum, item) {
      return sum + (Number(item.price) || 0) * (Number(item.quantity) || 0);
    }, 0);

    subtotal = Math.round(subtotal * 100) / 100;

    var shipping =
      subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

    return {
      count: count(),
      subtotal: subtotal,
      shipping: shipping,
      total: Math.round((subtotal + shipping) * 100) / 100,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD
    };
  }

  function updateBadge() {
    var badge = document.getElementById('cart-count');
    var totalItems = count();

    if (badge) {
      badge.textContent = String(totalItems);
      badge.setAttribute('aria-label', totalItems + ' items in cart');
    }

    var cartLink = document.getElementById('cart-icon');
    if (cartLink) {
      cartLink.setAttribute(
        'aria-label',
        'Shopping cart, ' + totalItems + ' items'
      );
    }
  }

  /* ------------------------------------------------------------------------
     Demo sync with DummyJSON
     ------------------------------------------------------------------------ */

  function syncDemoCart() {
    if (!window.Api) return;

    var items = read();
    if (!items.length) return;

    var session = window.Auth && Auth.get ? Auth.get() : null;
    var userId =
      session && session.user && session.user.id ? session.user.id : 1;

    Api.addCart({
      userId: userId,
      products: items.map(function (item) {
        return { id: Number(item.id), quantity: Number(item.quantity) };
      })
    })
      .then(function (cart) {
        if (cart && cart.id) {
          try {
            localStorage.setItem(LAST_SYNC_KEY, String(cart.id));
          } catch (error) {
            /* Non-critical demo detail. */
          }
          document.dispatchEvent(
            new CustomEvent('cart:synced', { detail: cart })
          );
        }
      })
      .catch(function () {
        /* DummyJSON writes are simulated; LocalStorage stays authoritative. */
      });
  }

  var Cart = {
    get: read,
    add: add,
    setQuantity: setQuantity,
    increment: function (id) {
      var item = read().find(function (entry) {
        return String(entry.id) === String(id);
      });
      return setQuantity(id, (item ? item.quantity : 0) + 1);
    },
    decrement: function (id) {
      var item = read().find(function (entry) {
        return String(entry.id) === String(id);
      });
      return setQuantity(id, (item ? item.quantity : 1) - 1);
    },
    remove: remove,
    clear: clear,
    count: count,
    totals: totals,
    updateBadge: updateBadge,
    syncDemoCart: syncDemoCart,
    shipping: {
      freeThreshold: FREE_SHIPPING_THRESHOLD,
      fee: SHIPPING_FEE
    }
  };

  window.Cart = Cart;

  /* ------------------------------------------------------------------------
     Shared “Add to cart” handler for product cards
     ------------------------------------------------------------------------ */

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-add-to-cart]');
    if (!button) return;

    event.preventDefault();

    var id = button.getAttribute('data-product-id');
    var product = App.ShopData.get(id);
    if (!product) return;

    Cart.add(product, 1);
    Cart.syncDemoCart();

    App.toast('Added “' + product.title + '” to your cart.', 'success');

    var card = button.closest('.product-card');
    if (card) {
      card.classList.add('is-adding');
      window.setTimeout(function () {
        card.classList.remove('is-adding');
      }, 900);
    }
  });

  /* ------------------------------------------------------------------------
     Cart page
     ------------------------------------------------------------------------ */

  function cartItemMarkup(item) {
    var id = String(item.id);
    var url = 'product-details.html?id=' + encodeURIComponent(id);
    var unit = Number(item.price) || 0;
    var lineTotal = unit * (Number(item.quantity) || 0);

    return (
      '<article class="cart-item" data-cart-item data-product-id="' +
      App.escapeHtml(id) +
      '">' +
      '<a class="cart-item-media" href="' +
      url +
      '" aria-label="View ' +
      App.escapeHtml(item.title) +
      '">' +
      '<img src="' +
      App.escapeHtml(item.thumbnail) +
      '" alt="' +
      App.escapeHtml(item.title) +
      '" width="88" height="88" loading="lazy" />' +
      '</a>' +
      '<div class="cart-item-info">' +
      '<span class="cart-item-brand">' +
      App.escapeHtml(item.brand || 'ShopSmart') +
      '</span>' +
      '<h2 class="cart-item-title"><a href="' +
      url +
      '">' +
      App.escapeHtml(item.title) +
      '</a></h2>' +
      '<p class="cart-item-unit">' +
      App.formatCurrency(unit) +
      ' each</p>' +
      '<div class="cart-item-actions">' +
      '<div class="qty-stepper qty-stepper--sm">' +
      '<button class="qty-btn" type="button" data-cart-action="decrease" data-product-id="' +
      id +
      '" aria-label="Decrease quantity for ' +
      App.escapeHtml(item.title) +
      '">−</button>' +
      '<span class="qty-value" data-testid="cart-quantity" aria-live="polite">' +
      item.quantity +
      '</span>' +
      '<button class="qty-btn" type="button" data-cart-action="increase" data-product-id="' +
      id +
      '" aria-label="Increase quantity for ' +
      App.escapeHtml(item.title) +
      '">+</button>' +
      '</div>' +
      '<button class="link-btn remove-item" type="button" id="remove-item-' +
      id +
      '" data-testid="remove-item" data-cart-action="remove" data-product-id="' +
      id +
      '">Remove</button>' +
      '</div>' +
      '</div>' +
      '<div class="cart-item-total">' +
      App.formatCurrency(lineTotal) +
      '</div>' +
      '</article>'
    );
  }

  function renderCartPage() {
    var list = document.getElementById('cart-items');
    if (!list) return;

    var layout = document.getElementById('cart-layout');
    var empty = document.getElementById('cart-empty');
    var items = read();

    if (!items.length) {
      list.innerHTML = '';
      if (layout) layout.hidden = true;
      if (empty) empty.hidden = false;
      updateSummary();
      return;
    }

    if (layout) layout.hidden = false;
    if (empty) empty.hidden = true;
    list.innerHTML = items.map(cartItemMarkup).join('');
    updateSummary();
  }

  function updateSummary() {
    var summary = totals();
    var countLabel = document.getElementById('cart-items-count');
    var headingLabel = document.getElementById('cart-items-count-label');
    var subtotal = document.getElementById('cart-subtotal');
    var shipping = document.getElementById('cart-shipping');
    var total = document.getElementById('cart-total');
    var progressBar = document.getElementById('shipping-progress-bar');
    var progressText = document.getElementById('shipping-progress-text');

    if (countLabel) {
      countLabel.textContent =
        summary.count + (summary.count === 1 ? ' item' : ' items');
    }

    if (headingLabel) {
      headingLabel.textContent =
        summary.count +
        (summary.count === 1 ? ' item in your cart' : ' items in your cart');
    }

    if (subtotal) subtotal.textContent = App.formatCurrency(summary.subtotal);
    if (shipping) {
      shipping.textContent =
        summary.count === 0
          ? '—'
          : summary.shipping === 0
            ? 'Free'
            : App.formatCurrency(summary.shipping);
    }
    if (total) total.textContent = App.formatCurrency(summary.total);

    if (progressBar && progressText) {
      var remaining = Math.max(
        0,
        FREE_SHIPPING_THRESHOLD - summary.subtotal
      );
      var progress = Math.min(
        100,
        (summary.subtotal / FREE_SHIPPING_THRESHOLD) * 100
      );
      progressBar.style.width = progress + '%';
      progressText.textContent =
        summary.count === 0
          ? 'Free delivery on orders over ' + App.formatCurrency(FREE_SHIPPING_THRESHOLD) + '.'
          : remaining > 0
            ? 'Add ' + App.formatCurrency(remaining) + ' more for free delivery.'
            : 'Your order qualifies for free delivery.';
    }
  }

  function initCartPage() {
    var list = document.getElementById('cart-items');
    if (!list) return;

    renderCartPage();

    list.addEventListener('click', function (event) {
      var button = event.target.closest('[data-cart-action]');
      if (!button) return;

      var id = button.getAttribute('data-product-id');
      var action = button.getAttribute('data-cart-action');
      var item = Cart.get().find(function (entry) {
        return String(entry.id) === String(id);
      });

      if (action === 'increase') {
        Cart.increment(id);
        syncDemoCart();
      } else if (action === 'decrease') {
        Cart.decrement(id);
        syncDemoCart();
      } else if (action === 'remove') {
        Cart.remove(id);
        App.toast(
          item ? 'Removed “' + item.title + '” from your cart.' : 'Item removed.',
          'info'
        );
        syncDemoCart();
      }

      renderCartPage();
    });

    var clearButton = document.getElementById('clear-cart');
    if (clearButton) {
      clearButton.addEventListener('click', function () {
        if (!Cart.count()) return;
        Cart.clear();
        App.toast('Your cart is now empty.', 'info');
        renderCartPage();
      });
    }

    var checkoutButton = document.getElementById('checkout-button');
    if (checkoutButton) {
      checkoutButton.addEventListener('click', function (event) {
        if (!Cart.count()) {
          event.preventDefault();
          App.toast('Add a product before checking out.', 'error');
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    updateBadge();
    initCartPage();
  });
})();
