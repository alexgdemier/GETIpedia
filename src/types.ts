export type Period = `${number}-${number}`;
export type Status = 'pendent' | 'seleccionada' | 'superada';
export interface Provenance {
  id: string; url: string; title: string; consultedAt: string;
  period: string | null; section: string | null;
  origin: 'oficial' | 'resum' | 'càlcul derivat';
  formula: string | null; status: string; note: string | null;
}
export interface EvaluationModel {
  verified: boolean; originalText: string; sourceId: string; period: string;
  mode: string; kind: 'weighted'; components: { id: string; label: string; weight: number; minimum: number | null; mandatory: boolean }[];
  recovery: null; rounding: null;
}
export interface Observation {
  id: string; courseCode: string; period: string; indicator: string;
  unit: 'matrícules' | 'persones' | 'crèdits';
  numerator: number | null; denominator: number | null;
  value: number | null; definition: string; sourceId: string;
}
