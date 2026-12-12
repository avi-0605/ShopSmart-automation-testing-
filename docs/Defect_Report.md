# ShopSmart — Defect Report

**Project:** ShopSmart E-Commerce Website Testing (STQA Project 39)
**Application under test:** ShopSmart static storefront + live DummyJSON API
**Report version:** 1.0
**Test cycle date:** 11 December 2026
**Prepared by:** QA / STQA project team
**Status of this report:** Final for review (Phase 8)
**Application code changed during this phase:** No

---

## 1. Executive summary

Four reproducible application defects were confirmed: **one Medium** and **three Low**. No Critical or High severity defect was found.

The most important finding is **BUG-001**: a product with `stock = 0` can still be added to the cart from a catalogue card, and its cart quantity can be increased. The same product is correctly blocked on its details page, so the application is inconsistent.

The main business flows work: valid and invalid login, product search, category filtering, sorting, pagination, cart totals and persistence, product details, and demo checkout. All six Selenium scenarios passed (`6/6`) and the Cypress TC07 search test passed.

Two suspected problems were investigated and **rejected** because the tests proved the application behaves correctly:
- The product grid does **not** keep `aria-busy="true"` after an error; `setLoading(false)` resets it before the error panel is shown.
- DummyJSON slow responses and the earlier TC06 Selenium timeout are **not** application defects. The test wait was shorter than the real catalogue load time; it is now 30 seconds and the suite passes.

No application code was modified, and no defect was hidden.

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |
| **Total** | **4** |

---

## 2. Environment

| Item | Value |
| --- | --- |
| Operating system | macOS 26.5.2 (build 25F84) |
| Browser (manual / Selenium) | Google Chrome 158.0.8127.108 |
| Browser (Cypress) | Electron 138 (headless) |
| Selenium stack | Java 21.0.13 (Temurin), Maven 3.10.0, TestNG, Selenium WebDriver |
| Cypress | 15.21.2 |
| Node.js | v25.9.0 |
| JMeter | Apache JMeter 5.6.3 |
| Application URL | `http://127.0.0.1:8000` (Python static server) |
| API | Live `https://dummyjson.com` |
| Test data | Live DummyJSON catalogue (194 products, 208 users) |
| Date of evidence runs | 11 December 2026, 22:30–24:00 local time |

The DummyJSON dataset is public and can change. The product IDs and stock values below were correct on the test date.

---

## 3. Scope and method

### In scope
- Product catalogue loading, search, category filtering, sorting and pagination
- Login with valid and invalid credentials
- Cart add, quantity change, remove, clear, totals and persistence
- Product details, stock handling and navigation
- Checkout validation and demo order placement
- Front-end error and empty states
- Evidence from Selenium, Cypress, JMeter, logs and screenshots

### Method
1. Reviewed all front-end JavaScript and the relevant HTML.
2. Re-ran the existing Selenium suite and Cypress TC07 to confirm the baseline.
3. Reviewed the JMeter JTL results and dashboards.
4. Wrote temporary Cypress probes that block or delay only the DummyJSON responses needed to reach an error or loading state. These probes reproduced each suspected defect and saved a screenshot and log.
5. Deleted the temporary probe specs after the evidence run, so the committed Cypress suite still contains only TC07.
6. Re-checked the one candidate that did not reproduce (product grid `aria-busy`) and removed it from the defect list.

No network interception is used to claim an application bug by itself. Each defect below also has a code-level root cause and a user-visible result.

### Severity and priority scale

| Severity | Meaning |
| --- | --- |
| Critical | Blocks the main business flow or corrupts data; no workaround |
| High | Major function is wrong; workaround is difficult |
| Medium | Function is wrong in a specific condition; workaround exists |
| Low | Minor inconsistency, cosmetic or edge-case issue |

| Priority | Meaning |
| --- | --- |
| P1 | Fix immediately |
| P2 | Fix in the next build |
| P3 | Fix when the related module is next changed |
| P4 | Optional / backlog |

---

## 4. Defect summary

| Defect ID | Title | Module | Severity | Priority | Status |
| --- | --- | --- | --- | --- | --- |
| BUG-001 | Out-of-stock product can be added to the cart and its quantity increased | Catalogue / Cart | Medium | P2 | Open |
| BUG-002 | Failed "Load more" clears the loaded user list; recovery skips members 1–24 | Community / Users | Low | P3 | Open |
| BUG-003 | Previous result count stays visible while a new search is loading | Catalogue / Search | Low | P3 | Open |
| BUG-004 | Category API failure leaves no active chip and shows a wrong "all products" toast | Catalogue / Categories | Low | P4 | Open |

