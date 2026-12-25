import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      // Aylantiriladigan hududga klaviatura bilan ham kirish kerak (axe: scrollable-region-focusable)
      'jsx-a11y/no-noninteractive-tabindex': ['error', { tags: [], roles: ['tabpanel', 'region'], allowExpressionValues: true }],
      ...reactHooks.configs.recommended.rules,
      // Xavfsizlik: o‘yin hech qachon kod bajarmaydi va tashqi sahifa ochmaydi.
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': ['error', { object: 'window', property: 'open', message: 'Tashqi oyna ochish taqiqlangan.' }],
      'no-restricted-imports': [
        'error',
        { paths: [{ name: '@typesafe-ai/sdk', message: 'TypeSafe faqat scripts/ da: brauzerda tarmoq so‘rovi va API kalit bo‘lmasligi kerak.' }] },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'HTML in’ektsiya taqiqlangan.',
        },
        { selector: "JSXAttribute[name.name='href']", message: 'O‘yinda havolalar taqiqlangan.' },
      ],
    },
  },
  { files: ['scripts/**'], rules: { 'no-restricted-imports': 'off' } },
);
