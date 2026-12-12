/* ==========================================================================
   ShopSmart — API layer
   All DummyJSON requests go through this file. Pages never call fetch directly.
   ========================================================================== */

(function () {
  'use strict';

  var BASE_URL = 'https://dummyjson.com';

  /**
   * Error type used for every failed API call.
   * status === 0 means the request never reached the server.
   */
  class ApiError extends Error {
    constructor(message, status) {
      super(message);
      this.name = 'ApiError';
      this.status = status || 0;
    }
  }

  /**
   * Reusable fetch wrapper with:
   *  - JSON headers
   *  - timeout handling
   *  - HTTP status validation
   *  - friendly error messages
   */
  async function request(path, options) {
    options = options || {};

    var headers = { Accept: 'application/json' };
    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }
    if (options.token) {
      headers.Authorization = 'Bearer ' + options.token;
    }

    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, options.timeout || 20000);

    var response;
    try {
      response = await fetch(BASE_URL + path, {
        method: options.method || 'GET',
        headers: headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
        cache: 'no-store'
      });
    } catch (error) {
      clearTimeout(timer);
      if (error && error.name === 'AbortError') {
        throw new ApiError('The request took too long. Please try again.', 0);
      }
      throw new ApiError(
        'Network error. Please check your internet connection and try again.',
        0
      );
    }
    clearTimeout(timer);

    var data = null;
    try {
      data = await response.json();
    } catch (error) {
      data = null;
    }

    if (!response.ok) {
      var message =
        (data && (data.message || data.error)) ||
        'Request failed with status ' + response.status + '.';
      throw new ApiError(message, response.status);
    }

    if (data === null) {
      throw new ApiError('The server returned an unexpected response.', 0);
    }

    return data;
  }

  /** Builds the querystring used by product endpoints. */
  function productQuery(params) {
    params = params || {};
    var query = new URLSearchParams();

    if (typeof params.limit === 'number') query.set('limit', String(params.limit));
    if (typeof params.skip === 'number' && params.skip > 0) {
      query.set('skip', String(params.skip));
    }
    if (params.sortBy) {
      query.set('sortBy', params.sortBy);
      query.set('order', params.order === 'desc' ? 'desc' : 'asc');
    }
    if (params.select) query.set('select', params.select);

    return query.toString();
  }

  var Api = {
    ApiError: ApiError,

    /** GET /products */
    getProducts: function (params) {
      return request('/products?' + productQuery(params));
    },

    /** GET /products/{id} */
    getProduct: function (id) {
      return request('/products/' + encodeURIComponent(id));
    },

    /** GET /products/categories */
    getCategories: function () {
      return request('/products/categories');
    },

    /** GET /products/category/{category} */
    getCategoryProducts: function (category, params) {
      return request(
        '/products/category/' +
          encodeURIComponent(category) +
          '?' +
          productQuery(params)
      );
    },

    /** GET /products/search?q={query} */
    searchProducts: function (query, params) {
      var extra = productQuery(params);
      return request(
        '/products/search?q=' +
          encodeURIComponent(query) +
          (extra ? '&' + extra : '')
      );
    },

    /** POST /auth/login */
    login: function (username, password, expiresInMins) {
      return request('/auth/login', {
        method: 'POST',
        body: {
          username: username,
          password: password,
          expiresInMins: expiresInMins || 60
        }
      });
    },

    /** GET /auth/me (requires the bearer token) */
    getCurrentUser: function (token) {
      return request('/auth/me', { token: token });
    },

    /** GET /users */
    getUsers: function (params) {
      params = params || {};
      var query = new URLSearchParams({
        limit: String(typeof params.limit === 'number' ? params.limit : 24),
        skip: String(typeof params.skip === 'number' ? params.skip : 0)
      });
      if (params.select) query.set('select', params.select);
      return request('/users?' + query.toString());
    },

    /** GET /users/{id} */
    getUser: function (id) {
      return request('/users/' + encodeURIComponent(id));
    },

    /** GET /carts — demo carts, useful for API health checks. */
    getCarts: function (params) {
      params = params || {};
      var query = new URLSearchParams({
        limit: String(typeof params.limit === 'number' ? params.limit : 10),
        skip: String(typeof params.skip === 'number' ? params.skip : 0)
      });
      return request('/carts?' + query.toString());
    },

    /**
     * POST /carts/add
     * DummyJSON only simulates writes: the response echoes the cart but it is
     * not stored on their server. LocalStorage remains our source of truth.
     */
    addCart: function (payload) {
      return request('/carts/add', { method: 'POST', body: payload });
    }
  };

  window.Api = Api;
  window.ApiError = ApiError;
})();
