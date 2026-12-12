# ShopSmart — Jenkins CI/CD Setup

**Project:** ShopSmart E-Commerce Website Testing (STQA Project 39)
**Document version:** 1.0
**Date:** 11 December 2026
**Pipeline file:** `Jenkinsfile` (project root)

---

## 1. Current machine status (checked, not changed)

| Tool | Found | Version / path |
| --- | --- | --- |
| Jenkins | **Not installed** | No `jenkins` command, no `/Applications/Jenkins`, no Homebrew package, no `~/.jenkins` |
| Java (default) | Installed | OpenJDK **27.0.1** (Oracle), used by `java` on PATH |
| Java 21 | Installed | Temurin **21.0.13**, `/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home` |
| Java 25 (project build target) | **Not installed** | Temurin 25 is required at `/Library/Java/JavaVirtualMachines/temurin-25.jdk/Contents/Home`; installation requires administrator authorization |
| Maven | Installed | **3.10.0**, runs on Java 21 |
| Node.js | Installed | **v25.9.0** |
| npm | Installed | **11.12.1** |
| Cypress | Installed | **15.21.2** binary at `cypress/node_modules/.bin/cypress` |
| Chrome | Installed | **158.0.8127.108** |
| JMeter | Installed | **5.6.3** (`/opt/homebrew/bin/jmeter`) |
| Python | Installed | 3.9.6 (static server) |
| Git | Installed | 2.50.1, repo has **no commits and no remote** |
| Homebrew | Installed | 7.0.21; `jenkins-lts` 2.580.3 available |
| Port 8000 | In use | A Python static server was already running for the project |

**Conclusion:** Jenkins installation is required. It was **not** installed and **no
system setting was changed**. All other tools needed by the pipeline are present.

---

## 2. What the pipeline does

`Jenkinsfile` is a declarative pipeline with 7 stages:

| # | Stage | Command / action | Fails the build when |
| --- | --- | --- | --- |
| 1 | Prepare source | Checks tools and required files, prints version and git state | A required file or tool is missing |
| 2 | Maven build | `mvn -B -DskipTests clean test-compile` | Compilation fails |
| 3 | Start ShopSmart server | Reuses `http://127.0.0.1:8000` if it answers, else starts `python3 -m http.server` and waits up to 30 s | The site does not answer |
| 4 | Selenium TestNG suite | `mvn -B test -Dheadless=true` | Any TestNG assertion fails |
| 5 | Extent Report check | Verifies `selenium-framework/reports/ExtentReport.html` exists | The report is missing or empty |
| 6 | Cypress TC07 | `npx cypress run --spec cypress/e2e/product-search.cy.js` | The Cypress test fails |
| 7 | JMeter (optional) | Runs the 3 plans with `-Jthreads` / `-Jloops` | A JMeter run cannot complete |

Post actions, always:

- Publish the Selenium JUnit XML (`junit`).
- Publish the Extent HTML report and 3 JMeter dashboards (`publishHTML`).
- Archive HTML reports, logs, screenshots, surefire XML, Cypress log and JMeter results.
- Stop the server **only if this build started it** (PID file in `.jenkins/`).
- Print `PIPELINE RESULT: SUCCESS` or `PIPELINE RESULT: FAILURE`.

### Build parameters

| Parameter | Default | Meaning |
| --- | --- | --- |
| `PROJECT_DIR` | `/Users/aavani/Desktop/external assignment /stlc project` | Folder the pipeline runs in |
| `HEADLESS` | `true` | Headless Chrome for Selenium |
| `SKIP_CYPRESS` | `false` | Skip stage 6 |
| `RUN_JMETER` | `false` | Off by default to avoid load on the public DummyJSON API |
| `JMETER_USERS` | `5` | Virtual users per plan |
| `JMETER_LOOPS` | `2` | Loops per user = 10 samples per plan |

### Design choices

- **No SCM checkout.** The git repo has no commit, so a normal `checkout scm`
  would fail. Stage 1 instead verifies the working folder. After the first
  commit, switch the job to *Pipeline script from SCM* and remove
  `skipDefaultCheckout(true)` plus the `customWorkspace` line.
- **Server safety.** The pipeline records the PID only for a server it starts.
  An existing server is reused and never stopped, so your own 8000 server is safe.
- **JDK 25 is pinned** in the pipeline environment for Maven/TestNG to match the
  project target. Install Temurin 25 at the configured path before running the
  Maven stages. The Jenkins controller itself may continue running on Java 21.
- **JMeter defaults unchanged.** The JMX thread counts are now
  `${__P(threads,20)}` and `${__P(loops,5)}`, so a manual run still sends 100
  samples. Jenkins sends only 10 per plan by default.
- **Evidence is not overwritten.** Cypress writes its Jenkins screenshots to
  `cypress/screenshots-jenkins/` and its log to
  `cypress/evidence/jenkins-cypress-run-log.txt`. The Phase 6 files stay as they were.
  The Phase 5 Extent report was copied to
  `selenium-framework/reports/archive/ExtentReport-phase5-20261211.html` before
  the verification run, because the framework always writes to the same path.

---

## 3. Install Jenkins on this Mac (exact steps)

These commands are for the user to run. They need no `sudo`. Homebrew installs
into your own account.

### Step 1 — Install

```bash
brew install jenkins-lts
```

### Step 2 — Start Jenkins with Java 21 (recommended: foreground)

Jenkins 2.580 needs Java 17 or 21. The Mac default is Java 27, so set
`JAVA_HOME` for this command only:

