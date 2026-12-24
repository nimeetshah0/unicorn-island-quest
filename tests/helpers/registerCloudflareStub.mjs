import { registerHooks } from 'node:module';

const STUB_SOURCE = `
export class DurableObject {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
}
`;

const STUB_URL = `data:text/javascript;base64,${Buffer.from(STUB_SOURCE, 'utf8').toString('base64')}`;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { url: STUB_URL, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
