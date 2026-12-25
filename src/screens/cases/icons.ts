import { ChartColumn, FileText, Image, Mail, MessagesSquare, Mic, ScrollText, Table2, type LucideIcon } from 'lucide-react';
import type { EvidenceKind } from '../../cases/types';

export const KIND_ICON: Record<EvidenceKind, LucideIcon> = {
  log: ScrollText,
  email: Mail,
  chat: MessagesSquare,
  note: Mic,
  photo: Image,
  form: FileText,
  table: Table2,
  chart: ChartColumn,
};
