// Dashboard: o rendimento do período (Hoje, Esta semana, Este mês, Mês passado ou Personalizado),
// pela data do lançamento. Todos os números vêm do backend: a tela não soma.
// O ADMIN vê todos e escolhe um prestador na lista ao lado dos números, nas abas "Resumo" (os
// números e a lista) e "Panorama executivo" (o anel da composição do repasse). O PROVIDER vê só os
// dele e só o Resumo, sem a barra de abas: o Panorama repetiria os mesmos números
import { lazy, Suspense, useState } from "react";
import { useAuth } from "@/domain/auth/context/useAuth";
import { ROLES } from "@/domain/auth/roles";
import { PageHeader } from "@/shared/components/PageHeader";
import { useTourActions } from "@/shared/tour/useTourActions";
import { useEarnings, useEarningsSummary, useLaunchedConsultations } from "../api/useConsultations";
import { MonitorDashboardIcon, TableIcon } from "../components/DashboardTabIcons";
import { DashboardTabs } from "../components/DashboardTabs";
import { EarningsNumbers } from "../components/EarningsNumbers";
import { LaunchedConsultationsTable } from "../components/LaunchedConsultationsTable";
import { PayoutCompositionSkeleton } from "../components/PayoutCompositionSkeleton";
import { PeriodSelector } from "../components/PeriodSelector";
import { ProviderEarningsList } from "../components/ProviderEarningsList";
import { CUSTOM_PERIOD, DEFAULT_PERIOD, useDashboardPeriod } from "../hooks/useDashboardPeriod";
import { ALL_STATUSES, filterConsultations } from "../utils/filterConsultations";
import styles from "./DashboardPage.module.css";

// O ECharts só baixa quando o Panorama é aberto
const PayoutCompositionChart = lazy(() =>
  import("../components/PayoutCompositionChart").then((module) => ({ default: module.PayoutCompositionChart }))
);

export function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN.value;
  // Só o ADMIN escolhe o prestador ("" = todos); o PROVIDER é sempre ele mesmo (o backend garante)
  const [providerId, setProviderId] = useState("");
  const readingProviderId = isAdmin ? providerId || undefined : undefined;
  const [status, setStatus] = useState(ALL_STATUSES);
  const [activeTab, setActiveTab] = useState("summary");

  // Do resumo, a tela só usa as datas dos períodos (Hoje, Esta semana, Este mês e Mês passado), e
  // elas não dependem do prestador: buscado uma vez, sem ele. Com o prestador na chave, cada clique num prestador
  // novo esvaziava o período até a resposta chegar, e a tela piscava
  const summaryQuery = useEarningsSummary();
  const period = useDashboardPeriod(summaryQuery.data);
  const earningsQuery = useEarnings({ providerId: readingProviderId, from: period.from, to: period.to });
  // A lista dos prestadores: o earnings sem prestador. Em "Todos" (e para o PROVIDER) é a mesma
  // chave do de cima, e o TanStack Query faz uma requisição só
  const allProvidersQuery = useEarnings({ providerId: undefined, from: period.from, to: period.to });
  const listQuery = useLaunchedConsultations({ providerId: readingProviderId, from: period.from, to: period.to });

  function showState(state) {
    setProviderId(state.providerId);
    setStatus(state.status);
    setActiveTab(state.activeTab);
    period.restorePeriod(state);
  }

  useTourActions("dashboard", {
    captureState: () => ({ providerId, status, activeTab, periodKey: period.periodKey, custom: period.custom }),
    restoreState: showState,
    preparations: {
      showTab: ({ tab }) =>
        showState({
          providerId: "",
          status: ALL_STATUSES,
          activeTab: tab,
          periodKey: DEFAULT_PERIOD,
          custom: { from: "", to: "" },
        }),
    },
  });

  const consultations = listQuery.data ?? [];
  const visibleConsultations = filterConsultations(consultations, { status });
  // Sem as duas datas do Personalizado, nada é buscado: a tela pede o período
  const hasPeriod = Boolean(period.from && period.to);
  const isEarningsLoading = summaryQuery.isLoading || (hasPeriod && earningsQuery.isLoading);
  const earningsError = summaryQuery.error?.message ?? earningsQuery.error?.message;

  // O período que não serve vira uma mensagem só, no lugar dos números, da lista e dos
  // prestadores: o Personalizado sem as duas datas (nada é buscado) ou recusado pelo backend (400:
  // a data inicial depois da final; a listagem não confere e devolveria a lista vazia)
  function renderPeriodNotice() {
    if (period.periodKey === CUSTOM_PERIOD && !hasPeriod) {
      return (
        <p className={styles.periodHint} role="status">
          Escolha as duas datas do período.
        </p>
      );
    }
    if (earningsQuery.error?.response?.status === 400) {
      return (
        <p className={styles.periodError} role="alert">
          {earningsQuery.error.message}
        </p>
      );
    }
    return null;
  }

  const periodNotice = renderPeriodNotice();

  // O conteúdo de cada aba e, para o ADMIN, a lista dos prestadores ao lado, com a mesma altura
  function withProviders(content) {
    if (!isAdmin) return content;
    return (
      <div className={styles.split}>
        {content}
        <ProviderEarningsList
          className={styles.providers}
          earnings={allProvidersQuery.data}
          isLoading={allProvidersQuery.isLoading}
          selectedId={providerId}
          onSelect={setProviderId}
        />
      </div>
    );
  }

  const tabs = [
    {
      value: "summary",
      label: "Resumo",
      icon: TableIcon,
      content: periodNotice ?? (
        <div className={styles.panel}>
          {withProviders(
            <EarningsNumbers
              earnings={earningsQuery.data}
              isLoading={isEarningsLoading}
              errorMessage={earningsError}
              stacked={isAdmin}
            />
          )}
          <LaunchedConsultationsTable
            className={styles.list}
            consultations={visibleConsultations}
            hasRecords={consultations.length > 0}
            isLoading={summaryQuery.isLoading || (hasPeriod && listQuery.isLoading)}
            isError={listQuery.isError}
            status={status}
            onStatusChange={setStatus}
            showProvider={isAdmin && !providerId}
          />
        </div>
      ),
    },
    isAdmin && {
      value: "panorama",
      label: "Panorama executivo",
      icon: MonitorDashboardIcon,
      content: periodNotice ?? withProviders(
        <Suspense fallback={<PayoutCompositionSkeleton withCard label="Carregando o Panorama executivo..." />}>
          <PayoutCompositionChart
            earnings={earningsQuery.data}
            isLoading={isEarningsLoading}
            errorMessage={earningsError}
          />
        </Suspense>
      ),
    },
  ].filter(Boolean);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Dashboard"
        description={
          isAdmin
            ? "O rendimento dos prestadores no período, pela data do lançamento."
            : "O seu rendimento no período, pela data do lançamento."
        }
      />

      <DashboardTabs
        className={styles.tabs}
        tabs={tabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        toolbar={<PeriodSelector period={period} />}
      />
    </div>
  );
}
