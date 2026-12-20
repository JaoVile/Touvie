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
      label: "Hábitos hoje",
      node:
        totalHabits > 0 ? (
          <AnimatedCounter to={doneCount} suffix={`/${totalHabits}`} delay={100} />
        ) : (
          "—"
        ),
      color: "#fffdf7",
      glow: "0 0 18px rgb(245 220 140 / 0.32)",
    },
    {
      label: "Consistência",
      node: <AnimatedCounter to={consistencyScore} suffix="%" delay={240} />,
      color: consistencyScore >= 70 ? "#86efac" : consistencyScore >= 40 ? "#f7dc84" : "#fecdd3",
      glow:
        consistencyScore >= 70
          ? "0 0 18px rgb(110 231 183 / 0.35)"
          : consistencyScore >= 40
            ? "0 0 18px rgb(240 202 88 / 0.32)"
            : "0 0 18px rgb(251 113 133 / 0.32)",
    },
    {
      label: "Saldo do mês",
      node: <AnimatedCounter to={monthNet} currency delay={380} />,
      color: monthNet >= 0 ? "#86efac" : "#fecdd3",
      glow: monthNet >= 0 ? "0 0 18px rgb(110 231 183 / 0.32)" : "0 0 18px rgb(251 113 133 / 0.32)",
    },
  ];

  return <Hero heroName={heroName} stats={stats} now={new Date()} />;
}

export async function RoutineSection() {
  const stats = await getRoutineStats();
  return (
    <Col span={7} spanSm={6}>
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
    <Col span={5} spanSm={3}>
      <DashboardCardMotion delay={0.07}>
        <GoalsCard goals={goals} />
      </DashboardCardMotion>
    </Col>
  );
}

export async function TasksSection() {
  const tasks = await getTasks();
  return (
    <Col span={5} spanSm={3}>
      <DashboardCardMotion delay={0.14}>
        <TasksCard tasks={tasks} />
      </DashboardCardMotion>
    </Col>
  );
}

export async function FinanceSection() {
  const finance = await getFinanceStats();
  return (
    <Col span={7} spanSm={6}>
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
