import { GITHUB_GREEN_SCALE, OCEAN_BLUE_SCALE, ORANGE_SCALE, PURPLE_SCALE } from './scales';
import type { HabitGridExample } from '../types/habitExamples';

export const DEMO_HABITS: HabitGridExample[] = [
  {
    id: 'water',
    panelInfo: { title: 'Agua', description: 'Registra el agua que tomas cada día en mililitros; los valores se muestran también en litros.' },
    unit: { id: 'water-ml', kind: 'milli', name: 'agua', unitLabel: 'ml', unitMilLabel: 'L' },
    colorScale: { ...OCEAN_BLUE_SCALE, thresholds: [250, 500, 750, 1000, 1500] },
    quickAddValues: [250, 500, 750],
    cellIncrement: 250,
    sampleValues: [250, 500, 750, 1000, 1250, 1500, 2000],
  },
  {
    id: 'distance',
    panelInfo: { title: 'Distancia recorrida', description: 'Suma los metros recorridos y consulta el total diario convertido a kilómetros.' },
    unit: { id: 'distance-m', kind: 'milli', name: 'distancia', unitLabel: 'm', unitMilLabel: 'km' },
    colorScale: { ...PURPLE_SCALE, thresholds: [500, 1000, 2500, 5000, 10000] },
    quickAddValues: [500, 1000, 2500],
    cellIncrement: 500,
    sampleValues: [250, 500, 1000, 2500, 5000, 7500, 10000],
  },
  {
    id: 'problems',
    panelInfo: { title: 'Problemas resueltos', description: 'Cuenta los problemas completados cada día.' },
    unit: { id: 'problems-count', kind: 'count', name: 'problemas', singularLabel: 'problema', pluralLabel: 'problemas' },
    colorScale: { ...ORANGE_SCALE, thresholds: [1, 2, 4, 6, 10] },
    quickAddValues: [1, 3, 5],
    cellIncrement: 1,
    sampleValues: [1, 2, 3, 4, 5, 8, 10],
  },
  {
    id: 'pages',
    panelInfo: { title: 'Páginas leídas', description: 'Lleva el registro diario de páginas leídas.' },
    unit: { id: 'pages-count', kind: 'count', name: 'páginas leídas', singularLabel: 'página leída', pluralLabel: 'páginas leídas' },
    colorScale: { ...GITHUB_GREEN_SCALE, thresholds: [1, 5, 10] },
    quickAddValues: [1, 5, 10],
    cellIncrement: 1,
    sampleValues: [1, 2, 3, 5, 8, 13, 20],
  },
];
