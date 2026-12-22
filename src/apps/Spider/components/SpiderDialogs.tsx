import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, TabList, TabPanel, Tabs } from 'react-tabs';
import styles from './spider.module.scss';

import ClubImage from '@/assets/games/spider-club.png';
import DiamondImage from '@/assets/games/spider-diamond.png';
import HeartImage from '@/assets/games/spider-heart.png';
import SpadeImage from '@/assets/games/spider-spade.png';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Dialog } from '@/components/organisms/Dialog/Dialog';
import { At, DialogPage, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';
import type { SuitCount } from '../game';
import type { SpiderOptions, SpiderRecords } from '../records';

const LEVELS = [1, 2, 4] as const;
/** Couleurs à gauche des trois niveaux. */
const LEVEL_CARDS: [image: string, x: number, y: number][] = [
  [DiamondImage, 26, 101], [ClubImage, 39, 101], [HeartImage, 52, 101], [SpadeImage, 66, 101],
  [HeartImage, 52, 75], [SpadeImage, 66, 75], [SpadeImage, 66, 49],
];

interface LevelDialogProps {
  windowId: string;
  level: SuitCount;
  onSubmit: (level: SuitCount) => void;
  onClose: () => void;
}

/** « Difficulté » : une, deux ou quatre couleurs. */
export const LevelDialog: React.FC<LevelDialogProps> = ({ windowId, level, onSubmit, onClose }) => {
  const { t } = useTranslation('Spider', { keyPrefix: 'level' });
  const [draft, setDraft] = useState(level);
  return (
    <PageDialog windowId={windowId} title={t('title')} size={[296, 177]} ok={[60, 143]} cancel={[159, 143]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      <At box={[10, 11, 274]}>{t('question')}</At>
      {LEVEL_CARDS.map(([image, x, y], index) => (
        <At key={index} box={[x, y, 10, 10]}><img src={image} alt="" /></At>
      ))}
      {LEVELS.map((suits, index) => (
        <At key={suits} box={[84, 47 + index * 26, 200, 16]}>
          <Radio name="level" label={t(`${suits}`)} checked={draft === suits} onChange={() => setDraft(suits)} />
        </At>
      ))}
    </PageDialog>
  );
};

interface OptionsDialogProps {
  windowId: string;
  options: SpiderOptions;
  onSubmit: (options: SpiderOptions) => void;
  onClose: () => void;
}

const OPTIONS = ['isAnimated', 'savesOnExit', 'opensLast', 'confirmsSave', 'confirmsOpen', 'hasSound'] as const;

export const OptionsDialog: React.FC<OptionsDialogProps> = ({ windowId, options, onSubmit, onClose }) => {
  const { t } = useTranslation('Spider', { keyPrefix: 'options' });
  const [draft, setDraft] = useState(options);
  return (
    <PageDialog windowId={windowId} title={t('title')} size={[370, 229]} ok={[96, 193]} cancel={[196, 193]} onSubmit={() => onSubmit(draft)} onClose={onClose}>
      {OPTIONS.map((key, index) => (
        <At key={key} box={[14, 15 + Math.round(index * 27.6), 350, 16]}>
          <Checkbox label={t(key)} checked={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })} />
        </At>
      ))}
    </PageDialog>
  );
};

interface StatisticsDialogProps {
  windowId: string;
  records: SpiderRecords;
  level: SuitCount;
  onReset: () => void;
  onClose: () => void;
}

/** « Statistiques Spider » : un onglet par niveau. */
export const StatisticsDialog: React.FC<StatisticsDialogProps> = ({ windowId, records, level, onReset, onClose }) => {
  const { t } = useTranslation('Spider', { keyPrefix: 'statistics' });
  const { t: tSpider } = useTranslation('Spider');
  const { t: tCommon } = useTranslation();
  return (
    <Dialog hasHelp windowId={windowId} title={t('title')} onClose={onClose} onEnter={onClose}>
      <DialogPage size={[250, 322]}>
        <At box={[10, 11, 230, 265]}>
          <Tabs defaultIndex={LEVELS.indexOf(level)} className={`react-tabs ${styles.statistics}`}>
            <TabList>{LEVELS.map((suits) => <Tab key={suits}>{tSpider(`levels.${suits}`)}</Tab>)}</TabList>
            {LEVELS.map((suits) => {
              const { best, won, lost, streak, bestWins, bestLosses } = records[suits];
              return (
                <TabPanel key={suits}>
                  <DialogPage size={[226, 240]}>
                    <PageGroup box={[11, 10, 206, 39]} label={t('best')}>
                      <Figure top={26} value={best} />
                    </PageGroup>
                    <PageGroup box={[11, 53, 206, 89]} label={t('percentage')}>
                      <Figure top={75} label={t('wins')} value={won} />
                      <Figure top={96} label={t('losses')} value={lost} />
                      <Figure top={117} label={t('rate')} value={`${won + lost ? Math.round((won / (won + lost)) * 100) : 0} %`} />
                    </PageGroup>
                    <PageGroup box={[11, 146, 206, 89]} label={t('streaks')}>
                      <Figure top={165} label={t('wins')} value={bestWins} />
                      <Figure top={188} label={t('losses')} value={bestLosses} />
                      <Figure top={211} label={t('current')} value={t(streak < 0 ? 'currentLosses' : 'currentWins', { count: Math.abs(streak) })} />
                    </PageGroup>
                  </DialogPage>
                </TabPanel>
              );
            })}
          </Tabs>
        </At>
        <At box={[34, 288, 75, 23]}><Button autoFocus onClick={onClose}>{tCommon('dialog.ok')}</Button></At>
        <At box={[129, 288, 88, 23]}><Button onClick={onReset}>{t('reset')}</Button></At>
      </DialogPage>
    </Dialog>
  );
};

const Figure: React.FC<{ top: number; label?: string; value: React.ReactNode }> = ({ top, label, value }) => (
  <>
    {label && <At box={[28, top, 124]}>{label}</At>}
    <At box={[150, top, 66]}>{value}</At>
  </>
);
