pipeline {
    /*
     * ShopSmart - STQA Project 39
     * Jenkins declarative pipeline for the existing Selenium, Cypress and JMeter suites.
     *
     * The project has no git commit yet, so this pipeline does not use SCM checkout.
     * It runs in PROJECT_DIR (a job parameter) and stage 1 verifies the sources.
     * After the first commit you can switch the job to "Pipeline script from SCM".
     */

    agent {
        node {
            customWorkspace "${params.PROJECT_DIR}"
        }
    }

    options {
        skipDefaultCheckout(true)
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 45, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    parameters {
        string(
            name: 'PROJECT_DIR',
            defaultValue: '/Users/aavani/Desktop/external assignment /stlc project',
            description: 'Absolute path of the ShopSmart project (folder with index.html).'
        )
        booleanParam(
            name: 'HEADLESS',
            defaultValue: true,
            description: 'Run Selenium in headless Chrome. Keep true on a CI agent.'
        )
        booleanParam(
            name: 'SKIP_CYPRESS',
            defaultValue: false,
            description: 'Skip the Cypress TC07 stage.'
        )
        booleanParam(
            name: 'RUN_JMETER',
            defaultValue: false,
            description: 'Run the 3 JMeter plans. Off by default to avoid load on the public DummyJSON API.'
        )
        string(
            name: 'JMETER_USERS',
            defaultValue: '5',
            description: 'Virtual users per JMeter plan (small on purpose).'
        )
        string(
            name: 'JMETER_LOOPS',
            defaultValue: '2',
            description: 'Loops per virtual user. 5 users x 2 loops = 10 samples per plan.'
        )
    }

    environment {
        // Maven and the tests target Java 25. Pin the Temurin 25 runtime for Jenkins.
        JAVA_HOME = '/Library/Java/JavaVirtualMachines/temurin-25.jdk/Contents/Home'
        PATH = "/Library/Java/JavaVirtualMachines/temurin-25.jdk/Contents/Home/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
        APP_URL = 'http://127.0.0.1:8000'
        MAVEN_OPTS = '-Dfile.encoding=UTF-8'
    }

    stages {

        stage('1. Prepare source') {
            steps {
                sh '''
                    set -eu
                    echo "Workspace: $WORKSPACE"
                    echo "Java:      $(java -version 2>&1 | head -1)"
                    echo "Maven:     $(mvn -v | head -1)"
                    echo "Node:      $(node -v)"
                    echo "npm:       $(npm -v)"

                    for f in index.html products.html cart.html login.html \
                             selenium-framework/pom.xml selenium-framework/testng.xml \
                             cypress/cypress.config.js cypress/package.json; do
                        test -f "$f" || { echo "ERROR: missing required file: $f"; exit 1; }
                    done

                    if git rev-parse --verify HEAD >/dev/null 2>&1; then
                        echo "Git commit: $(git log -1 --oneline)"
                        echo "Git status:"; git status --porcelain | head -20 || true
                    else
                        echo "No git commit yet - running from the working folder (no SCM checkout)."
                    fi

                    mkdir -p .jenkins
                    echo "Source preparation OK."
                '''
            }
        }

        stage('2. Maven build') {
            steps {
                sh '''
                    set -eu
                    cd selenium-framework
                    mvn -B -DskipTests clean test-compile
                '''
            }
        }

        stage('3. Start ShopSmart server') {
            steps {
                sh '''
                    set -eu
                    rm -f .jenkins/shopsmart-server.pid

                    if curl -fsS --max-time 3 "$APP_URL/index.html" >/dev/null 2>&1; then
                        echo "ShopSmart already answers on $APP_URL - reusing that server."
                        echo "This build will NOT stop a server it did not start."
                    else
                        echo "Starting python3 http.server on 127.0.0.1:8000 ..."
                        nohup python3 -m http.server 8000 --bind 127.0.0.1 \
                            > .jenkins/shopsmart-server.log 2>&1 &
                        echo $! > .jenkins/shopsmart-server.pid

                        ready=0
                        i=1
                        while [ "$i" -le 30 ]; do
                            if curl -fsS --max-time 2 "$APP_URL/index.html" >/dev/null 2>&1; then
                                ready=1
                                break
                            fi
                            sleep 1
                            i=$((i + 1))
                        done

                        if [ "$ready" -ne 1 ]; then
                            echo "ERROR: ShopSmart did not start. Server log:"
                            cat .jenkins/shopsmart-server.log || true
                            exit 1
                        fi
                        echo "Server started with PID $(cat .jenkins/shopsmart-server.pid)."
                    fi
                '''
            }
        }

        stage('4. Selenium TestNG suite') {
            steps {
                sh """
                    set -eu
                    cd selenium-framework
                    mvn -B test -Dheadless=${params.HEADLESS}
                """
            }
        }

        stage('5. Extent Report check') {
            steps {
                sh '''
                    set -eu
                    report=selenium-framework/reports/ExtentReport.html
                    if [ ! -s "$report" ]; then
                        echo "ERROR: Extent report was not generated at $report"
                        exit 1
                    fi
                    echo "Extent report: $(ls -lh "$report" | awk '{print $5}')"
                    echo "Surefire XML files: $(ls selenium-framework/target/surefire-reports/*.xml 2>/dev/null | wc -l | tr -d ' ')"
                '''
            }
        }

        stage('6. Cypress TC07') {
            when {
                expression { !params.SKIP_CYPRESS }
            }
            steps {
                sh '''
                    set -eu
                    cd cypress
                    mkdir -p evidence
                    if [ ! -x node_modules/.bin/cypress ]; then
                        echo "ERROR: Cypress binary not found. Run: cd cypress && npm install"
                        exit 1
                    fi

                    status=0
                    npx cypress run \
                        --spec cypress/e2e/product-search.cy.js \
                        --config screenshotsFolder=cypress/screenshots-jenkins,video=false \
                        > evidence/jenkins-cypress-run-log.txt 2>&1 || status=$?

                    cat evidence/jenkins-cypress-run-log.txt
                    exit $status
                '''
            }
        }

        stage('7. JMeter (optional)') {
            when {
                expression { params.RUN_JMETER }
            }
            steps {
                sh """
                    set -eu
                    mkdir -p jmeter/results/jenkins
                    for plan in product search login; do
                        rm -rf "jmeter/results/jenkins/\$plan-html"
                        echo "=== JMeter: \$plan (\${params.JMETER_USERS} users, \${params.JMETER_LOOPS} loops) ==="
                        jmeter -n \
                            -t "jmeter/\$plan-load-test.jmx" \
                            -Jthreads=${params.JMETER_USERS} \
                            -Jloops=${params.JMETER_LOOPS} \
                            -l "jmeter/results/jenkins/\$plan.jtl" \
                            -e -o "jmeter/results/jenkins/\$plan-html"
                    done
                    echo "JMeter dashboards: jmeter/results/jenkins/*-html/index.html"
                """
            }
        }
    }

    post {
        always {
            junit allowEmptyResults: true, skipPublishingChecks: true,
                  testResults: 'selenium-framework/target/surefire-reports/*.xml'

            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'selenium-framework/reports',
                reportFiles: 'ExtentReport.html',
                reportName: 'ShopSmart Extent Report'
            ])

            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'jmeter/results/jenkins/product-html',
                reportFiles: 'index.html',
                reportName: 'JMeter - Product API'
            ])

            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'jmeter/results/jenkins/search-html',
                reportFiles: 'index.html',
                reportName: 'JMeter - Search API'
            ])

            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'jmeter/results/jenkins/login-html',
                reportFiles: 'index.html',
                reportName: 'JMeter - Login API'
            ])

            archiveArtifacts(
                allowEmptyArchive: true,
                fingerprint: true,
                artifacts: [
                    'selenium-framework/reports/*.html',
                    'selenium-framework/logs/*.log',
                    'selenium-framework/screenshots/*.png',
                    'selenium-framework/target/surefire-reports/**',
                    'cypress/evidence/*.txt',
                    'cypress/cypress/screenshots-jenkins/**/*.png',
                    'jmeter/results/jenkins/**/*.jtl',
                    'jmeter/results/jenkins/**/*-html/**/*',
                    '.jenkins/shopsmart-server.log'
                ].join(',')
            )

            sh '''
                if [ -f .jenkins/shopsmart-server.pid ]; then
                    pid=$(cat .jenkins/shopsmart-server.pid)
                    if kill -0 "$pid" 2>/dev/null; then
                        kill "$pid" 2>/dev/null || true
                        echo "Stopped the server this build started (PID $pid)."
                    else
                        echo "Server PID $pid had already stopped."
                    fi
                    rm -f .jenkins/shopsmart-server.pid
                else
                    echo "No server was started by this build - nothing to stop."
                fi
            '''
        }

        success {
            echo 'PIPELINE RESULT: SUCCESS - build, Selenium, Extent and Cypress stages passed. JMeter is reported only when RUN_JMETER=true.'
        }

        failure {
            echo 'PIPELINE RESULT: FAILURE - read the failed stage log. Reports collected so far are still archived.'
        }
    }
}
