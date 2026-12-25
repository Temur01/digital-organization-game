import { Building2, Cloud, Fish, KeyRound, Router, Siren, TextSearch, Bug, type LucideIcon } from 'lucide-react';
import type { DefenseField } from '../../types/activity';

export const FIELD_ICONS: Record<DefenseField, LucideIcon> = {
  phishing: Fish,
  accounts: KeyRound,
  malware: Bug,
  data: TextSearch,
  network: Router,
  cloud: Cloud,
  physical: Building2,
  incident: Siren,
};
