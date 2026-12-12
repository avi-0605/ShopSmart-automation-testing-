package com.shopsmart.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page Object for ShopSmart login page ({@code login.html}).
 */
public class LoginPage extends BasePage {

    private static final By USERNAME_INPUT = By.id("login-username");
    private static final By PASSWORD_INPUT = By.id("login-password");
    private static final By LOGIN_BUTTON = By.id("login-button");
    private static final By USE_DEMO_BUTTON = By.id("use-demo");
    private static final By ERROR_BANNER = By.id("login-error");

    public LoginPage(WebDriver driver) {
        super(driver);
    }

    public void enterUsername(String username) {
        type(USERNAME_INPUT, username);
    }

    public void enterPassword(String password) {
        type(PASSWORD_INPUT, password);
    }

    public void clickLogin() {
        click(LOGIN_BUTTON);
    }

    public void clickUseDemo() {
        click(USE_DEMO_BUTTON);
    }

    public void loginAs(String username, String password) {
        logger.info("Submitting login for username '{}'", username);
        enterUsername(username);
        enterPassword(password);
        clickLogin();
    }

    /** Submits valid credentials and waits for navigation to the user profile page. */
    public ProfilePage loginAndExpectSuccess(String username, String password) {
        loginAs(username, password);
        waitForUrlContains("profile.html");
        ProfilePage profilePage = new ProfilePage(driver);
        profilePage.waitForLoaded();
        return profilePage;
    }

    public boolean isErrorDisplayed() {
        return waitForVisible(ERROR_BANNER).isDisplayed();
    }

    public String getErrorMessage() {
        return getText(ERROR_BANNER);
    }
}
