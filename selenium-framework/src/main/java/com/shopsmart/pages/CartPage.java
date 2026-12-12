package com.shopsmart.pages;

import java.util.List;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page Object for ShopSmart shopping cart page ({@code cart.html}).
 */
public class CartPage extends BasePage {

    private static final By CART_ITEMS = By.id("cart-items");
    private static final By CART_ITEM_ROW = By.cssSelector("[data-cart-item]");
    private static final By CART_ITEM_TITLES = By.cssSelector(".cart-item-title a");
    private static final By CART_SUBTOTAL = By.id("cart-subtotal");
    private static final By CART_TOTAL = By.id("cart-total");
    private static final By CLEAR_CART_BUTTON = By.id("clear-cart");
    private static final By CHECKOUT_BUTTON = By.id("checkout-button");

    public CartPage(WebDriver driver) {
        super(driver);
    }

    public int getCartItemRowCount() {
        waitForVisible(CART_ITEMS);
        return driver.findElements(CART_ITEM_ROW).size();
    }

    public List<String> getCartItemTitles() {
        waitForVisible(CART_ITEMS);
        return driver.findElements(CART_ITEM_TITLES).stream()
                .map(el -> el.getText().trim())
                .toList();
    }

    public String getSubtotal() {
        return getText(CART_SUBTOTAL);
    }

    public String getTotal() {
        return getText(CART_TOTAL);
    }

    public void clearCart() {
        click(CLEAR_CART_BUTTON);
    }

    public void proceedToCheckout() {
        click(CHECKOUT_BUTTON);
    }
}
