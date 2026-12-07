"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { Row } from "@/components/common/row";
import { SelectField } from "@/components/common/select_field";
import { TextField } from "@/components/common/text_field";
import { GROUP_ICONS, LEVEL_LABELS, MAX_LEVEL } from "@/config/constants";
import { to_api_error } from "@/services/api_client";
import { tree_service } from "@/services/tree_service";
import type { NodePayload, TreeNode } from "@/types";
import styles from "./node_form_modal.module.css";

interface NodeFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  parent: TreeNode | null;
  node: TreeNode | null;
  initial_name?: string;
  on_close: () => void;
  on_saved: (id: number, mode: "create" | "edit", name: string) => void;
}

const BLANK = {
  name: "",
  description: "",
  icon: "leaf",
  scientific_name: "",
  habitat: "",
  diet: "",
  lifespan: "",
  size: "",
  conservation_status: "",
  fun_fact: "",
};

type Values = typeof BLANK;

export function NodeFormModal({ open, mode, parent, node, initial_name, on_close, on_saved }: NodeFormModalProps) {
  const level = mode === "create" ? (parent?.level ?? 1) + 1 : (node?.level ?? 2);
  const is_species = level === MAX_LEVEL;
  const [values, set_values] = useState<Values>(BLANK);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [form_error, set_form_error] = useState("");
  const [loading, set_loading] = useState(false);

  useEffect(() => {
    if (!open) return;
    set_errors({});
    set_form_error("");
    if (mode === "edit" && node) {
      const species = node.species;
      set_values({
        name: node.name,
        description: node.description ?? "",
        icon: node.icon ?? "leaf",
        scientific_name: species?.scientific_name ?? "",
        habitat: species?.habitat ?? "",
        diet: species?.diet ?? "",
        lifespan: species?.lifespan ?? "",
        size: species?.size ?? "",
        conservation_status: species?.conservation_status ?? "",
        fun_fact: species?.fun_fact ?? "",
      });
    } else {
      set_values({ ...BLANK, name: initial_name ?? "" });
    }
  }, [open, mode, node, initial_name]);

  const change = (key: keyof Values) => (event: { target: { value: string } }) => set_values((current) => ({ ...current, [key]: event.target.value }));
  const err = (key: string) => errors[key] ?? errors[`species.${key}`];

  async function on_submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!values.name.trim()) next.name = "Name is required.";
    if (!values.description.trim()) next.description = "Description is required.";
    if (is_species && !values.scientific_name.trim()) next.scientific_name = "Scientific name is required.";
    set_errors(next);
    set_form_error("");
    if (Object.keys(next).length > 0) return;
    const { name, description, icon, ...species } = values;
    const payload: NodePayload = { name, description };
    if (level === 2) payload.icon = icon;
    if (is_species) payload.species = species;
    set_loading(true);
    try {
      const result = mode === "create" && parent ? await tree_service.create(parent.id, payload) : await tree_service.update((node as TreeNode).id, payload);
      on_saved(result.node.id, mode, name.trim());
    } catch (caught) {
      const failure = to_api_error(caught);
      set_errors(failure.fields);
      if (Object.keys(failure.fields).length === 0) set_form_error(failure.message);
    } finally {
      set_loading(false);
    }
  }

  const kind = LEVEL_LABELS[level] ?? "Item";
  const field = (key: keyof Values, label: string, max: number) => <TextField label={label} value={values[key]} maxLength={max} onChange={change(key)} error={err(key)} />;

  return (
    <Modal
      open={open}
      size="large"
      title={mode === "create" ? `Add ${kind}` : `Edit ${kind}`}
      on_close={on_close}
      busy={loading}
      footer={
        <>
          <Button onClick={on_close} disabled={loading}>Cancel</Button>
          <Button variant="primary" type="submit" form="node_form" loading={loading}>
            {mode === "create" ? "Add" : "Save Changes"}
          </Button>
        </>
      }
    >
      <form id="node_form" method="post" className={styles.form} onSubmit={on_submit} noValidate>
        {form_error ? <Banner tone="error">{form_error}</Banner> : null}
        {field("name", `${kind} Name`, 120)}
        {level === 2 ? <SelectField label="Icon" value={values.icon} onChange={change("icon")} options={GROUP_ICONS} /> : null}
        <TextField multiline label="Description" value={values.description} maxLength={500} onChange={change("description")} error={err("description")} />
        {is_species ? (
          <div className={styles.section}>
            <span className={styles.section_title}>Species Details</span>
            {field("scientific_name", "Scientific Name", 140)}
            <Row wrap basis="12rem">
              {field("habitat", "Habitat (Optional)", 160)}
              {field("diet", "Diet (Optional)", 120)}
              {field("lifespan", "Lifespan (Optional)", 80)}
              {field("size", "Size (Optional)", 120)}
              {field("conservation_status", "Conservation Status (Optional)", 80)}
            </Row>
            <TextField multiline label="Fun Fact (Optional)" value={values.fun_fact} maxLength={300} onChange={change("fun_fact")} error={err("fun_fact")} />
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
