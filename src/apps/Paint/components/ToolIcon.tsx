import React from 'react';

import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import Icons from '@/assets/toolbars/paint.png';
import { Tool, TOOLS } from '../tools';

export const ToolIcon: React.FC<{ tool: Tool }> = ({ tool }) => <StripIcon strip={Icons} index={TOOLS.indexOf(tool)} />;
