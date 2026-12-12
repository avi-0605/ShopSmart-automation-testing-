package com.shopsmart.tests;

import com.shopsmart.base.BaseTest;
import com.shopsmart.pages.CartPage;
import com.shopsmart.pages.HomePage;
import com.shopsmart.pages.ProductDetailsPage;
import com.shopsmart.pages.ProductsPage;
import org.testng.Assert;
import org.testng.annotations.Test;

/**
 * Automated shopping cart test scenario (TC06).
 */
public class CartTest extends BaseTest {

    @Test(description = "TC06 - Selecting an in-stock product and adding to cart updates badge and cart page")
    public void tc06_addToCart() {
        HomePage homePage = new HomePage(driver);
        ProductsPage productsPage = homePage.openShop();

        int totalCards = productsPage.getDisplayedProductCount();
        Assert.assertTrue(totalCards > 0, "Expected products to be available in catalogue");

        ProductDetailsPage detailsPage = null;
        for (int i = 0; i < totalCards; i++) {
            ProductDetailsPage candidate = productsPage.openProductByIndex(i);
            if (candidate.isInStock()) {
                detailsPage = candidate;
                break;
            }
            driver.navigate().back();
            productsPage.waitForProductsLoaded();
        }

        Assert.assertNotNull(detailsPage, "Expected at least one in-stock product to add to cart");
        String selectedTitle = detailsPage.getProductTitle();

        detailsPage.addToCart();

        Assert.assertEquals(detailsPage.getCartCount(), "1",
                "Expected header cart count to update to 1 after adding an item");

        CartPage cartPage = detailsPage.openCart();

        Assert.assertEquals(cartPage.getCartItemRowCount(), 1,
                "Expected 1 item row in the shopping cart");
        Assert.assertTrue(cartPage.getCartItemTitles().contains(selectedTitle),
                "Expected added product '" + selectedTitle + "' to appear in cart");
        Assert.assertNotEquals(cartPage.getTotal(), "$0.00",
                "Expected non-zero cart total after adding product");
    }
}
