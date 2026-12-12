package com.shopsmart.pages;

import com.shopsmart.config.ConfigReader;
import java.time.Duration;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

/**
 * Base class for all ShopSmart Page Objects providing explicit waits and shared header actions.
 */
public abstract class BasePage {

    private static final By HEADER_SEARCH_INPUT = By.id("search-input");
    private static final By HEADER_SEARCH_BUTTON = By.id("search-button");
    private static final By HEADER_CART_ICON = By.id("cart-icon");
    private static final By HEADER_CART_COUNT = By.id("cart-count");
    private static final By HEADER_ACCOUNT_LINK = By.id("account-link");

    protected final Logger logger = LogManager.getLogger(getClass());
    protected final WebDriver driver;
    protected final WebDriverWait wait;

    protected BasePage(WebDriver driver) {
        this.driver = driver;
        this.wait = new WebDriverWait(driver, Duration.ofSeconds(ConfigReader.getExplicitWaitSeconds()));
    }

    protected WebElement waitForPresent(By locator) {
        return wait.until(ExpectedConditions.presenceOfElementLocated(locator));
    }

    protected WebElement waitForVisible(By locator) {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(locator));
    }

    protected WebElement waitForClickable(By locator) {
        return wait.until(ExpectedConditions.elementToBeClickable(locator));
    }

    protected void scrollIntoView(WebElement element) {
        ((JavascriptExecutor) driver).executeScript(
                "arguments[0].scrollIntoView({behavior: 'instant', block: 'center'});", element);
    }

    protected void waitForAttribute(By locator, String attribute, String value) {
        wait.until(ExpectedConditions.attributeToBe(locator, attribute, value));
    }

    protected void waitForUrlContains(String fragment) {
        wait.until(ExpectedConditions.urlContains(fragment));
    }

    protected void click(By locator) {
        WebElement element = waitForPresent(locator);
        scrollIntoView(element);
        wait.until(ExpectedConditions.elementToBeClickable(element)).click();
    }

    protected void type(By locator, String text) {
        WebElement element = waitForVisible(locator);
        element.clear();
        element.sendKeys(text);
    }

    protected String getText(By locator) {
        return waitForVisible(locator).getText().trim();
    }

    protected boolean isVisible(By locator) {
        return !driver.findElements(locator).isEmpty() && driver.findElement(locator).isDisplayed();
    }

    /** Searches for a query from the shared top navigation search bar. */
    public ProductsPage searchFor(String query) {
        logger.info("Searching products with query '{}'", query);
        type(HEADER_SEARCH_INPUT, query);
        click(HEADER_SEARCH_BUTTON);
        ProductsPage productsPage = new ProductsPage(driver);
        productsPage.waitForProductsLoaded();
        return productsPage;
    }

    /** Opens the login or profile page from the shared header account link. */
    public LoginPage openAccount() {
        logger.info("Navigating to login/account page via header");
        click(HEADER_ACCOUNT_LINK);
        return new LoginPage(driver);
    }

    /** Opens the shopping cart page from the shared header cart icon. */
    public CartPage openCart() {
        logger.info("Opening shopping cart page");
        click(HEADER_CART_ICON);
        return new CartPage(driver);
    }

    /** Returns the numeric text displayed in the header cart badge. */
    public String getCartCount() {
        return getText(HEADER_CART_COUNT);
    }

    public String getTitle() {
        return driver.getTitle();
    }

    public String getCurrentUrl() {
        return driver.getCurrentUrl();
    }
}
