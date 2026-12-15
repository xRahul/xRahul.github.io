import { resolve } from 'node:path';
import {
  homeCardsHtml,
  itemListJsonLd,
  loadSnapshot,
  selectShown,
} from './scripts/showcase.mjs';

function projectInputs() {
  const inputs = {
    main: resolve(import.meta.dirname, 'index.html'),
    404: resolve(import.meta.dirname, '404.html'),
  };
  try {
    for (const e of selectShown(loadSnapshot())) {
      inputs[`project-${e.slug}`] = resolve(
        import.meta.dirname,
        'projects',
        e.slug,
        'index.html'
      );
    }
  } catch {
    // generation step (prebuild) normally creates these; empty snapshot = home only
  }
  return inputs;
}

function showcasePlugin() {
  return {
    name: 'rahulja-showcase',
    transformIndexHtml(html, ctx) {
      if (ctx.path !== '/' && ctx.path !== '/index.html') return html;
      let snapshot;
      try {
        snapshot = loadSnapshot();
      } catch {
        console.warn(
          '[showcase] snapshot missing/unreadable — home renders without projects (run npm run build)'
        );
        return html;
      }
      const shown = selectShown(snapshot);
      let out = html.replace('<!--projects-->', () => homeCardsHtml(snapshot));
      const ld = itemListJsonLd(shown);
      if (ld) out = out.replace('</head>', `${ld}\n  </head>`);
      return out;
    },
  };
}

export default {
  plugins: [showcasePlugin()],
  build: {
    rollupOptions: {
      input: projectInputs(),
    },
  },
};
