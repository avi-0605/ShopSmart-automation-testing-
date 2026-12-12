package com.shopsmart.utils;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;

/**
 * Utility for capturing PNG failure screenshots into {@code screenshots/}.
 */
public final class ScreenshotUtil {

    private static final Logger LOGGER = LogManager.getLogger(ScreenshotUtil.class);
    private static final Path SCREENSHOT_DIR = Path.of("screenshots");
    private static final DateTimeFormatter TIMESTAMP_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss_SSS");

    private ScreenshotUtil() {
    }

    /**
     * Captures a screenshot for the given test name and returns the saved file path,
     * or {@code null} if capture fails (never throws so original test errors are preserved).
     */
    public static Path captureScreenshot(WebDriver driver, String testName) {
        if (!(driver instanceof TakesScreenshot screenshotDriver)) {
            LOGGER.warn("Cannot capture screenshot for '{}': active WebDriver is unavailable", testName);
            return null;
        }

        try {
            Files.createDirectories(SCREENSHOT_DIR);
            String safeName = (testName == null || testName.isBlank())
                    ? "unknown_test"
                    : testName.replaceAll("[^a-zA-Z0-9_-]", "_");
            String timestamp = LocalDateTime.now().format(TIMESTAMP_FORMAT);
            Path destination = SCREENSHOT_DIR.resolve(safeName + "_" + timestamp + ".png");

            File source = screenshotDriver.getScreenshotAs(OutputType.FILE);
            Files.copy(source.toPath(), destination, StandardCopyOption.REPLACE_EXISTING);
            LOGGER.info("Saved failure screenshot: {}", destination.toAbsolutePath());
            return destination;
        } catch (Exception e) {
            LOGGER.error("Failed to capture screenshot for '{}': {}", testName, e.getMessage(), e);
            return null;
        }
    }
}
