import React from 'react';

import type { SharewareId } from './catalog';
import { iconUrl } from './icons';

export const ProgramIcon: React.FC<{ id: SharewareId; size?: number }> = ({ id, size = 24 }) => <img src={iconUrl(id)} alt="" width={size} height={size} />;
