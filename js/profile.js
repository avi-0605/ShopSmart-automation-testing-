/* ==========================================================================
   ShopSmart — Profile
   ========================================================================== */

(function () {
  'use strict';

  var els = {};

  var PROFILE_FIELDS = [
    'id',
    'username',
    'email',
    'firstName',
    'lastName',
    'gender',
    'image',
    'age',
    'phone',
    'birthDate',
    'address',
    'company'
  ];

  /** Only keep profile fields — never persist the extra demo fields from /auth/me. */
  function pickProfileFields(source) {
    var picked = {};
    PROFILE_FIELDS.forEach(function (key) {
      if (source && source[key] !== undefined && source[key] !== null) {
        picked[key] = source[key];
      }
    });
    return picked;
  }

  function text(id, value) {
    var element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function renderMini(user) {
    text('profile-id', user.id !== undefined ? String(user.id) : '—');
    text(
      'profile-gender',
      user.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : '—'
    );
    text('profile-session', 'Demo');
  }

  function renderAddress(user) {
    var address = user.address;
    var container = document.getElementById('profile-address');

    if (!container) return;

    if (!address || !address.address) {
      container.innerHTML =
        '<p class="profile-note">This demo account does not include a saved address. Shipping details are collected at checkout.</p>';
      return;
    }

    container.innerHTML =
      '<p class="profile-address">' +
      '<strong>' +
      App.escapeHtml(user.firstName + ' ' + user.lastName) +
      '</strong><br />' +
      App.escapeHtml(address.address) +
      '<br />' +
      App.escapeHtml(address.city || '') +
      (address.state ? ', ' + App.escapeHtml(address.state) : '') +
      ' ' +
      App.escapeHtml(address.postalCode || '') +
      '<br />' +
      App.escapeHtml(address.country || '') +
      '</p>';
  }

  function renderUser(user) {
    if (!user) return;

    var fullName =
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      user.username ||
      'ShopSmart customer';

    text('profile-name', fullName);
    text('profile-username', user.username ? '@' + user.username : '');
    text('profile-username-field', user.username || '—');
    text('profile-first-name', user.firstName || '—');
    text('profile-last-name', user.lastName || '—');
    text('profile-email-field', user.email || '—');
    text('profile-phone', user.phone || 'Not provided by demo API');

    var email = document.getElementById('profile-email');
    if (email) {
      email.textContent = user.email || 'No email available';
      email.href = user.email ? 'mailto:' + user.email : '#';
    }

    var image = document.getElementById('profile-image');
    if (image) {
      image.src =
        user.image ||
        'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="100%" height="100%" fill="#f1eee7"/></svg>'
          );
      image.alt = fullName + ' profile picture';
    }

    renderMini(user);
    renderAddress(user);
  }

  function showGuest() {
    if (els.guest) els.guest.hidden = false;
    if (els.content) els.content.hidden = true;
  }

  function showContent() {
    if (els.guest) els.guest.hidden = true;
    if (els.content) els.content.hidden = false;
  }

  function showWarning(message) {
    if (!els.warning) return;
    els.warning.hidden = false;
    els.warning.textContent = message;
  }

  async function init() {
    if (!document.getElementById('profile-content')) return;

    els.guest = document.getElementById('profile-guest');
    els.content = document.getElementById('profile-content');
    els.warning = document.getElementById('profile-warning');

    var session = Auth.get();

    if (!session) {
      showGuest();
      return;
    }

    showContent();
    renderUser(session.user);

    try {
      var fresh = await Api.getCurrentUser(session.token);
      var merged = Object.assign(
        {},
        session.user,
        pickProfileFields(fresh)
      );

      Auth.save({
        token: session.token,
        user: merged,
        loggedInAt: session.loggedInAt
      });

      renderUser(merged);
      Auth.syncNav();

      if (els.warning) els.warning.hidden = true;
    } catch (error) {
      if (error && error.status === 401) {
        showWarning(
          'Your demo session has expired, so live details could not be refreshed. The details saved on this device are shown below — sign in again for a fresh session.'
        );
      } else {
        showWarning(
          'Your profile could not be refreshed from DummyJSON right now. Showing the details saved on this device.'
        );
      }
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
