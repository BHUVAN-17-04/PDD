/**
 * BasePage Class - Common utility methods for Appium E2E testing
 */
class BasePage {
  /**
   * Wait for element to be displayed
   */
  async waitForElement(selector, timeout = 10000) {
    const el = await $(selector);
    await el.waitForDisplayed({ timeout });
    return el;
  }

  /**
   * Click element safely
   */
  async clickElement(selector) {
    const el = await this.waitForElement(selector);
    await el.click();
  }

  /**
   * Send keys / Enter text
   */
  async enterText(selector, text) {
    const el = await this.waitForElement(selector);
    await el.setValue(text);
  }

  /**
   * Get text content from element
   */
  async getText(selector) {
    const el = await this.waitForElement(selector);
    return await el.getText();
  }

  /**
   * Check if element exists
   */
  async isExisting(selector) {
    const el = await $(selector);
    return await el.isExisting();
  }

  /**
   * Scroll down screen
   */
  async scrollDown() {
    await browser.execute('mobile: scroll', { direction: 'down' });
  }

  /**
   * Take screenshot
   */
  async takeScreenshot(filename) {
    await browser.saveScreenshot(`./screenshots/${filename}.png`);
  }
}

module.exports = BasePage;
