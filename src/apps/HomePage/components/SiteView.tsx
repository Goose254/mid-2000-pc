import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { PageView } from '@/apps/InternetExplorer/components/PageView';
import type { LivePageProps } from '@/apps/InternetExplorer/liveSite';
import { Site } from './site/Site';

/**
 * La page dans la fenêtre du navigateur. Elle a sa propre racine React, que
 * `PageView` montre comme n'importe quel document : liens, menu, zoom et
 * recherche marchent sans rien savoir d'elle.
 */
export const SiteView: React.FC<Pick<LivePageProps, 'url' | 'zoom' | 'onNavigate' | 'onHover' | 'onMenu'>> = (props) => {
  const [body, setBody] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const element = document.createElement('div');
    element.className = 'page-body';
    const root = createRoot(element);
    root.render(<Site />);
    setBody(element);
    // React refuse de démonter une racine pendant qu'il en dessine une autre.
    return () => void window.setTimeout(() => root.unmount());
  }, []);
  return body && <PageView root={body} {...props} />;
};
