package com.shopsmart.tests;

import com.shopsmart.base.BaseTest;
import com.shopsmart.pages.HomePage;
import com.shopsmart.pages.LoginPage;
import com.shopsmart.pages.ProfilePage;
import org.testng.Assert;
import org.testng.annotations.Test;

/**
 * Automated authentication test scenarios (TC01 and TC02).
 */
public class LoginTest extends BaseTest {

    @Test(priority = 1, description = "TC01 - Valid login with DummyJSON demo credentials navigates to profile")
    public void tc01_validLogin() {
        HomePage homePage = new HomePage(driver);
        LoginPage loginPage = homePage.openAccount();

        ProfilePage profilePage = loginPage.loginAndExpectSuccess("emilys", "emilyspass");

        Assert.assertTrue(profilePage.getCurrentUrl().contains("profile.html"),
                "Expected redirect to profile.html after valid login");
        Assert.assertTrue(profilePage.isProfileDisplayed(),
                "Expected user profile details to be visible");
        Assert.assertEquals(profilePage.getProfileName(), "Emily Johnson",
                "Expected logged-in user's full name on profile page");
        Assert.assertFalse(profilePage.getProfileEmail().isEmpty(),
                "Expected logged-in user's email on profile page");
    }

    @Test(priority = 2, description = "TC02 - Invalid login displays error message and stays on login page")
    public void tc02_invalidLogin() {
        HomePage homePage = new HomePage(driver);
        LoginPage loginPage = homePage.openAccount();

        loginPage.loginAs("invalid_user", "wrong_password");

        Assert.assertTrue(loginPage.isErrorDisplayed(),
                "Expected error alert to be displayed for invalid credentials");
        Assert.assertTrue(loginPage.getErrorMessage().contains("Incorrect username or password"),
                "Expected meaningful invalid credentials error message");
        Assert.assertTrue(loginPage.getCurrentUrl().contains("login.html"),
                "Expected user to remain on login.html after failed login");
    }
}
