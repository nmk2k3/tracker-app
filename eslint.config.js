// Flat config: Expo defaults plus the AD-2 / AD-11 / AD-14 boundary rules.
// Every rule here is proven against a known-bad fixture by `npm run check:gates`.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const SRC = './src';
const CORE = `${SRC}/core`;
const FIN = `${SRC}/trackers/finance`;
const SURVEY = `${SRC}/survey`;
const PLATFORM = `${SRC}/platform`;
const SHARED_UI = `${SRC}/ui`;

const msg = (text) => `AD-2: ${text}`;

// import/no-restricted-paths zones: files in `target` must not import from `from`.
const zones = [
  // Nothing under src/ imports the route layer.
  { target: SRC, from: './app', message: msg('src/ never imports app/ routes.') },

  // platform/ is a sink: it never imports core, a module or shared UI.
  {
    target: PLATFORM,
    from: [CORE, `${SRC}/trackers`, SURVEY, SHARED_UI],
    message: msg('platform/ never imports core, modules or src/ui.'),
  },

  // Modules never import each other; core never imports a module.
  { target: FIN, from: SURVEY, message: msg('tracker modules never import survey.') },
  { target: SURVEY, from: `${SRC}/trackers`, message: msg('survey never imports a tracker module.') },
  { target: CORE, from: [`${SRC}/trackers`, SURVEY], message: msg('core never imports a module.') },

  // domain/: own domain + core domain only.
  {
    target: `${CORE}/domain`,
    from: [`${CORE}/app`, `${CORE}/infra`, PLATFORM, SHARED_UI],
    message: msg('domain/ is pure: it imports only domain/.'),
  },
  ...[FIN, SURVEY].map((mod) => ({
    target: `${mod}/domain`,
    from: [`${mod}/app`, `${mod}/infra`, `${mod}/ui`, `${CORE}/app`, `${CORE}/infra`, PLATFORM, SHARED_UI],
    message: msg('domain/ is pure: it imports only its own domain/ and core domain/.'),
  })),

  // app/: own domain + infra, core domain + app, platform.
  { target: `${CORE}/app`, from: SHARED_UI, message: msg('app/ never imports UI.') },
  ...[FIN, SURVEY].map((mod) => ({
    target: `${mod}/app`,
    from: [`${mod}/ui`, `${CORE}/infra`, SHARED_UI],
    message: msg('module app/ imports own domain/infra, core domain/app and platform only.'),
  })),

  // infra/: own domain, platform/db, core infra/schema (read-only).
  {
    target: `${CORE}/infra`,
    from: [`${CORE}/app`, SHARED_UI],
    message: msg('infra/ imports own domain/, platform/db only.'),
  },
  { target: `${CORE}/infra`, from: PLATFORM, except: ['./db'], message: msg('infra/ may use only platform/db.') },
  {
    target: `${FIN}/infra`,
    from: [`${FIN}/app`, `${FIN}/ui`, `${CORE}/domain`, `${CORE}/app`, SHARED_UI],
    message: msg('finance infra/ imports own domain/, platform/db and core infra/schema only.'),
  },
  { target: `${FIN}/infra`, from: PLATFORM, except: ['./db'], message: msg('infra/ may use only platform/db.') },
  {
    target: `${FIN}/infra`,
    from: `${CORE}/infra`,
    except: ['./schema.ts', './schema'],
    message: msg('finance infra/ may read only core infra/schema.'),
  },

  // ui/: own app, src/ui, platform/{i18n,format}.
  ...[FIN, SURVEY].map((mod) => ({
    target: `${mod}/ui`,
    from: [`${mod}/domain`, ...(mod === FIN ? [`${mod}/infra`] : []), CORE],
    message: msg('ui/ imports own app/, src/ui and platform/{i18n,format} only.'),
  })),
  ...[FIN, SURVEY].map((mod) => ({
    target: `${mod}/ui`,
    from: PLATFORM,
    except: ['./i18n', './format'],
    message: msg('ui/ may use only platform/{i18n,format}.'),
  })),
];

// no-restricted-imports: flat config replaces (not merges) rule options, so every
// block that sets the rule gets the global entries too.
const phosphorRoot = {
  name: 'phosphor-react-native',
  message: 'AD-14: import icons per file from phosphor-react-native/src/icons/<Name>.',
};
const domainPatterns = [
  {
    regex: '^(react(-[^/]+)?|@react-native(-[^/]+)?/[^/]+)(/.*)?$',
    message: 'AD-2: domain/ is pure TS — no React or React Native.',
  },
  { regex: '^(expo(-[^/]+)?|@expo/[^/]+|@expo-[^/]+/[^/]+)(/.*)?$', message: 'AD-2: domain/ is pure TS — no Expo.' },
  { regex: '^phosphor-react-native(/.*)?$', message: 'AD-2: domain/ is pure TS — no icons.' },
  { regex: '^drizzle[^/]*(/.*)?$', message: 'AD-2: domain/ is pure TS — no drizzle.' },
];

// fetch / XMLHttpRequest are allowed only in platform/net and survey (AD-11).
const NET_ALLOWED = ['src/platform/net/**', 'src/survey/**'];
const netMessage = 'AD-11: network I/O only in src/platform/net (used by src/survey).';
const NET_NAMES = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'];
const NET_RE = `/^(${NET_NAMES.join('|')})$/`;
const GLOBAL_OBJ = '[object.name=/^(globalThis|global|window|self)$/]';
const netGlobals = NET_NAMES.map((name) => ({ name, message: netMessage }));
const netSyntax = [
  { selector: `MemberExpression${GLOBAL_OBJ}[computed=false][property.name=${NET_RE}]`, message: netMessage },
  { selector: `MemberExpression${GLOBAL_OBJ}[computed=true][property.value=${NET_RE}]`, message: netMessage },
  { selector: "ImportDeclaration[source.value='expo/fetch']", message: netMessage },
];

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      '.expo/**',
      '_bmad*/**',
      '.claude/**',
      'tools/gate-fixtures/**',
    ],
  },
  {
    settings: {
      'import/resolver': {
        typescript: { project: './tsconfig.json' },
        node: true,
      },
    },
    rules: {
      'import/no-restricted-paths': ['error', { basePath: __dirname, zones }],
      'no-restricted-imports': ['error', { paths: [phosphorRoot] }],
    },
  },
  {
    files: ['**/domain/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: [phosphorRoot], patterns: domainPatterns }],
    },
  },
  {
    files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
    ignores: NET_ALLOWED,
    rules: {
      'no-restricted-globals': ['error', ...netGlobals],
      'no-restricted-syntax': ['error', ...netSyntax],
    },
  },
  {
    files: ['tools/**/*.mjs', '*.config.js', 'jest.config.js'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        __dirname: 'readonly',
        require: 'readonly',
        module: 'writable',
      },
    },
  },
]);
