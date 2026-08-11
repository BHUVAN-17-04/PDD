const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Limit workers on Windows to prevent EMFILE (too many open files) file descriptor exhaustion
config.maxWorkers = 2;

// Exclude backend directory, git, and temp metadata from Metro file watcher & resolver
config.resolver.blockList = [
  /backend\/.*/,
  /.*\/backend\/.*/,
  /\.git\/.*/,
  /\.gemini\/.*/,
];

module.exports = config;
