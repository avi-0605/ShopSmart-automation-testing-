package com.shopsmart.tests;

import com.shopsmart.base.BaseTest;
import com.shopsmart.pages.HomePage;
import org.testng.Assert;
import org.testng.annotations.Test;

/**
 * Minimal baseline smoke test confirming Chrome WebDriver launches and ShopSmart loads.
 */
public class FrameworkSmokeTest extends BaseTest {

    @Test(description = "Verify Chrome WebDriver launches and loads the ShopSmart homepage")
    public void verifyFrameworkLaunchesChromeAndLoadsHome() {
        HomePage homePage = new HomePage(driver);
        Assert.assertTrue(homePage.getTitle().contains("ShopSmart"), "Expected page title to contain ShopSmart");
        Assert.assertTrue(homePage.isLoaded(), "Expected ShopSmart homepage sections to render");
    }
}