All defects are **Open**. No fix was applied in this phase, so no retest is needed yet.

---

## 5. Detailed defects

### BUG-001 — Out-of-stock product can be added to the cart and its quantity increased

| Field | Value |
| --- | --- |
| **Defect ID** | BUG-001 |
| **Title** | Out-of-stock product can be added to the cart and its quantity increased |
| **Module** | Catalogue (product cards) / Cart |
| **Severity** | Medium |
| **Priority** | P2 |
| **Status** | Open |
| **Detected by** | Code review + targeted Cypress probe |
| **Affected data** | DummyJSON products with `stock = 0`: id 117 (Sportbike Motorcycle), 132 (Samsung Galaxy S8), 153 (Volleyball), 193 (Watch Gold for Women) |

**Preconditions**
- The ShopSmart site is served at `http://127.0.0.1:8000`.
- The live DummyJSON API is reachable.
- The cart is empty.

**Steps to reproduce**
1. Open `http://127.0.0.1:8000/products.html?q=sportbike`.
2. Wait until the two search results are visible.
3. On the **Sportbike Motorcycle** card (product id `117`, stock `0`), click **Add to cart**.
4. Open the cart page.
5. Click **+** once on the Sportbike Motorcycle row.
6. Open `checkout.html`.

**Expected result**
- A product with zero stock must not be addable from any page.
- The card's Add to cart button should be disabled (as it already is on the product details page).
- If an out-of-stock item is already in the cart, the quantity must not increase above `0`, and checkout should block or warn.

**Actual result**
- The card shows an enabled **Add to cart** button.
- Clicking it adds the product: toast "Added 'Sportbike Motorcycle' to your cart", header badge `1`.
- The cart row shows quantity `1`; after one click on **+** it shows `2`.
- The item appears in the checkout summary and can be ordered.
- On `product-details.html?id=117` the same product correctly shows **Out of stock**, and the add and quantity controls are disabled. The two pages disagree.

**Evidence**
- `evidence/BUG-001a-out-of-stock-added.png` — out-of-stock card with the success toast.
- `evidence/BUG-001b-quantity-above-stock.png` — cart row with quantity `2`.
- `evidence/defect-reproduction-log.txt` — automated reproduction; asserts badge `1`, then cart quantity `2`.

**Root cause (identified)**
- `js/cart.js`, `stockOf()`:
  ```js
  var stock = Number(item.stock);
  if (!stock || stock < 1) return MAX_QTY; // 0 is treated as "unknown"
  ```
  A real stock of `0` falls into the "unknown" branch and becomes `99`.
- `js/cart.js`, `add()` stores `stock: Number(product.stock) || MAX_QTY`, so `0` is saved as `99`.
- `js/utils.js`, `renderProductCard()` does not check `product.stock`, so the Add to cart button is always rendered and enabled.
- The product details page has its own stock guard, which is why it behaves correctly. The cart has no independent stock check.

---

### BUG-002 — Failed "Load more" clears the loaded user list; recovery skips members 1–24

| Field | Value |
| --- | --- |
| **Defect ID** | BUG-002 |
| **Title** | Failed "Load more" clears the loaded user list; recovery skips members 1–24 |
| **Module** | Community / Users |
| **Severity** | Low |
| **Priority** | P3 |
| **Status** | Open |
| **Detected by** | Code review + targeted Cypress probe |

**Preconditions**
- `users.html` opens and the first 24 community members load.
- The user list paginates 24 members per request.

**Steps to reproduce**
1. Open `http://127.0.0.1:8000/users.html` and wait for 24 member cards.
2. Open DevTools → Network and set **Offline**.
3. Click **Load more members**.
4. Wait for the "Community unavailable" panel.
5. Set the network back to **Online**.
6. Click **Load more members** again.

**Expected result**
- On failure, the 24 already loaded members stay on screen and only an inline error is shown.
- A retry reloads the failed page (members 25–48) and appends it.

**Actual result**
- The grid is emptied: all 24 loaded members disappear.
- The error panel shows, but **Load more members** is still visible and enabled.
- After going online and clicking Load more, the grid starts at member **25** (Harrison Kelly, `data-user-id="25"`). Members 1–24 are missing until the page is fully reloaded. The heading count then says 208 members, although only 24 cards are shown.

**Evidence**
- `evidence/BUG-002a-list-cleared.png` — error panel, empty grid, enabled Load more button.
- `evidence/BUG-002b-recovery-member-25.png` — recovered list starts at member 25.
- `evidence/defect-reproduction-log.txt` — asserts 24 cards, then 0 cards, then first recovered id `25`.

