const { defineConfig } = require('cypress');

/**
 * ShopSmart - Cypress configuration.
 * The Application Under Test (AUT) is the local static server on port 8000.
 * Start it first:  python3 -m http.server 8000  (from the project root)
 */
module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://127.0.0.1:8000',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',

    // Desktop viewport, same size the Selenium suite uses.
    viewportWidth: 1440,
    viewportHeight: 900,

    // DummyJSON is a public API, so allow generous time for the real network call.
    defaultCommandTimeout: 15000,
    responseTimeout: 30000,
    pageLoadTimeout: 60000,

    // Keep evidence small: no videos, screenshots only when the test fails
    // (plus the explicit cy.screenshot() evidence call inside TC07).
    video: false,
    screenshotOnRunFailure: true
  }
});
