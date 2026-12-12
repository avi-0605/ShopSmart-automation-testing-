/* ==========================================================================
   ShopSmart — User listing
   ========================================================================== */

(function () {
  'use strict';

  var PAGE_SIZE = 24;
  var state = { skip: 0, total: 0, loading: false, users: [] };

  var els = {};

  function userCard(user) {
    var name =
      [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
    var city =
      user.address && user.address.city ? user.address.city : '';
    var country =
      user.address && user.address.country ? user.address.country : '';
    var location = [city, country].filter(Boolean).join(', ');
    var company = user.company ? user.company.name : '';

    return (
      '<article class="user-card" data-testid="user-card" data-user-id="' +
      App.escapeHtml(String(user.id)) +
      '">' +
      '<div class="user-head">' +
      '<img class="user-avatar" src="' +
      App.escapeHtml(user.image || '') +
      '" alt="' +
      App.escapeHtml(name) +
      '" width="54" height="54" loading="lazy" />' +
      '<div>' +
      '<h2 class="user-name">' +
      App.escapeHtml(name) +
      '</h2>' +
      '<p class="user-username">@' +
      App.escapeHtml(user.username || '') +
      '</p>' +
      '</div>' +
      '<span class="user-tag">' +
      App.escapeHtml(user.gender || 'member') +
      '</span>' +
      '</div>' +
      '<a class="user-email" href="mailto:' +
      App.escapeHtml(user.email || '') +
      '">' +
      App.escapeHtml(user.email || '') +
      '</a>' +
      '<ul class="user-meta">' +
      (location
        ? '<li><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg><span>' +
          App.escapeHtml(location) +
          '</span></li>'
        : '') +
      (user.phone
        ? '<li><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4h2.2c.7 0 1.3.5 1.4 1.2l.7 3a1.5 1.5 0 0 1-.7 1.6l-1.4.8a12 12 0 0 0 5.7 5.7l.8-1.4a1.5 1.5 0 0 1 1.6-.7l3 .7c.7.2 1.2.7 1.2 1.4v2.2c0 .8-.7 1.5-1.5 1.5A15.5 15.5 0 0 1 4 5.5Z"/></svg><span>' +
          App.escapeHtml(user.phone) +
          '</span></li>'
        : '') +
      (company
        ? '<li><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-5h6v5M8 10h.01M12 10h.01M16 10h.01"/></svg><span>' +
          App.escapeHtml(company) +
          '</span></li>'
        : '') +
      '<li><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg><span>' +
      (user.age ? App.escapeHtml(String(user.age)) + ' years old' : 'Community member') +
      '</span></li>' +
      '</ul>' +
      '</article>'
    );
  }

  function setLoading(loading) {
    state.loading = loading;

    if (loading) {
      els.error.hidden = true;
      els.loadMore.disabled = true;
      els.loadMore.setAttribute('aria-busy', 'true');
      if (state.skip === 0) {
        els.grid.innerHTML = new Array(7).join(App.skeletonCard());
      } else {
        els.loadMore.innerHTML =
          '<span class="spinner" aria-hidden="true"></span><span>Loading users…</span>';
      }
    } else {
      els.loadMore.disabled = false;
      els.loadMore.removeAttribute('aria-busy');
      els.loadMore.innerHTML = 'Load more members';
    }
  }

  function showError() {
    if (els.grid) els.grid.innerHTML = '';
    if (els.count) els.count.textContent = 'Members unavailable';
    els.error.hidden = false;
    els.errorMessage.textContent =
      'We could not load the community list right now. Check your connection and try again.';
  }

  async function loadUsers(reset) {
    if (state.loading) return;

    if (reset) {
      state.skip = 0;
      state.users = [];
      if (els.grid) els.grid.innerHTML = '';
    }

    setLoading(true);
    els.error.hidden = true;

    try {
      var data = await Api.getUsers({ limit: PAGE_SIZE, skip: state.skip });
      var users = Array.isArray(data.users) ? data.users : [];

      state.total = typeof data.total === 'number' ? data.total : users.length;
      state.users = state.users.concat(users);

      if (reset) {
        els.grid.innerHTML = users.map(userCard).join('');
      } else {
        els.grid.insertAdjacentHTML('beforeend', users.map(userCard).join(''));
      }

      state.skip += users.length;

      if (els.count) {
        els.count.textContent =
          App.formatCount(state.total) +
          (state.total === 1 ? ' community member' : ' community members');
      }

      els.loadMore.hidden = state.skip >= state.total || users.length === 0;

      if (reset && !users.length) {
        els.grid.innerHTML =
          '<div class="state-panel grid-state"><h2>No members found</h2><p>The user API returned no records.</p></div>';
      }
    } catch (error) {
      showError();
    } finally {
      setLoading(false);
    }
  }

  function init() {
    els.grid = document.getElementById('users-grid');
    if (!els.grid) return;

    els.error = document.getElementById('users-error');
    els.errorMessage = document.getElementById('users-error-message');
    els.retry = document.getElementById('retry-users');
    els.loadMore = document.getElementById('load-more-users');
    els.count = document.getElementById('users-count');

    els.retry.addEventListener('click', function () {
      loadUsers(true);
    });

    els.loadMore.addEventListener('click', function () {
      loadUsers(false);
    });

    loadUsers(true);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
