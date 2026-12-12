package com.shopsmart.tests;

import com.shopsmart.base.BaseTest;
import com.shopsmart.pages.HomePage;
import com.shopsmart.pages.ProductDetailsPage;
import com.shopsmart.pages.ProductsPage;
import java.util.List;
import org.testng.Assert;
import org.testng.annotations.Test;

/**
 * Automated product catalogue, search, and category filtering test scenarios (TC03, TC04, and TC05).
 */
public class ProductTest extends BaseTest {

    @Test(priority = 1, description = "TC03 - Products load on catalogue page with visible names and prices")
    public void tc03_productLoading() {
        HomePage homePage = new HomePage(driver);
        Assert.assertTrue(homePage.isLoaded(), "Expected homepage sections to load");

        ProductsPage productsPage = homePage.openShop();

        Assert.assertTrue(productsPage.getDisplayedProductCount() > 0,
                "Expected products to be displayed on products.html");
        Assert.assertTrue(productsPage.areProductNamesAndPricesVisible(),
                "Expected every visible product card to show a name and price");
    }

    @Test(priority = 2, description = "TC04 - Product search displays matching results and handles empty results")
    public void tc04_productSearch() {
        HomePage homePage = new HomePage(driver);

        ProductsPage resultsPage = homePage.searchFor("phone");
        List<String> titles = resultsPage.getProductTitles();

        Assert.assertEquals(resultsPage.getResultsTitle(), "Search results",
                "Expected Search results heading after searching");
        Assert.assertFalse(titles.isEmpty(),
                "Expected matching products for search query 'phone'");
        Assert.assertTrue(
                titles.stream().anyMatch(title -> title.toLowerCase().contains("phone")),
                "Expected at least one returned product title to match 'phone'");

        ProductsPage noResultsPage = resultsPage.searchFor("zzzznotfound123");
        Assert.assertEquals(noResultsPage.getDisplayedProductCount(), 0,
                "Expected 0 product cards for non-matching search query");
        Assert.assertTrue(noResultsPage.isEmptyStateDisplayed(),
                "Expected empty state message when no products match the search");
    }

    @Test(priority = 3, description = "TC05 - Selecting a category filters displayed products to that category")
    public void tc05_categoryFiltering() {
        HomePage homePage = new HomePage(driver);
        ProductsPage productsPage = homePage.openShop();

        productsPage.selectCategory("smartphones");

        Assert.assertTrue(productsPage.getCurrentUrl().contains("category=smartphones"),
                "Expected URL to reflect selected category 'smartphones'");
        Assert.assertTrue(productsPage.isCategoryChipActive("smartphones"),
                "Expected 'smartphones' category chip to be marked active");
        Assert.assertEquals(productsPage.getResultsTitle(), "Smartphones",
                "Expected catalogue heading to update to 'Smartphones'");
        Assert.assertTrue(productsPage.getDisplayedProductCount() > 0,
                "Expected at least one product in the Smartphones category");

        ProductDetailsPage firstProduct = productsPage.openProductByIndex(0);
        Assert.assertEquals(firstProduct.getCategoryName(), "Smartphones",
                "Expected opened product to belong to the Smartphones category");
    }
}
