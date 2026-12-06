import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { format_text } from "@/shared/utils/format_text";
import styles from "./operation_log.module.css";

export interface LogEntry {
  id: number;
  text: string;
}

export function OperationLog({ entries, on_clear }: { entries: LogEntry[]; on_clear: () => void }) {
  return (
    <div className={styles.log}>
      <SectionHead title="Operation Log" note="Newest First" />
      {entries.length === 0 ? (
        <p className={styles.empty}>{format_text("No operations yet. Try Search, Preorder, or Height and leaves.")}</p>
      ) : (
        <>
          <ol className={styles.list}>
            {entries.map((entry, position) => (
              <li key={entry.id} className={styles.entry}>
                <span className={styles.number}>{`${position + 1}.`}</span>
                <span className={styles.text}>{entry.text}</span>
              </li>
            ))}
          </ol>
          <Row>
            <Button icon="trash" onClick={on_clear}>
              Clear Log
            </Button>
          </Row>
        </>
      )}
    </div>
  );
}
