/* ==========================================================================
   ShopSmart — Product listing
   Search + category filtering + sorting + Load More.
   ========================================================================== */

(function () {
  'use strict';

  var PAGE_SIZE = 12;
  var SORT_OPTIONS = ['featured', 'price-asc', 'price-desc', 'rating', 'discount'];

  var state = {
    query: '',
    category: '',
    sort: 'featured',
    products: [],
    visible: PAGE_SIZE,
    requestId: 0,
    categories: []
  };

  var els = {};

  /* ------------------------------------------------------------------------
     URL state
     ------------------------------------------------------------------------ */

  function readUrl() {
    var params = new URLSearchParams(window.location.search);

    state.query = (params.get('q') || '').trim();
    state.category = (params.get('category') || '').trim();

    var sort = params.get('sort') || 'featured';
    state.sort = SORT_OPTIONS.indexOf(sort) > -1 ? sort : 'featured';
    state.visible = PAGE_SIZE;
  }

  function writeUrl() {
    var params = new URLSearchParams();
    if (state.query) params.set('q', state.query);
    if (state.category) params.set('category', state.category);
    if (state.sort !== 'featured') params.set('sort', state.sort);

    var queryString = params.toString();

    try {
      window.history.replaceState(
        null,
        '',
        'products.html' + (queryString ? '?' + queryString : '')
      );
    } catch (error) {
      /* Some browsers block History API calls on file:// URLs. */
    }
  }

  function syncSearchInput() {
    var input = document.getElementById('search-input');
    if (!input) return;
    input.value = state.query;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /* ------------------------------------------------------------------------
     Categories
     ------------------------------------------------------------------------ */

  function categoryName(slug) {
    var match = state.categories.find(function (category) {
      return category.slug === slug;
    });
    return match ? match.name : App.titleFromSlug(slug);
  }

  function renderChips() {
    if (!els.categoryFilter) return;

    var chips =
      '<button class="chip' +
      (state.category ? '' : ' is-active') +
      '" type="button" data-category="" data-testid="category-all" aria-pressed="' +
      (!state.category).toString() +
      '">All Categories</button>';

    chips += state.categories
      .map(function (category) {
        var active = category.slug === state.category;
        return (
          '<button class="chip' +
          (active ? ' is-active' : '') +
          '" type="button" data-category="' +
          App.escapeHtml(category.slug) +
          '" aria-pressed="' +
          active.toString() +
          '">' +
          App.escapeHtml(category.name) +
          '</button>'
        );
      })
      .join('');

    els.categoryFilter.innerHTML = chips;
  }

  async function initCategories() {
    if (!els.categoryFilter) return;

    els.categoryFilter.innerHTML = new Array(7).join(
      '<span class="skeleton chip-skeleton" aria-hidden="true"></span>'
    );

    try {
      state.categories = await App.getCategories();

      if (
        state.category &&
        !state.categories.some(function (category) {
          return category.slug === state.category;
        })
      ) {
        state.category = '';
        writeUrl();
      }

      renderChips();
    } catch (error) {
      state.categories = [];
      renderChips();
      App.toast(
        'Categories could not be loaded. Showing all products for now.',
        'error'
      );
    }
  }

  /* ------------------------------------------------------------------------
     Loading & rendering
     ------------------------------------------------------------------------ */

  function setLoading(loading) {
    if (loading) {
      els.grid.hidden = false;
      els.grid.setAttribute('aria-busy', 'true');
      els.error.hidden = true;
      els.empty.hidden = true;
      els.loadMore.hidden = true;
      App.skeletonGrid(els.grid, 8);
      els.status.textContent = 'Loading products…';
    } else {
      els.status.textContent = '';
      els.grid.setAttribute('aria-busy', 'false');
    }
  }

  function showError(error) {
    els.grid.innerHTML = '';
    els.grid.hidden = true;
    els.empty.hidden = true;
    els.loadMore.hidden = true;
    els.error.hidden = false;

    var message =
      error && error.status === 0
        ? 'We could not reach the product service. Check your internet connection and try again.'
        : error && error.status === 404
          ? 'That category or search could not be found. Try a different filter.'
          : 'Products could not be loaded right now. Please try again in a moment.';

    els.errorMessage.textContent = message;
  }

  function applySort() {
    var products = state.products.slice();

    switch (state.sort) {
      case 'price-asc':
        products.sort(function (a, b) {
          return a.price - b.price;
        });
        break;
      case 'price-desc':
        products.sort(function (a, b) {
          return b.price - a.price;
        });
        break;
      case 'rating':
        products.sort(function (a, b) {
          return (b.rating || 0) - (a.rating || 0);
        });
        break;
      case 'discount':
        products.sort(function (a, b) {
          return (b.discountPercentage || 0) - (a.discountPercentage || 0);
        });
        break;
      default:
        /* “featured” keeps the order returned by the API. */
        break;
    }

    state.products = products;
  }

  function updateMeta() {
    var title = 'All products';
    var subtitle =
      'Browse the full DummyJSON catalogue — real API data, filters and sorting included.';
    var countText = '';

    if (state.query) {
      title = 'Search results';
      subtitle = 'Matches for “' + state.query + '” across the entire catalogue.';
    } else if (state.category) {
      title = categoryName(state.category);
      subtitle = 'Handpicked products from the ' + title + ' category.';
    }

    if (els.title) els.title.textContent = title;
    if (els.subtitle) els.subtitle.textContent = subtitle;
    document.title = title + ' · ShopSmart';

    if (!state.products.length) {
      els.count.textContent = '';
    } else {
      countText =
        'Showing ' +
        Math.min(state.visible, state.products.length) +
        ' of ' +
        state.products.length +
        (state.products.length === 1 ? ' product' : ' products');

      els.count.textContent = countText;
    }

    if (els.emptyMessage) {
      els.emptyMessage.textContent = state.query
        ? 'No products matched “' +
          state.query +
          '”. Try a broader term or clear the search.'
        : state.category
          ? 'There are no products in this category right now. Try another category.'
          : 'No products are available right now.';
    }

    if (els.emptyTitle) {
      els.emptyTitle.textContent = state.query
        ? 'No results found'
        : 'Nothing here yet';
    }
  }

  function renderResults() {
    var visibleProducts = state.products.slice(0, state.visible);

    els.grid.hidden = false;
    els.grid.innerHTML = visibleProducts.map(App.renderProductCard).join('');
    els.grid.setAttribute('aria-busy', 'false');

    els.empty.hidden = state.products.length > 0;
    els.error.hidden = true;

    els.loadMore.hidden = state.visible >= state.products.length;
    els.clearFilters.hidden = !(state.query || state.category || state.sort !== 'featured');

    updateMeta();
  }

  async function fetchProducts() {
    var requestId = ++state.requestId;

    setLoading(true);
    els.clearFilters.hidden = !(state.query || state.category || state.sort !== 'featured');

    try {
      var data;
      if (state.query) {
        data = await Api.searchProducts(state.query, { limit: 0 });
      } else if (state.category) {
        data = await Api.getCategoryProducts(state.category, { limit: 0 });
      } else {
        data = await Api.getProducts({ limit: 0 });
      }

      if (requestId !== state.requestId) return;

      state.products = Array.isArray(data.products) ? data.products.slice() : [];
      state.visible = PAGE_SIZE;
      applySort();
      setLoading(false);
      renderResults();
    } catch (error) {
      if (requestId !== state.requestId) return;
      state.products = [];
      setLoading(false);
      els.count.textContent = '';
      showError(error);
    }
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */

  function bindEvents() {
    els.categoryFilter.addEventListener('click', function (event) {
      var chip = event.target.closest('[data-category]');
      if (!chip) return;

      state.category = chip.getAttribute('data-category');
      state.query = '';
      state.visible = PAGE_SIZE;
      syncSearchInput();
      renderChips();
      writeUrl();
      fetchProducts();
    });

    els.sort.addEventListener('change', function () {
      state.sort = SORT_OPTIONS.indexOf(els.sort.value) > -1
        ? els.sort.value
        : 'featured';
      state.visible = PAGE_SIZE;
      applySort();
      renderResults();
      writeUrl();
    });

    els.loadMore.addEventListener('click', function () {
      state.visible += PAGE_SIZE;
      renderResults();
      var lastCard = els.grid.lastElementChild;
      if (lastCard) lastCard.scrollIntoView({ block: 'nearest' });
    });

    els.clearFilters.addEventListener('click', resetFilters);
    els.emptyReset.addEventListener('click', resetFilters);
    els.retry.addEventListener('click', fetchProducts);

    document.addEventListener('shopsmart:search', function (event) {
      state.query = (event.detail && event.detail.query) || '';
      state.category = '';
      state.visible = PAGE_SIZE;
      renderChips();
      writeUrl();
      fetchProducts();
    });
  }

  function resetFilters() {
    state.query = '';
    state.category = '';
    state.sort = 'featured';
    state.visible = PAGE_SIZE;
    els.sort.value = 'featured';
    syncSearchInput();
    renderChips();
    writeUrl();
    fetchProducts();
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */

  async function init() {
    els.grid = document.getElementById('product-grid');
    if (!els.grid) return;

    els.categoryFilter = document.getElementById('category-filter');
    els.sort = document.getElementById('sort-filter');
    els.loadMore = document.getElementById('load-more');
    els.clearFilters = document.getElementById('clear-filters');
    els.status = document.getElementById('catalog-status');
    els.error = document.getElementById('products-error');
    els.errorMessage = document.getElementById('products-error-message');
    els.retry = document.getElementById('retry-products');
    els.empty = document.getElementById('products-empty');
    els.emptyTitle = document.getElementById('empty-title');
    els.emptyMessage = document.getElementById('empty-message');
    els.emptyReset = document.getElementById('empty-reset');
    els.title = document.getElementById('results-title');
    els.subtitle = document.getElementById('results-subtitle');
    els.count = document.getElementById('results-count');

    readUrl();
    els.sort.value = state.sort;
    syncSearchInput();
    bindEvents();

    await initCategories();
    renderChips();
    await fetchProducts();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
