import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './browser.module.scss';

import HtmlIcon from '@/assets/icons/html-file.svg';
import { SheetDialog } from '@/components/organisms/PropertySheet/SheetDialog';

interface PagePropertiesProps {
  windowId: string;
  title: string;
  url: string;
  /** Absente pour un lien, dont on ne connaît que l'adresse. */
  size?: number;
  onClose: () => void;
}

/** « Propriétés » d'une page ou d'un lien. */
export const PageProperties: React.FC<PagePropertiesProps> = ({ windowId, title, url, size, onClose }) => {
  const { t, i18n } = useTranslation('InternetExplorer', { keyPrefix: 'properties' });
  const protocol = { http: 'HyperText Transfer Protocol', https: 'HyperText Transfer Protocol (SSL)', file: t('file') }[url.split(':')[0]] ?? t('unknown');
  const rows = [
    [t('protocol'), protocol],
    [t('type'), t('html')],
    [t('connection'), t('notEncrypted')],
    [t('address'), url],
    ...(size === undefined ? [] : [[t('size'), t('bytes', { count: size, formatted: size.toLocaleString(i18n.language) })]]),
  ];
  return (
    <SheetDialog
      windowId={windowId}
      title={t('title')}
      width={360}
      panelHeight={300}
      hasChanges={false}
      onApply={() => undefined}
      onClose={onClose}
      tabs={[
        {
          label: t('general'),
          content: (
            <div className={styles.properties}>
              <header>
                <img src={HtmlIcon} alt="" />
                <span>{title}</span>
              </header>
              <dl>
                {rows.map(([name, value]) => (
                  <React.Fragment key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </div>
          ),
        },
      ]}
    />
  );
};
