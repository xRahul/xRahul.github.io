import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadSnapshot, selectShown } from './scripts/showcase.mjs';

function projectInputs() {
  const inputs = {
    main: resolve(import.meta.dirname, 'index.html'),
    404: resolve(import.meta.dirname, '404.html'),
  };
  try {
    if (existsSync(resolve(import.meta.dirname, 'projects/index.html'))) {
      inputs['projects-index'] = resolve(
        import.meta.dirname,
        'projects/index.html'
      );
    }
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

export default {
  build: {
    rollupOptions: {
      input: projectInputs(),
    },
  },
};
