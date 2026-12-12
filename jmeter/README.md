# ShopSmart — JMeter load tests (STQA Project 39)

Three independent load-test plans for the DummyJSON API used by ShopSmart.

| # | Plan file | Request |
| --- | --- | --- |
| 1 | `product-load-test.jmx` | `GET https://dummyjson.com/products` |
| 2 | `search-load-test.jmx` | `GET https://dummyjson.com/products/search?q=phone` |
| 3 | `login-load-test.jmx` | `POST https://dummyjson.com/auth/login` (`emilys` / `emilyspass`) |

JMeter version used: **5.6.3** (`/opt/homebrew/bin/jmeter`).

## Test configuration (all three plans)

| Setting | Value |
| --- | --- |
| Virtual users (threads) | 20 |
| Ramp-up | 10 seconds |
| Loops per user | 5 |
| Total requests per plan | 100 |
| HTTP client | HttpClient4 |
| Connect timeout | 10 s |
| Response timeout | 20 s |
| Headers | `Accept: application/json`, `User-Agent: ShopSmart-STQA-JMeter/1.0` |
| Login extra header | `Content-Type: application/json` |

Listeners in each plan: **Summary Report**, **Aggregate Report**, and a disabled
**View Results Tree** (kept off during load runs because it slows the test).

## Assertions in each plan

- **Product plan:** HTTP code `200`, body contains `"products"`, body contains `"total"`.
- **Search plan:** HTTP code `200`, body contains `"products"`, body contains `"total"`.
- **Login plan:** HTTP code `200`, body contains `"accessToken"`, body contains `"username":"emilys"`.

An assertion failure marks that sample as failed (red) in the reports. It does not
stop the run; the Thread Group uses "Continue".

## Actual execution results

Run date: **11 December 2026**, from this Mac, internet over the normal home network.
Public DummyJSON API, so the numbers depend on the network and on the API's own load.

| Plan | Samples | Errors | Error % | Average (ms) | Median (ms) | Min (ms) | Max (ms) | Throughput |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Products | 100 | 0 | 0.00 % | 4098 | 3334 | 866 | 17158 | 2.58 /s |
| 2. Search | 100 | 1 | 1.00 % | 4206 | 3107 | 928 | 58276 | 2.77 /s |
| 3. Login | 100 | 1 | 1.00 % | 2878 | 1447 | 552 | 42099 | 6.77 /s |

Percentiles from the JTL files:

| Plan | 90th pct | 95th pct | 99th pct |
| --- | --- | --- | --- |
| Products | 8058 ms | 9954 ms | 14336 ms |
| Search | 5960 ms | 9555 ms | 24249 ms |
| Login | 5548 ms | 9362 ms | 11677 ms |

### The two errors are real — read them

Both failed samples are **client read timeouts on the public API**, not assertion
failures:

```text
GET /products/search?q=phone   → java.net.SocketTimeoutException: Read timed out (58.2 s)
POST /auth/login               → java.net.SocketTimeoutException: Read timed out (42.1 s)
```

So 99 of 100 requests were correct in every plan. The slow samples also push the
average up: around 20 virtual users, DummyJSON sometimes answers in 8–17 seconds.
That is a property of the shared public API, not of the ShopSmart frontend.

## Where the results are

```text
jmeter/
├── product-load-test.jmx
├── search-load-test.jmx
├── login-load-test.jmx
├── README.md
├── evidence/
│   ├── product-load-test-dashboard.png
│   ├── search-load-test-dashboard.png
│   └── login-load-test-dashboard.png
└── results/                         (created by the runs, not committed to git)
    ├── product-load-test.jtl
    ├── search-load-test.jtl
    ├── login-load-test.jtl
    ├── product-load-test-html/index.html
    ├── search-load-test-html/index.html
    └── login-load-test-html/index.html
```

The `.jtl` files hold every sample. The `*-html` folders are the full HTML
dashboards (APDEX, statistics, percentiles, error tables, response-time charts).

## Commands (Mac)

Use **headless mode** for the real test run. Run from the project root
(`ShopSmart`). Create the output folder once:

```bash
mkdir -p jmeter/results
```

### 1. Product API load test

```bash
jmeter -n -t jmeter/product-load-test.jmx \
       -l jmeter/results/product-load-test.jtl \
       -e -o jmeter/results/product-load-test-html
```

### 2. Product search load test

```bash
jmeter -n -t jmeter/search-load-test.jmx \
       -l jmeter/results/search-load-test.jtl \
       -e -o jmeter/results/search-load-test-html
```

### 3. Login API load test

```bash
jmeter -n -t jmeter/login-load-test.jmx \
       -l jmeter/results/login-load-test.jtl \
       -e -o jmeter/results/login-load-test-html
```

Flags: `-n` = no GUI, `-t` = test plan, `-l` = result file, `-e -o` = write the
HTML dashboard into that folder.

**Important:** `-o` needs an empty folder. Delete the old one first:

```bash
rm -rf jmeter/results/product-load-test-html
```

Open a dashboard:

```bash
open jmeter/results/product-load-test-html/index.html
```

### GUI mode (to show the plan to faculty)

```bash
jmeter
```

Then `File → Open` → pick one `.jmx` file → press the green **Start** button.
Watch **Summary Report** and **Aggregate Report** while it runs.

### Change the load

In GUI mode, click the Thread Group and edit:
- **Number of Threads (users)** → virtual users
- **Ramp-up period (seconds)** → ramp-up
- **Loop Count** → loops per user

Save the plan afterwards. Keep the values small for the public API
(for example 10–20 users, 5 loops).

## Note on git

The project `.gitignore` ignores `jmeter/results/` and `*.jtl`, so the raw result
files stay local. The dashboard screenshots in `jmeter/evidence/` are tracked and
can be submitted.
