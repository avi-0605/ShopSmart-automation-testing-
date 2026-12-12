# ShopSmart — Requirements Traceability Matrix (RTM)

**Project:** ShopSmart E-Commerce Website Testing (STQA Project 39)
**Application under test:** ShopSmart static storefront + live DummyJSON API
**Document version:** 1.0
**Test cycle date:** 11 December 2026
**Prepared by:** QA / STQA project team
**Status of this document:** Final for review (Phase 9)
**Application code or tests changed during this phase:** No

---

## 1. Purpose

This RTM links each requirement of ShopSmart to the test that checks it, the
result of that test, and any defect found. It answers three questions:

1. Which requirement does each test case cover?
2. Which requirements have no test yet?
3. Which requirements are affected by the open defects?

A requirement is **covered** only when an executed test asserts it. A test that
only reaches a page is not enough.

---

## 2. Requirement source

There is **no formal SRS or requirements spreadsheet** in this project. The
requirements below are taken from the two requirement sources that do exist:

| Source | Used for |
| --- | --- |
| `README.md` §4 "Features" | The functional capabilities the application promises |
| `README.md` §12 "Functional checklist for Step 1" | The behaviours the author states were verified during development |

Each requirement is given an ID (`REQ-01` … `REQ-24`) in this document. The ID is
a traceability label added for this report; it is **not** a requirement number
that already existed in the project. The wording is kept close to the README.

The JMeter plans test the DummyJSON **API**, not the ShopSmart user interface.
They are mapped only to the requirement whose data they exercise, and they are
marked "API layer only" in the notes.

---

## 3. Test assets in scope

| Test ID | Layer | Test file | What it runs |
| --- | --- | --- | --- |
| TC01 | UI (Selenium) | `selenium-framework/src/test/java/com/shopsmart/tests/LoginTest.java` | Valid login |
| TC02 | UI (Selenium) | `LoginTest.java` | Invalid login |
| TC03 | UI (Selenium) | `ProductTest.java` | Catalogue loading |
| TC04 | UI (Selenium) | `ProductTest.java` | Search + no-results |
| TC05 | UI (Selenium) | `ProductTest.java` | Category filtering |
| TC06 | UI (Selenium) | `CartTest.java` | Add to cart |
| TC07 | UI (Cypress) | `cypress/cypress/e2e/product-search.cy.js` | Search end to end |
| JM-P1 | API (JMeter) | `jmeter/product-load-test.jmx` | `GET /products` |
| JM-P2 | API (JMeter) | `jmeter/search-load-test.jmx` | `GET /products/search?q=phone` |
| JM-P3 | API (JMeter) | `jmeter/login-load-test.jmx` | `POST /auth/login` |

---

## 4. Test execution status

| Test ID | Last run | Result | Evidence |
| --- | --- | --- | --- |
| TC01 | 11-Dec-2026 | **Pass** | `selenium-framework/reports/ExtentReport.html` |
| TC02 | 11-Dec-2026 | **Pass** | `selenium-framework/reports/ExtentReport.html` |
| TC03 | 11-Dec-2026 | **Pass** | `selenium-framework/reports/ExtentReport.html` |
| TC04 | 11-Dec-2026 | **Pass** | `selenium-framework/reports/ExtentReport.html` |
| TC05 | 11-Dec-2026 | **Pass** | `selenium-framework/reports/ExtentReport.html` |
| TC06 | 11-Dec-2026 | **Pass** (after `explicitWait` raised to 30 s) | `selenium-framework/reports/ExtentReport.html` |
| TC07 | 11-Dec-2026 | **Pass** in 18 s | `cypress/evidence/cypress-run-log.txt` |
| JM-P1 | 11-Dec-2026 | **Pass** — 100/100 samples, 0 errors | `jmeter/results/product-load-test.jtl` |
| JM-P2 | 11-Dec-2026 | **Pass with 1 external timeout** — 99/100 correct, 0 assertion failures | `jmeter/results/search-load-test.jtl` |
| JM-P3 | 11-Dec-2026 | **Pass with 1 external timeout** — 99/100 correct, 0 assertion failures | `jmeter/results/login-load-test.jtl` |

The Selenium report contains **6 passed, 0 failed**. The two JMeter errors are
`java.net.SocketTimeoutException: Read timed out` on the public DummyJSON API
under 20 virtual users. Phase 8 already classed them as external, not
application, defects, so both API plans stay "Pass with external timeout".

