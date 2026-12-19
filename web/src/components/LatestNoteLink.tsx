"use client";

import React from "react";
import Link from "next/link";
import { useLatestNoteId } from "@/hooks/useLatestNoteId";

/**
 * Zincirdeki en son gerçek senede link verir. Zincirde senet yoksa hiçbir şey göstermez.
 * `label` içindeki "{id}" ifadesi senet numarasıyla değiştirilir. `icon` metnin sonuna eklenir.
 */
export function LatestNoteLink({
  className,
  label,
  icon,
}: {
  className?: string;
  label: string;
  icon?: React.ReactNode;
}) {
  const latestId = useLatestNoteId();
  if (latestId === null) return null;
  return (
    <Link href={`/note/${latestId.toString()}`} className={className}>
      {label.replace("{id}", latestId.toString())}
      {icon}
    </Link>
  );
}
