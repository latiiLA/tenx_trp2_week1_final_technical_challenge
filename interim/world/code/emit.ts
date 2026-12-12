import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPackage } from "./index";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "dist");
const pkg = buildPackage();

mkdirSync(join(outDir, "incidents"), { recursive: true });

writeFileSync(join(outDir, "world.package.json"), JSON.stringify(pkg, null, 2), "utf8");
writeFileSync(join(outDir, "world.json"), JSON.stringify(pkg.world, null, 2), "utf8");

for (const incident of pkg.incidents) {
  const publicOnly = {
    id: incident.id,
    title: incident.title,
    causeClass: incident.causeClass,
    mechanismAlias: incident.mechanismAlias,
    public: incident.public,
  };
  const sealed = {
    id: incident.id,
    sealed: incident.sealed,
  };
  writeFileSync(
    join(outDir, "incidents", `${incident.id}.public.json`),
    JSON.stringify(publicOnly, null, 2),
    "utf8"
  );
  writeFileSync(
    join(outDir, "incidents", `${incident.id}.sealed.json`),
    JSON.stringify(sealed, null, 2),
    "utf8"
  );
  writeFileSync(
    join(outDir, "incidents", `${incident.id}.json`),
    JSON.stringify(incident, null, 2),
    "utf8"
  );
}

console.log(`Wrote ${pkg.incidents.length} incidents + world → ${outDir}`);