`FrameworkSmokeTest.java` exists but is not listed in `testng.xml`. It has no
TC number and is not part of this matrix.

---

## 5. Requirements Traceability Matrix

Coverage status values:

- **Full** — an automated test asserts the whole requirement and passes.
- **Partial** — an automated test asserts part of the requirement.
- **None** — no automated test asserts this requirement.

| Req ID | Requirement | Source | Test case(s) | Execution | Coverage | Defect(s) | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ-01 | Every page has the shared header: logo, nav links, categories dropdown, global search, account link and live cart counter. | README §4 Storefront | TC01, TC03, TC04, TC06, TC07 | Pass | Partial | — | TC01 uses the account link, TC06 the cart badge, TC04/TC07 the search box. Logo, nav links and the categories dropdown are not asserted. |
| REQ-02 | Homepage shows the hero, 6 featured categories, trending/offers/best sellers/new arrivals rows, benefits, newsletter validation and footer. | README §4 Storefront | TC03 | Pass | Partial | — | Only `#category-grid` and `#trending-grid` are checked for visibility. The other rows, newsletter and footer are not tested. |
| REQ-03 | A query typed in the header search opens `products.html` with the query in the URL. | README §4 Catalogue | TC04, TC07 | Pass | Full | — | TC04 and TC07 both assert the URL contains the query. The tests submit with the search **button**, not the Enter key. |
| REQ-04 | The catalogue loads products from the API and shows a card with a product name and a `$` price for each item. | README §4 Catalogue; §12 | TC03, JM-P1 | Pass | Full | — | TC03 asserts a non-zero card count and a visible name + price for every card. JM-P1 confirms the product API (API layer only). "All 194 products" is not asserted. |
| REQ-05 | Each product card also shows image, brand, original price, discount badge, rating, **Add to Cart** and **View Details**. | README §4 Catalogue | TC07 | Pass | Partial | — | TC07 checks only the price format and the `product-details.html?id=` link. Image, brand, discount and rating are not asserted. |
| REQ-06 | Search results show the "Search results" heading, a subtitle with the query, matching products, and a "Showing X of Y" count that agrees with the cards and the API total. | README §4 Catalogue; §12 | TC04, TC07, JM-P2 | Pass | Full | — | TC04 checks heading and a matching title. TC07 checks subtitle, card count, counter format and the API total cross-check. JM-P2 confirms the search API (API layer only). |
| REQ-07 | A search with no matches shows 0 cards and a "no results" empty state. | README §4 Catalogue; §12 | TC04 | Pass | Full | — | Query `zzzznotfound123` returns 0 cards and `#products-empty`. |
| REQ-08 | Category selection updates the URL, marks the chip active, updates the heading, filters the products, and the opened product belongs to that category. | README §4 Catalogue; §12 | TC05 | Pass | Full | — | All five assertions are in TC05. The failure path of the category API is a separate requirement (REQ-12). |
| REQ-09 | Sorting works for price ascending, price descending, rating and discount. | README §4 Catalogue; §12 | — | Not run | **None** | — | No automated test. A one-off manual probe checked price-ascending only. |
| REQ-10 | **Load More** adds 12 more products per click and shows the remaining-result count. | README §4 Catalogue; §12 | — | Not run | **None** | — | No automated test. A one-off manual probe saw 12 → 24 of 194. |
| REQ-11 | The product grid shows loading skeletons while loading and a recoverable error panel with **Try again** on failure. | README §4 Catalogue; §12 | TC03, TC04, TC05, TC06, TC07 | Pass | Partial | BUG-003 | The tests wait for `aria-busy="false"`, so they prove loading ends. They do not assert the skeleton or the error panel. BUG-003 is in the loading state (stale counter). |
| REQ-12 | If the category request fails, the chip area shows a clear error and retry, keeps the active filter visible, and shows a true message. | README §4 Catalogue | — | Not run | **None** | BUG-004 | No committed test. Found by a temporary Cypress probe in Phase 8 and documented in the Defect Report. |
| REQ-13 | The product details page shows image gallery, title, brand, description, prices, discount, rating, category, SKU, stock and delivery information. | README §4 Product details | TC05, TC06 | Pass | Partial | — | TC05 checks the category name. TC06 checks a title and reads stock state. Gallery, SKU, description and delivery are not asserted. |
| REQ-14 | The details-page quantity stepper allows only 1 to min(stock, 99). | README §4 Product details; §12 | — | Not run | **None** | — | No automated test. Phase 8 probe checked a `stock = 1` product manually. |
| REQ-15 | A product with no stock cannot be added from any page, and cart quantity cannot pass the available stock. | README §4 Product details; §12 | TC06 | Pass | Partial | BUG-001 | TC06 only adds an **in-stock** product. It does not try an out-of-stock product. The catalogue-card path fails (BUG-001); the details page behaves correctly. |
| REQ-16 | Valid demo login (`emilys` / `emilyspass`) redirects to the profile and shows the user's name and email. | README §4 Authentication; §8 | TC01, JM-P3 | Pass | Full | — | TC01 checks the URL, the profile, "Emily Johnson" and a non-empty email. JM-P3 checks the login API returns `accessToken` and `emilys` (API layer only). |
| REQ-17 | Invalid login shows "Incorrect username or password" and stays on `login.html`. | README §4 Authentication | TC02 | Pass | Full | — | Error text and URL are both asserted. |
| REQ-18 | The session survives a refresh, the profile uses `GET /auth/me` with a fallback, and logout clears the session and redirects home. | README §4 Authentication; §8 | — | Not run | **None** | — | No automated test. Refresh persistence, the fallback and logout were only checked by a temporary Phase 8 probe. |
| REQ-19 | The cart supports add, remove, increase, decrease and clear, with line totals, item count, subtotal, shipping and total, and a live header badge. | README §4 Cart; §12 | TC06 | Pass | Partial | BUG-001 | TC06 covers add, badge = 1, one cart row, the title and a non-zero total. Remove, increase/decrease, clear and the separate totals are not asserted. |
| REQ-20 | The cart survives refresh and navigation through LocalStorage. | README §4 Cart; §12 | — | Not run | **None** | — | No automated test. Phase 8 probe checked a quantity-2 cart after reload. |
| REQ-21 | Checkout is blocked when the cart is empty; the form validates required fields, email and completeness; a valid order shows a success panel with an order number and clears the cart. | README §4 Checkout; §12 | — | Not run | **None** | — | No automated test. Phase 8 probe saw order `SS-13545517` and an empty badge afterwards. |
| REQ-22 | `users.html` shows members with avatar, name, username, email, location, phone, company and age, 24 per page, with loading and retryable errors. | README §4 Users | — | Not run | **None** | BUG-002 | No committed test. Found by a temporary Cypress probe in Phase 8. |
| REQ-23 | The layout works from 320 px to ultra-wide, and the mobile navigation drawer opens. | README §4 Storefront; §12 | — | Not run | **None** | — | No automated test. No responsive test exists in either suite. |
| REQ-24 | Every asynchronous section shows a friendly error panel and a retry action when the API fails. | README §4; §12 | — | Not run | **None** | BUG-002, BUG-003, BUG-004 | The cross-cutting error requirement has no automated test. The three defects above are three different failures of this requirement. |

