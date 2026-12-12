/* ==========================================================================
   ShopSmart — Shared utilities & layout behaviour
   ========================================================================== */

(function () {
  'use strict';

  var CATEGORY_CACHE_KEY = 'shopsmart_categories';
  var categoryPromise = null;

  /* ------------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------------ */

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call(
      (root || document).querySelectorAll(selector)
    );
  }

  function formatCurrency(value) {
    return '$' + (Number(value) || 0).toFixed(2);
  }

  function formatCount(value) {
    return new Intl.NumberFormat('en-US').format(Number(value) || 0);
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value).replace(
      /[&<>"']/g,
      function (character) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[character];
      }
    );
  }

  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function titleFromSlug(slug) {
    return String(slug || '')
      .split('-')
      .filter(Boolean)
      .map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  }

  /** DummyJSON returns categories as objects ({slug, name}) — normalise both shapes. */
  function normalizeCategories(raw) {
    return (raw || [])
      .map(function (category) {
        if (typeof category === 'string') {
          return { slug: category, name: titleFromSlug(category) };
        }
        return {
          slug: category.slug,
          name: category.name || titleFromSlug(category.slug)
        };
      })
      .filter(function (category) {
        return Boolean(category.slug);
      });
  }

  /** Original price derived from the current price and the API discount. */
  function originalPrice(product) {
    var discount = Number(product.discountPercentage) || 0;
    if (discount <= 0) return null;
    return Math.round((product.price / (1 - discount / 100)) * 100) / 100;
  }

  function renderStars(rating, reviewCount) {
    var value = Math.max(0, Math.min(5, Number(rating) || 0));
    return (
      '<span class="rating" aria-label="Rated ' +
      value.toFixed(1) +
      ' out of 5">' +
      '<svg class="icon icon-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<path d="M12 3.4l2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.77l-5.24 2.76 1-5.84L3.52 9.56l5.86-.85z"/></svg>' +
      '<span class="rating-value">' +
      value.toFixed(1) +
      '</span>' +
      (reviewCount !== undefined
        ? '<span class="rating-count">(' +
          formatCount(reviewCount) +
          ')</span>'
        : '') +
      '</span>'
    );
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      var context = this;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(context, args);
      }, wait);
    };
  }

  /* ------------------------------------------------------------------------
     Shared product registry
     Product cards register their data here so the delegated “Add to cart”
     handler can find the full product without extra API calls.
     ------------------------------------------------------------------------ */

  var ShopData = {
    products: new Map(),
    register: function (product) {
      if (product && product.id !== undefined) {
        this.products.set(String(product.id), product);
      }
    },
    registerMany: function (products) {
      var self = this;
      (products || []).forEach(function (product) {
        self.register(product);
      });
    },
    get: function (id) {
      return this.products.get(String(id));
    }
  };

  /* ------------------------------------------------------------------------
     Toast notifications
     ------------------------------------------------------------------------ */

  function toast(message, type) {
    var stack = $('#toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }

    var element = document.createElement('div');
    element.className = 'toast' + (type ? ' toast--' + type : '');
    element.setAttribute('role', 'status');
    element.setAttribute('data-testid', 'toast');
    element.textContent = message;
    stack.appendChild(element);

    setTimeout(function () {
      element.style.opacity = '0';
      element.style.transform = 'translateY(8px)';
      element.style.transition = 'opacity .2s, transform .2s';
      setTimeout(function () {
        element.remove();
      }, 220);
    }, 3000);
  }

  /* ------------------------------------------------------------------------
     Loading buttons
     ------------------------------------------------------------------------ */

  function setButtonLoading(button, loading, loadingText) {
    if (!button) return;

    if (loading) {
      if (!button.dataset.originalHtml) {
        button.dataset.originalHtml = button.innerHTML;
      }
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.innerHTML =
        '<span class="spinner" aria-hidden="true"></span><span>' +
        escapeHtml(loadingText || 'Please wait…') +
        '</span>';
      return;
    }

    button.disabled = false;
    button.removeAttribute('aria-busy');
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }

  /* ------------------------------------------------------------------------
     Product cards & skeletons
     ------------------------------------------------------------------------ */

  function skeletonCard() {
    return (
      '<div class="skeleton-card" aria-hidden="true">' +
      '<div class="skeleton skeleton-media"></div>' +
      '<div class="skeleton skeleton-line w-30"></div>' +
      '<div class="skeleton skeleton-line w-90"></div>' +
      '<div class="skeleton skeleton-line w-70"></div>' +
      '<div class="skeleton skeleton-line w-45"></div>' +
      '<div class="skeleton skeleton-btn"></div>' +
      '</div>'
    );
  }

  function skeletonGrid(grid, count) {
    if (!grid) return;
    var markup = '';
    for (var i = 0; i < (count || 8); i += 1) {
      markup += skeletonCard();
    }
    grid.innerHTML = markup;
    grid.setAttribute('aria-busy', 'true');
  }

  function renderProductCard(product) {
    ShopData.register(product);

    var id = String(product.id);
    var brand = product.brand || titleFromSlug(product.category);
    var discount = Math.round(Number(product.discountPercentage) || 0);
    var oldPrice = originalPrice(product);
    var url = 'product-details.html?id=' + encodeURIComponent(id);

    return (
      '<article class="product-card" data-product-id="' +
      escapeHtml(id) +
      '" data-testid="product-card">' +
      '<a class="product-media" href="' +
      url +
      '" aria-label="View details for ' +
      escapeHtml(product.title) +
      '">' +
      '<img src="' +
      escapeHtml(product.thumbnail) +
      '" alt="' +
      escapeHtml(product.title) +
      '" width="300" height="300" loading="lazy" />' +
      (discount > 0
        ? '<span class="product-badge">-' + discount + '%</span>'
        : '') +
      '</a>' +
      '<div class="product-body">' +
      '<span class="product-brand">' +
      escapeHtml(brand) +
      '</span>' +
      '<h3 class="product-title"><a href="' +
      url +
      '">' +
      escapeHtml(product.title) +
      '</a></h3>' +
      renderStars(product.rating) +
      '<div class="product-price-row">' +
      '<span class="price">' +
      formatCurrency(product.price) +
      '</span>' +
      (oldPrice
        ? '<span class="price-old">' + formatCurrency(oldPrice) + '</span>'
        : '') +
      '</div>' +
      '<div class="product-actions">' +
      '<button class="btn btn-primary add-to-cart" type="button" data-add-to-cart data-product-id="' +
      escapeHtml(id) +
      '" data-testid="add-to-cart" aria-label="Add ' +
      escapeHtml(product.title) +
      ' to cart">Add to cart</button>' +
      '<a class="product-view" href="' +
      url +
      '">View details' +
      '<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
      '</a>' +
      '</div>' +
      '</div>' +
      '</article>'
    );
  }

  /* ------------------------------------------------------------------------
     Categories (cached per browser session to avoid repeat requests)
     ------------------------------------------------------------------------ */

  function getCategories() {
    try {
      var cached = sessionStorage.getItem(CATEGORY_CACHE_KEY);
      if (cached) {
        var parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length) {
          return Promise.resolve(parsed);
        }
      }
    } catch (error) {
      /* Ignore unavailable storage and fetch fresh data. */
    }

    if (!categoryPromise) {
      categoryPromise = Api.getCategories()
        .then(function (raw) {
          var categories = normalizeCategories(raw);
          try {
            sessionStorage.setItem(
              CATEGORY_CACHE_KEY,
              JSON.stringify(categories)
            );
          } catch (error) {
            /* Storage may be full or blocked — not critical. */
          }
          return categories;
        })
        .catch(function (error) {
          categoryPromise = null;
          throw error;
        });
    }

    return categoryPromise;
  }

  /* ------------------------------------------------------------------------
     Header: mobile menu, categories dropdown, search, account & cart badge
     ------------------------------------------------------------------------ */

  function initMobileMenu() {
    var toggle = $('#menu-toggle');
    var menu = $('#mobile-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', function () {
      var isOpen = !menu.hidden;
      menu.hidden = isOpen;
      toggle.setAttribute('aria-expanded', String(!isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        menu.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.hidden) {
        menu.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  function initCategoriesDropdown() {
    var dropdown = $('#categories-dropdown');
    var toggle = $('#categories-toggle');
    var menu = $('#categories-menu');
    if (!dropdown || !toggle || !menu) return;

    function close() {
      dropdown.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function (event) {
      event.stopPropagation();
      var isOpen = dropdown.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', function (event) {
      if (!dropdown.contains(event.target)) close();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
    });

    menu.addEventListener('click', close);

    getCategories()
      .then(function (categories) {
        var items = categories
          .slice(0, 11)
          .map(function (category) {
            return (
              '<a class="nav-drop-item" role="menuitem" href="products.html?category=' +
              encodeURIComponent(category.slug) +
              '">' +
              escapeHtml(category.name) +
              '</a>'
            );
          })
          .join('');

        menu.innerHTML =
          '<a class="nav-drop-item" role="menuitem" href="products.html">All categories</a>' +
          items +
          '<a class="nav-drop-more" href="products.html">View all products →</a>';
      })
      .catch(function () {
        /* Keep the static “All Categories” entry. */
      });
  }

  function initHeaderSearch() {
    var form = $('#header-search-form');
    var input = $('#search-input');
    var clear = $('#clear-search');
    if (!form || !input) return;

    var page = document.body.getAttribute('data-page');

    function syncClearButton() {
      if (clear) clear.hidden = input.value.trim().length === 0;
    }

    syncClearButton();
    input.addEventListener('input', syncClearButton);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var query = input.value.trim();

      if (page === 'products') {
        document.dispatchEvent(
          new CustomEvent('shopsmart:search', { detail: { query: query } })
        );
      } else {
        window.location.href =
          'products.html' + (query ? '?q=' + encodeURIComponent(query) : '');
      }
    });

    if (clear) {
      clear.addEventListener('click', function () {
        input.value = '';
        syncClearButton();
        input.focus();
        if (page === 'products') {
          document.dispatchEvent(
            new CustomEvent('shopsmart:search', { detail: { query: '' } })
          );
        }
      });
    }
  }

  function initAccountNav() {
    if (window.Auth && typeof window.Auth.syncNav === 'function') {
      window.Auth.syncNav();
    }
  }

  function initCartBadge() {
    if (window.Cart && typeof window.Cart.updateBadge === 'function') {
      window.Cart.updateBadge();
    }
  }

  function initNewsletter() {
    var form = $('#newsletter-form');
    if (!form) return;

    var input = $('#newsletter-email');
    var message = $('#newsletter-message');

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var email = input.value.trim();
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

      if (!valid) {
        input.setAttribute('aria-invalid', 'true');
        message.hidden = false;
        message.classList.add('is-error');
        message.textContent = 'Please enter a valid email address.';
        input.focus();
        return;
      }

      input.removeAttribute('aria-invalid');
      message.hidden = false;
      message.classList.remove('is-error');
      message.textContent =
        'You are on the list. Look out for our next edit.';
      form.reset();
      toast('Subscribed with ' + email + '.');
    });
  }

  function initFooterYear() {
    var year = $('#footer-year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /** Swap broken product images for a neutral placeholder instead of a broken icon. */
  function initImageFallback() {
    document.addEventListener(
      'error',
      function (event) {
        var image = event.target;
        if (!image || image.tagName !== 'IMG' || image.dataset.fallback) return;
        image.dataset.fallback = 'true';
        image.src =
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">' +
              '<rect width="100%" height="100%" fill="#f1eee7"/>' +
              '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9a958a" font-family="Arial, sans-serif" font-size="18">ShopSmart</text>' +
              '</svg>'
          );
      },
      true
    );
  }

  /* ------------------------------------------------------------------------
     Initialisation
     ------------------------------------------------------------------------ */

  function init() {
    initMobileMenu();
    initCategoriesDropdown();
    initHeaderSearch();
    initAccountNav();
    initCartBadge();
    initNewsletter();
    initFooterYear();
    initImageFallback();
  }

  window.App = {
    $: $,
    $$: $$,
    formatCurrency: formatCurrency,
    formatCount: formatCount,
    escapeHtml: escapeHtml,
    getParam: getParam,
    titleFromSlug: titleFromSlug,
    normalizeCategories: normalizeCategories,
    originalPrice: originalPrice,
    renderStars: renderStars,
    debounce: debounce,
    toast: toast,
    setButtonLoading: setButtonLoading,
    skeletonCard: skeletonCard,
    skeletonGrid: skeletonGrid,
    renderProductCard: renderProductCard,
    getCategories: getCategories,
    ShopData: ShopData
  };

  document.addEventListener('DOMContentLoaded', init);
})();
