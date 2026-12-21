import eaFcLogo from './assets/ea-fc-logo.png';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type {
  ClassificationResponse,
  FastAPIErrorResponse,
  HealthResponse,
  HistoryItem,
  PlayerStats,
  StatKey,
  StatMeta,
} from './types/classifier';
import './App.css';

const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 10_000;

const INITIAL_STATS: PlayerStats = {
  PAC: 89,
  SHO: 88,
  PAS: 86,
  DRI: 90,
  DEF: 45,
  PHY: 76,
};

const STAT_META: StatMeta[] = [
  { key: 'PAC', label: 'Ritmo (PAC)', hint: 'Velocidade de arrancada e pique' },
  { key: 'SHO', label: 'Finalização (SHO)', hint: 'Potência e precisão no chute' },
  { key: 'PAS', label: 'Passe (PAS)', hint: 'Visão de jogo, passes curtos e lançamentos' },
  { key: 'DRI', label: 'Drible (DRI)', hint: 'Agilidade, condução e controle de bola' },
  { key: 'DEF', label: 'Defesa (DEF)', hint: 'Marcação, desarme e interceptação' },
  { key: 'PHY', label: 'Físico (PHY)', hint: 'Força, resistência e duelos aéreos' },
];

const PRESETS: { name: string; description: string; stats: PlayerStats }[] = [
  {
    name: 'Atacante',
    description: 'Alto ritmo, chute e drible',
    stats: { PAC: 91, SHO: 89, PAS: 78, DRI: 88, DEF: 38, PHY: 75 },
  },
  {
    name: 'Meia',
    description: 'Destaque em passe e criação',
    stats: { PAC: 78, SHO: 76, PAS: 90, DRI: 87, DEF: 62, PHY: 70 },
  },
  {
    name: 'Zagueiro',
    description: 'Foco em defesa e físico',
    stats: { PAC: 68, SHO: 42, PAS: 64, DRI: 58, DEF: 89, PHY: 87 },
  },
];

const POSITION_LABELS: Record<string, string> = {
  FWD: 'Atacante (FWD)',
  MID: 'Meio-campo (MID)',
  DEF: 'Defensor (DEF)',
};

