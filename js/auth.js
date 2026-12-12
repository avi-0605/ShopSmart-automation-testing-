/* ==========================================================================
   ShopSmart — Demo authentication (DummyJSON)
   The token is only stored in LocalStorage for this educational demo.
   It is never rendered anywhere in the UI.
   ========================================================================== */

(function () {
  'use strict';

  var AUTH_KEY = 'shopsmart_auth';
  var ALLOWED_REDIRECTS = [
    'index.html',
    'products.html',
    'product-details.html',
    'cart.html',
    'checkout.html',
    'profile.html',
    'users.html'
  ];

  var EYE_ICON =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>';

  var EYE_OFF_ICON =
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16"/><path d="M9.9 5.9A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 4.1"/><path d="M6.1 7.2A16.7 16.7 0 0 0 2.5 12S6 18.5 12 18.5a9.7 9.7 0 0 0 4.1-.9"/><path d="M10.2 10.4a2.6 2.6 0 0 0 3.5 3.5"/></svg>';

  /* ------------------------------------------------------------------------
     Session storage
     ------------------------------------------------------------------------ */

  function readSession() {
    try {
      var raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      var session = JSON.parse(raw);
      if (!session || !session.token || !session.user) return null;
      return session;
    } catch (error) {
      return null;
    }
  }

  function saveSession(session) {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      return true;
    } catch (error) {
      App.toast('Your browser blocked local storage, so the session could not be kept.', 'error');
      return false;
    }
  }

  function clearSession() {
    localStorage.removeItem(AUTH_KEY);
  }

  var Auth = {
    get: readSession,
    isLoggedIn: function () {
      return Boolean(readSession());
    },
    user: function () {
      var session = readSession();
      return session ? session.user : null;
    },
    token: function () {
      var session = readSession();
      return session ? session.token : null;
    },
    save: saveSession,
    clear: clearSession
  };

  /** Keeps the header account links and label in sync with the session. */
  Auth.syncNav = function () {
    var session = readSession();
    var accountLink = document.getElementById('account-link');
    var label = document.getElementById('account-label');
    var mobileLink = document.getElementById('mobile-account-link');

    if (accountLink) {
      accountLink.href = session ? 'profile.html' : 'login.html';
      accountLink.setAttribute(
        'aria-label',
        session ? 'Open your profile' : 'Sign in to your account'
      );
    }

    if (label) {
      label.textContent = session
        ? session.user.firstName || session.user.username || 'Account'
        : 'Sign in';
    }

    if (mobileLink) {
      mobileLink.href = session ? 'profile.html' : 'login.html';
      mobileLink.textContent = session ? 'My profile' : 'Sign in';
    }
  };

  window.Auth = Auth;

  /* ------------------------------------------------------------------------
     Login page
     ------------------------------------------------------------------------ */

  function setFieldError(input, errorElement, message) {
    if (!input || !errorElement) return;
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      errorElement.hidden = false;
      errorElement.textContent = message;
    } else {
      input.removeAttribute('aria-invalid');
      errorElement.hidden = true;
      errorElement.textContent = '';
    }
  }

  function showFormError(box, message) {
    if (!box) return;
    if (!message) {
      box.hidden = true;
      box.textContent = '';
      return;
    }
    box.hidden = false;
    box.textContent = message;
  }

  function safeRedirect() {
    var requested = new URLSearchParams(window.location.search).get('redirect');
    if (!requested) return 'profile.html';

    var base = requested.split('?')[0];
    if (ALLOWED_REDIRECTS.indexOf(base) === -1) return 'profile.html';
    return requested;
  }

  function initLoginPage() {
    var form = document.getElementById('login-form');
    if (!form) return;

    var usernameInput = document.getElementById('login-username');
    var passwordInput = document.getElementById('login-password');
    var usernameError = document.getElementById('username-error');
    var passwordError = document.getElementById('password-error');
    var errorBox = document.getElementById('login-error');
    var submitButton = document.getElementById('login-button');
    var toggleButton = document.getElementById('toggle-password');
    var demoButton = document.getElementById('use-demo');
    var signedInNote = document.getElementById('login-signed-in');

    var session = readSession();
    if (session && signedInNote) {
      var name = session.user.firstName || session.user.username || 'there';
      signedInNote.hidden = false;
      signedInNote.innerHTML =
        'You are already signed in as <strong>' +
        App.escapeHtml(name) +
        '</strong>. <a href="profile.html">Open your profile</a> or sign in with another demo account.';
    }

    if (toggleButton && passwordInput) {
      toggleButton.addEventListener('click', function () {
        var showing = passwordInput.type === 'text';
        passwordInput.type = showing ? 'password' : 'text';
        toggleButton.innerHTML = showing ? EYE_ICON : EYE_OFF_ICON;
        toggleButton.setAttribute(
          'aria-label',
          showing ? 'Show password' : 'Hide password'
        );
        toggleButton.setAttribute('aria-pressed', String(!showing));
      });
    }

    if (demoButton) {
      demoButton.addEventListener('click', function () {
        usernameInput.value = 'emilys';
        passwordInput.value = 'emilyspass';
        setFieldError(usernameInput, usernameError, '');
        setFieldError(passwordInput, passwordError, '');
        showFormError(errorBox, '');
        usernameInput.focus();
      });
    }

    usernameInput.addEventListener('input', function () {
      setFieldError(usernameInput, usernameError, '');
      showFormError(errorBox, '');
    });

    passwordInput.addEventListener('input', function () {
      setFieldError(passwordInput, passwordError, '');
      showFormError(errorBox, '');
    });

    form.addEventListener('submit', async function (event) {
      event.preventDefault();

      var username = usernameInput.value.trim();
      var password = passwordInput.value;
      var valid = true;

      setFieldError(usernameInput, usernameError, '');
      setFieldError(passwordInput, passwordError, '');
      showFormError(errorBox, '');

      if (!username) {
        setFieldError(usernameInput, usernameError, 'Please enter your username.');
        valid = false;
      }

      if (!password) {
        setFieldError(passwordInput, passwordError, 'Please enter your password.');
        valid = false;
      }

      if (!valid) {
        (username ? passwordInput : usernameInput).focus();
        return;
      }

      App.setButtonLoading(submitButton, true, 'Signing in…');

      try {
        var data = await Api.login(username, password, 60);

        if (!data || !data.accessToken) {
          throw new Error('The login response did not include a token.');
        }

        Auth.save({
          token: data.accessToken,
          user: {
            id: data.id,
            username: data.username,
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            gender: data.gender,
            image: data.image
          },
          loggedInAt: Date.now()
        });

        Auth.syncNav();
        App.toast('Welcome back, ' + (data.firstName || data.username) + '.');
        window.setTimeout(function () {
          window.location.href = safeRedirect();
        }, 350);
      } catch (error) {
        var message;
        if (error.status === 400 || error.status === 401) {
          message =
            'Incorrect username or password. Try the demo account: emilys / emilyspass.';
        } else if (error.status === 0) {
          message =
            'Unable to reach the sign-in service. Check your connection and try again.';
        } else {
          message =
            'Sign in failed (' + (error.message || 'unknown error') + '). Please try again.';
        }
        showFormError(errorBox, message);
        App.setButtonLoading(submitButton, false);
        passwordInput.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Logout (available from the profile page)
     ------------------------------------------------------------------------ */

  document.addEventListener('click', function (event) {
    var button = event.target.closest('#logout-button');
    if (!button) return;

    clearSession();
    Auth.syncNav();
    App.toast('You have been signed out.');
    window.setTimeout(function () {
      window.location.href = 'index.html';
    }, 250);
  });

  document.addEventListener('DOMContentLoaded', function () {
    initLoginPage();
    Auth.syncNav();
  });
})();
