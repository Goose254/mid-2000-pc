import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './styles.module.scss'

import { Button } from '@/components/atoms/Button/Button'
import { Input } from '@/components/atoms/Input/Input'
import { Dialog } from '@/components/organisms/Dialog/Dialog'

interface NameEntryDialogProps {
      windowId: string
      difficulty: 'beginner' | 'intermediate' | 'expert' | 'custom'
      onSubmit: (name: string) => void
}

/* The original record dialog only has an OK button, so closing it also saves the name */
export const NameEntryDialog: React.FC<NameEntryDialogProps> = ({ windowId, difficulty, onSubmit }) => {
      const { t } = useTranslation('Minesweeper')
      const [name, setName] = useState(t('anonymous'))

      const submit = () => {
            /* The default name follows the language */
            onSubmit(name.trim() === t('anonymous') ? '' : name)
      }

      return (
            <Dialog windowId={windowId} title={t('about.name')} onClose={submit} onEnter={submit}>
                  <div className={styles.nameEntryContent}>
                        <p className={styles.nameEntryText}>
                              {t(`nameEntry.${difficulty}`)}<br />
                              {t('nameEntry.prompt')}
                        </p>
                        <div className={styles.nameEntryInput}>
                              <Input value={name} autoFocus onFocus={(e) => e.target.select()} onChange={(e) => setName(e.target.value)} />
                        </div>
                        <Button onClick={submit}>{t('ok')}</Button>
                  </div>
            </Dialog>
      )
}
