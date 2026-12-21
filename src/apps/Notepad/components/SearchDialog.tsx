import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './notepad.module.scss';

import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import type { SearchOptions } from '../textSearch';

interface SearchDialogProps {
  windowId: string;
  /** « Rechercher », ou « Remplacer » avec son champ et ses boutons. */
  mode: 'find' | 'replace';
  options: SearchOptions;
  replacement: string;
  onChange: (options: SearchOptions) => void;
  onReplacementChange: (replacement: string) => void;
  onFindNext: () => void;
  onReplace: () => void;
  onReplaceAll: () => void;
  onClose: () => void;
}

export const SearchDialog: React.FC<SearchDialogProps> = ({
  windowId,
  mode,
  options,
  replacement,
  onChange,
  onReplacementChange,
  onFindNext,
  onReplace,
  onReplaceAll,
  onClose,
}) => {
  const { t } = useTranslation('Notepad', { keyPrefix: 'search' });
  const { t: tCommon } = useTranslation();
  const isEmpty = options.query === '';

  return (
    <Dialog
      windowId={windowId}
      modeless
      title={t(mode === 'find' ? 'findTitle' : 'replaceTitle')}
      onClose={onClose}
      onEnter={isEmpty ? undefined : onFindNext}
    >
      <div className={styles.searchDialog}>
        <div className={styles.searchFields}>
          <label>
            <span>{t('query')}</span>
            <Input value={options.query} onChange={(event) => onChange({ ...options, query: event.target.value })} />
          </label>
          {mode === 'replace' && (
            <label>
              <span>{t('replacement')}</span>
              <Input value={replacement} onChange={(event) => onReplacementChange(event.target.value)} />
            </label>
          )}
          <div className={styles.searchOptions}>
            <Checkbox
              label={t('matchCase')}
              checked={options.matchCase}
              onChange={(event) => onChange({ ...options, matchCase: event.target.checked })}
            />
            {mode === 'find' && (
              <fieldset>
                <legend>{t('direction')}</legend>
                {(['up', 'down'] as const).map((direction) => (
                  <Radio
                    key={direction}
                    name={`${windowId}-direction`}
                    label={t(direction)}
                    checked={options.direction === direction}
                    onChange={() => onChange({ ...options, direction })}
                  />
                ))}
              </fieldset>
            )}
          </div>
        </div>
        <div className={styles.dialogButtons}>
          <Button disabled={isEmpty} onClick={onFindNext}>
            {t('next')}
          </Button>
          {mode === 'replace' && (
            <>
              <Button disabled={isEmpty} onClick={onReplace}>
                {t('replace')}
              </Button>
              <Button disabled={isEmpty} onClick={onReplaceAll}>
                {t('replaceAll')}
              </Button>
            </>
          )}
          <Button onClick={onClose}>{tCommon('dialog.cancel')}</Button>
        </div>
      </div>
    </Dialog>
  );
};
