/**
 * Tam analiz nesnesini normal (public) API cevapları için güvenli hale getirir.
 * Yalnızca ilk önerilen aksiyonu bırakır; ikinci ve sonraki önerilerin gerçek
 * metinleri hiçbir normal JSON cevabında yer almaz. Gizli öneri sayısı ayrıca
 * belirtilir. Tam öneriler yalnızca SQLite'taki `result_json` içinde ve backend
 * tarafından üretilen PDF/Markdown raporlarında kullanılmaya devam eder.
 *
 * Orijinal nesneyi mutate etmez; yeni bir nesne döner.
 */
export function sanitizeAnalysisForClient(analysis) {
  if (!analysis || typeof analysis !== 'object') return analysis;

  const fullActions = Array.isArray(analysis.recommendedActions) ? analysis.recommendedActions : [];
  const [firstAction] = fullActions;

  const { recommendedActions: _fullRecommendedActions, ...rest } = analysis;

  return {
    ...rest,
    recommendedActions: firstAction ? [firstAction] : [],
    hiddenRecommendedActionsCount: Math.max(fullActions.length - 1, 0),
  };
}

export default { sanitizeAnalysisForClient };
