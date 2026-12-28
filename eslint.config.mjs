import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import angular from 'angular-eslint';
import tseslint from 'typescript-eslint';
import featureBoundaries from './eslint-rules/feature-boundaries.mjs';

const TIMERS = ['setTimeout', 'setInterval', 'requestAnimationFrame'];
const TIMER_MESSAGE =
  'Timers hide race conditions. Fix: derive the value with computed(), or load it with a resource.';
const BACKEND_MESSAGE =
  'Only *-api.ts files talk to the backend. Fix: add a function with httpResource() there and call it.';

const noRxjsTimers = {
  name: 'rxjs',
  importNames: ['interval', 'timer'],
  message: TIMER_MESSAGE,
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
    plugins: { pricer: { rules: { 'feature-boundaries': featureBoundaries } } },
    languageOptions: { parserOptions: { projectService: true } },
    processor: angular.processInlineTemplates,
    rules: {
      'pricer/feature-boundaries': 'error',
      // Angular components are often a decorator on an empty class.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'no-restricted-globals': [
        'error',
        ...TIMERS.map((name) => ({ name, message: TIMER_MESSAGE })),
        ...['fetch', 'XMLHttpRequest', 'EventSource', 'WebSocket'].map((name) => ({
          name,
          message: BACKEND_MESSAGE,
        })),
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis', 'self'].flatMap((object) => [
          ...TIMERS.map((property) => ({ object, property, message: TIMER_MESSAGE })),
          { object, property: 'fetch', message: BACKEND_MESSAGE },
        ]),
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression:matches([callee.property.name='subscribe'], [callee.property.value='subscribe'])",
          message:
            'A manual subscribe() leaks unless someone ends it. Fix: use httpResource(), toSignal() or the async pipe.',
        },
      ],
      'no-restricted-imports': [
        'error',
        { paths: [noRxjsTimers, { name: '@angular/common/http', message: BACKEND_MESSAGE }] },
      ],
    },
  },
  {
    files: ['src/app/**/*-api.ts'],
    rules: { 'no-restricted-imports': ['error', { paths: [noRxjsTimers] }] },
  },
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: { '@angular-eslint/template/no-any': 'error' },
  },
);
