const fs = require('fs');
const path = require('path');

// Get the current date in YYYY-MM-DD format
const date = new Date().toISOString().split('T')[0];

// Read paths from the text file
const pathsList = fs.readFileSync('urls.txt', 'utf-8').split('\n').filter(Boolean);

// Define common settings
const config = {
  id: 'backstop_default',
  viewports: [
    {
      label: 'desktop',
      width: 1920,
      height: 1080,
    },
    {
      label: 'mobile',
      width: 390,
      height: 844,
    },
  ],
  scenarios: [],
  paths: {
    bitmaps_reference: `backstop_data/${date}/bitmaps_reference`,
    bitmaps_test: `backstop_data/${date}/bitmaps_test`,
    engine_scripts: 'backstop_data/engine_scripts',
    html_report: `backstop_data/${date}/html_report`,
    ci_report: `backstop_data/${date}/ci_report`,
  },
  report: ['browser'],
  engine: 'puppeteer',
  engineOptions: {
    args: ['--no-sandbox'],
  },
  asyncCaptureLimit: 5,
  asyncCompareLimit: 50,
};

// Generate a scenario for each path
pathsList.forEach((pathEntry, index) => {
  const trimmedPath = pathEntry.trim();
  const pathSegment = trimmedPath.startsWith('/') ? trimmedPath : `/${trimmedPath}`;
  //const url = `https://ufc:endeavor@live-mirror.pantheon-multidev.ufc.com${pathSegment}?disableAnimations`;
  const url = `https://ufc:endeavor@test.ufc.com${pathSegment}?disableAnimations`;
  //const url = `https://ufc:endeavor@ufc.com${pathSegment}?disableAnimations`;
  const referenceUrl = `https://www.ufc.com${pathSegment}?disableAnimations`;

  config.scenarios.push({
    label: `Scenario ${index + 1}: ${trimmedPath}`,
    url: url,
    referenceUrl: referenceUrl,
    selectors: ['document'],
    delay: 5000,
    misMatchThreshold: 0.1, // 0.1% pixel difference allowed
    onReadyScript: 'onReady.js',
    readyTimeout: 120000
  });
});

// Write the config to backstop.json
fs.writeFileSync('backstop.json', JSON.stringify(config, null, 2));

console.log('backstop.json has been generated with the following scenarios:');
config.scenarios.forEach((scenario) =>
  console.log(`- ${scenario.label}: ${scenario.url}`)
);