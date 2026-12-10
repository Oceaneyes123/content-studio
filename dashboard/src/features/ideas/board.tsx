"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { GripVertical } from "lucide-react";
import { DndContext, PointerSensor, useSensor, useSensors, useDraggable, useDroppable } from "@dnd-kit/core";
import { humanize, shortDate } from "@/domain/format";
import { researchStatuses } from "@/domain/workflow";
import { moveIdea } from "@/server/actions";

type ResearchStatus = (typeof researchStatuses)[number];
type IdeaCard = { id: string; title: string; description: string; researchStatus: ResearchStatus; priority: string; createdAt: Date; channel: { name: string; color: string } | null };

function Lane({ status, count, children }: { status: ResearchStatus; count: number; children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id: status });
  return <section className={`lane ${isOver ? "drop-target" : ""}`} ref={setNodeRef} aria-label={humanize(status)}>
    <h3>{humanize(status)} <span className="lane-count">{count}</span></h3>
    {children}
  </section>;
}

function Card({ idea, disabled, onMove }: { idea: IdeaCard; disabled: boolean; onMove: (id: string, target: string) => void }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({ id: idea.id, disabled });
  return <article className={`production-card ${isDragging ? "dragging" : ""}`} ref={setNodeRef}
    style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}>
    <div className="card-channel">
      {idea.channel && <span className="channel-dot" style={{ backgroundColor: idea.channel.color }} aria-hidden />}
      {idea.channel?.name ?? "Unassigned"}
      <button className="drag-handle" type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
        aria-label={`Drag ${idea.title}`} title="Drag to change research status" disabled={disabled}><GripVertical size={15} aria-hidden /></button>
    </div>
    <Link className="card-title" href={`/ideas/${idea.id}`}>{idea.title}</Link>
    {idea.description && <p className="card-meta">{idea.description}</p>}
    <footer><span className={`priority priority-${idea.priority.toLowerCase()}`}>{humanize(idea.priority)}</span>
      <time dateTime={idea.createdAt.toISOString()}>{shortDate(idea.createdAt)}</time></footer>
    <select className="idea-move" value={idea.researchStatus} disabled={disabled}
      aria-label={`Research status for ${idea.title}`} onChange={(event) => onMove(idea.id, event.target.value)}>
      {researchStatuses.map((status) => <option key={status} value={status}>{humanize(status)}</option>)}
    </select>
  </article>;
}

export function IdeaBoard({ ideas }: { ideas: IdeaCard[] }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState({ error: "", success: "" });
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  function move(id: string, target: string) {
    const idea = ideas.find((candidate) => candidate.id === id);
    if (!idea || idea.researchStatus === target || pending) return;
    setMessage({ error: "", success: "" });
    start(async () => {
      const result = await moveIdea(id, idea.researchStatus, target);
      setMessage({ error: result.error ?? "", success: result.error ? "" : `Moved “${idea.title}” to ${humanize(target)}.` });
    });
  }
  return <>
    {message.error && <p className="form-error" role="alert">{message.error}</p>}
    <p className="sr-only" role="status">{message.success}</p>
    <DndContext id="idea-research-board" sensors={sensors} onDragEnd={({ active, over }) => {
      if (over) move(String(active.id), String(over.id));
    }}>
      <div className="board-scroll" tabIndex={0} role="region" aria-label="Ideas grouped by research status"><div className="board idea-board">
        {researchStatuses.map((status) => {
          const lane = ideas.filter((idea) => idea.researchStatus === status);
          return <Lane key={status} status={status} count={lane.length}>
            {lane.map((idea) => <Card key={idea.id} idea={idea} disabled={pending} onMove={move} />)}
          </Lane>;
        })}
      </div></div>
    </DndContext>
  </>;
}