```bash
JAVA_HOME=/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home \
  /opt/homebrew/bin/jenkins --httpPort=8080
```

Keep this terminal open. Jenkins runs at **http://127.0.0.1:8080**.

Run it this way, not as a background service, because:
- a `launchd` service may not have permission to read the Desktop folder;
- a Terminal-started Jenkins inherits your user permissions and can access the project.

If you later want it as a service:

```bash
brew services start jenkins-lts
```

Then set `JAVA_HOME` for the service, or Jenkins may fail to start on Java 27.
The service uses port 8080 and writes to `~/Library/LaunchAgents/homebrew.mxcl.jenkins-lts.plist`.

### Step 3 — Unlock

```bash
cat ~/.jenkins/secrets/initialAdminPassword
```

Open http://127.0.0.1:8080, paste the password, choose **Install suggested plugins**.
Suggested plugins include Pipeline, Git, JUnit and HTML Publisher. If HTML
Publisher or Timestamper is missing, install them from
**Manage Jenkins → Plugins → Available plugins**.

### Step 4 — Create the job

1. **New Item** → name `ShopSmart-STQA-Pipeline` → **Pipeline** → OK.
2. In **Pipeline**, choose **Pipeline script**.
3. Paste the full content of `Jenkinsfile` from the project root.
4. **Save**.
5. Click **Build with Parameters** (the parameters appear after the first save).
6. Keep the defaults and click **Build**.

For a repository with commits later:
- choose **Pipeline script from SCM** → Git → repository URL → branch `main`
  → script path `Jenkinsfile`, and remove the `customWorkspace` line.

### Step 5 — First build

Expected result: **SUCCESS**, with 7 stages (stage 7 skipped unless
`RUN_JMETER` is ticked), and these links on the build page:

- **ShopSmart Extent Report**
- **Test Result** (JUnit: 6 tests)
- **Build Artifacts**

To run JMeter, tick `RUN_JMETER` and keep 5 users / 2 loops.

---

## 4. Verification performed without Jenkins

Jenkins is not installed, so **no Jenkins build has run**. To make sure the
pipeline commands are correct, every stage command was executed directly on
11–12 December 2026:

| Stage | Command run | Actual result |
| --- | --- | --- |
| 2. Maven build | `mvn -B -DskipTests clean test-compile` | **BUILD SUCCESS** in 5.7 s |
| 4. Selenium | `mvn -B test -Dheadless=true` | **Tests run: 6, Failures: 0, Errors: 0, Skipped: 0** in 33.4 s |
| 5. Extent | read `reports/ExtentReport.html` | 6 pass markers, 0 fail markers |
| 6. Cypress | `npx cypress run --spec cypress/e2e/product-search.cy.js --config screenshotsFolder=cypress/screenshots-jenkins,video=false` | **1 passing (6 s)**, exit 0, 2 screenshots |
| 7. JMeter | `jmeter -n -t jmeter/product-load-test.jmx -Jthreads=2 -Jloops=1 ...` | 2 samples, **0 errors**, parameter override works |
| 3. Server start/stop | start on port 8010, wait for HTTP 200, kill own PID | started, answered, stopped, port free |
| Server safety | check port 8000 after the test | still up; the pipeline did not touch it |

This proves the commands work on this machine. It does **not** prove the
Jenkinsfile parses or that Jenkins runs it. That needs a real build.

---

## 5. Screenshots to capture after the first Jenkins build

Jenkins is not installed, so no Jenkins screenshots exist yet. After step 5 above,
capture and save these (suggested names under `docs/evidence/`):

| Suggested file | Page to capture |
| --- | --- |
| `jenkins-01-stage-view.png` | Build page with the 7 stages green (Stage View / Pipeline Steps) |
| `jenkins-02-console-success.png` | Console output tail with `PIPELINE RESULT: SUCCESS` |
| `jenkins-03-tests.png` | **Test Result** page: 6 passed |
| `jenkins-04-extent-link.png` | Build page links: Extent Report and artifacts |
| `jenkins-05-extent-report.png` | Extent report opened from Jenkins |
| `jenkins-06-artifacts.png` | Build Artifacts list (reports, logs, screenshots) |
| `jenkins-07-parameters.png` | Build with Parameters page |

---

## 6. Limitations

1. **Jenkins is not installed**, so no real Jenkins build, stage view or test
   result page exists yet. The pipeline is prepared and its stage commands are
   verified, but the Jenkins run itself is **unverified**.
2. **No git commit or remote.** Stage 1 prepares the working folder; it is not
   an SCM checkout. A real CI server would clone a repository first.
3. **JMeter is optional and off by default.** The public DummyJSON API is
   shared; the default 10 samples per plan keep the load small. The Phase 7
   evidence (100 samples per plan) is unchanged.
4. **Cypress has no HTML report.** Only the console log and screenshots are
   archived; adding `mochawesome` would be a test-framework change, which was
   not made.
5. **TestNG's own HTML report is not published.** JUnit XML and the Extent
   report are published instead.
6. **macOS service mode may fail** on Desktop folder access. Run Jenkins from
   Terminal, or grant Full Disk Access to the Java binary.
7. **No failure-path build was executed**, because Jenkins is absent. The
   failure logic is read-only: it relies on non-zero exit codes and `post { failure }`.
8. **Headless only.** Headed Chrome from a background CI service on macOS is
   unreliable; `HEADLESS=true` is the default.
