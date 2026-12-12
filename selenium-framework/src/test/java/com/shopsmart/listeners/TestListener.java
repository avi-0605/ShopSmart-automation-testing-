package com.shopsmart.listeners;

import com.aventstack.extentreports.ExtentTest;
import com.aventstack.extentreports.Status;
import com.shopsmart.driver.DriverFactory;
import com.shopsmart.utils.ExtentManager;
import com.shopsmart.utils.ScreenshotUtil;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.concurrent.TimeUnit;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.testng.IInvokedMethod;
import org.testng.IInvokedMethodListener;
import org.testng.ITestContext;
import org.testng.ITestListener;
import org.testng.ITestResult;

/**
 * TestNG listener for Log4j2 lifecycle logging, Extent Reports entries and automatic
 * screenshot capture on test failure prior to browser teardown.
 */
public class TestListener implements ITestListener, IInvokedMethodListener {

    private static final Logger LOGGER = LogManager.getLogger(TestListener.class);
    private static final String SCREENSHOT_ATTR = "screenshotPath";

    @Override
    public void onStart(ITestContext context) {
        LOGGER.info("=== Suite Started: {} ===", context.getName());
        ExtentManager.getInstance();
    }

    @Override
    public void onFinish(ITestContext context) {
        int passed = context.getPassedTests().size();
        int failed = context.getFailedTests().size();
        int skipped = context.getSkippedTests().size();

        LOGGER.info("=== Suite Finished: {} | Passed: {} | Failed: {} | Skipped: {} ===",
                context.getName(), passed, failed, skipped);

        if (ExtentManager.isInitialized()) {
            ExtentManager.getInstance().setSystemInfo("Suite", context.getName());
            ExtentManager.getInstance().setSystemInfo("Total Tests", String.valueOf(passed + failed + skipped));
            ExtentManager.getInstance().setSystemInfo("Passed", String.valueOf(passed));
            ExtentManager.getInstance().setSystemInfo("Failed", String.valueOf(failed));
            ExtentManager.getInstance().setSystemInfo("Skipped", String.valueOf(skipped));
        }
        ExtentManager.flush();
        ExtentManager.removeTest();
    }

    @Override
    public void onTestStart(ITestResult result) {
        String className = result.getTestClass().getRealClass().getSimpleName();
        String methodName = result.getMethod().getMethodName();

        LOGGER.info("Test Started: {}.{}", className, methodName);

        String description = result.getMethod().getDescription();
        ExtentTest extentTest = ExtentManager.createTest(
                methodName,
                (description == null || description.isBlank()) ? "ShopSmart automated scenario" : description);
        extentTest.assignCategory(className);
        extentTest.log(Status.INFO, "Test started: " + className + "." + methodName);

        Object[] parameters = result.getParameters();
        if (parameters != null && parameters.length > 0) {
            StringBuilder builder = new StringBuilder();
            for (Object parameter : parameters) {
                builder.append(String.valueOf(parameter)).append(' ');
            }
            extentTest.log(Status.INFO, "Parameters: " + builder.toString().trim());
        }
    }

    @Override
    public void onTestSuccess(ITestResult result) {
        long durationMs = result.getEndMillis() - result.getStartMillis();
        LOGGER.info("Test PASSED: {}.{} ({} ms)",
                result.getTestClass().getRealClass().getSimpleName(),
                result.getMethod().getMethodName(),
                durationMs);

        ExtentTest extentTest = ExtentManager.getTest();
        if (extentTest != null) {
            extentTest.pass("Test passed in " + formatDuration(durationMs));
        }
        ExtentManager.removeTest();
    }

    @Override
    public void afterInvocation(IInvokedMethod method, ITestResult result) {
        if (!method.isTestMethod() || result.getStatus() != ITestResult.FAILURE) {
            return;
        }
        captureIfDriverActive(result);
    }

