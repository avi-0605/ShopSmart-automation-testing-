package com.shopsmart.pages;

import java.util.List;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;

/**
 * Page Object for ShopSmart catalogue, search, and category filtering ({@code products.html}).
 */
public class ProductsPage extends BasePage {

    private static final By PRODUCT_GRID = By.id("product-grid");
    private static final By PRODUCT_CARDS = By.cssSelector(".product-card[data-product-id]");
    private static final By PRODUCT_TITLES = By.cssSelector(".product-card .product-title a");
    private static final By PRODUCT_PRICES = By.cssSelector(".product-card .price");
    private static final By CATEGORY_FILTER = By.id("category-filter");
    private static final By SORT_FILTER = By.id("sort-filter");
    private static final By RESULTS_TITLE = By.id("results-title");
    private static final By RESULTS_COUNT = By.id("results-count");
    private static final By EMPTY_STATE = By.id("products-empty");

    public ProductsPage(WebDriver driver) {
        super(driver);
    }

    /** Waits until the catalogue grid finishes fetching from DummyJSON. */
    public void waitForProductsLoaded() {
        waitForPresent(PRODUCT_GRID);
        waitForAttribute(PRODUCT_GRID, "aria-busy", "false");
    }

    public int getDisplayedProductCount() {
        waitForProductsLoaded();
        return driver.findElements(PRODUCT_CARDS).size();
    }

    public List<String> getProductTitles() {
        waitForProductsLoaded();
        return driver.findElements(PRODUCT_TITLES).stream()
                .map(el -> el.getText().trim())
                .toList();
    }

    public List<String> getProductPrices() {
        waitForProductsLoaded();
        return driver.findElements(PRODUCT_PRICES).stream()
                .map(el -> el.getText().trim())
                .toList();
    }

    public boolean areProductNamesAndPricesVisible() {
        waitForProductsLoaded();
        List<WebElement> titles = driver.findElements(PRODUCT_TITLES);
        List<WebElement> prices = driver.findElements(PRODUCT_PRICES);
        if (titles.isEmpty() || titles.size() != prices.size()) {
            return false;
        }
        for (int i = 0; i < titles.size(); i++) {
            WebElement title = titles.get(i);
            WebElement price = prices.get(i);
            if (!title.isDisplayed() || title.getText().isBlank()) {
                return false;
            }
            if (!price.isDisplayed() || !price.getText().trim().startsWith("$")) {
                return false;
            }
        }
        return true;
    }

    /** Clicks a category filter chip by its DummyJSON slug (e.g. "smartphones"). */
    public void selectCategory(String categorySlug) {
        logger.info("Filtering products by category '{}'", categorySlug);
        By chipLocator = By.cssSelector("#category-filter .chip[data-category='" + categorySlug + "']");
        click(chipLocator);
        waitForUrlContains("category=" + categorySlug);
        waitForProductsLoaded();
    }

    public boolean isCategoryChipActive(String categorySlug) {
        By chipLocator = By.cssSelector("#category-filter .chip[data-category='" + categorySlug + "']");
        WebElement chip = waitForVisible(chipLocator);
        String classes = chip.getDomAttribute("class");
        return classes != null && classes.contains("is-active");
    }

    /** Opens a product details page by clicking the card link at the given index. */
    public ProductDetailsPage openProductByIndex(int index) {
        waitForProductsLoaded();
        List<WebElement> links = driver.findElements(PRODUCT_TITLES);
        if (index < 0 || index >= links.size()) {
            throw new IndexOutOfBoundsException("Product index " + index + " out of bounds for " + links.size() + " items");
        }
        WebElement link = links.get(index);
        scrollIntoView(link);
        wait.until(ExpectedConditions.elementToBeClickable(link)).click();
        ProductDetailsPage detailsPage = new ProductDetailsPage(driver);
        detailsPage.waitForLoaded();
        return detailsPage;
    }

    public String getResultsTitle() {
        return getText(RESULTS_TITLE);
    }

    public String getResultsCountText() {
        return getText(RESULTS_COUNT);
    }

    public boolean isCategoryFilterVisible() {
        return isVisible(CATEGORY_FILTER);
    }

    public boolean isSortFilterVisible() {
        return isVisible(SORT_FILTER);
    }

    public boolean isEmptyStateDisplayed() {
        waitForProductsLoaded();
        return waitForVisible(EMPTY_STATE).isDisplayed();
    }
}
