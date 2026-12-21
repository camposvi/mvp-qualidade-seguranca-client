export interface PlayerStats {
  PAC: number;
  SHO: number;
  PAS: number;
  DRI: number;
  DEF: number;
  PHY: number;
}

export type StatKey = keyof PlayerStats;

export type MacroPosition = 'FWD' | 'MID' | 'DEF';

export interface StatMeta {
  key: StatKey;
  label: string;
  hint: string;
}

export interface HealthResponse {
  status: string;
  model_name: string;
}

export interface ClassificationResponse {
  model_name: string;
  macro_position: MacroPosition | string;
}

export interface FastAPIErrorResponse {
  detail?: string;
}

export interface HistoryItem {
  id: string;
  stats: PlayerStats;
  macroPosition: string;
  modelName: string;
}
