package com.shopsmart.utils;

import com.aventstack.extentreports.ExtentReports;
import com.aventstack.extentreports.ExtentTest;
import com.aventstack.extentreports.reporter.ExtentSparkReporter;
import com.aventstack.extentreports.reporter.configuration.Theme;
import com.shopsmart.config.ConfigReader;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

/**
 * Creates and owns the single Extent Reports instance used by the framework.
 *
 * <p>The HTML report is written to {@code reports/ExtentReport.html}.
 * Tests obtain their node with {@link #createTest(String, String)}; the
 * TestNG listener writes the final pass/fail/skip result into that node.
 */
public final class ExtentManager {

    private static final Logger LOGGER = LogManager.getLogger(ExtentManager.class);
    private static final Path REPORT_DIR = Path.of("reports");
    private static final Path REPORT_PATH = REPORT_DIR.resolve("ExtentReport.html");
    private static final ThreadLocal<ExtentTest> CURRENT_TEST = new ThreadLocal<>();

    private static ExtentReports extentReports;

    private ExtentManager() {
    }

    /** Returns the shared report instance, creating it on first use. */
    public static synchronized ExtentReports getInstance() {
        if (extentReports == null) {
            extentReports = createInstance();
        }
        return extentReports;
    }

    public static synchronized boolean isInitialized() {
        return extentReports != null;
    }

    private static ExtentReports createInstance() {
        try {
            Files.createDirectories(REPORT_DIR);
        } catch (IOException e) {
            throw new IllegalStateException("Could not create report directory: " + REPORT_DIR.toAbsolutePath(), e);
        }

        ExtentSparkReporter spark = new ExtentSparkReporter(REPORT_PATH.toAbsolutePath().toString());
        spark.config().setTheme(Theme.STANDARD);
        spark.config().setDocumentTitle("ShopSmart STQA Automation Report");
        spark.config().setReportName("ShopSmart Selenium Automation Suite");
        spark.config().setEncoding("UTF-8");
        spark.config().setTimelineEnabled(true);

        ExtentReports reports = new ExtentReports();
        reports.attachReporter(spark);
        reports.setSystemInfo("Project", "ShopSmart - E-Commerce Website Testing (STQA Project 39)");
        reports.setSystemInfo("Application Under Test", safeValue(ConfigReader::getBaseUrl));
        reports.setSystemInfo("Browser", safeValue(ConfigReader::getBrowser));
        reports.setSystemInfo("Headless", safeValue(() -> Boolean.toString(ConfigReader.isHeadless())));
        reports.setSystemInfo("Operating System", System.getProperty("os.name") + " " + System.getProperty("os.version"));
        reports.setSystemInfo("Java Version", System.getProperty("java.version"));
        reports.setSystemInfo("Executed By", "ShopSmart QA");

        LOGGER.info("Extent report initialised at {}", REPORT_PATH.toAbsolutePath());
        return reports;
    }

    /** Creates a test node in the report and binds it to the current thread. */
    public static ExtentTest createTest(String testName, String description) {
        ExtentTest test = getInstance().createTest(testName, description);
        CURRENT_TEST.set(test);
        return test;
    }

    /** Returns the report node bound to the current thread, or {@code null}. */
    public static ExtentTest getTest() {
        return CURRENT_TEST.get();
    }

    public static void removeTest() {
        CURRENT_TEST.remove();
    }

    public static Path getReportPath() {
        return REPORT_PATH;
    }

    /** Writes the HTML report to disk. Safe to call more than once. */
    public static synchronized void flush() {
        if (extentReports == null) {
            LOGGER.warn("Extent report was never initialised - nothing to flush");
            return;
        }
        extentReports.flush();
        LOGGER.info("Extent report written to {}", REPORT_PATH.toAbsolutePath());
    }

    private static String safeValue(ValueSupplier supplier) {
        try {
            return supplier.get();
        } catch (RuntimeException e) {
            return "n/a";
        }
    }

    @FunctionalInterface
    private interface ValueSupplier {
        String get();
    }
}
