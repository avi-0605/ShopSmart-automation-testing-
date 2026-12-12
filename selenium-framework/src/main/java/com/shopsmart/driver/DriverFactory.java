package com.shopsmart.driver;

import com.shopsmart.config.ConfigReader;
import io.github.bonigarcia.wdm.WebDriverManager;
import java.time.Duration;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.edge.EdgeDriver;
import org.openqa.selenium.edge.EdgeOptions;
import org.openqa.selenium.firefox.FirefoxDriver;
import org.openqa.selenium.firefox.FirefoxOptions;

/**
 * Thread-safe WebDriver lifecycle manager using WebDriverManager.
 */
public final class DriverFactory {

    private static final Logger LOGGER = LogManager.getLogger(DriverFactory.class);
    private static final ThreadLocal<WebDriver> DRIVER = new ThreadLocal<>();

    private DriverFactory() {
    }

    /** Initializes a WebDriver instance for the current thread. */
    public static WebDriver initDriver(String browser) {
        if (DRIVER.get() != null) {
            return DRIVER.get();
        }

        String target = (browser == null || browser.isBlank())
                ? ConfigReader.getBrowser()
                : browser.trim().toLowerCase();

        boolean headless = ConfigReader.isHeadless();
        LOGGER.info("Launching {} WebDriver (headless={})", target, headless);
        WebDriver webDriver = createDriver(target, headless);

        webDriver.manage().timeouts().implicitlyWait(Duration.ofSeconds(ConfigReader.getImplicitWaitSeconds()));
        webDriver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(ConfigReader.getPageLoadTimeoutSeconds()));

        if (!headless) {
            webDriver.manage().window().maximize();
        }

        DRIVER.set(webDriver);
        return webDriver;
    }

    private static WebDriver createDriver(String browser, boolean headless) {
        return switch (browser) {
            case "chrome" -> {
                WebDriverManager.chromedriver().setup();
                ChromeOptions options = new ChromeOptions();
                options.addArguments("--window-size=1440,900");
                if (headless) {
                    options.addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
                }
                yield new ChromeDriver(options);
            }
            case "firefox" -> {
                WebDriverManager.firefoxdriver().setup();
                FirefoxOptions options = new FirefoxOptions();
                if (headless) {
                    options.addArguments("-headless");
                }
                yield new FirefoxDriver(options);
            }
            case "edge" -> {
                WebDriverManager.edgedriver().setup();
                EdgeOptions options = new EdgeOptions();
                if (headless) {
                    options.addArguments("--headless=new");
                }
                yield new EdgeDriver(options);
            }
            default -> throw new IllegalArgumentException("Unsupported browser: " + browser);
        };
    }

    /** Returns {@code true} if a WebDriver is currently bound to the current thread. */
    public static boolean hasDriver() {
        return DRIVER.get() != null;
    }

    /** Returns the active WebDriver for the current thread. */
    public static WebDriver getDriver() {
        WebDriver webDriver = DRIVER.get();
        if (webDriver == null) {
            throw new IllegalStateException("WebDriver is not initialized for the current thread.");
        }
        return webDriver;
    }

    /** Quits the active WebDriver and clears the ThreadLocal reference. */
    public static void quitDriver() {
        WebDriver webDriver = DRIVER.get();
        if (webDriver != null) {
            LOGGER.info("Closing WebDriver session");
            try {
                webDriver.quit();
            } finally {
                DRIVER.remove();
            }
        }
    }
}
