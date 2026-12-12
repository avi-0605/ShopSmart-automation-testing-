/* ==========================================================================
   ShopSmart — Product details (?id={productId})
   ========================================================================== */

(function () {
  'use strict';

  var MAX_QUANTITY = 99;
  var state = { product: null, quantity: 1, id: null };

  var els = {};

  /* ------------------------------------------------------------------------
     UI state
     ------------------------------------------------------------------------ */

  function showLoading() {
    if (els.loading) els.loading.hidden = false;
    if (els.detail) els.detail.hidden = true;
    if (els.error) els.error.hidden = true;
    if (els.extra) els.extra.hidden = true;
  }

  function showError(message) {
    if (els.loading) els.loading.hidden = true;
    if (els.detail) els.detail.hidden = true;
    if (els.extra) els.extra.hidden = true;
    if (els.error) {
      els.error.hidden = false;
      els.errorMessage.textContent = message;
    }
    document.title = 'Product unavailable · ShopSmart';
  }

  function showQuantityError(message) {
    if (!els.quantityError) return;
    els.quantityError.hidden = false;
    els.quantityError.textContent = message;
    els.quantity.setAttribute('aria-invalid', 'true');
  }

  function clearQuantityError() {
    if (!els.quantityError) return;
    els.quantityError.hidden = true;
    els.quantityError.textContent = '';
    els.quantity.removeAttribute('aria-invalid');
  }

  /* ------------------------------------------------------------------------
     Render
     ------------------------------------------------------------------------ */

  function renderGallery(product) {
    var images = (product.images && product.images.length
      ? product.images
      : [product.thumbnail]
    ).filter(Boolean);

    var unique = images.filter(function (image, index) {
      return images.indexOf(image) === index;
    });

    els.image.src = unique[0] || '';
    els.image.alt = product.title;

    els.thumbs.innerHTML = unique
      .map(function (image, index) {
        return (
          '<button class="gallery-thumb' +
          (index === 0 ? ' is-active' : '') +
          '" type="button" data-image="' +
          App.escapeHtml(image) +
          '" data-testid="product-thumb" aria-label="Show image ' +
          (index + 1) +
          ' of ' +
          unique.length +
          '">' +
          '<img src="' +
          App.escapeHtml(image) +
          '" alt="' +
          App.escapeHtml(product.title) +
          ' — view ' +
          (index + 1) +
          '" loading="lazy" />' +
          '</button>'
        );
      })
      .join('');

    els.thumbs.onclick = function (event) {
      var thumb = event.target.closest('[data-image]');
      if (!thumb) return;
      els.image.src = thumb.getAttribute('data-image');
      els.thumbs
        .querySelectorAll('.gallery-thumb')
        .forEach(function (element) {
          element.classList.toggle('is-active', element === thumb);
        });
    };
  }

  function setQuantity(next) {
    var stock = Math.max(1, Number(state.product ? state.product.stock : 1) || 1);
    var max = Math.min(MAX_QUANTITY, stock);
    var value = Math.floor(Number(next));

    if (!Number.isFinite(value)) value = 1;
    state.quantity = Math.max(1, Math.min(max, value));

    els.quantity.value = String(state.quantity);
    els.quantity.max = String(max);
    els.minus.disabled = state.quantity <= 1;
    els.plus.disabled = state.quantity >= max;
  }

  function renderProduct(product) {
    state.product = product;
    state.quantity = 1;

    App.ShopData.register(product);

    var stock = Number(product.stock) || 0;
    var discount = Math.round(Number(product.discountPercentage) || 0);
    var oldPrice = App.originalPrice(product);
    var reviews =
      Array.isArray(product.reviews) && product.reviews.length
        ? product.reviews.length
        : null;

    renderGallery(product);

    els.brand.textContent = product.brand || App.titleFromSlug(product.category);
    els.title.textContent = product.title;
    els.rating.innerHTML =
      App.renderStars(product.rating, reviews) +
      '<span>Rated by the DummyJSON catalogue</span>';

    els.price.textContent = App.formatCurrency(product.price);

    if (oldPrice) {
      els.priceOld.hidden = false;
      els.priceOld.textContent = App.formatCurrency(oldPrice);
    } else {
      els.priceOld.hidden = true;
    }

    if (discount > 0) {
      els.discount.hidden = false;
      els.discount.textContent = 'Save ' + discount + '%';
    } else {
      els.discount.hidden = true;
    }

    els.description.textContent =
      product.description || 'No description is available for this product.';

    if (stock <= 0) {
      els.stock.textContent = 'Out of stock';
      els.stock.className = 'stock-pill stock-pill--out';
      els.add.disabled = true;
      els.add.textContent = 'Out of stock';
      els.quantity.disabled = true;
    } else if (stock <= 10) {
      els.stock.textContent = 'Only ' + stock + ' left';
      els.stock.className = 'stock-pill stock-pill--low';
    } else {
      els.stock.textContent = 'In stock';
      els.stock.className = 'stock-pill';
    }

    els.category.innerHTML =
      '<a href="products.html?category=' +
      encodeURIComponent(product.category) +
      '">' +
      App.escapeHtml(App.titleFromSlug(product.category)) +
      '</a>';

    els.brandMeta.textContent =
      product.brand || App.titleFromSlug(product.category);
    els.sku.textContent = 'SM-' + String(product.id).padStart(5, '0');
    els.availability.textContent =
      stock > 0 ? stock + ' units available' : 'Currently unavailable';

    els.detailsText.textContent = [
      product.shippingInformation,
      product.returnPolicy,
      product.warrantyInformation
    ]
      .filter(Boolean)
      .join(' ');

    if (!els.detailsText.textContent) {
      els.detailsText.textContent =
        'This demo product follows standard delivery and returns. Shipping and returns are simulated for the STQA project.';
    }

    if (product.category) {
      els.breadcrumbCategory.textContent = App.titleFromSlug(product.category);
    }

    setQuantity(1);
    clearQuantityError();

    els.loading.hidden = true;
    els.error.hidden = true;
    els.detail.hidden = false;
    els.extra.hidden = false;

    document.title = product.title + ' · ShopSmart';
  }

  /* ------------------------------------------------------------------------
     Loading
     ------------------------------------------------------------------------ */

  async function loadProduct(id) {
    showLoading();
    try {
      var product = await Api.getProduct(id);
      renderProduct(product);
    } catch (error) {
      var message =
        error && error.status === 404
          ? 'We could not find that product. It may have been removed from the demo catalogue.'
          : error && error.status === 0
            ? 'We could not reach the product service. Check your connection and try again.'
            : 'This product could not be loaded right now. Please try again.';
      showError(message);
    }
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */

  function bindEvents() {
    els.minus.addEventListener('click', function () {
      clearQuantityError();
      setQuantity(state.quantity - 1);
    });

    els.plus.addEventListener('click', function () {
      clearQuantityError();
      setQuantity(state.quantity + 1);
    });

    els.quantity.addEventListener('input', function () {
      clearQuantityError();
      var value = Number(els.quantity.value);
      if (Number.isFinite(value) && value >= 1) {
        setQuantity(value);
      }
    });

    els.quantity.addEventListener('blur', function () {
      setQuantity(els.quantity.value);
    });

    els.add.addEventListener('click', function () {
      var product = state.product;
      if (!product) return;

      var stock = Number(product.stock) || 0;
      if (stock <= 0) {
        showQuantityError('This product is currently out of stock.');
        return;
      }

      var quantity = Number(els.quantity.value);
      if (!Number.isFinite(quantity) || Math.floor(quantity) !== quantity || quantity < 1) {
        showQuantityError('Please enter a whole number of 1 or more.');
        return;
      }

      if (quantity > stock) {
        showQuantityError('Only ' + stock + ' units are available.');
        return;
      }

      clearQuantityError();
      Cart.add(product, quantity);
      Cart.syncDemoCart();
      App.toast(
        'Added ' + quantity + ' × “' + product.title + '” to your cart.',
        'success'
      );
    });

    els.retry.addEventListener('click', function () {
      loadProduct(state.id);
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */

  function init() {
    if (!document.getElementById('product-detail')) return;

    els.loading = document.getElementById('detail-loading');
    els.detail = document.getElementById('product-detail');
    els.error = document.getElementById('detail-error');
    els.errorMessage = document.getElementById('detail-error-message');
    els.retry = document.getElementById('retry-product');
    els.extra = document.getElementById('detail-extra');

    els.image = document.getElementById('product-image');
    els.thumbs = document.getElementById('product-thumbs');
    els.brand = document.getElementById('product-brand');
    els.title = document.getElementById('product-title');
    els.rating = document.getElementById('product-rating');
    els.price = document.getElementById('product-price');
    els.priceOld = document.getElementById('product-price-old');
    els.discount = document.getElementById('product-discount');
    els.description = document.getElementById('product-description');
    els.stock = document.getElementById('product-stock');
    els.category = document.getElementById('product-category');
    els.brandMeta = document.getElementById('product-brand-meta');
    els.sku = document.getElementById('product-sku');
    els.availability = document.getElementById('product-availability');
    els.quantity = document.getElementById('product-quantity');
    els.minus = document.getElementById('qty-minus');
    els.plus = document.getElementById('qty-plus');
    els.add = document.getElementById('add-to-cart');
    els.quantityError = document.getElementById('quantity-error');
    els.detailsText = document.getElementById('product-details-text');
    els.breadcrumbCategory = document.getElementById('breadcrumb-category');

    var id = App.getParam('id');
    state.id = id;

    if (!id || !/^\d+$/.test(id)) {
      showError(
        'No product was selected. Choose a product from the shop to see its details.'
      );
      return;
    }

    bindEvents();
    loadProduct(id);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
