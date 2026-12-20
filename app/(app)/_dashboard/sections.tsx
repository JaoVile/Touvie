import { AnimatedCounter } from "@/components/AnimatedCounter";
import { Col } from "@/components/grid/Grid";
import { getUserClaims } from "@/lib/supabase/auth";
import type { ReactNode } from "react";
import { DashboardCardMotion } from "./DashboardCardMotion";
import { FinanceCard } from "./FinanceCard";
import { GoalsCard } from "./GoalsCard";
import { Hero } from "./Hero";
import { RoutineCard } from "./RoutineCard";
import { TasksCard } from "./TasksCard";
import { getFinanceStats, getGoals, getProfile, getRoutineStats, getTasks } from "./data";

/**
 * Seções assíncronas do dashboard — cada uma faz suas próprias consultas
 * (dedup via `React.cache()` em `data.ts`) e é montada dentro de um <Suspense>
 * no page, então pinta assim que SEUS dados resolvem, sem esperar as demais.
 */

/**
 * O Hero mostra agregados (hábitos hoje, consistência, saldo do mês) que
 * dependem de rotina + completions + transações. Por isso ele espera esses
 * dados — mas parte dos MESMOS agregados cacheados que alimentam o RoutineCard
 * e o FinanceCard, garantindo números idênticos.
 */
export async function HeroSection() {
  const [routineStats, finance, profile, claims] = await Promise.all([
    getRoutineStats(),
    getFinanceStats(),
    getProfile(),
    getUserClaims(),
  ]);

  const { totalHabits, doneCount, consistencyScore } = routineStats;
  const { monthNet } = finance;

  const heroName =
    profile?.display_name?.trim() || profile?.full_name?.trim() || displayName(claims?.email ?? "");

  const stats: { label: string; node: ReactNode; color: string; glow?: string }[] = [
    {
      label: "Hábitos",
      node:
        totalHabits > 0 ? (
          <AnimatedCounter to={doneCount} suffix={`/${totalHabits}`} delay={100} />
        ) : (
          "—"
        ),
      color: "#f5f2ea",
      glow: "0 0 14px rgb(143 192 230 / 0.24)",
    },
    {
      label: "Consistência",
      node: <AnimatedCounter to={consistencyScore} suffix="%" delay={240} />,
      color: consistencyScore >= 70 ? "#9ad4ba" : consistencyScore >= 40 ? "#f0e4b0" : "#e5a098",
      glow:
        consistencyScore >= 70
          ? "0 0 14px rgb(130 196 168 / 0.22)"
          : consistencyScore >= 40
            ? "0 0 14px rgb(240 228 176 / 0.24)"
            : "0 0 14px rgb(222 138 130 / 0.22)",
    },
    {
      label: "Saldo",
      node: <AnimatedCounter to={monthNet} currency delay={380} />,
      color: monthNet >= 0 ? "#9ad4ba" : "#e5a098",
      glow: monthNet >= 0 ? "0 0 14px rgb(130 196 168 / 0.22)" : "0 0 14px rgb(222 138 130 / 0.22)",
    },
  ];

  return <Hero heroName={heroName} stats={stats} now={new Date()} />;
}

export async function RoutineSection() {
  const stats = await getRoutineStats();
  return (
    <Col span={6} spanSm={3}>
      <DashboardCardMotion delay={0}>
        <RoutineCard
          routine={stats.routine}
          completedToday={stats.completedToday}
          streaks={stats.streaks}
          topStreaks={stats.topStreaks}
          consistencyScore={stats.consistencyScore}
          consistencyColor={stats.consistencyColor}
          doneCount={stats.doneCount}
          totalHabits={stats.totalHabits}
          allDone={stats.allDone}
        />
      </DashboardCardMotion>
    </Col>
  );
}

export async function GoalsSection() {
  const goals = await getGoals();
  return (
    <Col span={6} spanSm={3}>
      <DashboardCardMotion delay={0.07}>
        <GoalsCard goals={goals} />
      </DashboardCardMotion>
    </Col>
  );
}

export async function TasksSection() {
  const tasks = await getTasks();
  return (
    <Col span={6} spanSm={3}>
      <DashboardCardMotion delay={0.14}>
        <TasksCard tasks={tasks} />
      </DashboardCardMotion>
    </Col>
  );
}

export async function FinanceSection() {
  const finance = await getFinanceStats();
  return (
    <Col span={6} spanSm={3}>
      <DashboardCardMotion delay={0.21}>
        <FinanceCard
          hasTransactions={finance.hasTransactions}
          monthIncome={finance.monthIncome}
          monthExpense={finance.monthExpense}
          monthNet={finance.monthNet}
        />
      </DashboardCardMotion>
    </Col>
  );
}

function displayName(email: string): string {
  return email.split("@")[0] ?? "você";
}
