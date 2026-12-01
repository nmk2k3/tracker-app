// Known-bad: the root Jest config applied to a tree whose core domain is under 90 % covered.
const createJestConfig = require('../../../jest.config.js');

module.exports = () => createJestConfig(__dirname);
