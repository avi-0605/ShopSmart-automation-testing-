/**
 * STQA Project 39 - ShopSmart (DummyJSON)
 * TC07 - Product Search end-to-end scenario (Cypress)
 *
 * Flow: open the ShopSmart homepage -> type "phone" in the header search ->
 * submit -> products.html opens with the query -> matching products are shown.
 *
 * Note on the assertion "names match the query":
 * DummyJSON /products/search searches the title AND the description, brand and
 * category. So a result like "Oppo A57" is a correct match even though its
 * title does not contain the word "phone". Therefore we assert that:
 *   - at least one displayed title contains the query, and
 *   - the number of displayed cards matches the "Showing X of Y products" text,
 *   - every card shows a real title and a $ price.
 * This keeps the test truthful instead of forcing a false expectation.
 */

describe('TC07 - Product Search (ShopSmart)', () => {
  const query = 'phone';

  it('TC07 - searching for "phone" shows matching products on the catalogue page', () => {
    // 1. Application opens (homepage).
    cy.visit('/index.html');
    cy.title().should('contain', 'ShopSmart');
    cy.get('#search-input').should('be.visible');

    // 2. User enters a search query in the header search box.
    cy.get('#search-input').clear().type(query);
    cy.get('#search-input').should('have.value', query);

    // 3. User submits the search.
    cy.get('#search-button').click();

    // 4. The catalogue page opens with the query in the URL.
    cy.location('pathname').should('eq', '/products.html');
    cy.location('search').should('contain', 'q=' + query);

    // 5. The grid must finish loading (not stay on skeletons).
    cy.waitForCatalogue();

    // 6. Page heading and subtitle reflect the search.
    cy.get('#results-title').should('have.text', 'Search results');
    cy.get('#results-subtitle').should('contain.text', query);

    // 7. Matching products are displayed.
    cy.get('.product-card[data-product-id]').should('have.length.at.least', 1);

    // 8. Result counter is well formed and consistent with the number of cards.
    cy.get('#results-count')
      .invoke('text')
      .should('match', /Showing \d+ of \d+ products?/);

    cy.get('#results-count').then(($count) => {
      const match = $count.text().trim().match(/Showing (\d+) of (\d+) products?/);
      expect(match, 'results counter should contain "Showing X of Y"').to.not.be.null;

      const shown = Number(match[1]);
      const total = Number(match[2]);

      expect(total, 'API should return at least one matching product').to.be.greaterThan(0);
      expect(shown, 'shown count must not be bigger than total').to.be.at.most(total);

      // The page shows 12 products per batch.
      const expectedCards = Math.min(shown, 12);
      cy.get('.product-card[data-product-id]')
        .should('have.length', expectedCards)
        .and('be.visible');
    });

    // 10. At least one displayed product name matches the search query.
    cy.get('.product-card .product-title a')
      .should('have.length.at.least', 1)
      .then(($titles) => {
        const titles = [...$titles].map((el) => el.innerText.trim());

        titles.forEach((title) => {
          expect(title, 'every product card must show a title').to.not.equal('');
        });

        const matchingTitle = titles.find((title) =>
          title.toLowerCase().includes(query)
        );
        expect(
          matchingTitle,
          'at least one product title should contain "' + query + '"'
        ).to.exist;

        cy.log('Product titles shown: ' + titles.join(' | '));
      });

    // 10. Cross-check with the real API: the UI total must equal the API total.
    cy.request({
      method: 'GET',
      url: 'https://dummyjson.com/products/search',
      qs: { q: query, limit: 0 }
    }).then((response) => {
      expect(response.status, 'DummyJSON search request should return 200').to.eq(200);
      expect(response.body.products, 'API should return products').to.have.length.greaterThan(0);

      cy.get('#results-count')
        .invoke('text')
        .then((text) => {
          const apiTotal = response.body.total;
          expect(text, 'UI total must match the API total')
            .to.contain('of ' + apiTotal + ' product');
        });
    });

    // 11. Every card shows a price in dollars (results are real API data).
    cy.get('.product-card .price').each(($price) => {
      expect($price.text().trim()).to.match(/^\$\d+\.\d{2}$/);
    });

    // 12. Cards link to the product details page with a product id.
    cy.get('.product-card .product-title a')
      .first()
      .should('have.attr', 'href')
      .and('match', /product-details\.html\?id=\d+/);

    // Evidence for the report. `cypress run` saves both files automatically.
    // Cypress scrolls back to the top before a page screenshot, so the card grid
    // is captured as an element screenshot - that is where the names are visible.
    cy.get('.product-card .product-title a').first().should('be.visible');
    cy.get('#product-grid').screenshot('TC07-product-search-grid');
    cy.screenshot('TC07-product-search-results', { capture: 'viewport' });
  });
});
