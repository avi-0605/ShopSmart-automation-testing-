// Loaded automatically before every spec file.
// Custom command used by the ShopSmart specs.

/**
 * Waits until the product catalogue has finished its DummyJSON request.
 * products.js sets aria-busy="true" while loading and "false" when done.
 */
Cypress.Commands.add('waitForCatalogue', () => {
  cy.get('#product-grid', { timeout: 30000 }).should('have.attr', 'aria-busy', 'false');
});
