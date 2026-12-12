package com.shopsmart.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page Object for ShopSmart product details page ({@code product-details.html}).
 */
public class ProductDetailsPage extends BasePage {

    private static final By PRODUCT_DETAIL = By.id("product-detail");
    private static final By PRODUCT_TITLE = By.id("product-title");
    private static final By PRODUCT_PRICE = By.id("product-price");
    private static final By PRODUCT_CATEGORY = By.id("product-category");
    private static final By QUANTITY_INPUT = By.id("product-quantity");
    private static final By ADD_TO_CART_BUTTON = By.id("add-to-cart");
    private static final By STOCK_PILL = By.id("product-stock");
    private static final By TOAST = By.cssSelector("#toast-stack [data-testid='toast']");

    public ProductDetailsPage(WebDriver driver) {
        super(driver);
    }

    /** Waits until the product details layout is visible and populated. */
    public void waitForLoaded() {
        waitForVisible(PRODUCT_DETAIL);
        waitForVisible(PRODUCT_TITLE);
    }

    public String getProductTitle() {
        return getText(PRODUCT_TITLE);
    }

    public String getProductPrice() {
        return getText(PRODUCT_PRICE);
    }

    public String getCategoryName() {
        return getText(PRODUCT_CATEGORY);
    }

    public String getStockLabel() {
        return getText(STOCK_PILL);
    }

    public boolean isInStock() {
        String stockText = getStockLabel();
        return !stockText.equalsIgnoreCase("Out of stock")
                && waitForVisible(ADD_TO_CART_BUTTON).isEnabled();
    }

    public void setQuantity(String quantity) {
        type(QUANTITY_INPUT, quantity);
    }

    /** Adds the product to the cart and waits for the confirmation toast. */
    public void addToCart() {
        logger.info("Adding product '{}' to cart", getProductTitle());
        click(ADD_TO_CART_BUTTON);
        waitForVisible(TOAST);
    }
}
