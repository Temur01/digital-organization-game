import type { Mission, MissionId } from '../../types/models';
import { m1Phishing } from './m1-phishing';
import { m2SuspiciousFile } from './m2-suspicious-file';
import { m3MfaIncident } from './m3-mfa-incident';
import { m4CoffeeBreak } from './m4-coffee-break';
import { m5SocialMedia } from './m5-social-media';
import { m6CeoFraud } from './m6-ceo-fraud';
import { m7Ransomware } from './m7-ransomware';
import { m8RemoteCafe } from './m8-remote-cafe';
import { m9MessengerVote } from './m9-messenger-vote';
import { m10OpenLink } from './m10-open-link';
import { m11Stranger } from './m11-stranger';
import { m12BankCall } from './m12-bank-call';
import { m13AiHelper } from './m13-ai-helper';
import { m14LostPhone } from './m14-lost-phone';

export const MISSION_LIST: Mission[] = [m1Phishing, m2SuspiciousFile, m3MfaIncident, m4CoffeeBreak, m5SocialMedia, m6CeoFraud, m7Ransomware, m8RemoteCafe, m9MessengerVote, m10OpenLink, m11Stranger, m12BankCall, m13AiHelper, m14LostPhone].sort((a, b) => a.order - b.order);

export const MISSIONS: Record<MissionId, Mission> = {
  'm1-phishing': m1Phishing,
  'm2-suspicious-file': m2SuspiciousFile,
  'm3-mfa-incident': m3MfaIncident,
  'm4-coffee-break': m4CoffeeBreak,
  'm5-social-media': m5SocialMedia,
  'm6-ceo-fraud': m6CeoFraud,
  'm7-ransomware': m7Ransomware,
  'm8-remote-cafe': m8RemoteCafe,
  'm9-messenger-vote': m9MessengerVote,
  'm10-open-link': m10OpenLink,
  'm11-stranger': m11Stranger,
  'm12-bank-call': m12BankCall,
  'm13-ai-helper': m13AiHelper,
  'm14-lost-phone': m14LostPhone,
};

export const MISSION_IDS: MissionId[] = MISSION_LIST.map((m) => m.id);
