"use client";

import { confirmDialog } from "@/components/ConfirmDialog";
import { DatePicker } from "@/components/DatePicker";
import { Select } from "@/components/Select";
import { MotionAccordion, MotionCheckbox } from "@/components/motion";
import { Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { deleteTask, saveTask, toggleTaskDone } from "./actions";

interface Task {
  id: string;
  title: string;
  notes: string | null;
  due_date: string | null;
  done: boolean;
  priority: number;
  goal_id: string | null;
}

interface Goal {
  id: string;
  title: string;
  status: string;
}

export function TasksPanel({ tasks, goals }: { tasks: Task[]; goals: Goal[] }) {
  const [adding, setAdding] = useState(false);
  const [, startToggle] = useTransition();
  // Estado OTIMISTA derivado do servidor (`tasks`). Marcar/desmarcar move a tarefa
  // entre "pendentes" e "concluídas" na hora; quando a action revalida, o React
  // reconcilia com a verdade do servidor (e reverte se falhar). Sem travar o
  // checkbox → dá pra marcar várias tarefas em sequência sem esperar cada ida.
  const [optimisticTasks, toggleOptimistic] = useOptimistic(tasks, (prev, id: string) =>
    prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
  );
  const open = optimisticTasks.filter((t) => !t.done);
  const done = optimisticTasks.filter((t) => t.done);

  function handleToggle(id: string, nextDone: boolean) {
    startToggle(async () => {
      toggleOptimistic(id); // instantâneo, ANTES do await (senão perde o efeito)
      await toggleTaskDone(id, nextDone);
    });
  }

  return (
    <div className="space-y-3 text-sm">
      {adding ? (
        <TaskForm goals={goals} onDone={() => setAdding(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="w-full rounded-lg border border-dashed px-3 py-2 text-sm hover:opacity-80"
          style={{ borderColor: "var(--color-border)", color: "var(--color-fg-muted)" }}
        >
          + Nova tarefa
        </button>
      )}

      <ul className="space-y-1.5">
        {open.length === 0 && !adding ? (
          <li className="text-xs italic" style={{ color: "var(--color-fg-subtle)" }}>
            Nenhuma tarefa pendente.
          </li>
        ) : null}
        {open.map((t) => (
          <TaskRow key={t.id} task={t} onToggle={handleToggle} />
        ))}
      </ul>

      {done.length > 0 ? (
        <MotionAccordion
          className="mt-4"
          title={`✓ ${done.length} concluída${done.length > 1 ? "s" : ""}`}
        >
          <ul className="space-y-1">
            {done.map((t) => (
              <TaskRow key={t.id} task={t} onToggle={handleToggle} />
            ))}
          </ul>
        </MotionAccordion>
      ) : null}
    </div>
  );
}

function TaskRow({
  task,
  onToggle,
}: {
  task: Task;
  onToggle: (id: string, nextDone: boolean) => void;
}) {
  const [pending, start] = useTransition();
  return (
    <li
      className="flex items-center justify-between gap-2 rounded border px-2.5 py-2"
      style={{ background: "var(--color-card)", borderColor: "var(--color-border)" }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <MotionCheckbox
          checked={task.done}
          onCheckedChange={(next) => onToggle(task.id, next)}
          label={task.title}
          className="min-w-0 flex-1"
        />
        {task.due_date ? (
          <span className="ml-auto shrink-0 text-xs" style={{ color: "var(--color-fg-subtle)" }}>
            {task.due_date}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          if (!(await confirmDialog({ title: "Apagar tarefa", message: "Apagar?" }))) return;
          start(() => deleteTask(task.id));
        }}
        className="row-action is-del shrink-0"
        aria-label="Apagar tarefa"
        title="Apagar"
      >
        <Trash2 size={14} strokeWidth={2} />
      </button>
    </li>
  );
}

function TaskForm({ goals, onDone }: { goals: Goal[]; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string>();
  function submit(fd: FormData) {
    setErr(undefined);
    start(async () => {
      const res = await saveTask(fd);
      if (res?.error) setErr(res.error);
      else onDone();
    });
  }
  const activeGoals = goals.filter((g) => g.status === "active");
  return (
    <form action={submit} className="space-y-2">
      <input
        name="title"
        placeholder="Tarefa (ex: estudar 1h)"
        required
        maxLength={200}
        className={inputCls}
        style={inputStyle}
      />
      <div className="grid grid-cols-2 gap-2 text-xs">
        <DatePicker name="due_date" compact />
        <Select
          aria-label="Meta vinculada"
          name="goal_id"
          defaultValue=""
          className={inputCls}
          style={inputStyle}
        >
          <option value="">(sem meta)</option>
          {activeGoals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </Select>
      </div>
      {err ? <p style={{ color: "var(--color-danger)" }}>{err}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded px-3 py-1.5 font-semibold text-white disabled:opacity-50"
        style={{ background: "var(--gradient-brand)" }}
      >
        {pending ? "..." : "Salvar"}
      </button>
    </form>
  );
}

const inputCls = "w-full rounded border px-3 py-1.5 text-sm outline-none";
const inputStyle: React.CSSProperties = {
  background: "var(--color-card)",
  borderColor: "var(--color-border)",
  color: "var(--color-fg)",
};
