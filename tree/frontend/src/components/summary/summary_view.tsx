import { Badge } from "@/components/common/badge";
import { FactTile } from "@/components/common/fact_tile";
import { Row } from "@/components/common/row";
import { format_number } from "@/shared/utils/formatters";
import type { SummaryResult } from "@/types";
import styles from "./summary_view.module.css";

export function SummaryView({ result, cols = 3 }: { result: SummaryResult; cols?: number }) {
  const totals = result.totals;
  return (
    <div className={styles.view}>
      <p className={styles.text}>{result.text}</p>
      <Row cols={cols}>
        <FactTile icon="leaf" label="Animals" value={format_number(totals.count)} />
        <FactTile icon="tree" label="Groups" value={format_number(totals.group_count)} />
        <FactTile icon="folder" label="Classes" value={format_number(totals.class_count)} />
      </Row>
      <Row wrap justify="start">
        {result.groups.map((item) => (
          <Badge key={item.name} tone="neutral">{`${item.name}: ${item.count}`}</Badge>
        ))}
      </Row>
    </div>
  );
}
