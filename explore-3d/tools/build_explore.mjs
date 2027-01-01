#!/usr/bin/env node
/**
 * Bundle explore-3d for GitHub Pages.
 *
 * Source .js files stay the single source of truth. Rebuild from the repo root:
 *   npm run build:explore
 *
 * dist/explore.js is the default startup graph. Three.js stays in the bundle.
 * Dynamic imports for distant harbour towns, the indoor corridor and planners
 * remain split so they are not on the critical campus-ready path.
 */
import { build } from 'esbuild';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const exploreRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(exploreRoot, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await build({
  absWorkingDir: exploreRoot,
  entryPoints: {
    explore: './explore.js',
  },
  outdir: dist,
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  sourcemap: false,
  target: ['es2022'],
  platform: 'browser',
  legalComments: 'none',
  alias: {
    three: './vendor/three.module.min.js',
    'three/addons/controls/OrbitControls.js': './vendor/addons/controls/OrbitControls.js',
    'three/addons/geometries/RoundedBoxGeometry.js': './vendor/addons/geometries/RoundedBoxGeometry.js',
  },
  plugins: [{
    name: 'strip-query-and-json',
    setup(build) {
      build.onResolve({ filter: /.*/ }, args => {
        if (args.path.startsWith('three/addons/')) {
          return { path: join(exploreRoot, 'vendor/addons', args.path.slice('three/addons/'.length).split('?')[0]) };
        }
        return undefined;
      });
      build.onResolve({ filter: /\?.*$/ }, args => {
        const clean = args.path.split('?')[0];
        return { path: join(args.resolveDir, clean) };
      });
      // Bundled files live in dist/, but campus assets stay next to index.html.
      // Rewrite import.meta.url back to the original source path so scene
      // images, JSON fetches and texture URLs keep resolving.
      build.onLoad({ filter: /\.js$/ }, args => {
        if (!args.path.startsWith(exploreRoot) || args.path.includes('/dist/')) return undefined;
        const source = readFileSync(args.path, 'utf8');
        if (!source.includes('import.meta.url')) return undefined;
        const rel = './' + relative(exploreRoot, args.path).replaceAll('\\', '/');
        return {
          contents: source.replaceAll('import.meta.url', `new URL(${JSON.stringify(rel)}, document.baseURI).href`),
          loader: 'js',
        };
      });
    },
  }],
  loader: {
    '.json': 'json',
  },
});

console.log('Bundled explore-3d into', dist);
console.log(readdirSync(dist).length, 'output files');
