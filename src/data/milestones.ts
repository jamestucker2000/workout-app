import type { AppData } from '../engine/types'
import { bestStreak, reached } from '../engine/stats'

export interface Phase { name: string; focus: string; from: string; to: string }
export const PHASES: Phase[] = [
  { name: 'Foundation', focus: 'Technique and the habit', from: '2026-12-01', to: '2027-02-28' },
  { name: 'Build', focus: 'Standard and diamond push-ups, straight-leg rows', from: '2027-03-01', to: '2027-05-31' },
  { name: 'Leverage', focus: 'Archer, feet-elevated and one-leg moves', from: '2027-06-01', to: '2027-08-31' },
  { name: 'Peak tension', focus: 'Pseudo-planche and the hardest tiers', from: '2027-09-01', to: '2027-11-30' },
  { name: 'Showcase', focus: 'Retest and compare with day one', from: '2027-12-01', to: '2027-12-31' },
]
const back = (d: AppData, ...exs: string[]) => exs.some((e) => reached(d, d.settings.table ? 'rowTable' : 'rowFloor', e))

export const MILESTONES: { name: string; by: string; done: (d: AppData) => boolean }[] = [
  { name: 'First session done', by: 'Dec 2026', done: (d) => d.sessions.length >= 1 },
  { name: '7 nights in a row', by: 'Jan 2027', done: (d) => bestStreak(d) >= 7 },
  { name: '25 sessions', by: 'Jan 2027', done: (d) => d.sessions.length >= 25 },
  { name: 'Diamond push-up', by: 'Mar 2027', done: (d) => reached(d, 'push', 'diamond-pushup') },
  { name: 'Row tier 3', by: 'Apr 2027', done: (d) => back(d, 'table-row', 'supine-elbow-row') },
  { name: 'Hollow hold', by: 'Apr 2027', done: (d) => reached(d, 'frontCore', 'hollow-hold') },
  { name: '100 sessions', by: 'Apr 2027', done: (d) => d.sessions.length >= 100 },
  { name: 'Archer push-up', by: 'Jun 2027', done: (d) => reached(d, 'push', 'archer-pushup') },
  { name: 'Straight-leg raise', by: 'Jun 2027', done: (d) => reached(d, 'legRaise', 'straight-leg-raise') },
  { name: 'Row tier 4', by: 'Aug 2027', done: (d) => back(d, 'elevated-table-row', 'one-arm-lat-slide') },
  { name: '200 sessions', by: 'Aug 2027', done: (d) => d.sessions.length >= 200 },
  { name: 'Pseudo-planche push-up', by: 'Sep 2027', done: (d) => reached(d, 'push', 'pseudo-planche-pushup') },
  { name: 'Slider rollout', by: 'Oct 2027', done: (d) => reached(d, 'frontCore', 'slider-rollout') },
  { name: '300 sessions', by: 'Dec 2027', done: (d) => d.sessions.length >= 300 },
]
