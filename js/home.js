/* ==========================================================================
   ShopSmart — Homepage
   ========================================================================== */

(function () {
  'use strict';

  var FEATURED_CATEGORY_COUNT = 6;
  var ROW_SIZE = 4;
  var ARROW_ICON =
    '<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function categoryCard(category) {
    return (
      '<a class="category-card" href="products.html?category=' +
      encodeURIComponent(category.slug) +
      '" data-category-slug="' +
      App.escapeHtml(category.slug) +
      '">' +
      '<div class="category-media"><div class="category-fallback">' +
      App.escapeHtml(category.name.charAt(0)) +
      '</div></div>' +
      '<span class="category-name">' +
      App.escapeHtml(category.name) +
      '</span>' +
      '<span class="category-link">Shop now ' +
      ARROW_ICON +
      '</span>' +
      '</a>'
    );
  }

  function categorySkeleton() {
    return (
      '<div class="category-card" aria-hidden="true">' +
      '<div class="skeleton category-media"></div>' +
      '<div class="skeleton skeleton-line w-70"></div>' +
      '<div class="skeleton skeleton-line w-45"></div>' +
      '</div>'
    );
  }

  function showGridError(grid, message, retry) {
    grid.setAttribute('aria-busy', 'false');
    grid.innerHTML =
      '<div class="state-panel state-panel--error grid-state">' +
      '<div class="state-icon" aria-hidden="true">!</div>' +
      '<h3>Something went wrong</h3>' +
      '<p>' +
      App.escapeHtml(message) +
      '</p>' +
      '<button class="btn btn-outline btn-sm" type="button" data-retry>Try again</button>' +
      '</div>';

    var button = grid.querySelector('[data-retry]');
    if (button) button.addEventListener('click', retry);
  }

  /* ------------------------------------------------------------------------
     Categories
     ------------------------------------------------------------------------ */

  function initCategories() {
    var grid = document.getElementById('category-grid');
    if (!grid) return;

    grid.setAttribute('aria-busy', 'true');
    grid.innerHTML = new Array(FEATURED_CATEGORY_COUNT + 1).join(categorySkeleton());

    App.getCategories()
      .then(function (categories) {
        var featured = categories.slice(0, FEATURED_CATEGORY_COUNT);
        if (!featured.length) {
          throw new Error('No categories were returned.');
        }

        grid.innerHTML = featured.map(categoryCard).join('');
        grid.setAttribute('aria-busy', 'false');

        return Promise.allSettled(
          featured.map(function (category) {
            return Api.getCategoryProducts(category.slug, { limit: 1 });
          })
        ).then(function (picks) {
          var cards = grid.querySelectorAll('.category-card');
          picks.forEach(function (result, index) {
            if (result.status !== 'fulfilled') return;
            var product =
              result.value && result.value.products
                ? result.value.products[0]
                : null;
            var media = cards[index]
              ? cards[index].querySelector('.category-media')
              : null;
            if (!product || !media || !product.thumbnail) return;

            var image = document.createElement('img');
            image.src = product.thumbnail;
            image.alt = featured[index].name;
            image.loading = 'lazy';
            media.innerHTML = '';
            media.appendChild(image);
          });
        });
      })
      .catch(function () {
        showGridError(
          grid,
          'Categories could not be loaded right now. Please try again.',
          initCategories
        );
      });
  }

  /* ------------------------------------------------------------------------
     Product rows
     ------------------------------------------------------------------------ */

  function loadRow(gridId, loader) {
    var grid = document.getElementById(gridId);
    if (!grid) return;

    grid.setAttribute('aria-busy', 'true');
    App.skeletonGrid(grid, ROW_SIZE);

    loader()
      .then(function (data) {
        var products = (data && data.products ? data.products : []).slice(
          0,
          ROW_SIZE
        );

        if (!products.length) {
          throw new Error('No products were returned.');
        }

        grid.innerHTML = products.map(App.renderProductCard).join('');
        grid.setAttribute('aria-busy', 'false');
      })
      .catch(function () {
        showGridError(
          grid,
          'We could not load these products. Please try again.',
          function () {
            loadRow(gridId, loader);
          }
        );
      });
  }

  function initRows() {
    loadRow('trending-grid', function () {
      return Api.getProducts({ limit: ROW_SIZE, sortBy: 'rating', order: 'desc' });
    });

    loadRow('best-sellers-grid', function () {
      return Api.getProducts({
        limit: ROW_SIZE,
        skip: 12,
        sortBy: 'rating',
        order: 'desc'
      });
    });

    loadRow('offers-grid', function () {
      return Api.getProducts({
        limit: ROW_SIZE,
        sortBy: 'discountPercentage',
        order: 'desc'
      });
    });

    loadRow('new-arrivals-grid', function () {
      return Api.getProducts({ limit: ROW_SIZE, sortBy: 'id', order: 'desc' });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCategories();
    initRows();
  });
})();
