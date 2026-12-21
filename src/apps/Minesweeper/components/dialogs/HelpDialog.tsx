import React from 'react'
import { useTranslation } from 'react-i18next'
import styles from './styles.module.scss'

import { Button } from '@/components/atoms/Button/Button'
import { Dialog } from '@/components/organisms/Dialog/Dialog'

interface HelpDialogProps {
      windowId: string
      onClose: () => void
}

/* The original opened its help file: the same rules, on a single page */
export const HelpDialog: React.FC<HelpDialogProps> = ({ windowId, onClose }) => {
      const { t } = useTranslation('Minesweeper')
      const rules = t('help.rules', { returnObjects: true }) as string[]

      return (
            <Dialog windowId={windowId} title={t('help.title')} onClose={onClose} onEnter={onClose}>
                  <div className={styles.helpContent}>
                        <strong>{t('help.goalTitle')}</strong>
                        <p>{t('help.goal')}</p>
                        <strong>{t('help.rulesTitle')}</strong>
                        <ul>
                              {rules.map((rule) => (
                                    <li key={rule}>{rule}</li>
                              ))}
                        </ul>
                  </div>
                  <div className={styles.aboutButtons}>
                        <Button onClick={onClose}>{t('ok')}</Button>
                  </div>
            </Dialog>
      )
}