---

## 6. Reverse traceability (test → requirement)

| Test ID | Requirements exercised | Layer |
| --- | --- | --- |
| TC01 | REQ-01, REQ-16 | UI |
| TC02 | REQ-17 | UI |
| TC03 | REQ-01, REQ-02, REQ-04, REQ-11 | UI |
| TC04 | REQ-01, REQ-03, REQ-06, REQ-07, REQ-11 | UI |
| TC05 | REQ-08, REQ-11, REQ-13 | UI |
| TC06 | REQ-01, REQ-11, REQ-13, REQ-15, REQ-19 | UI |
| TC07 | REQ-01, REQ-03, REQ-05, REQ-06, REQ-11 | UI |
| JM-P1 | REQ-04 | API only |
| JM-P2 | REQ-06 | API only |
| JM-P3 | REQ-16 | API only |

No test case is untraced: every TC and every JMeter plan maps to at least one
requirement.

---

## 7. Coverage summary

### 7.1 Requirement coverage

| Coverage status | Count | Requirement IDs |
| --- | --- | --- |
| Full | 7 | REQ-03, 04, 06, 07, 08, 16, 17 |
| Partial | 7 | REQ-01, 02, 05, 11, 13, 15, 19 |
| None | 10 | REQ-09, 10, 12, 14, 18, 20, 21, 22, 23, 24 |
| **Total** | **24** | |

- Full coverage: **7 of 24 = 29 %**
- Full + partial coverage (a test touches it): **14 of 24 = 58 %**
- No automated coverage: **10 of 24 = 42 %**

### 7.2 Coverage by module

