// The package is "type": "module", so Node would read dist/cjs/*.js as ESM.
// This nested package.json tells Node (and TypeScript) that dist/cjs is CommonJS.
import { writeFileSync } from "node:fs";

writeFileSync(
  new URL("../dist/cjs/package.json", import.meta.url),
  JSON.stringify({ type: "commonjs" }, null, 2) + "\n",
);
