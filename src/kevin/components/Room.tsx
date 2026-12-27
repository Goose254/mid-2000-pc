import React, { useEffect } from 'react';

import { tried } from '@/common/tips/triedStore';
import { useCountdownStore, watchClock } from '../countdown';
import { FatherVisit } from './FatherVisit';

/** Ce qui se passe dans la chambre pendant que vous êtes devant l'écran. */
export const Room: React.FC = () => {
  const report = useCountdownStore((state) => state.report);
  useEffect(watchClock, []);
  useEffect(() => tried('pc-kevin-place'), []);
  return report && <FatherVisit report={report} />;
};
