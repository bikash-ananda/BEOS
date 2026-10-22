"use client";

import { CheckCircle2, Circle, ListTodo, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export function TaskChecklist({ taskId }: { taskId: string }) {
  const storageKey = `beos-task-checklist-${taskId}`;
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [newItemText, setNewItemText] = useState("");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setItems(JSON.parse(stored));
      } else {
        // Default seed items if empty
        setItems([
          { id: "1", text: "Review technical blueprint & specifications", completed: true },
          { id: "2", text: "Verify hardware / component availability in Pokhara lab", completed: false },
        ]);
      }
    } catch {
      // Fallback
    }
  }, [storageKey]);

  const saveItems = (updated: ChecklistItem[]) => {
    setItems(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const addItem = () => {
    if (!newItemText.trim()) return;
    const item: ChecklistItem = {
      id: Date.now().toString(),
      text: newItemText.trim(),
      completed: false,
    };
    saveItems([...items, item]);
    setNewItemText("");
  };

  const toggleItem = (id: string) => {
    const updated = items.map((it) =>
      it.id === id ? { ...it, completed: !it.completed } : it
    );
    saveItems(updated);
  };

  const deleteItem = (id: string) => {
    const updated = items.filter((it) => it.id !== id);
    saveItems(updated);
  };

  const completedCount = items.filter((it) => it.completed).length;
  const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <section className="task-checklist-section">
      <header className="checklist-header">
        <div className="checklist-title">
          <ListTodo size={17} />
          <h4>Execution Steps &amp; Subtasks</h4>
        </div>
        <span className="checklist-counter">
          {completedCount}/{items.length} completed ({progressPercent}%)
        </span>
      </header>

      {/* Relaxing Progress Bar */}
      <div className="checklist-progress-track">
        <div
          className="checklist-progress-bar"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="checklist-items">
        {items.map((item) => (
          <div
            key={item.id}
            className={`checklist-item ${item.completed ? "is-completed" : ""}`}
            onClick={() => toggleItem(item.id)}
          >
            <button
              type="button"
              className="checklist-checkbox"
              aria-label={item.completed ? "Mark incomplete" : "Mark complete"}
            >
              {item.completed ? (
                <CheckCircle2 size={18} className="icon-checked" />
              ) : (
                <Circle size={18} className="icon-unchecked" />
              )}
            </button>
            <span className="checklist-text">{item.text}</span>
            <button
              type="button"
              className="checklist-delete"
              title="Delete step"
              onClick={(e) => {
                e.stopPropagation();
                deleteItem(item.id);
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}

        {items.length === 0 && (
          <p className="checklist-empty">No subtasks yet. Add steps below to break down this task.</p>
        )}
      </div>

      <form
        className="checklist-add-form"
        onSubmit={(e) => {
          e.preventDefault();
          addItem();
        }}
      >
        <input
          type="text"
          placeholder="Add execution step (e.g. Test PCB continuity)…"
          value={newItemText}
          maxLength={150}
          onChange={(e) => setNewItemText(e.target.value)}
        />
        <button type="submit" disabled={!newItemText.trim()}>
          <Plus size={14} /> Add Step
        </button>
      </form>
    </section>
  );
}
