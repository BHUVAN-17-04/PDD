const BasePage = require('./BasePage');

/**
 * ProfilePage Class - User Profile, Language Selector & Settings
 */
class ProfilePage extends BasePage {
  get userNameText() { return '~profile-user-name'; }
  get userEmailText() { return '~profile-user-email'; }
  get languageSelector() { return '~language-selector'; }
  get langEngBtn() { return '~lang-btn-en'; }
  get langTelBtn() { return '~lang-btn-te'; }
  get langHinBtn() { return '~lang-btn-hi'; }
  get langTamBtn() { return '~lang-btn-ta'; }
  get editProfileBtn() { return '~edit-profile-btn'; }
  get logoutBtn() { return '~logout-btn'; }

  async changeLanguage(langCode) {
    await this.clickElement(this.languageSelector);
    if (langCode === 'te') await this.clickElement(this.langTelBtn);
    else if (langCode === 'hi') await this.clickElement(this.langHinBtn);
    else if (langCode === 'ta') await this.clickElement(this.langTamBtn);
    else await this.clickElement(this.langEngBtn);
  }
}

module.exports = new ProfilePage();
