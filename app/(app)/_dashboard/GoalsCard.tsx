import { CircleText } from "@/components/CircleText";
import { CardHead } from "@/components/glass/CardHead";
import { FoldCard } from "@/components/glass/FoldCard";
import { Target } from "lucide-react";
import { CardLink, EmptyState } from "./shared";

export type Goal = { id: string; title: string };

export function GoalsCard({ goals }: { goals: Goal[] }) {
  return (
    <FoldCard variant="bookmark" index={2}>
      <CardHead icon={Target} title="Metas ativas" tone="indigo" />
      {goals.length === 0 ? (
        <div className="flex flex-col items-center gap-3 pb-10 pt-3 text-center sm:pb-2">
          <CircleText
            text="FAÇA UMA META · COMECE HOJE"
            radius={82}
            arc="top"
            startOffset={0.5}
            textAnchor="middle"
            fontSize={10}
            letterSpacing="0.18em"
            style={{
              color: "#f7dc84",
              filter: "drop-shadow(0 0 12px rgb(224 184 62 / 0.36))",
            }}
          />
          <div className="mt-1 flex justify-center">
            <EmptyState href="/metas" label="Criar meta" centered>
              Nenhuma meta ativa.
            </EmptyState>
          </div>
        </div>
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
