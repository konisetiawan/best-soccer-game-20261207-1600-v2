import { cp, mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repositoryRoot = dirname(fileURLToPath(import.meta.url));
const outputDirectory = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

await mkdir(outputDirectory, { recursive: true });
await cp(join(repositoryRoot, "game"), join(outputDirectory, "game"), { recursive: true, force: true });
await cp(join(repositoryRoot, "screenshots"), join(outputDirectory, "screenshots"), { recursive: true, force: true });

async function describeFolder(folderPath: string): Promise<string[]> {
  const lines: string[] = [];
  async function visit(currentPath: string, relativePath: string): Promise<void> {
    const entries = await readdir(currentPath, { withFileTypes: true });
    for (const entry of entries) {
      const childPath = join(currentPath, entry.name);
      const childRelativePath = relativePath ? `${relativePath}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        lines.push(`  ${childRelativePath}/`);
        await visit(childPath, childRelativePath);
      } else {
        const details = await stat(childPath);
        lines.push(`  ${childRelativePath} (${details.size} bytes)`);
      }
    }
  }
  try {
    await visit(folderPath, "");
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    lines.push(`  [unavailable: ${reason}]`);
  }
  return lines.length ? lines : ["  [empty]"];
}

let dossierBytes: Uint8Array;
try {
  dossierBytes = await buildDossier(outputDirectory, caps);
} catch (error) {
  const reason = error instanceof DossierError
    ? error.message
    : error instanceof Error
      ? error.message
      : String(error);
  const gameListing = await describeFolder(join(outputDirectory, "game"));
  const screenshotListing = await describeFolder(join(outputDirectory, "screenshots"));
  console.error(`Dossier build failed: ${reason}`);
  console.error(`Caps: ${JSON.stringify(caps, null, 2)}`);
  console.error(`Output game/ listing:\n${gameListing.join("\n")}`);
  console.error(`Output screenshots/ listing:\n${screenshotListing.join("\n")}`);
  process.exitCode = 1;
  throw error;
}

await writeFile(join(outputDirectory, "dossier.json"), dossierBytes);
