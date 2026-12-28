import path from 'node:path';

const APP = `${path.sep}src${path.sep}app${path.sep}`;

/** The folder directly under src/app/ that a file belongs to, or null for the files in src/app/ itself. */
function featureOf(file) {
  const start = file.lastIndexOf(APP);
  if (start === -1) return null;
  const parts = file.slice(start + APP.length).split(path.sep);
  return parts.length > 1 ? parts[0] : null;
}

/** Resolves every import, so ./../, dynamic imports and import types can't slip past. */
export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      crossing:
        "'{{from}}' must not import '{{source}}'. Fix: move code that two features need to src/app/shared/, " +
        'or let a file directly in src/app/ combine them.',
    },
  },
  create(context) {
    const from = featureOf(context.filename);
    if (from === null) return {};

    function check(source) {
      if (typeof source?.value !== 'string' || !source.value.startsWith('.')) return;
      const target = path.resolve(path.dirname(context.filename), source.value);
      const to = featureOf(target);
      if (to !== from && to !== 'shared') {
        context.report({
          node: source,
          messageId: 'crossing',
          data: { from, source: source.value },
        });
      }
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      TSImportType: (node) => check(node.source ?? node.argument?.literal),
    };
  },
};
