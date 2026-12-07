"use client";
import { useCallback, useState } from "react";

export function use_operation_log(initial: string[] = []) {
  const [entries, set_entries] = useState<string[]>(initial);
  const push = useCallback((message: string | null) => { if (message) set_entries((list) => [message, ...list].slice(0, 50)); }, []);
  return { entries, push, set_entries };
}
