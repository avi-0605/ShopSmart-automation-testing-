# ShopSmart — E-Commerce Website (STQA Project · Step 1)

A complete, responsive, front-end e-commerce marketplace built with plain **HTML5, CSS3 and vanilla JavaScript**, powered by real data from the **DummyJSON REST API**. ShopSmart is the Application Under Test (AUT) for a six-step Software Testing and Quality Assurance (STQA) college project.

> **This is Step 1 of the six-step STQA project. Only the website has been built.**
> Selenium WebDriver, TestNG, Cypress, JMeter, Extent Reports and Jenkins are **not** implemented in this repository yet.

---

## 1. Project objective

Build a realistic, navigable e-commerce storefront that:

- Exercises real asynchronous API integration (products, categories, search, users, authentication, carts).
- Provides a stable, automation-friendly DOM with predictable IDs and `data-testid` attributes.
- Persists a shopping cart in `localStorage` so behaviour survives page refreshes.
- Looks and feels like a commercial marketplace rather than a classroom mock-up.
- Can be used as the AUT in later testing phases without front-end changes.

## 2. STQA project context

| Phase | Scope | Status |
| --- | --- | --- |
| **Step 1** | ShopSmart website (AUT) | ✅ Complete |
| Step 2 | Selenium WebDriver + Java 25 + Maven + TestNG with Page Object Model | Not started |
| Step 3 | Cypress end-to-end tests | Not started |
| Step 4 | Apache JMeter performance tests | Not started |
| Step 5 | Extent Reports test reporting | Not started |
| Step 6 | Jenkins CI pipeline | Not started |

No automated test framework, test script or CI configuration is included in Step 1.

## 3. Technologies used

- HTML5 (semantic structure, accessible landmarks)
- CSS3 (custom properties, Flexbox, CSS Grid, responsive breakpoints)
- Vanilla JavaScript (ES2017+, modules not required, no build step)
- Fetch API with `async/await`, `try/catch` and HTTP response validation
- LocalStorage for cart, session and demo preferences
- DummyJSON REST API for all product, user, cart and auth data
- Inter typeface (Google Fonts)

**Explicitly not used:** React, Angular, Vue, TypeScript, Tailwind CSS, Node.js/Express backend, bundlers or other frameworks.

## 4. Features

### Storefront
- Premium responsive design with a warm neutral palette, terracotta accent and Inter typography.
- Sticky navigation with logo, links, API-driven Categories dropdown, global search, account link and live cart counter.
- Homepage hero with the headline **“Everything You Need, All in One Place.”**
- Featured categories (6, fetched dynamically, each illustrated with a real product image).
- Trending products, Special offers, Best sellers and New arrivals rows — all from the API.
- “Why ShopSmart?” benefits, newsletter form with validation, and a complete footer on every page.
- Mobile navigation drawer and responsive layouts from 320px to ultra-wide desktop.

### Catalogue
- All 194 DummyJSON products in a responsive grid.
- Global search (from any page) with Enter-key support, clear button, loading state and no-results state.
- Category filtering with dynamic chips, “All Categories” reset and highlighted selection.
- Sorting by price ascending, price descending, rating and discount (client-side over the loaded result set).
- Load More pagination (12 per batch) with remaining-result count.
- Product cards show image, title, brand, price, original price, discount badge, rating, Add to Cart and View Details.
- Loading skeletons and recoverable error panels with “Try again” for every asynchronous section.

### Product details
- `product-details.html?id={id}` using URL query parameters.
- Image gallery with thumbnails and active-state switching.
- Title, brand, description, current/original price, discount, rating, category, SKU, stock and delivery information.
- Quantity stepper validated against available stock (1–min(stock, 99)).
- Add to Cart with stock validation and toast feedback.

### Authentication (demo)
- DummyJSON `POST /auth/login` with current request format.
- Username/password validation, inline field errors, API error messages and loading state.
- Show/hide password toggle and a “Use demo” helper button.
- Session persisted in LocalStorage; profile page reads `GET /auth/me` and falls back to saved details if the session expires.
- Profile displays name, username, email and avatar; logout clears the session and redirects home.
- Tokens are never rendered in the UI.

