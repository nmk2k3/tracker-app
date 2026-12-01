// Known-bad: domain folders fully covered, but overall lines under 80 %, so only the global threshold can fail.
const createJestConfig = require('../../../jest.config.js');

module.exports = () => createJestConfig(__dirname);