| Module | Requirements | Full | Partial | None |
| --- | --- | --- | --- | --- |
| Storefront / header | REQ-01, REQ-02 | 0 | 2 | 0 |
| Catalogue / search | REQ-03 … REQ-12 | 5 | 2 | 3 |
| Product details | REQ-13, REQ-14, REQ-15 | 0 | 2 | 1 |
| Authentication | REQ-16, REQ-17, REQ-18 | 2 | 0 | 1 |
| Cart | REQ-19, REQ-20 | 0 | 1 | 1 |
| Checkout | REQ-21 | 0 | 0 | 1 |
| Users | REQ-22 | 0 | 0 | 1 |
| Responsive | REQ-23 | 0 | 0 | 1 |
| Cross-cutting errors | REQ-24 | 0 | 0 | 1 |

The catalogue and search area has the best coverage: it holds all 7 fully
covered requirements except the two login requirements.

### 7.3 Defect traceability

| Defect | Requirement(s) | Covered by a committed test? |
| --- | --- | --- |
| BUG-001 — out-of-stock product can be added and increased | REQ-15, REQ-19 | No. TC06 tests the in-stock path only. Reproduced with a temporary probe. |
| BUG-002 — failed Load more clears the user list | REQ-22, REQ-24 | No. No test exists for `users.html`. |
| BUG-003 — old result count shows while a new search loads | REQ-11, REQ-06 | No. TC04/TC07 wait for loading to end; they do not check the loading state. |
| BUG-004 — no active chip and wrong toast on category failure | REQ-12, REQ-24 | No. No test blocks the category API. |

All four defects sit in requirements marked **Partial** or **None**. No defect
was found in a fully covered requirement. This is a sign of the coverage gap,
not a sign that the covered areas are defect-free.

### 7.4 Test suite result summary

| Suite | Tests | Passed | Failed | Skipped |
| --- | --- | --- | --- | --- |
| Selenium (TC01–TC06) | 6 | 6 | 0 | 0 |
| Cypress (TC07) | 1 | 1 | 0 | 0 |
| JMeter (JM-P1–JM-P3) | 300 samples | 298 | 2 (external timeout) | 0 |

---

## 8. Gaps and recommendations

These actions are suggestions for later phases. **No application code or test
code was changed in Phase 9.**

| Gap | Requirements | Suggested test (not written) |
| --- | --- | --- |
| Sorting is untested | REQ-09 | Select each sort option and assert the price/rating/discount order. |
| Load More is untested | REQ-10 | Click Load More and assert 12 → 24 cards plus the remaining count. |
| Category failure path is untested | REQ-12 | Block `/products/categories` and assert the active chip, message and retry. |
| Quantity limits are untested | REQ-14 | On a `stock = 1` product, try quantity 2 and assert it is capped. |
| Out-of-stock add is untested | REQ-15 | Add a `stock = 0` product from a card and assert it is blocked (this test would fail today: BUG-001). |
| Session, logout and cart persistence are untested | REQ-18, REQ-20 | Refresh the page and assert session/cart survive; log out and assert redirect. |
| Checkout is untested | REQ-21 | Submit an empty form, then a valid order, and assert validation and the success panel. |
| Users page is untested | REQ-22 | Load 24 members, fail Load more, retry, and assert the list is not lost. |
| Responsive layout is untested | REQ-23 | Run a viewport test at 375 px and open the mobile drawer. |
| Card details are untested | REQ-05 | Assert image, brand, discount badge and rating on a card. |

To reach 100 % full coverage, at least 10 more test cases are needed. Until
then, the statement "all main flows work" from Phase 8 must be read together
with this coverage limit: checkout, users, sorting, pagination, persistence and
responsive behaviour have **no committed automated test**.

---

## 9. Evidence index

| File | Shows |
| --- | --- |
| `selenium-framework/reports/ExtentReport.html` | 6 Selenium tests, all pass |
| `cypress/evidence/cypress-run-log.txt` | TC07, 1 passing (18 s) |
| `jmeter/README.md` | JMeter configuration, results, the 2 external timeouts |
| `jmeter/results/product-load-test.jtl` | 100 product samples, 0 errors |
| `jmeter/results/search-load-test.jtl` | 100 search samples, 1 read timeout |
| `jmeter/results/login-load-test.jtl` | 100 login samples, 1 read timeout |
| `docs/Defect_Report.md` | BUG-001 to BUG-004, with steps, evidence and root cause |