### Cart
- Add, remove, increase, decrease and clear.
- Unit price, line totals, item count, subtotal, estimated shipping and total.
- Free-delivery progress indicator ($50 threshold).
- Full LocalStorage persistence across refreshes and navigation.
- Empty-cart state with Continue Shopping; checkout blocked when empty.
- Best-effort demo sync through `POST /carts/add` (DummyJSON simulates writes; LocalStorage is the source of truth).

### Users
- `GET /users` listing with avatar, name, username, email, location, phone, company and age.
- Load More pagination, loading skeletons and retryable errors.

### Checkout
- Demo order summary with selected products and totals.
- Contact and shipping form with required-field, email and completeness validation.
- Two demo payment options (no card data collected).
- Place Order with loading state, generated order number and a clear success panel.
- No real payment gateway, no emails sent, no server-side order storage.

## 5. API endpoints

Base URL: `https://dummyjson.com/`

| Function | Method & endpoint | Used by |
| --- | --- | --- |
| Products | `GET /products?limit=0` | Products page, homepage, footer links |
| Single product | `GET /products/{id}` | Product details |
| Categories | `GET /products/categories` | Navigation dropdown, category chips, homepage |
| Category products | `GET /products/category/{category}?limit=0` | Category filter, homepage imagery |
| Search | `GET /products/search?q={query}&limit=0` | Header search, products page |
| Login | `POST /auth/login` | Login page |
| Current user | `GET /auth/me` (Bearer token) | Profile page |
| Users | `GET /users?limit=24&skip=0` | Community page |
| Carts | `GET /carts` | Available in `api.js` for demo inspection |
| Add cart | `POST /carts/add` | Add to cart (best effort), checkout demo sync |

All requests live in **`js/api.js`**. Pages never call `fetch` directly. The layer provides:

- A single base URL
- JSON headers and optional bearer token
- 20-second timeout with `AbortController`
- HTTP status validation and friendly messages
- Network-failure handling through a custom `ApiError`

## 6. Folder structure

```text
ShopSmart/
├── index.html              Homepage
├── login.html              Demo login
├── products.html           Catalogue, search, filters, sorting
├── product-details.html    Single product (?id=)
├── cart.html               Cart and totals
├── profile.html            Signed-in profile / guest state
├── users.html              Community listing
├── checkout.html           Demo checkout and success state
│
├── css/
│   ├── style.css           Design tokens, header, hero, cards, footer, forms, states
│   ├── products.css        Catalogue toolbar, product details, user cards
│   ├── auth.css            Login and profile layouts
│   ├── cart.css            Cart, checkout and order confirmation
│   └── responsive.css      Breakpoints (1120 / 980 / 760 / 460px)
│
├── js/
│   ├── api.js              Reusable DummyJSON client
│   ├── utils.js            Helpers, product card template, header, categories cache
│   ├── auth.js             Session, login validation, logout
│   ├── home.js             Homepage categories and product rows
│   ├── products.js         Search, filters, sorting, load more
│   ├── product-details.js  Gallery, quantity validation, add to cart
│   ├── cart.js             Cart storage, badge, cart page, add-to-cart delegation
│   ├── profile.js          Profile rendering and session refresh
│   ├── users.js            User listing pagination
│   └── checkout.js         Demo checkout form and success state
│
├── assets/
│   └── images/
│       ├── hero-shopping.jpg
│       ├── auth-visual.jpg
│       ├── favicon.svg
│       └── avatar-placeholder.svg
│
└── README.md
```

## 7. Installation and running locally

No installation, build step or backend is required.

### Recommended: local static server

From the `ShopSmart` project folder:

```bash
# Python 3 (already available on macOS/Linux)
python3 -m http.server 8000
```

Then open **http://localhost:8000/index.html**.

Any static server works, for example:

```bash
npx serve .
# or
php -S localhost:8000
```

### Alternative: open the files directly

Double-clicking `index.html` mostly works, but browsers apply stricter rules to `file://` pages (History API, storage separation, CORS). A local HTTP server is recommended — and required for later Selenium tests.

### Requirements

- A modern browser (Chrome, Edge, Firefox or Safari)
- An internet connection: product images, API data and the Inter font are loaded from the web

## 8. Demo login credentials

```text
Username: emilys
Password: emilyspass
```

