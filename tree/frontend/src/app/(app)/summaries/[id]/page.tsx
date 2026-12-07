"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { RoleGate } from "@/components/auth/role_gate";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { CardGrid } from "@/components/common/card_grid";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { SkeletonList } from "@/components/common/skeleton";
import { use_toast } from "@/components/common/toast";
import { PathList } from "@/components/summary/path_list";
import { SpeciesFacts } from "@/components/summary/species_facts";
import { SummaryView } from "@/components/summary/summary_view";
import { to_api_error } from "@/services/api_client";
import { summary_service } from "@/services/summary_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_date_time } from "@/shared/utils/formatters";
import { summary_copy_text } from "@/shared/utils/summary_paths";
import { use_selection } from "@/state/selection_context";

export default function SummaryDetailPage() {
  use_page_title("Saved Summary");
  return (
    <RoleGate roles={["user", "admin"]}>
      <SummaryDetail />
    </RoleGate>
  );
}

function SummaryDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { notify } = use_toast();
  const selection = use_selection();
  const id = Number(params.id);
  const state = use_async_data((signal) => summary_service.get(id, signal), [id]);
  const [confirming, set_confirming] = useState(false);
  const [removing, set_removing] = useState(false);

  if (state.status === "error" && !state.data) return <ErrorState message={state.error?.message ?? ""} on_retry={state.reload} />;
  if (!state.data) return <SkeletonList rows={4} height="5rem" label="Loading Summary" />;
  const summary = state.data.summary;

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary_copy_text(summary.title, summary.result));
      notify("Summary copied.", "success");
    } catch {
      notify("Could not copy the summary.", "error");
    }
  }

  async function remove() {
    set_removing(true);
    try {
      await summary_service.remove(summary.id);
      notify("Summary deleted.", "success");
      router.replace("/summaries");
    } catch (caught) {
      notify(to_api_error(caught).message, "error");
      set_removing(false);
    }
  }

  return (
    <>
      <PageHead
        title={summary.title}
        subtitle={`Saved ${format_date_time(summary.created_at)}`}
        actions={
          <>
            <Button variant="primary" icon="tree" onClick={() => { selection.replace(summary.species_ids); router.push("/"); }}>Open In Explorer</Button>
            <Button icon="copy" onClick={copy}>Copy Text</Button>
            <Button variant="danger" icon="trash" onClick={() => set_confirming(true)}>Delete</Button>
          </>
        }
      />
      {summary.note ? <Banner tone="info">{summary.note}</Banner> : null}
      <Card>
        <SummaryView result={summary.result} />
      </Card>
      <Card>
        <SectionHead title="Paths" note={`${summary.result.items.length} Saved`} />
        <div style={{ height: "var(--space_3)" }} />
        <CardGrid cols={2}>
          {summary.result.items.map((item, position) => (
            <div key={item.id} style={{ display: "grid", alignContent: "start", gap: "var(--space_3)", minWidth: 0 }}>
              <PathList label={`Path ${position + 1}: ${item.name}`} steps={item.path} />
              <SpeciesFacts species={item} />
            </div>
          ))}
        </CardGrid>
      </Card>
      <ConfirmDialog
        open={confirming}
        title="Delete Summary"
        message={`This deletes ${summary.title}. The animals in the tree are not changed. This action cannot be undone.`}
        confirm_label="Delete"
        danger
        loading={removing}
        on_confirm={remove}
        on_cancel={() => set_confirming(false)}
      />
    </>
  );
}
