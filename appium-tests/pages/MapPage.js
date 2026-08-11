const BasePage = require('./BasePage');

/**
 * MapPage Class - Village Issue Map & Pin Details
 */
class MapPage extends BasePage {
  get mapContainer() { return '~village-map-container'; }
  get locationBanner() { return '~location-banner-text'; }
  get mapPinMarker() { return '~map-pin-marker'; }
  get issuePopupCard() { return '~issue-popup-card'; }
  get filterCategoryBtn() { return '~filter-category-btn'; }

  async verifyMapLoaded() {
    return await this.isExisting(this.mapContainer);
  }

  async getBannerAddress() {
    return await this.getText(this.locationBanner);
  }
}

module.exports = new MapPage();
