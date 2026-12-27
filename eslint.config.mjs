import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import angular from 'angular-eslint';
import tseslint from 'typescript-eslint';

const TIMERS = ['setTimeout', 'setInterval', 'requestAnimationFrame'];
const TIMER_MESSAGE =
  'Timers hide race conditions. Fix: derive the value with computed(), or load it with a resource.';

const httpOnlyInApiFiles = {
  name: '@angular/common/http',
  message: 'Only *-api.ts files talk to the backend. Fix: add a function there and call it.',
};
const featuresStayApart = {
  group: ['../*'],
  message:
    'A feature folder does not import from outside itself; only the files in src/app/ combine features. ' +
    'Fix: move the code into this feature, or pass the value in from src/app/.',
};

export default defineConfig(
  { ignores: ['dist/', '.angular/', 'coverage/'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    files: ['src/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      angular.configs.tsRecommended,
    ],
    languageOptions: { parserOptions: { projectService: true } },
    processor: angular.processInlineTemplates,
    rules: {
      // Angular components are often a decorator on an empty class.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'no-restricted-globals': [
        'error',
        ...TIMERS.map((name) => ({ name, message: TIMER_MESSAGE })),
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis'].flatMap((object) =>
          TIMERS.map((property) => ({ object, property, message: TIMER_MESSAGE })),
        ),
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='subscribe']",
          message:
            'A manual subscribe() leaks unless someone ends it. Fix: use httpResource(), toSignal() or the async pipe.',
        },
      ],
      'no-restricted-imports': ['error', { paths: [httpOnlyInApiFiles] }],
    },
  },
  {
    files: ['src/app/*/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [httpOnlyInApiFiles], patterns: [featuresStayApart] },
      ],
    },
  },
  {
    files: ['src/app/*/**/*-api.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: [featuresStayApart] }] },
  },
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
);
