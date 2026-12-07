import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = fileURLToPath(new URL("../.qa/platform-client.test.cjs", import.meta.url));
await build({
  absWorkingDir: root,
  entryPoints: ["tests/platform-client.test.tsx"],
  outfile: output,
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  packages: "external",
  loader: { ".css": "empty" },
});
execFileSync(process.execPath, ["--test", output], { cwd: root, stdio: "inherit" });
