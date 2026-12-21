import React from 'react'
import { useTranslation } from 'react-i18next'
import styles from './styles.module.scss'

import { Button } from '@/components/atoms/Button/Button'
import { Dialog } from '@/components/organisms/Dialog/Dialog'

type BestScore = {
      time: number;
      name: string;
}

interface BestTimesDialogProps {
      windowId: string
      bestTimes: {
            beginner: BestScore;
            intermediate: BestScore;
            expert: BestScore;
      }
      onReset: () => void
      onClose: () => void
}

export const BestTimesDialog: React.FC<BestTimesDialogProps> = ({ windowId, bestTimes, onReset, onClose }) => {
      const { t } = useTranslation('Minesweeper')
      return (
            <Dialog windowId={windowId} title={t('bestTimes.title')} onClose={onClose} onEnter={onClose}>
                  <div className={styles.bestTimesTable}>
                        <span>{t('bestTimes.beginner')}</span>
                        <span>{t('bestTimes.seconds', { time: bestTimes.beginner.time })}</span>
                        <span>{bestTimes.beginner.name || t('anonymous')}</span>
                        <span>{t('bestTimes.intermediate')}</span>
                        <span>{t('bestTimes.seconds', { time: bestTimes.intermediate.time })}</span>
                        <span>{bestTimes.intermediate.name || t('anonymous')}</span>
                        <span>{t('bestTimes.expert')}</span>
                        <span>{t('bestTimes.seconds', { time: bestTimes.expert.time })}</span>
                        <span>{bestTimes.expert.name || t('anonymous')}</span>
                  </div>
                  <div className={styles.bestTimesButtons}>
                        <Button onClick={onReset}>{t('bestTimes.reset')}</Button>
                        <Button onClick={onClose}>{t('ok')}</Button>
                  </div>
            </Dialog>
      )
}
