import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Download,
  Printer,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AvatarIllustration } from '../components/AvatarIllustration';
import { DashboardLayout } from '../components/DashboardLayout';
import { BAYOM_EASE, BAYOM_SNAPPY_SPRING } from '../components/MotionPrimitives';
import { apiRequest, getInMemoryAuthToken } from '../lib/api';
import type { SessionReportSummary } from '../types/bayom';

type PeriodFilter = '7d' | '30d' | 'all';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export const ReportsListPage: React.FC = () => {
  const [reports, setReports] = useState<SessionReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodFilter>('30d');
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');

  useEffect(() => {
    apiRequest<{ reports: SessionReportSummary[] }>('/api/reports')
      .then((res) => {
        setReports(res.reports);
        if (res.reports.length >= 2) {
          setCompareA(res.reports[0].sessionId);
          setCompareB(res.reports[1].sessionId);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (period === 'all') return reports;
    const days = period === '7d' ? 7 : 30;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return reports.filter((r) => Date.parse(r.startedAt) >= cutoff);
  }, [reports, period]);

  const summary = useMemo(() => {
    const totalParticipants = filtered.reduce((acc, r) => acc + r.participantsCount, 0);
    const totalAnswers = filtered.reduce((acc, r) => acc + r.totalAnswers, 0);
    const avgAccuracy =
      filtered.length > 0
        ? Math.round(filtered.reduce((acc, r) => acc + r.accuracyRate, 0) / filtered.length)
        : 0;
    return { totalParticipants, totalAnswers, avgAccuracy };
  }, [filtered]);

  const comparisonData = useMemo(() => {
    const repA = reports.find((r) => r.sessionId === compareA);
    const repB = reports.find((r) => r.sessionId === compareB);
    if (!repA || !repB) return [];
    return [
      {
        metric: 'Participantes',
        [repA.activityTitle.slice(0, 18)]: repA.participantsCount,
        [repB.activityTitle.slice(0, 18) + (repA.activityTitle === repB.activityTitle ? ' (2)' : '')]:
          repB.participantsCount,
      },
      {
        metric: 'Taxa de acerto (%)',
        [repA.activityTitle.slice(0, 18)]: repA.accuracyRate,
        [repB.activityTitle.slice(0, 18) + (repA.activityTitle === repB.activityTitle ? ' (2)' : '')]:
          repB.accuracyRate,
      },
      {
        metric: 'Respostas',
        [repA.activityTitle.slice(0, 18)]: repA.totalAnswers,
        [repB.activityTitle.slice(0, 18) + (repA.activityTitle === repB.activityTitle ? ' (2)' : '')]:
          repB.totalAnswers,
      },
    ];
  }, [reports, compareA, compareB]);

  const repAObj = reports.find((r) => r.sessionId === compareA);
  const repBObj = reports.find((r) => r.sessionId === compareB);
  const keyA = repAObj ? repAObj.activityTitle.slice(0, 18) : 'Sessão A';
  const keyB = repBObj
    ? repBObj.activityTitle.slice(0, 18) +
      (repAObj?.activityTitle === repBObj.activityTitle ? ' (2)' : '')
    : 'Sessão B';

  return (
    <DashboardLayout
      title="Relatórios e análises"
      subtitle="Desempenho por sessão, questões desafiadoras e comparativo entre turmas"
      actions={
        <div className="flex items-center gap-1 bg-[#F5F5EB] p-1 rounded-lg border border-[#14251E]/10">
          {(
            [
              { id: '7d', label: '7 dias' },
              { id: '30d', label: '30 dias' },
              { id: 'all', label: 'Tudo' },
            ] as const
          ).map((item) => {
            const active = period === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`relative px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  active ? 'text-white' : 'text-[#14251E]/75 hover:text-[#14251E]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="reports-period-pill"
                    transition={BAYOM_SNAPPY_SPRING}
                    className="absolute inset-0 rounded-md bg-[#235C41]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      }
    >
      <div className="space-y-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={`kpi-${period}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: BAYOM_EASE }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-4"
          >
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
              <p className="text-xs font-semibold text-[#14251E]/65">Sessões no período</p>
              <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {filtered.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
              <p className="text-xs font-semibold text-[#14251E]/65">Equipes atendidas</p>
              <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {summary.totalParticipants}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
              <p className="text-xs font-semibold text-[#14251E]/65">Respostas registradas</p>
              <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {summary.totalAnswers}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5">
              <p className="text-xs font-semibold text-[#14251E]/65">Acerto médio</p>
              <p className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#235C41]">
                {summary.avgAccuracy}%
              </p>
            </div>
          </motion.div>
        </AnimatePresence>

        {reports.length >= 2 && (
          <section className="bg-white rounded-xl border border-[#14251E]/12 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#102E24]">
                  Comparativo entre duas sessões
                </h2>
                <p className="text-xs text-[#14251E]/70">
                  Compare engajamento e taxa de acerto entre aplicações diferentes
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  aria-label="Primeira sessão para comparação"
                  className="px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs bg-white"
                >
                  {reports.map((r) => (
                    <option key={r.sessionId} value={r.sessionId}>
                      PIN {r.pin} — {r.activityTitle}
                    </option>
                  ))}
                </select>
                <select
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  aria-label="Segunda sessão para comparação"
                  className="px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs bg-white"
                >
                  {reports.map((r) => (
                    <option key={r.sessionId} value={r.sessionId}>
                      PIN {r.pin} — {r.activityTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#14251E1A" />
                  <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#14251E' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#14251E' }} />
                  <Tooltip />
                  <Bar dataKey={keyA} fill="#235C41" radius={[6, 6, 0, 0]} />
                  <Bar dataKey={keyB} fill="#C5E5A0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-[#102E24]">
            Sessões registradas
          </h2>
          <AnimatePresence mode="wait">
            <motion.div
              key={`list-${period}-${loading ? 'loading' : 'ready'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: BAYOM_EASE }}
            >
              {loading ? (
                <div className="bg-white rounded-xl border border-[#14251E]/12 p-6 text-sm text-[#14251E]/70">
                  Carregando relatórios...
                </div>
              ) : filtered.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#14251E]/12 p-8 text-center space-y-2">
                  <BarChart3 className="w-8 h-8 text-[#235C41] mx-auto" />
                  <p className="text-sm font-semibold text-[#102E24]">
                    Nenhum relatório encontrado neste período.
                  </p>
                  <p className="text-xs text-[#14251E]/70">
                    Inicie uma apresentação em suas atividades para gerar métricas ao vivo.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-[#14251E]/12 divide-y divide-[#14251E]/10">
                  {filtered.map((rep) => (
                    <div
                      key={rep.sessionId}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <h3 className="font-display font-bold text-base text-[#102E24]">
                          {rep.activityTitle}
                        </h3>
                        <p className="text-xs font-mono tabular-nums text-[#14251E]/70">
                          PIN {rep.pin} · {rep.participantsCount} equipes · {rep.totalAnswers} respostas ·{' '}
                          {rep.accuracyRate}% de acerto · {new Date(rep.startedAt).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <Link
                        to={`/app/relatorios/${rep.sessionId}`}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold hover:bg-[#102E24] whitespace-nowrap"
                      >
                        Abrir relatório detalhado
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </DashboardLayout>
  );
};

export const ReportDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<SessionReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiRequest<{ report: SessionReportSummary }>(`/api/reports/${id}`)
      .then((res) => setReport(res.report))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Não foi possível carregar o relatório.'),
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadCsv = async () => {
    if (!id || !report) return;
    setExporting(true);
    try {
      const token = getInMemoryAuthToken();
      const headers = new Headers();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const res = await fetch(`/api/reports/${id}?format=csv`, {
        credentials: 'include',
        headers,
      });
      if (!res.ok) throw new Error('Falha ao exportar CSV.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bayom-relatorio-${report.pin}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha na exportação.');
    } finally {
      setExporting(false);
    }
  };

  const hardestSlides = useMemo(() => {
    if (!report) return [];
    return [...report.slides]
      .filter((s) => s.answersCount > 0 && s.type !== 'info' && s.type !== 'poll')
      .sort((a, b) => a.accuracyRate - b.accuracyRate)
      .slice(0, 3);
  }, [report]);

  const chartData = useMemo(() => {
    if (!report) return [];
    return report.slides.map((s, idx) => ({
      slide: `Q${idx + 1}`,
      titulo: s.title,
      acerto: s.accuracyRate,
      respostas: s.answersCount,
    }));
  }, [report]);

  return (
    <DashboardLayout
      title={report ? report.activityTitle : 'Relatório da sessão'}
      subtitle={
        report
          ? `PIN ${report.pin} · Iniciada em ${new Date(report.startedAt).toLocaleString('pt-BR')}`
          : 'Métricas detalhadas de desempenho'
      }
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/app/relatorios"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold text-[#14251E] hover:bg-[#F5F5EB]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#14251E]/20 text-xs font-semibold text-[#14251E] hover:bg-[#F5F5EB] cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={!report || exporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#235C41] text-white text-xs font-semibold hover:bg-[#102E24] disabled:opacity-50 cursor-pointer print:hidden"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Exportando...' : 'Exportar CSV'}
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="bg-white rounded-xl border border-[#14251E]/12 p-8 text-sm text-[#14251E]/70">
          Carregando métricas da sessão...
        </div>
      ) : error || !report ? (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error || 'Relatório não encontrado.'}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14251E]/65">
                <Users className="w-4 h-4 text-[#235C41]" />
                Participantes / Equipes
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {report.participantsCount}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14251E]/65">
                <Target className="w-4 h-4 text-[#235C41]" />
                Taxa de acerto geral
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#235C41]">
                {report.accuracyRate}%
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14251E]/65">
                <BarChart3 className="w-4 h-4 text-[#235C41]" />
                Total de respostas
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {report.totalAnswers}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[#14251E]/12 p-5 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14251E]/65">
                <Clock className="w-4 h-4 text-[#235C41]" />
                Duração da sessão
              </div>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#102E24]">
                {formatDuration(report.durationSec)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white rounded-xl border border-[#14251E]/12 p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#102E24]">
                Desempenho por questão (%)
              </h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#14251E1A" />
                    <XAxis dataKey="slide" tick={{ fontSize: 12, fill: '#14251E' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#14251E' }} />
                    <Tooltip />
                    <Bar dataKey="acerto" name="Acerto (%)" fill="#235C41" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-xl border border-[#14251E]/12 p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#102E24]">
                Pontos de atenção pedagógica
              </h2>
              {hardestSlides.length === 0 ? (
                <p className="text-sm text-[#14251E]/70">
                  Sem questões objetivas respondidas nesta sessão.
                </p>
              ) : (
                <div className="space-y-3">
                  {hardestSlides.map((s) => (
                    <div
                      key={s.slideId}
                      className="p-3.5 rounded-xl bg-[#F5F5EB] border border-[#14251E]/10 space-y-1"
                    >
                      <p className="text-sm font-semibold text-[#102E24] line-clamp-2">{s.title}</p>
                      <p className="text-xs font-mono tabular-nums text-[#235C41]">
                        {s.accuracyRate}% de acerto · Tempo médio {(s.avgResponseMs / 1000).toFixed(1)}s
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <section className="bg-white rounded-xl border border-[#14251E]/12 overflow-hidden">
            <div className="px-5 py-4 border-b border-[#14251E]/10 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#235C41]" />
              <h2 className="font-display text-lg font-bold text-[#102E24]">
                Classificação das equipes
              </h2>
            </div>
            {report.leaderboard.length === 0 ? (
              <p className="p-6 text-sm text-[#14251E]/70">
                Nenhum participante registrou pontuação nesta sessão.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F5F5EB] text-xs font-semibold text-[#14251E]/75">
                    <tr>
                      <th className="px-5 py-3">Posição</th>
                      <th className="px-5 py-3">Equipe / Participante</th>
                      <th className="px-5 py-3">Pontuação</th>
                      <th className="px-5 py-3">Acertos</th>
                      <th className="px-5 py-3">Respondidas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#14251E]/10">
                    {report.leaderboard.map((row, idx) => (
                      <tr key={row.participantId}>
                        <td className="px-5 py-3 font-mono tabular-nums font-bold text-[#102E24]">
                          {idx + 1}º
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <AvatarIllustration avatarId={row.avatarId} size={32} />
                            <div>
                              <p className="font-semibold text-[#102E24]">{row.nickname}</p>
                              {row.teamName && (
                                <p className="text-xs text-[#14251E]/60">Equipe {row.teamName}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 font-mono tabular-nums font-bold text-[#235C41]">
                          {row.score} pts
                        </td>
                        <td className="px-5 py-3 font-mono tabular-nums">{row.correctCount}</td>
                        <td className="px-5 py-3 font-mono tabular-nums">{row.answeredCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
};
