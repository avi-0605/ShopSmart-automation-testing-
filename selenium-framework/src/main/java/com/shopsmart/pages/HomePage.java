package com.shopsmart.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page Object for ShopSmart homepage ({@code index.html}).
 */
public class HomePage extends BasePage {

    private static final By HERO_SHOP_NOW = By.id("hero-shop-now");
    private static final By CATEGORY_GRID = By.id("category-grid");
    private static final By TRENDING_GRID = By.id("trending-grid");

    public HomePage(WebDriver driver) {
        super(driver);
    }

    public boolean isLoaded() {
        return waitForVisible(CATEGORY_GRID).isDisplayed() && waitForVisible(TRENDING_GRID).isDisplayed();
    }

    /** Navigates to the product catalogue via the hero "Shop now" button. */
    public ProductsPage openShop() {
        click(HERO_SHOP_NOW);
        ProductsPage productsPage = new ProductsPage(driver);
        productsPage.waitForProductsLoaded();
        return productsPage;
    }
}
