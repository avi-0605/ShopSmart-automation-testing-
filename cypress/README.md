# ShopSmart — Cypress E2E tests (STQA Project 39)

One end-to-end scenario: **TC07 – Product Search**.
The app under test is the ShopSmart frontend, served from `http://127.0.0.1:8000`.
Product data comes from the real DummyJSON API (`https://dummyjson.com`).

## Folder layout

```text
cypress/
├── package.json                npm project + Cypress dependency
├── cypress.config.js           baseUrl, timeouts, screenshot settings
├── cypress/
│   ├── e2e/
│   │   └── product-search.cy.js   TC07 test
│   └── support/
│       └── e2e.js                 custom command waitForCatalogue()
└── evidence/
    └── cypress-run-log.txt        real output of the last run
```

Cypress also writes screenshots to `cypress/screenshots/` and (on failure) videos
are disabled in the config to keep the evidence small.

## One-time installation

From the project root (`ShopSmart`):

```bash
cd cypress
npm install
```

This downloads Cypress (about 300 MB) into `cypress/node_modules`.

## How to run

1. Start the website in **Terminal 1** from the project root:

   ```bash
   python3 -m http.server 8000
   ```

2. Run the test in **Terminal 2**:

   ```bash
   cd cypress
   npx cypress run --spec cypress/e2e/product-search.cy.js
   ```

   Useful variants:

   ```bash
   npx cypress run --spec cypress/e2e/product-search.cy.js --headed   # see the browser
   npx cypress open                                                   # interactive UI
   npm test                                                           # all specs
   ```

3. Expected result:

   ```text
   ✓ TC07 - searching for "phone" shows matching products on the catalogue page
   1 passing
   ```

4. Screenshot evidence is saved to:

   ```text
   cypress/cypress/screenshots/product-search.cy.js/TC07-product-search-results.png
   ```

## What TC07 checks

| # | Check |
| --- | --- |
| 1 | Homepage opens and the header search box is visible |
| 2 | User types `phone` and the input holds the value |
| 3 | Submitting the search opens `products.html` with `?q=phone` |
| 4 | The product grid finishes loading (`aria-busy="false"`, no stuck skeletons) |
| 5 | Heading is "Search results" and the subtitle names the query |
| 6 | At least one product card is displayed |
| 7 | The counter text is "Showing X of Y products" and the card count matches (12 per page) |
| 8 | Every card has a non-empty title; at least one title contains "phone" |
| 9 | The UI total equals the total returned by the DummyJSON API (`cy.request` cross-check) |
| 10 | Every card shows a `$0.00` price and links to `product-details.html?id=<id>` |
| 11 | A screenshot of the results is saved as evidence |

Why "at least one title contains phone": DummyJSON searches the title **and** the
description, brand and category. A correct match such as "Oppo A57" has no
"phone" in its title, so requiring every title to contain the word would be a
false expectation.

## Notes

- The machine must be online: the page calls the live DummyJSON API.
- If the site is not running, Cypress fails with `cy.visit() failed trying to load`.
- The first Cypress launch on a new Mac may ask for screen-recording permission
  only when videos are enabled. Videos are off, so no permission is needed.
