import React from 'react';
import AwayIcon from '@/assets/icons/status-away.png';
import BusyIcon from '@/assets/icons/status-busy.png';
import OfflineIcon from '@/assets/icons/status-offline.png';
import OnlineIcon from '@/assets/icons/status-online.png';
import type { Status } from '../messengerStore';

const ICONS: Record<Status, string> = {
  online: OnlineIcon,
  busy: BusyIcon,
  phone: BusyIcon,
  brb: AwayIcon,
  away: AwayIcon,
  lunch: AwayIcon,
  invisible: OfflineIcon,
  offline: OfflineIcon,
};

/** Bonhomme vert, rouge, orange ou gris. */
export const StatusIcon: React.FC<{ status: Status }> = ({ status }) => <img src={ICONS[status]} alt="" width={16} height={16} />;
