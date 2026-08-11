const BasePage = require('./BasePage');

/**
 * ComplaintsPage Class - Complaints List, Filters & Tracking
 */
class ComplaintsPage extends BasePage {
  get complaintsList() { return '~complaints-list'; }
  get complaintCard() { return '~complaint-card-item'; }
  get searchBar() { return '~search-complaints-input'; }
  get statusFilter() { return '~status-filter-tab'; }
  get upvoteBtn() { return '~upvote-support-btn'; }
  get trackingTimeline() { return '~tracking-timeline'; }

  async searchComplaint(query) {
    await this.enterText(this.searchBar, query);
  }
}

module.exports = new ComplaintsPage();
