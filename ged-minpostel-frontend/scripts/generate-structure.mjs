import fs from "fs";
import path from "path";

const structure = JSON.parse(
  fs.readFileSync("./project-structure.json", "utf8"),
);

let created = 0;
let skipped = 0;

function createTree(basePath, node) {
  if (Array.isArray(node)) {
    node.forEach((file) => {
      const filePath = path.join(basePath, file);
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, "");
        console.log(`  + FILE   ${filePath}`);
        created++;
      } else {
        skipped++;
      }
    });
    return;
  }

  for (const [name, value] of Object.entries(node)) {
    if (name === "_files") {
      value.forEach((file) => {
        const filePath = path.join(basePath, file);
        if (!fs.existsSync(filePath)) {
          fs.writeFileSync(filePath, "");
          console.log(`  + FILE   ${filePath}`);
          created++;
        } else {
          skipped++;
        }
      });
      continue;
    }

    if (name === "_rootFiles") {
      value.forEach((file) => {
        if (!fs.existsSync(file)) {
          fs.writeFileSync(file, "");
          console.log(`  + FILE   ${file}`);
          created++;
        } else {
          skipped++;
        }
      });
      continue;
    }

    const dirPath = path.join(basePath, name);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`  + DIR    ${dirPath}`);
    }

    createTree(dirPath, value);
  }
}

console.log("\n🔧 Mise à jour de la structure GED-MINPOSTEL...\n");
createTree(".", structure);
console.log(
  `\n✅ Terminé — ${created} élément(s) créé(s), ${skipped} déjà existant(s) (inchangés).`,
);