    @Override
    public void onTestFailure(ITestResult result) {
        String testName = result.getMethod().getMethodName();
        String className = result.getTestClass().getRealClass().getSimpleName();
        Throwable error = result.getThrowable();
        String reason = (error != null && error.getMessage() != null) ? error.getMessage() : "No failure message";
        long durationMs = result.getEndMillis() - result.getStartMillis();

        LOGGER.error("Test FAILED: {}.{} | Reason: {}", className, testName, reason, error);

        if (result.getAttribute(SCREENSHOT_ATTR) == null) {
            captureIfDriverActive(result);
        }

        ExtentTest extentTest = ExtentManager.getTest();
        if (extentTest != null) {
            extentTest.fail(error != null ? error : new AssertionError(reason));
            extentTest.log(Status.INFO, "Failure message: " + reason);
            extentTest.log(Status.INFO, "Failed after " + formatDuration(durationMs));

            Object screenshotPath = result.getAttribute(SCREENSHOT_ATTR);
            if (screenshotPath != null) {
                attachScreenshot(extentTest, screenshotPath.toString());
            } else {
                extentTest.log(Status.WARNING, "No screenshot was available for this failure");
            }

            if (error != null) {
                StackTraceElement[] stackTrace = error.getStackTrace();
                StringBuilder builder = new StringBuilder();
                int limit = Math.min(stackTrace.length, 12);
                for (int i = 0; i < limit; i++) {
                    builder.append(stackTrace[i]).append('\n');
                }
                extentTest.log(Status.INFO, "Stack trace (first " + limit + " lines):\n" + builder);
            }
        }
        ExtentManager.removeTest();
    }

    @Override
    public void onTestSkipped(ITestResult result) {
        LOGGER.warn("Test SKIPPED: {}.{}",
                result.getTestClass().getRealClass().getSimpleName(),
                result.getMethod().getMethodName());

        ExtentTest extentTest = ExtentManager.getTest();
        if (extentTest != null) {
            Throwable error = result.getThrowable();
            String reason = (error != null && error.getMessage() != null) ? error.getMessage() : "Test skipped";
            extentTest.skip("Test skipped: " + reason);
        }
        ExtentManager.removeTest();
    }

    /** Embeds the PNG inside the HTML report so a single file holds the evidence. */
    private void attachScreenshot(ExtentTest extentTest, String screenshotPath) {
        Path path = Path.of(screenshotPath);
        try {
            String base64 = Base64.getEncoder().encodeToString(Files.readAllBytes(path));
            extentTest.addScreenCaptureFromBase64String(base64, "Failure screenshot - " + path.getFileName());
            extentTest.log(Status.INFO, "Screenshot embedded: " + path.toAbsolutePath());
        } catch (Exception e) {
            LOGGER.warn("Could not embed screenshot, linking to the file path instead: {}", e.getMessage());
            try {
                extentTest.addScreenCaptureFromPath(path.toAbsolutePath().toString(), "Failure screenshot");
                extentTest.log(Status.INFO, "Screenshot saved at: " + path.toAbsolutePath());
            } catch (Exception fallbackError) {
                extentTest.log(Status.WARNING, "Screenshot could not be attached: " + fallbackError.getMessage());
            }
        }
    }

    private String formatDuration(long durationMs) {
        long seconds = TimeUnit.MILLISECONDS.toSeconds(durationMs);
        return seconds > 0 ? seconds + " s (" + durationMs + " ms)" : durationMs + " ms";
    }

    private void captureIfDriverActive(ITestResult result) {
        try {
            if (DriverFactory.hasDriver()) {
                Path savedPath = ScreenshotUtil.captureScreenshot(
                        DriverFactory.getDriver(),
                        result.getMethod().getMethodName());
                if (savedPath != null) {
                    result.setAttribute(SCREENSHOT_ATTR, savedPath.toString());
                }
            } else {
                LOGGER.warn("No active WebDriver found when capturing failure screenshot for '{}'",
                        result.getMethod().getMethodName());
            }
        } catch (Exception e) {
            LOGGER.error("Unexpected error while handling failure screenshot for '{}': {}",
                    result.getMethod().getMethodName(), e.getMessage(), e);
        }
    }
}