**Root cause (identified)**
- `js/users.js`, `showError()` runs `els.grid.innerHTML = ''`, which deletes the loaded cards.
- `state.users` and `state.skip` are not reset, so the next request still uses `skip=24`.
- `setLoading(false)` runs in `finally` and re-enables the Load more button, even in the error state.
- Only **Try again** calls `loadUsers(true)`, which resets the list. Load more does not.

---

### BUG-003 — Previous result count stays visible while a new search is loading

| Field | Value |
| --- | --- |
| **Defect ID** | BUG-003 |
| **Title** | Previous result count stays visible while a new search is loading |
| **Module** | Catalogue / Search |
| **Severity** | Low |
| **Priority** | P3 |
| **Status** | Open |
| **Detected by** | Code review + targeted Cypress probe with a delayed search response |

**Preconditions**
- The full catalogue is loaded and shows "Showing 12 of 194 products".

**Steps to reproduce**
1. Open `http://127.0.0.1:8000/products.html` and wait for the catalogue.
2. Confirm the counter says "Showing 12 of 194 products".
3. In DevTools → Network, apply **Slow 3G** (or any delay on `/products/search`).
4. Search for `phone` from the header.

**Expected result**
- The counter is cleared or changed to a loading label (for example "Loading…") while the skeletons are shown.
- After the response, it shows the new count ("Showing 12 of 23 products").

**Actual result**
- During the entire loading state, the page shows eight skeletons and "Loading products…", but the old counter still says **"Showing 12 of 194 products"**.
- The counter then jumps to "Showing 12 of 23 products". The displayed total belongs to the previous result set.

**Evidence**
- `evidence/BUG-003-stale-count-while-loading.png` — skeletons plus old "Showing 12 of 194" counter.
- `evidence/defect-reproduction-log.txt` — asserts the stale text while `aria-busy="true"`, then the final 23 total.

**Root cause (identified)**
- `js/products.js`, `setLoading(true)` sets the grid, error, empty and Load more states and the status text, but it never clears `els.count`.
- `updateMeta()` writes the count only after the new response arrives. The old value therefore stays in the DOM during loading.
- `showError()` does clear the count, so only the successful-loading path has this issue.

---

### BUG-004 — Category API failure leaves no active chip and shows a wrong "all products" toast

| Field | Value |
| --- | --- |
| **Defect ID** | BUG-004 |
| **Title** | Category API failure leaves no active chip and shows a wrong "all products" toast |
| **Module** | Catalogue / Categories |
| **Severity** | Low |
| **Priority** | P4 |
| **Status** | Open |
| **Detected by** | Code review + targeted Cypress probe |

**Preconditions**
- The category request (`/products/categories`) is blocked or fails.
- The products request still succeeds.

**Steps to reproduce**
1. Open DevTools → Network and block `*dummyjson.com/products/categories*`.
2. Open `http://127.0.0.1:8000/products.html?category=smartphones`.
3. Wait for the product grid to load.

**Expected result**
- The chip area shows a clear error with a retry action.
- The active filter is still visible (for example an active "Smartphones" chip, even if it is built from the URL slug).
- The message must match reality: the page is showing Smartphones products, not all products.

**Actual result**
- The page heading correctly says **Smartphones** and shows 12 smartphone products.
- The chip row shows only **All Categories**, and no chip has the active state.
- The toast says: **"Categories could not be loaded. Showing all products for now."** This is false; the page is still filtered to smartphones.
- There is no retry action for the chip list.

**Evidence**
- `evidence/BUG-004-no-active-chip-and-wrong-toast.png` — Smartphones heading, only an inactive "All Categories" chip, and the wrong toast.
- `evidence/defect-reproduction-log.txt` — asserts the heading, the toast text, and zero active chips.

**Root cause (identified)**
- `js/products.js`, `initCategories()` catch block sets `state.categories = []` and calls `renderChips()` but leaves `state.category` unchanged.
- `renderChips()` can only mark a chip active from the loaded category list, so nothing is marked active.
- The toast text is static and does not depend on whether a category filter is active.
- The category failure path has no retry control, unlike the product grid.

---

## 6. Areas verified with no application defect

