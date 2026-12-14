import type { Metadata } from "next";
import { KanbanBoard } from "@/components/tools/KanbanBoard";
import { ToolShell } from "@/components/tools/ToolShell";

export const metadata: Metadata = { title: "Kanban Board", description: "A local-first kanban board for tracking work." };

export default function KanbanBoardPage() {
  return <ToolShell title="Kanban Board" description="A local-first kanban board. Columns and cards persist in this browser."><KanbanBoard /></ToolShell>;
}
