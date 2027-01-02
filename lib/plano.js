// Cálculo da frequência de verificação. Código puro: roda igual no navegador e no Node.
// Uma rota ativa = uma busca por verificação.

export const MONTHLY_LIMIT = 240; // a cota gratuita é 250; paramos antes
export const MONTH_DAYS = 31; // pior caso
export const SEARCHES_PER_DAY = Math.floor(MONTHLY_LIMIT / MONTH_DAYS); // 7
// O GitHub atrasa ou pula agendamentos, às vezes por horas. Por isso o Google o chama de hora em hora,
// e quem decide se está na hora de cada rota é a conta abaixo, não o relógio dele.
export const RETRY_HOURS = 3; // depois de uma falha que não gastou busca
const TOLERANCE_HOURS = 0.1; // chamada de hora em hora que chegou poucos minutos adiantada
export const MAX_ACTIVE_ROUTES = SEARCHES_PER_DAY * 3; // 21: no pior caso, a cada 3 dias

const HOUR_MS = 3_600_000;

/** Quantidade de rotas ativas => frequência e conta mensal. */
export function computePlan(activeRoutes) {
  const n = Math.max(0, Math.trunc(Number(activeRoutes) || 0));
  const base = {
    activeRoutes: n,
    monthlyLimit: MONTHLY_LIMIT,
    monthDays: MONTH_DAYS,
    searchesPerDay: SEARCHES_PER_DAY,
  };
  if (n === 0) return { ...base, intervalHours: null, monthlyEstimate: 0 };
  const perDay = [4, 2, 1].find((checks) => checks * n <= SEARCHES_PER_DAY);
  const intervalHours = perDay ? 24 / perDay : 24 * Math.ceil(n / SEARCHES_PER_DAY);
  return {
    ...base,
    intervalHours,
    monthlyEstimate: Math.ceil((n * MONTH_DAYS * 24) / intervalHours),
  };
}

/** A rota deve ser verificada agora? `retryNextSlot` = a última tentativa falhou sem gastar busca. */
export function isDue({ lastAttemptAt, intervalHours, now, retryNextSlot = false }) {
  if (!lastAttemptAt) return true;
  const last = Date.parse(lastAttemptAt);
  if (Number.isNaN(last)) return true;
  const wait = retryNextSlot ? Math.min(RETRY_HOURS, intervalHours) : intervalHours;
  return now.getTime() - last >= (wait - TOLERANCE_HOURS) * HOUR_MS;
}

/** Texto curto em português: "a cada 6 horas", "1 vez por dia", "a cada 2 dias". */
export function describeInterval(intervalHours) {
  if (!intervalHours) return 'sem verificações';
  if (intervalHours < 24) return `a cada ${intervalHours} horas`;
  if (intervalHours === 24) return '1 vez por dia';
  return `a cada ${intervalHours / 24} dias`;
}