| Area | What was checked | Result | Evidence |
| --- | --- | --- | --- |
| Valid login | `emilys` / `emilyspass` redirects to profile; name and email shown | Pass | Selenium TC01 in `selenium-framework/reports/ExtentReport.html`; `6/6` suite log |
| Invalid login | Wrong credentials show "Incorrect username or password", stay on `login.html` | Pass | Selenium TC02; Extent report |
| Product search | Query from header, results page, no-results state, API total cross-check | Pass | Selenium TC04; Cypress TC07 log in `evidence/TC07-cypress-run-log.txt` |
| Category filtering | URL, active chip, heading, product count, open product belongs to the category | Pass | Selenium TC05 |
| Sorting and pagination | Price ascending order verified; Load more 12 → 24 of 194 | Pass | Probe run on 11-Dec-2026 (no defect found) |
| Cart add and totals | Add, correct row, item count, non-zero total, cart page and badge | Pass | Selenium TC06 |
| Cart persistence and quantity | Quantity 2 added, cart row and count correct after reload | Pass | Probe run on 11-Dec-2026 (no defect found) |
| Product details | Valid product renders; unknown id `99999` shows the error panel; low-stock product (`stock = 1`) caps quantity at 1 | Pass | Probe run on 11-Dec-2026 (no defect found) |
| Checkout | Empty-field validation lists all required fields; valid order produces `SS-13545517`, total `$14.98`, and clears the badge | Pass | Probe run on 11-Dec-2026 (no defect found) |
| Logout | Clears the session and returns to `index.html` | Pass | Probe run on 11-Dec-2026 (no defect found) |

The probe specs used for these control checks were temporary and were removed after the run. The Selenium and Cypress artifacts above remain in the project.

---

## 7. Issues investigated but not confirmed as application defects

These items are **not** in the defect table. Each one is listed with the reason.

### 7.1 Intermittent TC06 Selenium timeout and slow catalogue load

**Observation**
- The Selenium suite failed once at TC06 while the catalogue was still showing skeletons after the 15-second explicit wait.
- The failure screenshot `selenium-framework/screenshots/tc06_addToCart_20261211_223526_841.png` shows "Loading products…" and skeleton cards.
- One-off measurements from this machine on the test date:

| Request | Time | Size |
| --- | --- | --- |
| `GET /products?limit=0` | 10.59 s | 306,438 bytes |
| `GET /products?limit=0` (repeat) | 7.26 s | 306,438 bytes |
| `GET /products?limit=30` | 1.77 s | 44,090 bytes |
| `GET /products/search?q=phone&limit=0` | 11.31 s | 37,282 bytes |

**Why it is not an application defect**
- The app has a 20-second request timeout. In the failed run the page was still waiting at 15 seconds, so the app had not reported an error; the **test** stopped waiting too early.
- The suite was fixed by raising `explicitWait` from 15 to 30 seconds in `selenium-framework/src/main/resources/config.properties`. After that, the suite passed `6/6`.
- This is a **test configuration issue plus external API latency**, not a front-end functional defect.

**Performance risk (not a defect)**
The catalogue fetches all 194 products in one 306 KB request (`limit=0`). That is 4–6 times slower than a 30-item request in the measurements above. It is a design/performance risk worth noting for a real store, but no response-time requirement was defined for this project, so it is not logged as a defect.

### 7.2 JMeter errors (1% in search and login)

- 100 samples per plan; products `0` errors, search `1` error, login `1` error.
- Both failed samples are `java.net.SocketTimeoutException: Read timed out` (58.2 s and 42.1 s) under 20 virtual users.
- All other 99 samples returned HTTP 200 and passed their response assertions.
- DummyJSON is a shared public API. There is no evidence of an application-side cause, so these are **external API/network timeouts**, not ShopSmart defects. They must not be hidden: the JMeter README reports them as they are.

### 7.3 Cypress `cy.intercept` problem

- The first TC07 draft used `cy.intercept` to stub search data and received an undefined response.
- This was a **test implementation issue**. It was replaced by a real `cy.request` cross-check against the live API and a page load with `aria-busy` waiting.
- It is not an application bug and must not be reported as one.

### 7.4 Product grid `aria-busy` candidate (rejected)

- Code inspection suggested that `showError()` in `js/products.js` might leave `aria-busy="true"` on `#product-grid`.
- A probe blocked `/products?limit=0` and read the attribute after the error panel appeared. The actual value was `aria-busy="false"`, because `setLoading(false)` runs before `showError()` in the `catch` block.
- The candidate was **rejected**. It is recorded here so the review trail is clear.

---

## 8. Non-application observations

