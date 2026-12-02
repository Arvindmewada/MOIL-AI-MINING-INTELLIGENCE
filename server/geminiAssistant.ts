import { GoogleGenAI } from '@google/genai';
import type { PlatformState } from './store.ts';

export async function queryMiningAssistant(
  question: string,
  state: PlatformState
): Promise<{ answer: string; sources: string[]; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured in Settings > Secrets. Add a valid Gemini API key to enable live natural-language querying.'
    );
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const activeEquip =
    state.dataMode === 'REAL' && state.realDatasetsPayload.equipment.length > 0
      ? state.realDatasetsPayload.equipment
      : state.dataMode === 'DEMO'
      ? state.equipment
      : [];

  const mineSummaries = state.mines.map((m) => ({
    name: m.name,
    type: m.type,
    monthlyTargetTonnes: m.monthlyTargetTonnes,
    actualProductionTonnes: m.actualProductionTonnes,
    predictedProductionTonnes: m.predictedProductionTonnes,
    shortfallTonnes: Math.max(0, m.monthlyTargetTonnes - m.actualProductionTonnes),
    avgMnGradePct: m.avgMnGradePct,
    equipmentAvailabilityPct: m.equipmentAvailabilityPct,
    rainfallMm: m.rainfallMm,
    soilMoisturePct: m.soilMoisturePct,
    certifiedReserveMt: m.certifiedReserveMt,
    aiEstimatedResourceMt: m.aiEstimatedResourceMt,
    status: m.status,
  }));

  const equipSummaries = activeEquip.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.category,
    mineName: e.mineName,
    status: e.status,
    downtimeHrs: e.downtimeHrs,
    availabilityPct: e.availabilityPct,
    healthScore: e.healthScore,
    breakdownRiskPct: e.breakdownRiskPct,
  }));

  const activeAlerts = state.alerts
    .filter((a) => a.status !== 'Resolved')
    .map((a) => ({
      mineName: a.mineName,
      priority: a.priority,
      type: a.type,
      title: a.title,
      recommendedAction: a.recommendedAction,
    }));

  const recs = state.recommendations.slice(0, 6).map((r) => ({
    mineName: r.mineName,
    category: r.category,
    priority: r.priority,
    status: r.status,
    problem: r.problem,
    solution: r.solution,
    expectedImpactTonnes: r.expectedImpactTonnes,
  }));

  const contextPayload = {
    activeDataMode: state.dataMode,
    dataModeNotice:
      state.dataMode === 'DEMO'
        ? 'Currently operating on DEMO MODE synthetic/sample MOIL datasets.'
        : 'Currently operating on REAL DATA MODE with uploaded datasets.',
    mines: mineSummaries,
    equipment: equipSummaries,
    activeAlerts,
    recommendations: recs,
  };

  const systemInstruction = `You are the MOIL AI Mining Intelligence Assistant.
Answer operational, geological, production, equipment, and optimization questions using ONLY the live project JSON context provided below.
Rules:
1. Never fabricate unavailable figures, mines, or sensor readings. If data is missing in REAL DATA MODE, state explicitly what is missing.
2. Always note whether the figures come from DEMO MODE or REAL DATA MODE when reporting numbers.
3. Never claim satellite imagery directly proves underground manganese ore deposits; clarify that satellite indices are surface indicators only.
4. Keep responses concise, structured, quantitative (with units like tonnes, % Mn, hours, mm), and actionable for mining engineers and executives.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `LIVE PROJECT DATA CONTEXT:\n${JSON.stringify(contextPayload, null, 2)}\n\nUSER QUESTION:\n${question}`,
    config: {
      systemInstruction,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('The Gemini API returned an empty response.');
  }

  return {
    answer: text,
    sources: [
      `Active Mode: ${state.dataMode}`,
      `${state.mines.length} MOIL Mine Profiles`,
      `${activeEquip.length} Equipment Telemetry Units`,
      `${activeAlerts.length} Active Alerts`,
    ],
    model: 'gemini-4-hydrogen',
  };
}
