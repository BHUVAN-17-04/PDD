const BasePage = require('./BasePage');

/**
 * HomePage Class - Dashboard, Analytics, Quick Actions
 */
class HomePage extends BasePage {
  get welcomeHeader() { return '~welcome-header'; }
  get reportTab() { return '~tab-report'; }
  get mapTab() { return '~tab-map'; }
  get complaintsTab() { return '~tab-complaints'; }
  get profileTab() { return '~tab-profile'; }
  get topCategoryStat() { return '~top-category-stat'; }
  get topLocationStat() { return '~top-location-stat'; }
  get quickReportBtn() { return '~quick-report-btn'; }
  get recentActivityList() { return '~recent-activity-list'; }

  async navigateToReport() {
    await this.clickElement(this.reportTab);
  }

  async navigateToMap() {
    await this.clickElement(this.mapTab);
  }

  async navigateToComplaints() {
    await this.clickElement(this.complaintsTab);
  }

  async navigateToProfile() {
    await this.clickElement(this.profileTab);
  }
}

module.exports = new HomePage();
