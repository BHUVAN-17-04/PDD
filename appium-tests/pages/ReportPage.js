const BasePage = require('./BasePage');

/**
 * ReportPage Class - Issue Submission Form & Geocoding Map
 */
class ReportPage extends BasePage {
  get titleInput() { return '~issue-title-input'; }
  get categoryDropdown() { return '~category-dropdown'; }
  get descriptionInput() { return '~description-input'; }
  get statePicker() { return '~state-picker'; }
  get districtPicker() { return '~district-picker'; }
  get mandalPicker() { return '~mandal-picker'; }
  get villagePicker() { return '~village-picker'; }
  get addressLineInput() { return '~address-line-input'; }
  get mapGeocodePreview() { return '~map-geocode-preview'; }
  get uploadPhotoButton() { return '~upload-photo-btn'; }
  get submitComplaintBtn() { return '~submit-complaint-btn'; }
  get govPortalModal() { return '~gov-portal-modal'; }
  get launchGovPortalBtn() { return '~launch-gov-portal-btn'; }

  async fillComplaintForm(data) {
    await this.enterText(this.titleInput, data.title);
    await this.enterText(this.descriptionInput, data.description);
    await this.enterText(this.villagePicker, data.village);
    await this.enterText(this.addressLineInput, data.address);
    await this.clickElement(this.submitComplaintBtn);
  }
}

module.exports = new ReportPage();
