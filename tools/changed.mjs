// Does a push need this starter's browser checks? Prints run=true or run=false (for a GitHub Actions step output).
//   node tools/changed.mjs <folder> [the commit before the push]
// A branch is compared with where it left main, so every change on it is checked, not only the last push. It skips a
// starter only when every changed file is in another starter's folder (or is a text in docs/). Anything else (tests,
// tools, workflows, root files), a manual or nightly run, or a history it cannot read: run.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const [folder, before] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

// true: this starter must be checked, given the files that changed.
export function needs(name, files, isStarter) {
  return files.some((f) => {
    const top = f.split("/")[0];
    if (top === name) return true;
    return !(isStarter(top) && f.includes("/")) && !/^docs\/.*\.md$/.test(f);
  });
}

function decide() {
  const event = process.env.GITHUB_EVENT_NAME, branch = process.env.GITHUB_REF_NAME;
  if (event && event !== "push") return true;
  const base = branch === "main" || !branch ? before : git("merge-base", "origin/main", "HEAD");
  if (!base || /^0+$/.test(base)) return true;
  const files = git("diff", "--name-only", "--no-renames", base, "HEAD").split("\n").filter(Boolean);
  return needs(folder, files, (dir) => existsSync(`${dir}/ghost.json`));
}

if (folder) {
  let run = true;
  try { run = decide(); } catch { /* unknown history: check it */ }
  console.log(`run=${run}`);
}
