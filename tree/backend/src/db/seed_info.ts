import { env } from "../config/env.js";
import { db, get_all, get_one, run } from "./connection.js";
import { animals, type AnimalSeed } from "./seed_data/animals.js";
import { add_node, add_user, ensure_admin, ensure_root, guard_production, iso_offset } from "./seed_core.js";
import { build_summary } from "../services/summary_service.js";
import { now_iso } from "../utils/helpers.js";

guard_production("seed:info");

const SAMPLE_SUMMARIES = [
  { title: "Mammal Study", note: "Three mammals from land and sea.", days_old: 6, picks: ["Dog", "Cat", "Whale"] },
  { title: "No Backbone", note: "One animal from each invertebrate class.", days_old: 2, picks: ["Butterfly", "Spider", "Octopus"] },
];

const species_ids = new Map<string, number>();

function add_branch(parent_id: number, level: number, item: AnimalSeed, position: number) {
  const id = add_node(parent_id, level, item.name, item.description, item.icon ?? null, position);
  if (item.species) {
    const info = item.species;
    run(
      "INSERT INTO species (node_id, scientific_name, habitat, diet, lifespan, size, conservation_status, fun_fact, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      info.scientific_name,
      info.habitat,
      info.diet,
      info.lifespan,
      info.size,
      info.conservation_status,
      info.fun_fact,
      now_iso(),
    );
    species_ids.set(item.name, id);
  }
  item.children?.forEach((child, index) => add_branch(id, level + 1, child, index + 1));
}

const load = db.transaction((): boolean => {
  ensure_admin();
  const root = ensure_root();
  if (get_one("SELECT id FROM nodes WHERE level = 2 LIMIT 1")) return false;
  animals.forEach((group, index) => add_branch(root, 2, group, index + 1));

  const user_id = add_user("Ana", "Cruz", "user@local.com", "user", 14, env.seed_password);
  for (const sample of SAMPLE_SUMMARIES) {
    const ids = sample.picks.map((name) => {
      const id = species_ids.get(name);
      if (!id) throw new Error(`sample species missing: ${name}`);
      return id;
    });
    const result = build_summary(ids);
    run(
      "INSERT INTO summaries (user_id, title, note, item_ids, snapshot, item_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      user_id,
      sample.title,
      sample.note,
      JSON.stringify(ids),
      JSON.stringify(result),
      result.totals.count,
      iso_offset(-sample.days_old),
    );
  }
  return true;
});

const loaded = load();
const count = (sql: string) => get_one<{ c: number }>(sql)?.c ?? 0;

if (!loaded) {
  console.log("the animal classification data is already loaded.");
  console.log("run npm run seed:reset and npm run seed first if you want a clean start.");
  process.exit(0);
}

console.log("seed:info complete: the animal classification tree was added to the database.");
console.log(`  groups: ${count("SELECT COUNT(*) AS c FROM nodes WHERE level = 2")}`);
console.log(`  tree items: ${count("SELECT COUNT(*) AS c FROM nodes")}`);
console.log(`  species: ${count("SELECT COUNT(*) AS c FROM species")}`);
console.log(`  saved summaries: ${count("SELECT COUNT(*) AS c FROM summaries")}`);
console.log("");
console.log(`admin: ${env.admin_email} / ${env.admin_password}`);
console.log(`every other account uses the password: ${env.seed_password}`);
for (const user of get_all<{ role: string; email: string }>("SELECT role, email FROM users WHERE role != 'admin' ORDER BY id"))
  console.log(`  ${user.role.padEnd(8)} ${user.email}`);
