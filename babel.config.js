// Turbopack runs this through babel-loader so unplugin-typegpu can compile
// 'use gpu' functions into WGSL. SWC still handles everything else.
module.exports = (api) => {
  api.cache(true);
  return {
    presets: ["next/babel"],
    plugins: ["unplugin-typegpu/babel"],
  };
};
