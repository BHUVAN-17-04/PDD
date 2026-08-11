const BasePage = require('./BasePage');

/**
 * AuthPage Class - Selectors & Actions for Login, Register, OTP, and PIN Reset
 */
class AuthPage extends BasePage {
  // Selectors
  get emailInput() { return '~email-input'; }
  get pinInput() { return '~pin-input'; }
  get loginButton() { return '~login-button'; }
  get registerButton() { return '~register-button'; }
  get forgotPinLink() { return '~forgot-pin-link'; }
  get otpInput() { return '~otp-input'; }
  get verifyOtpButton() { return '~verify-otp-button'; }
  get nameInput() { return '~name-input'; }
  get phoneInput() { return '~phone-input'; }
  get villageDropdown() { return '~village-dropdown'; }
  get successBanner() { return '~verified-success-banner'; }
  get errorMessage() { return '~error-message-text'; }

  // Actions
  async login(email, pin) {
    await this.enterText(this.emailInput, email);
    await this.enterText(this.pinInput, pin);
    await this.clickElement(this.loginButton);
  }

  async registerUser(userData) {
    await this.enterText(this.nameInput, userData.name);
    await this.enterText(this.emailInput, userData.email);
    await this.enterText(this.phoneInput, userData.phone);
    await this.enterText(this.pinInput, userData.pin);
    await this.clickElement(this.registerButton);
  }

  async enterOtp(code) {
    await this.enterText(this.otpInput, code);
    await this.clickElement(this.verifyOtpButton);
  }
}

module.exports = new AuthPage();
