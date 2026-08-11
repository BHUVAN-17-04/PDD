const BasePage = require('./BasePage');

/**
 * AdminPage Class - Government Admin Portal, Department Management & Status Updates
 */
class AdminPage extends BasePage {
  get adminLoginTab() { return '~admin-login-tab'; }
  get adminEmailInput() { return '~admin-email-input'; }
  get adminPinInput() { return '~admin-pin-input'; }
  get adminLoginBtn() { return '~admin-login-btn'; }
  get departmentOverviewCard() { return '~department-overview-card'; }
  get statusUpdateDropdown() { return '~status-update-dropdown'; }
  get saveStatusBtn() { return '~save-status-btn'; }

  async loginAsAdmin(email, pin) {
    await this.clickElement(this.adminLoginTab);
    await this.enterText(this.adminEmailInput, email);
    await this.enterText(this.adminPinInput, pin);
    await this.clickElement(this.adminLoginBtn);
  }
}

module.exports = new AdminPage();
