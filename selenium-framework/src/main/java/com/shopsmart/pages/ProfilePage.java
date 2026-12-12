package com.shopsmart.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page Object for ShopSmart user profile page ({@code profile.html}).
 */
public class ProfilePage extends BasePage {

    private static final By PROFILE_CONTENT = By.id("profile-content");
    private static final By PROFILE_NAME = By.id("profile-name");
    private static final By PROFILE_EMAIL = By.id("profile-email");
    private static final By LOGOUT_BUTTON = By.id("logout-button");
    private static final By GUEST_PANEL = By.id("profile-guest");

    public ProfilePage(WebDriver driver) {
        super(driver);
    }

    /** Waits until the profile layout is visible and populated with user details. */
    public void waitForLoaded() {
        waitForVisible(PROFILE_CONTENT);
        wait.until(d -> {
            String name = getText(PROFILE_NAME);
            return !name.isEmpty() && !name.equals("—");
        });
    }

    public boolean isProfileDisplayed() {
        return isVisible(PROFILE_CONTENT) && !getProfileName().isEmpty();
    }

    public String getProfileName() {
        return getText(PROFILE_NAME);
    }

    public String getProfileEmail() {
        return getText(PROFILE_EMAIL);
    }

    public void logout() {
        click(LOGOUT_BUTTON);
    }

    public boolean isGuestPanelVisible() {
        return isVisible(GUEST_PANEL);
    }
}
