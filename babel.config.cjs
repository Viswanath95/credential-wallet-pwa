// Babel is used ONLY by Jest, to turn TypeScript + JSX into plain JavaScript.
// (Vite has its own compiler for the app itself.)
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
    '@babel/preset-typescript',
  ],
};
