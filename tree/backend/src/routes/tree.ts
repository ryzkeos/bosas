import { Router } from "express";
import { z } from "zod";
import { db, get_all, get_one, run } from "../db/connection.js";
import { require_role } from "../middleware/auth.js";
import { load_species } from "../services/tree_service.js";
import { GROUP_ICONS, LEVEL_LABELS, MAX_LEVEL, type AuthUser, type NodeRow } from "../types.js";
import { log_activity } from "../utils/activity.js";
import { AppError, forbidden } from "../utils/errors.js";
import { assert_found, int_param, now_iso } from "../utils/helpers.js";
import { optional_text, parse, text } from "../utils/validate.js";

export const tree_router = Router();

tree_router.get("/tree", (_req, res) => {
  const nodes = get_all<NodeRow>("SELECT * FROM nodes ORDER BY position, name COLLATE NOCASE");
  const species = new Map(load_species().map((item) => [item.id, item]));
  const counts = new Map<number, number>();
  for (const node of [...nodes].sort((a, b) => b.level - a.level)) {
    const own = (counts.get(node.id) ?? 0) + (species.has(node.id) ? 1 : 0);
    counts.set(node.id, own);
    if (node.parent_id !== null) counts.set(node.parent_id, (counts.get(node.parent_id) ?? 0) + own);
  }
  res.json({
    levels: Object.entries(LEVEL_LABELS).map(([level, label]) => ({ level: Number(level), label })),
    nodes: nodes.map((node) => ({
      id: node.id,
      parent_id: node.parent_id,
      level: node.level,
      name: node.name,
      description: node.description,
      icon: node.icon,
      position: node.position,
      species_count: counts.get(node.id) ?? 0,
      species: species.get(node.id) ?? null,
    })),
  });
});

const species_schema = z.object({
  scientific_name: text("Scientific name", 140),
  habitat: optional_text("Habitat", 160),
  diet: optional_text("Diet", 120),
  lifespan: optional_text("Lifespan", 80),
  size: optional_text("Size", 120),
  conservation_status: optional_text("Conservation status", 80),
  fun_fact: optional_text("Fun fact", 300),
});

const create_schema = z.object({
  parent_id: z.number("Parent is required.").int().min(1, "Parent is required."),
  name: text("Name", 120),
  description: text("Description", 500),
  icon: z.enum(GROUP_ICONS).nullish(),
  species: species_schema.optional(),
});

const update_schema = create_schema.omit({ parent_id: true });

type SpeciesInput = z.infer<typeof species_schema>;

function assert_unique_name(parent_id: number, name: string, ignore_id?: number) {
  const clash = get_one<{ id: number }>("SELECT id FROM nodes WHERE parent_id = ? AND name = ? COLLATE NOCASE AND id != ?", parent_id, name, ignore_id ?? 0);
  if (clash)
    throw new AppError(409, "name_taken", "An Item With This Name Already Exists Here.", {
      name: "An item with this name already exists here.",
    });
}

function write_species(node_id: number, species: SpeciesInput) {
  run(
    `INSERT INTO species (node_id, scientific_name, habitat, diet, lifespan, size, conservation_status, fun_fact, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (node_id) DO UPDATE SET scientific_name = excluded.scientific_name, habitat = excluded.habitat, diet = excluded.diet,
       lifespan = excluded.lifespan, size = excluded.size, conservation_status = excluded.conservation_status,
       fun_fact = excluded.fun_fact, updated_at = excluded.updated_at`,
    node_id,
    species.scientific_name,
    species.habitat,
    species.diet,
    species.lifespan,
    species.size,
    species.conservation_status,
    species.fun_fact,
    now_iso(),
  );
}

function require_species(level: number, species: SpeciesInput | undefined): SpeciesInput | null {
  if (level !== MAX_LEVEL) return null;
  if (!species)
    throw new AppError(422, "validation_failed", "Check The Highlighted Fields And Try Again.", { scientific_name: "Add the species details." });
  return species;
}

const insert_node = db.transaction(
  (parent: NodeRow, body: z.infer<typeof create_schema>, species: SpeciesInput | null) => {
    const now = now_iso();
    const next = get_one<{ next: number }>("SELECT COALESCE(MAX(position), 0) + 1 AS next FROM nodes WHERE parent_id = ?", parent.id);
    const level = parent.level + 1;
    const result = run(
      "INSERT INTO nodes (parent_id, level, name, description, icon, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      parent.id,
      level,
      body.name,
      body.description,
      level === 2 ? (body.icon ?? "leaf") : null,
      next?.next ?? 1,
      now,
      now,
    );
    const id = Number(result.lastInsertRowid);
    if (species) write_species(id, species);
    return id;
  },
);

tree_router.post("/nodes", require_role("admin"), (req, res) => {
  const user = req.user as AuthUser;
  const body = parse(create_schema, req.body);
  const parent = assert_found(get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", body.parent_id), "Parent");
  if (parent.level >= MAX_LEVEL) throw new AppError(400, "bad_request", "Species Are The Last Level And Cannot Have Items Below.");
  const species = require_species(parent.level + 1, body.species);
  assert_unique_name(parent.id, body.name);
  const id = insert_node(parent, body, species);
  log_activity(user.id, "node_create", "node", id, `${LEVEL_LABELS[parent.level + 1]}: ${body.name}`);
  res.status(201).json({ node: get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id) });
});

const update_node = db.transaction((node: NodeRow, body: z.infer<typeof update_schema>, species: SpeciesInput | null) => {
  run(
    "UPDATE nodes SET name = ?, description = ?, icon = ?, updated_at = ? WHERE id = ?",
    body.name,
    body.description,
    node.level === 2 ? (body.icon ?? node.icon ?? "leaf") : null,
    now_iso(),
    node.id,
  );
  if (species) write_species(node.id, species);
});

tree_router.patch("/nodes/:id", require_role("admin"), (req, res) => {
  const user = req.user as AuthUser;
  const id = int_param(req, "id");
  const node = assert_found(get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id));
  if (node.level === 1) throw forbidden("The Root Item Cannot Be Changed.");
  const body = parse(update_schema, req.body);
  const species = require_species(node.level, body.species);
  assert_unique_name(node.parent_id as number, body.name, id);
  update_node(node, body, species);
  log_activity(user.id, "node_update", "node", id, body.name);
  res.json({ node: get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id) });
});

tree_router.delete("/nodes/:id", require_role("admin"), (req, res) => {
  const user = req.user as AuthUser;
  const id = int_param(req, "id");
  const node = assert_found(get_one<NodeRow>("SELECT * FROM nodes WHERE id = ?", id));
  if (node.level === 1) throw forbidden("The Root Item Cannot Be Deleted.");
  const counts = get_one<{ total: number; species: number }>(
    `WITH RECURSIVE down(id) AS (
       SELECT id FROM nodes WHERE id = ?
       UNION ALL SELECT n.id FROM nodes n JOIN down d ON n.parent_id = d.id
     ) SELECT COUNT(*) AS total, (SELECT COUNT(*) FROM species WHERE node_id IN (SELECT id FROM down)) AS species FROM down`,
    id,
  );
  run("DELETE FROM nodes WHERE id = ?", id);
  log_activity(user.id, "node_delete", "node", id, `${LEVEL_LABELS[node.level]}: ${node.name} (${counts?.total ?? 1} items)`);
  res.json({ ok: true, removed: counts?.total ?? 1, species: counts?.species ?? 0 });
});
