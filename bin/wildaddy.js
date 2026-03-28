#!/usr/bin/env node
import('../src/cli.js').then((m) => m.run(process.argv)).catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
