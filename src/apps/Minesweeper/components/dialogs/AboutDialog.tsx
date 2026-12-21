import React from 'react'
import { useTranslation } from 'react-i18next'
import styles from './styles.module.scss'

import { Button } from '@/components/atoms/Button/Button'
import { Dialog } from '@/components/organisms/Dialog/Dialog'

import minesweeperIcon from '@/assets/windows-icons/winmine.exe_14_100-6.png'

interface AboutDialogProps {
      windowId: string
      onClose: () => void
}

export const AboutDialog: React.FC<AboutDialogProps> = ({ windowId, onClose }) => {
      const { t } = useTranslation('Minesweeper')
      return (
            <Dialog windowId={windowId} title={t('about.title')} onClose={onClose} onEnter={onClose}>
                  <div className={styles.aboutContent}>
                        <img src={minesweeperIcon} alt="" className={styles.aboutIcon} />
                        <div className={styles.aboutText}>
                              <span className={styles.aboutName}>{t('about.name')}</span>
                              <span>{t('about.description')}</span>
                              <span>{t('about.notice')}</span>
                        </div>
                  </div>
                  <div className={styles.aboutButtons}>
                        <Button onClick={onClose}>{t('ok')}</Button>
                  </div>
            </Dialog>
      )
}
