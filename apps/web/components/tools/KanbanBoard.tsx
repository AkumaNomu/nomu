"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Trash2, X } from "lucide-react";
import styles from "./KanbanBoard.module.css";

type Card = { id: string; title: string; notes: string };
type Column = { id: string; title: string; cards: Card[] };

const STORAGE_KEY = "nomu-kanban-board";

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function defaults(): Column[] {
  return [
    { id: uid(), title: "Todo", cards: [{ id: uid(), title: "Welcome to your board", notes: "Drag cards between columns. Everything stays in this browser." }] },
    { id: uid(), title: "Doing", cards: [] },
    { id: uid(), title: "Done", cards: [] },
  ];
}

function load(): Column[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw) as Column[];
    if (!Array.isArray(parsed)) return defaults();
    return parsed.filter((col) => typeof col?.title === "string" && Array.isArray(col?.cards));
  } catch {
    return defaults();
  }
}

export function KanbanBoard() {
  const [columns, setColumns] = useState<Column[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [newColumn, setNewColumn] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ columnId: string; cardId: string; title: string; notes: string } | null>(null);
  const dragCard = useRef<{ columnId: string; cardId: string } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration-safe localStorage read, matches QuickAccessGrid pattern
    setColumns(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(columns));
    } catch {
      // ignore private-mode write failures
    }
  }, [columns, hydrated]);

  const total = useMemo(() => columns.reduce((sum, col) => sum + col.cards.length, 0), [columns]);

  function mutate(next: Column[]) {
    setColumns(next);
  }

  function addColumn() {
    const title = newColumn.trim();
    if (!title) return;
    mutate([...columns, { id: uid(), title, cards: [] }]);
    setNewColumn("");
  }

  function renameColumn(id: string, title: string) {
    mutate(columns.map((col) => (col.id === id ? { ...col, title } : col)));
  }

  function removeColumn(id: string) {
    mutate(columns.filter((col) => col.id !== id));
  }

  function addCard(columnId: string) {
    const title = (drafts[columnId] ?? "").trim();
    if (!title) return;
    mutate(columns.map((col) => (col.id === columnId ? { ...col, cards: [...col.cards, { id: uid(), title, notes: "" }] } : col)));
    setDrafts((current) => ({ ...current, [columnId]: "" }));
  }

  function removeCard(columnId: string, cardId: string) {
    mutate(columns.map((col) => (col.id === columnId ? { ...col, cards: col.cards.filter((card) => card.id !== cardId) } : col)));
  }

  function moveCard(columnId: string, cardId: string, direction: -1 | 1) {
    const index = columns.findIndex((col) => col.id === columnId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= columns.length) return;
    const source = columns[index];
    const card = source.cards.find((entry) => entry.id === cardId);
    if (!card) return;
    const next = columns.map((col) => ({ ...col, cards: [...col.cards] }));
    next[index].cards = next[index].cards.filter((entry) => entry.id !== cardId);
    next[target].cards = [...next[target].cards, card];
    mutate(next);
  }

  function dropCard(targetColumnId: string) {
    const payload = dragCard.current;
    dragCard.current = null;
    if (!payload || payload.columnId === targetColumnId) return;
    const source = columns.find((col) => col.id === payload.columnId);
    const card = source?.cards.find((entry) => entry.id === payload.cardId);
    if (!card) return;
    mutate(columns.map((col) => {
      if (col.id === payload.columnId) return { ...col, cards: col.cards.filter((entry) => entry.id !== payload.cardId) };
      if (col.id === targetColumnId) return { ...col, cards: [...col.cards, card] };
      return col;
    }));
  }

  function saveEdit() {
    if (!editing) return;
    mutate(columns.map((col) => (col.id === editing.columnId ? { ...col, cards: col.cards.map((card) => (card.id === editing.cardId ? { ...card, title: editing.title.trim() || card.title, notes: editing.notes } : card)) } : col)));
    setEditing(null);
  }

  if (!hydrated) return <div className={styles.board} aria-busy="true"><p className={styles.hint}>Loading board…</p></div>;

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <p className={styles.hint} aria-live="polite">{total} {total === 1 ? "card" : "cards"} · stored locally</p>
        <form className={styles.addColumn} onSubmit={(event) => { event.preventDefault(); addColumn(); }}>
          <label className="sr-only" htmlFor="kanban-new-column">New column name</label>
          <input id="kanban-new-column" className={styles.input} value={newColumn} onChange={(event) => setNewColumn(event.target.value)} placeholder="New column…" autoComplete="off" />
          <button className={styles.button} type="submit" disabled={!newColumn.trim()}><Plus aria-hidden="true" size={15} /> Add</button>
        </form>
      </div>
      <div className={styles.board} role="list" aria-label="Kanban board">
        {columns.map((column) => (
          <section key={column.id} className={styles.column} role="listitem" aria-label={column.title} onDragOver={(event) => event.preventDefault()} onDrop={() => dropCard(column.id)}>
            <header className={styles.columnHead}>
              <input className={styles.columnTitle} value={column.title} onChange={(event) => renameColumn(column.id, event.target.value)} aria-label="Column title" />
              <span className={styles.count} aria-label={`${column.cards.length} cards`}>{column.cards.length}</span>
              <button className={styles.iconButton} type="button" onClick={() => removeColumn(column.id)} aria-label={`Delete ${column.title} column`}><Trash2 aria-hidden="true" size={14} /></button>
            </header>
            <div className={styles.cards}>
              {column.cards.map((card) => (
                <article key={card.id} className={styles.card} draggable onDragStart={() => { dragCard.current = { columnId: column.id, cardId: card.id }; }} tabIndex={0} onKeyDown={(event) => { if (event.key === "ArrowLeft") moveCard(column.id, card.id, -1); if (event.key === "ArrowRight") moveCard(column.id, card.id, 1); }} aria-label={card.title}>
                  <button className={styles.cardMain} type="button" onClick={() => setEditing({ columnId: column.id, cardId: card.id, title: card.title, notes: card.notes })}>
                    <strong>{card.title}</strong>
                    {card.notes ? <span>{card.notes}</span> : null}
                  </button>
                  <div className={styles.cardActions}>
                    <button type="button" onClick={() => moveCard(column.id, card.id, -1)} aria-label={`Move ${card.title} left`}><ArrowLeft aria-hidden="true" size={14} /></button>
                    <button type="button" onClick={() => moveCard(column.id, card.id, 1)} aria-label={`Move ${card.title} right`}><ArrowRight aria-hidden="true" size={14} /></button>
                    <button type="button" onClick={() => removeCard(column.id, card.id)} aria-label={`Delete ${card.title}`}><X aria-hidden="true" size={14} /></button>
                  </div>
                </article>
              ))}
              {column.cards.length === 0 ? <p className={styles.empty}>Drop cards here.</p> : null}
            </div>
            <form className={styles.addCard} onSubmit={(event) => { event.preventDefault(); addCard(column.id); }}>
              <label className="sr-only" htmlFor={`kanban-new-${column.id}`}>New card in {column.title}</label>
              <input id={`kanban-new-${column.id}`} className={styles.input} value={drafts[column.id] ?? ""} onChange={(event) => setDrafts((current) => ({ ...current, [column.id]: event.target.value }))} placeholder="New card…" autoComplete="off" />
              <button className={styles.buttonSecondary} type="submit" disabled={!(drafts[column.id] ?? "").trim()} aria-label={`Add card to ${column.title}`}><Plus aria-hidden="true" size={15} /></button>
            </form>
          </section>
        ))}
      </div>
      {editing ? (
        <div className={styles.dialogBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
          <section className={styles.dialog} role="dialog" aria-modal="true" aria-label="Edit card">
            <label>Title<input className={styles.input} value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></label>
            <label>Notes<textarea className={styles.textarea} value={editing.notes} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} rows={4} placeholder="Details, links, checklists…" /></label>
            <div className={styles.dialogActions}>
              <button className={styles.button} type="button" onClick={saveEdit}>Save</button>
              <button className={styles.buttonSecondary} type="button" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
