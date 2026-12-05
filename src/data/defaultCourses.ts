import tkbPtitData from './tkb_ptit.json';
import type { RawPortalEntry } from '../utils/parser';

export type RawPortalRow = RawPortalEntry;

export const DEFAULT_PORTAL_DATA: RawPortalEntry[] = tkbPtitData as RawPortalEntry[];
