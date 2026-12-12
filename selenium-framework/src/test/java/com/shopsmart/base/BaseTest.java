package com.shopsmart.base;

import com.shopsmart.config.ConfigReader;
import com.shopsmart.driver.DriverFactory;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openqa.selenium.WebDriver;
import org.testng.annotations.AfterMethod;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.Optional;
import org.testng.annotations.Parameters;

/**
 * Base TestNG test class managing WebDriver setup and teardown for each test method.
 */
public abstract class BaseTest {

    protected static final Logger LOGGER = LogManager.getLogger(BaseTest.class);
    protected WebDriver driver;

    @BeforeMethod(alwaysRun = true)
    @Parameters({"browser"})
    public void setUp(@Optional String browser) {
        String targetBrowser = (browser != null && !browser.isBlank()) ? browser : ConfigReader.getBrowser();
        String startUrl = ConfigReader.getBaseUrl() + "/index.html";
        LOGGER.info("Initializing test setup (browser={}, url={})", targetBrowser, startUrl);
        driver = DriverFactory.initDriver(targetBrowser);
        driver.get(startUrl);
    }

    @AfterMethod(alwaysRun = true)
    public void tearDown() {
        LOGGER.info("Tearing down WebDriver session");
        DriverFactory.quitDriver();
    }
}
