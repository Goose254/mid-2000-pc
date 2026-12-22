import React from 'react';

import { StripIcon } from '@/components/atoms/StripIcon/StripIcon';
import SlideshowIcons from '@/assets/toolbars/slideshow.png';
import ViewerIcons from '@/assets/toolbars/picture-viewer.png';

/** Place de chaque icône dans sa bande. */
const VIEWER = {
  previous: 0, next: 1, zoomIn: 2, zoomOut: 3, fit: 5, actualSize: 6, slideshow: 8, rotateRight: 12, rotateLeft: 11, copyTo: 22, delete: 25, edit: 26,
};
const SLIDESHOW = { play: 0, pause: 1, previous: 2, next: 3, close: 4 };

export type ViewerIconName = keyof typeof VIEWER;
export type SlideshowIconName = keyof typeof SLIDESHOW;

export const ViewerIcon: React.FC<{ name: ViewerIconName }> = ({ name }) => <StripIcon strip={ViewerIcons} index={VIEWER[name]} />;

export const SlideshowIcon: React.FC<{ name: SlideshowIconName }> = ({ name }) => <StripIcon strip={SlideshowIcons} index={SLIDESHOW[name]} />;
