import { CardHead } from "@/components/glass/CardHead";
import { FoldCard } from "@/components/glass/FoldCard";
import { Target } from "lucide-react";
import { CardLink, EmptyState } from "./shared";

export type Goal = { id: string; title: string };

export function GoalsCard({ goals }: { goals: Goal[] }) {
  return (
    <FoldCard variant={goals.length > 0 ? "bookmark" : undefined} index={2}>
      <CardHead icon={Target} title="Metas ativas" tone="indigo" />
      {goals.length === 0 ? (
        <EmptyState href="/metas" label="Criar meta">
          Nenhuma meta ativa.
        </EmptyState>
      ) : (
        <ul className="space-y-2.5 text-sm">
          {goals.slice(0, 5).map((g) => (
            <li key={g.id} className="flex items-center gap-2">
              <span style={{ color: "var(--color-accent)" }}>→</span>
              <span className="truncate">{g.title}</span>
            </li>
          ))}
        </ul>
      )}
      <CardLink href="/metas">Ver todas</CardLink>
    </FoldCard>
  );
}
