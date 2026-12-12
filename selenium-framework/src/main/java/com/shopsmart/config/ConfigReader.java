package com.shopsmart.config;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

/**
 * Loads framework configuration from {@code config.properties} and allows
 * runtime overrides via JVM system properties (e.g. {@code -Dheadless=true}).
 */
public final class ConfigReader {

    private static final String CONFIG_RESOURCE = "config.properties";
    private static final Path FALLBACK_PATH = Path.of("src", "main", "resources", CONFIG_RESOURCE);
    private static final Properties PROPERTIES = loadProperties();

    private ConfigReader() {
    }

    private static Properties loadProperties() {
        Properties props = new Properties();
        try (InputStream stream = ConfigReader.class.getClassLoader().getResourceAsStream(CONFIG_RESOURCE)) {
            if (stream != null) {
                props.load(stream);
                return props;
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load " + CONFIG_RESOURCE + " from classpath", e);
        }

        if (Files.exists(FALLBACK_PATH)) {
            try (InputStream stream = Files.newInputStream(FALLBACK_PATH)) {
                props.load(stream);
                return props;
            } catch (IOException e) {
                throw new IllegalStateException("Failed to load " + FALLBACK_PATH, e);
            }
        }

        throw new IllegalStateException("Configuration file not found: " + CONFIG_RESOURCE);
    }

    /** Returns the resolved configuration value, giving precedence to system properties. */
    public static String get(String key) {
        String sysValue = System.getProperty(key);
        if (sysValue != null && !sysValue.isBlank()) {
            return sysValue.trim();
        }
        String fileValue = PROPERTIES.getProperty(key);
        if (fileValue == null || fileValue.isBlank()) {
            throw new IllegalArgumentException("Missing required config key: " + key);
        }
        return fileValue.trim();
    }

    public static String getBaseUrl() {
        String url = get("baseUrl");
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }

    public static String getBrowser() {
        return get("browser").toLowerCase();
    }

    public static boolean isHeadless() {
        return Boolean.parseBoolean(get("headless"));
    }

    public static int getImplicitWaitSeconds() {
        return Integer.parseInt(get("implicitWait"));
    }

    public static int getExplicitWaitSeconds() {
        return Integer.parseInt(get("explicitWait"));
    }

    public static int getPageLoadTimeoutSeconds() {
        return Integer.parseInt(get("pageLoadTimeout"));
    }
}