The login page also has a **“Use demo”** button that fills these values. This is simulated demo authentication, not production-grade security. Sessions expire after 60 minutes; the token is stored in `localStorage` and is never displayed.

## 9. Automation-friendly selectors

Stable identifiers are provided for the upcoming Selenium/Cypress phases.

| Area | ID / attribute |
| --- | --- |
| Search | `#search-input`, `#search-button`, `#clear-search` |
| Login | `#login-username`, `#login-password`, `#login-button`, `#login-error`, `#toggle-password` |
| Catalogue | `#product-grid`, `.product-card[data-product-id]`, `#category-filter`, `#sort-filter`, `#load-more`, `#products-error`, `#products-empty` |
| Product card action | `.product-card[data-product-id="1"] [data-add-to-cart]` (also `data-testid="add-to-cart"`) |
| Product details | `#product-title`, `#product-price`, `#product-quantity`, `#add-to-cart`, `#product-stock`, `#quantity-error` |
| Cart | `#cart-icon`, `#cart-count`, `#cart-items`, `#cart-total`, `.remove-item`, `#checkout-button`, `#clear-cart` |
| Profile | `#profile-name`, `#profile-email`, `#logout-button`, `#profile-guest` |
| Users | `#users-grid`, `.user-card[data-user-id]`, `#load-more-users` |
| Checkout | `#checkout-form`, `#place-order`, `#order-success`, `#order-number` |

Conventions:

- IDs are static and never generated or rewritten at runtime.
- Every product card has `data-product-id`; its Add to Cart button repeats the same `data-product-id` so tests can scope by card.
- Repeated elements use classes and `data-testid`; unique controls use IDs.
- No dynamic IDs, no fragile nth-child selectors, no dependence on animation timing for functionality.

## 10. Known limitations

- **DummyJSON writes are simulated.** `POST /carts/add` and `POST /auth/login` do not create persistent server-side records. The cart is therefore stored in LocalStorage, and orders exist only for the current browser session.
- **Demo authentication only.** The JWT is saved unencrypted in LocalStorage. This is acceptable for an academic demo, never for production.
- **Cart is per browser/profile.** Clearing site data removes the cart, session and newsletter state.
- **Product dataset.** DummyJSON currently exposes 194 products and 24 categories; the catalogue loads the full set with `limit=0`. Sorting is client-side over that set.
- **External dependencies at runtime.** The app needs internet access for DummyJSON, its image CDN and Google Fonts. If the API is unreachable, error panels and retry buttons are shown.
- **No payments, emails or shipping.** The checkout is a demonstration flow only. No card data is collected and no messages are sent.
- **Newsletter** validates and acknowledges the address locally; it does not subscribe anywhere.
- **No test automation in this phase.** Selenium, Cypress, JMeter, Extent Reports and Jenkins are intentionally absent.

## 11. Future testing phases

1. **Step 2 — Selenium WebDriver (Java 25, Maven, TestNG, POM):** page objects for Home, Login, Products, Product Details, Cart, Profile, Users and Checkout using the selectors above; positive/negative login, search, filtering, sorting, cart persistence and checkout flows.
2. **Step 3 — Cypress:** end-to-end specs for critical journeys, API error interception and responsive flows.
3. **Step 4 — Apache JMeter:** load and stress testing against the DummyJSON endpoints and the local static server.
4. **Step 5 — Extent Reports:** consolidated HTML reporting for the automation suites.
5. **Step 6 — Jenkins:** CI pipeline for checkout, build, test execution and report publishing.

## 12. Functional checklist for Step 1

Verified manually during development:

- Homepage renders all sections; navigation works from every page.
- Products, categories, images and users load from DummyJSON.
- Search works from the homepage and the catalogue, including Enter key, clear and no-results states.
- Category filters, reset and sorting (price ascending/descending, rating, discount) work.
- Product details open for the selected product, gallery switches and stock validation works.
- Valid login redirects to the profile; invalid credentials show an error; session survives refresh; logout works.
- Cart add, quantity change, remove, clear, totals and refresh persistence work.
- Demo checkout validates the form, shows the success state and empties the cart.
- Layout adapts to desktop, tablet and mobile widths.
- API failures show friendly error panels with retry actions.

---

**ShopSmart** · Educational STQA project · Step 1 front-end only.
