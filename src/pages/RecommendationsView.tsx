import React, { useEffect, useState } from 'react';
import { Sparkles, Check, Play, CheckCircle, XCircle, Edit3 } from 'lucide-react';
import { api } from '../services/api';
import type { AIRecommendation, RecommendationStatus } from '../types/mining';
import { ErrorBanner, SectionHeader, SeverityText } from '../components/ui/EnterprisePrimitives';

export function RecommendationsView({ refreshTrigger }: { refreshTrigger: number }) {
  const [recs, setRecs] = useState<AIRecommendation[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [mineFilter, setMineFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSolution, setEditSolution] = useState('');
  const [outcomeRecId, setOutcomeRecId] = useState<string | null>(null);
  const [outcomeTonnes, setOutcomeTonnes] = useState(0);
  const [outcomeNotes, setOutcomeNotes] = useState('');

  const loadRecs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getRecommendations(mineFilter);
      setRecs(res.recommendations);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecs();
  }, [mineFilter, refreshTrigger]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await api.generateRecommendations();
      setRecs(res.recommendations);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  };

  const transitionStatus = async (
    id: string,
    status: RecommendationStatus,
    extra?: { solution?: string; actualOutcomeTonnes?: number; outcomeNotes?: string }
  ) => {
    setError(null);
    try {
      const res = await api.updateRecommendation(id, { status, ...extra });
      setRecs((prev) => prev.map((r) => (r.id === id ? res.recommendation : r)));
      setEditingId(null);
      setOutcomeRecId(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const visibleRecs =
    statusFilter === 'all' ? recs : recs.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Recommendation & Optimization Engine"
        subtitle="Cross-module optimization linking forecasts, fleet health, weather & grade control with outcome tracking"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={mineFilter}
              onChange={(e) => setMineFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">All Mines</option>
              <option value="balaghat">Balaghat</option>
              <option value="dongri-buzurg">Dongri Buzurg</option>
              <option value="gumgaon">Gumgaon</option>
              <option value="tirodi">Tirodi</option>
              <option value="kandri">Kandri</option>
              <option value="mansar">Mansar</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">All Workflow States</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="MODIFIED">MODIFIED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 dark:bg-amber-600 text-white hover:bg-slate-800 dark:hover:bg-amber-500 disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {generating ? 'Synthesizing...' : 'Generate AI Recommendations'}
            </button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadRecs()} />}

      {loading ? (
        <div className="h-44 rounded-lg bg-slate-200/60 dark:bg-slate-800/50 animate-pulse" />
      ) : (
        <div className="space-y-4">
          {visibleRecs.map((rec) => (
            <div
              key={rec.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{rec.mineName}</span>
                  <span>·</span>
                  <span>{rec.category}</span>
                  <span>·</span>
                  <span className="font-mono">{rec.status.replace('_', ' ')}</span>
                  {rec.confidencePct !== null && (
                    <>
                      <span>·</span>
                      <span className="font-mono">Model Confidence: {rec.confidencePct}%</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    +{rec.expectedImpactTonnes.toLocaleString()} t est.
                  </span>
                  <SeverityText level={rec.priority} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Problem</div>
                  <p className="text-slate-800 dark:text-slate-200 mt-0.5">{rec.problem}</p>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-2">Reason</div>
                  <p className="text-slate-600 dark:text-slate-400 mt-0.5">{rec.reason}</p>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Suggested Solution</div>
                  {editingId === rec.id ? (
                    <div className="mt-1 space-y-2">
                      <textarea
                        rows={2}
                        value={editSolution}
                        onChange={(e) => setEditSolution(e.target.value)}
                        className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => void transitionStatus(rec.id, 'MODIFIED', { solution: editSolution })}
                          className="px-2.5 py-1 rounded bg-slate-900 dark:bg-amber-600 text-white text-xs"
                        >
                          Save Modification
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-800 dark:text-slate-200 mt-0.5">{rec.solution}</p>
                  )}

                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    <span>Impact: {rec.estimatedRecoveryDesc}</span>
                    <span>·</span>
                    <span>Lead Time: {rec.implementationTime}</span>
                  </div>
                </div>
              </div>

              {rec.supportingData.length > 0 && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono border-t border-slate-100 dark:border-slate-800 pt-2">
                  Supporting Evidence: {rec.supportingData.join('  |  ')}
                </div>
              )}

              {rec.status === 'COMPLETED' && typeof rec.actualOutcomeTonnes === 'number' && (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
                  <strong>Verified Outcome:</strong> +{rec.actualOutcomeTonnes.toLocaleString()} t realized
                  {rec.outcomeNotes ? ` — ${rec.outcomeNotes}` : ''}
                </div>
              )}

              {outcomeRecId === rec.id && (
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded p-3 space-y-2 text-xs">
                  <div className="font-semibold">Record Actual Realized Recovery to Complete</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      placeholder="Realized tonnes"
                      value={outcomeTonnes}
                      onChange={(e) => setOutcomeTonnes(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Outcome evaluation notes"
                      value={outcomeNotes}
                      onChange={(e) => setOutcomeNotes(e.target.value)}
                      className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        void transitionStatus(rec.id, 'COMPLETED', {
                          actualOutcomeTonnes: outcomeTonnes,
                          outcomeNotes,
                        })
                      }
                      className="px-3 py-1 rounded bg-emerald-700 text-white"
                    >
                      Confirm Completion
                    </button>
                    <button
                      onClick={() => setOutcomeRecId(null)}
                      className="px-3 py-1 rounded border border-slate-300 dark:border-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Workflow Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(rec.status === 'PENDING' || rec.status === 'MODIFIED') && (
                  <button
                    onClick={() => void transitionStatus(rec.id, 'APPROVED')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-emerald-700 text-white hover:bg-emerald-600"
                  >
                    <Check className="w-3 h-3" /> Approve
                  </button>
                )}
                {rec.status === 'APPROVED' && (
                  <button
                    onClick={() => void transitionStatus(rec.id, 'IN_PROGRESS')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-amber-600 text-white hover:bg-amber-500"
                  >
                    <Play className="w-3 h-3" /> Start Execution
                  </button>
                )}
                {(rec.status === 'IN_PROGRESS' || rec.status === 'APPROVED') && (
                  <button
                    onClick={() => {
                      setOutcomeRecId(rec.id);
                      setOutcomeTonnes(rec.expectedImpactTonnes);
                      setOutcomeNotes('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800"
                  >
                    <CheckCircle className="w-3 h-3" /> Complete & Log Outcome
                  </button>
                )}
                {rec.status !== 'COMPLETED' && rec.status !== 'REJECTED' && (
                  <>
                    <button
                      onClick={() => {
                        setEditingId(rec.id);
                        setEditSolution(rec.solution);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-3 h-3" /> Modify
                    </button>
                    <button
                      onClick={() => void transitionStatus(rec.id, 'REJECTED')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border border-red-200 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <XCircle className="w-3 h-3" /> Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