| # | Observation | Type | Action |
| --- | --- | --- | --- |
| 1 | Root `README.md` still says Selenium, Cypress, JMeter, Extent Reports and Jenkins are "Not started", although those phases now exist. | Documentation | Update in the final documentation pass |
| 2 | `FrameworkSmokeTest.java` exists but is not listed in `testng.xml`; the suite runs 6 tests, not 7. | Test configuration | Decide whether to include or remove it |
| 3 | `jmeter.log` is written in the project root during JMeter runs. | Housekeeping | Add to `.gitignore` if it should not be committed |

These are not front-end defects and are not counted in the defect totals.

---

## 9. Recommendations

No fix was applied in Phase 8. Suggested fixes for the next build:

1. **BUG-001**
   - In `stockOf()`, treat `stock === 0` as `0`, not `MAX_QTY`. Only use `MAX_QTY` when stock is missing (`undefined`/`null`), not when it is a real zero.
   - Store the real stock value in `add()`.
   - In `renderProductCard()`, disable or hide Add to cart when `Number(product.stock) <= 0`, and show "Out of stock".
   - Add a cart-level guard so checkout cannot include an item with stock `0`.
2. **BUG-002**
   - Do not clear the grid on a Load more failure; keep the loaded members and show the error above them.
   - Hide or disable Load more while the error is visible; make Try again reload the failed page.
3. **BUG-003**
   - Clear `#results-count` (or set "Loading…") in `setLoading(true)`.
4. **BUG-004**
   - On category failure, render an error state with a retry button for the chip row.
   - Derive and mark the active chip from `state.category` using `App.titleFromSlug()` even when the category API fails.
   - Make the toast depend on the active filter, or remove the "Showing all products" claim.

Optional accessibility improvement: make `#results-count` an `aria-live="polite"` region so the new count is announced after a search.

---

## 10. Evidence index and reproduction notes

All paths are relative to this `docs/` folder.

| File | Shows |
| --- | --- |
| `evidence/BUG-001a-out-of-stock-added.png` | Out-of-stock Sportbike Motorcycle card with enabled Add to cart and success toast |
| `evidence/BUG-001b-quantity-above-stock.png` | Cart row for the same product with quantity 2 |
| `evidence/BUG-002a-list-cleared.png` | Users error panel, empty list, still-enabled Load more |
| `evidence/BUG-002b-recovery-member-25.png` | Recovered list starts at member 25 |
| `evidence/BUG-003-stale-count-while-loading.png` | Old "12 of 194" counter during a new search's skeleton state |
| `evidence/BUG-004-no-active-chip-and-wrong-toast.png` | Smartphones page, no active chip, wrong "all products" toast |
| `evidence/defect-reproduction-log.txt` | Full Cypress output for the evidence run: 4 passing, 34 s |
| `evidence/TC07-cypress-run-log.txt` | TC07 product-search run from Phase 6: 1 passing |

**How the evidence was produced**
- The four defects were reproduced with one temporary Cypress spec at a 1440×900 viewport against the real site and the live API.
- Network conditions were controlled only where the defect needs an error or delay: `forceNetworkError` for BUG-002 and BUG-004, a 4-second response delay for BUG-003.
- BUG-001 needs no interception.
- The spec was deleted after the run. The committed Cypress suite still contains only `product-search.cy.js` (TC07).

**Base test results used in this report**
- Selenium: `Tests run: 6, Failures: 0, Errors: 0, Skipped: 0` — suite log `selenium-framework/logs/test-execution.log`, Extent report `selenium-framework/reports/ExtentReport.html`.
- Cypress TC07: `1 passing` — `evidence/TC07-cypress-run-log.txt`.
- JMeter: 300 samples total (100 per plan), 2 errors, both external read timeouts — `jmeter/README.md` and `jmeter/results/*.jtl`.

---

## 11. Appendix — raw API check used for BUG-001

```bash
curl -s 'https://dummyjson.com/products?limit=0&select=id,title,stock,price' \
  | python3 -c "import json,sys; p=json.load(sys.stdin)['products']; s=sorted(p,key=lambda x:x['stock']); print([(x['id'],x['stock'],x['title']) for x in s[:5]]); print('zero stock:', [x['id'] for x in p if not x['stock']])"
```

Result on 11 December 2026:

```text
[(117, 0, 'Sportbike Motorcycle'), (132, 0, 'Samsung Galaxy S8'), (153, 0, 'Volleyball'), (193, 0, 'Watch Gold for Women'), (102, 1, 'Apple Airpower Wireless Charger')]
zero stock: [117, 132, 153, 193]
```

This confirms that zero-stock products are real catalogue data, not a fabricated test condition.

---

**End of report.** Phase 9 (RTM) has not been started; it waits for review of this report.
