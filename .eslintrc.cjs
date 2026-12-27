module.exports = {
  root: true,
  env: { browser: true, es2020: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  settings: { react: { version: '18.2' } },
  plugins: ['react-refresh'],
  rules: {
    // This project does not use PropTypes.
    'react/prop-types': 'off',
    'react/jsx-no-target-blank': 'off',
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],
  },
  overrides: [
    {
      // react-three-fiber elements take three.js properties, not DOM attributes.
      files: ['src/room/**/*.jsx'],
      rules: { 'react/no-unknown-property': 'off' },
    },
    {
      files: ['src/context/*.jsx'],
      rules: { 'react-refresh/only-export-components': 'off' },
    },
  ],
}
