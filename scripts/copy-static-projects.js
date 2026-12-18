import { cpSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const output = resolve(root, "dist");
const projects = [
  "01_IT_Desk",
  "02_Inventario_IT",
  "03_Monitoreo_IT",
  "05_Gestion_IT_Integrado",
];

copyFileSync(resolve(root, "portfolio-data.js"), resolve(output, "portfolio-data.js"));

for (const project of projects) {
  cpSync(resolve(root, project), resolve(output, project), { recursive: true });
}