function clampStat(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(99, Math.max(0, Math.round(value)));
}

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(INITIAL_STATS);
  const [draftNumbers, setDraftNumbers] = useState<Record<StatKey, string>>({
    PAC: '89',
    SHO: '88',
    PAS: '86',
    DRI: '90',
    DEF: '45',
    PHY: '76',
  });
  const [health, setHealth] = useState<HealthResponse>({
    status: 'checking',
    model_name: '-',
  });
  const [presetAnnouncement, setPresetAnnouncement] = useState<string>('');
  const [result, setResult] = useState<ClassificationResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const checkHealth = useCallback(async (signal?: AbortSignal) => {
    setHealth((prev) => ({ ...prev, status: 'checking' }));
    try {
      const res = await fetch(`${API_URL}/health`, { signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as HealthResponse;
      setHealth(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setHealth({ status: 'offline', model_name: '-' });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  function syncStats(next: PlayerStats): void {
    setStats(next);
    setDraftNumbers({
      PAC: String(next.PAC),
      SHO: String(next.SHO),
      PAS: String(next.PAS),
      DRI: String(next.DRI),
      DEF: String(next.DEF),
      PHY: String(next.PHY),
    });
  }

  function handleRangeChange(key: StatKey, rawValue: string): void {
    const clamped = clampStat(Number(rawValue));
    syncStats({ ...stats, [key]: clamped });
  }

  function handleNumberInput(key: StatKey, rawValue: string): void {
    setDraftNumbers((prev) => ({ ...prev, [key]: rawValue }));
    if (rawValue.trim() === '') return;
    const parsed = Number(rawValue);
    if (!Number.isNaN(parsed)) {
      setStats((prev) => ({ ...prev, [key]: clampStat(parsed) }));
    }
  }

  function handleNumberBlur(key: StatKey): void {
    const clamped = clampStat(Number(draftNumbers[key]));
    syncStats({ ...stats, [key]: clamped });
  }

  function applyPreset(name: string, presetStats: PlayerStats): void {
    syncStats(presetStats);
    setPresetAnnouncement(`Preset ${name} aplicado aos atributos.`);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const normalized: PlayerStats = {
      PAC: clampStat(Number(draftNumbers.PAC)),
      SHO: clampStat(Number(draftNumbers.SHO)),
      PAS: clampStat(Number(draftNumbers.PAS)),
      DRI: clampStat(Number(draftNumbers.DRI)),
      DEF: clampStat(Number(draftNumbers.DEF)),
      PHY: clampStat(Number(draftNumbers.PHY)),
    };
    syncStats(normalized);

    setLoading(true);
    setError('');
    setResult(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(`${API_URL}/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalized),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as FastAPIErrorResponse;
        throw new Error(errData.detail ?? `Erro HTTP ${res.status}`);
      }

      const data = (await res.json()) as ClassificationResponse;
      setResult(data);
      setHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          stats: normalized,
          macroPosition: data.macro_position,
          modelName: data.model_name,
        },
        ...prev.slice(0, 4),
      ]);

      requestAnimationFrame(() => {
        resultHeadingRef.current?.focus();
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('A API demorou para responder. Verifique se o servidor FastAPI está ativo.');
      } else {
        setError(err instanceof Error ? err.message : 'Falha ao conectar com a API.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  const isOnline = health.status === 'ok';

  return (
    <>
      <a className="skip-link" href="#main-form">
        Ir para o formulário de atributos
      </a>

      <div className="container">
        <header className="header">
          <div className="brand">
            <img src={eaFcLogo} alt="Logo EA FC" className="brand-logo" width={48} height={48} decoding="async" />
            <div>
              <h1>EA FC 26 — Classificador de Posição</h1>
              <p className="subtitle">Ajuste os 6 atributos do jogador (0 a 99) para estimar a macro-posição.</p>
            </div>
          </div>
          <div className="status-group">
            <span className={`badge ${isOnline ? 'ok' : 'offline'}`} role="status" aria-live="polite">
              <span className="status-dot" aria-hidden="true" />
              {health.status === 'checking'
                ? 'Verificando API...'
                : isOnline
                  ? `API online · ${health.model_name}`
                  : 'API indisponível'}
            </span>
            {!isOnline && health.status !== 'checking' && (
              <button type="button" className="btn-secondary" onClick={() => void checkHealth()}>
                Reconectar
              </button>
            )}
          </div>
        </header>

        <main id="main-form" className="card" aria-busy={loading}>
          <section aria-labelledby="presets-heading" className="presets-section">
            <h2 id="presets-heading" className="section-title">
              Presets rápidos
            </h2>
            <div className="presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="btn-secondary"
                  aria-describedby={`preset-desc-${preset.name}`}
                  onClick={() => applyPreset(preset.name, preset.stats)}
                >
                  {preset.name}
                  <span id={`preset-desc-${preset.name}`} className="sr-only">
                    {preset.description}
                  </span>
                </button>
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              {presetAnnouncement}
            </p>
          </section>

          <form onSubmit={handleSubmit} className="form" noValidate>
            <fieldset className="fieldset">
              <legend className="section-title">Atributos do jogador</legend>
              <div className="grid">
                {STAT_META.map(({ key, label, hint }) => {
                  const rangeId = `range-${key}`;
                  const numberId = `number-${key}`;
                  const hintId = `hint-${key}`;

                  return (
                    <div key={key} className="field">
                      <div className="field-top">
                        <label htmlFor={numberId} className="field-label">
                          {label}
                        </label>
                        <input
                          id={numberId}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={99}
                          value={draftNumbers[key]}
                          aria-describedby={hintId}
                          onChange={(e) => handleNumberInput(key, e.target.value)}
                          onBlur={() => handleNumberBlur(key)}
                        />
                      </div>

                      <input
                        id={rangeId}
                        type="range"
                        min={0}
                        max={99}
                        value={stats[key]}
                        aria-label={`${label} (controle deslizante)`}
                        aria-describedby={hintId}
                        onChange={(e) => handleRangeChange(key, e.target.value)}
                      />

                      <p id={hintId} className="field-hint">
                        {hint}
                      </p>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <div className="actions">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Classificando jogador...' : 'Classificar jogador'}
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={loading}
                onClick={() => {
                  syncStats(INITIAL_STATS);
                  setError('');
                  setResult(null);
                  setPresetAnnouncement('Atributos restaurados ao padrão.');
                }}
              >
                Restaurar padrão
              </button>
            </div>
          </form>

          {error && (
            <div className="alert error" role="alert" aria-live="assertive">
              <strong>Não foi possível classificar:</strong> {error}
            </div>
          )}

          {result && (
            <section className="alert success" aria-labelledby="result-heading">
              <h2 id="result-heading" ref={resultHeadingRef} tabIndex={-1} className="result-title">
                Posição prevista: {POSITION_LABELS[result.macro_position] ?? result.macro_position}
              </h2>
              <p className="result-meta">Modelo utilizado: {result.model_name}</p>
            </section>
          )}

          {history.length > 0 && (
            <section aria-labelledby="history-heading" className="history-section">
              <h2 id="history-heading" className="section-title">
                Últimas classificações
              </h2>
              <ul className="history-list">
                {history.map((item) => (
                  <li key={item.id} className="history-item">
                    <span>
                      <strong>{POSITION_LABELS[item.macroPosition] ?? item.macroPosition}</strong> — PAC{' '}
                      {item.stats.PAC}, SHO {item.stats.SHO}, PAS {item.stats.PAS}, DRI {item.stats.DRI}, DEF{' '}
                      {item.stats.DEF}, PHY {item.stats.PHY}
                    </span>
                    <button type="button" className="btn-secondary" onClick={() => syncStats(item.stats)}>
                      Reaplicar
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      </div>
    </>
  );
}
