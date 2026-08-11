/**
 * WebdriverIO & Appium Configuration for GrammApp E2E Testing Suite
 */
exports.config = {
  //
  // ====================
  // Runner Configuration
  // ====================
  runner: 'local',
  port: 4723,

  //
  // ==================
  // Specify Test Files
  // ==================
  specs: [
    './tests/**/*.test.js'
  ],
  exclude: [],

  //
  // ============
  // Capabilities
  // ============
  maxInstances: 1,
  capabilities: [{
    // Android Appium Capabilities
    platformName: 'Android',
    'appium:deviceName': 'Android Emulator',
    'appium:automationName': 'UiAutomator2',
    'appium:appPackage': 'com.grammapp.app',
    'appium:appActivity': '.MainActivity',
    'appium:newCommandTimeout': 240,
    'appium:ensureWebviewsHavePages': true,
    'appium:nativeWebScreenshot': true,
    'appium:connectHardwareKeyboard': true
  }],

  //
  // ===================
  // Test Configurations
  // ===================
  logLevel: 'info',
  bail: 0,
  baseUrl: 'http://localhost:8081',
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,

  services: ['appium'],
  framework: 'mocha',
  reporters: ['spec'],

  mochaOpts: {
    ui: 'bdd',
    timeout: 60000
  },

  //
  // =====
  // Hooks
  // =====
  beforeSession: function (config, capabilities, specs) {
    console.log('🚀 Starting GrammApp Appium E2E Test Session...');
  },

  afterTest: async function(test, context, { error, result, duration, passed, retries }) {
    if (!passed) {
      console.log(`❌ Test Failed: ${test.title}`);
      await browser.takeScreenshot();
    } else {
      console.log(`✅ Test Passed: ${test.title}`);
    }
  },

  onComplete: function(exitCode, config, capabilities, results) {
    console.log('🎉 GrammApp Appium E2E Test Execution Completed!');
  }
};
