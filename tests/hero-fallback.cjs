const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

for (const [width, reduced, skip] of [[390, false, true], [1440, true, true], [767, false, true], [768, false, false]]) {
  test(`hero setup at ${width}px, reduced motion ${reduced}`, () => {
    let effect;
    let canvasReads = 0;
    const exports = {};
    const output = ts.transpileModule(fs.readFileSync('src/components/HeroSection.tsx', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    vm.runInNewContext(output, {
      exports,
      window: { matchMedia(query) {
        assert.equal(query, '(max-width: 767px), (prefers-reduced-motion: reduce)');
        return { matches: width <= 767 || reduced };
      } },
      require(name) {
        if (name === 'react') return {
          useEffect(fn) { effect = fn; },
          useRef() { return { get current() { canvasReads++; return null; } }; },
        };
        if (name === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null };
        throw new Error(`Unexpected dependency load: ${name}`);
      },
    });
    exports.default();
    effect();
    assert.equal(canvasReads, skip ? 0 : 1);
  });
}
