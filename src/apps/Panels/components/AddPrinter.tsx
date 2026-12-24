import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { usePortsStore } from '@/common/stores/portsStore';
import { addPrinter, usePrintersStore } from '@/common/stores/printersStore';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import { Wizard } from '@/components/organisms/Wizard/Wizard';
import PrinterIcon from '@/assets/icons/printer.svg';

const MODELS: Record<string, string[]> = {
  Brother: ['Brother HL-1440', 'Brother HL-5150D', 'Brother MFC-9180'],
  Canon: ['Canon Bubble-Jet BJC-4000', 'Canon i560', 'Canon S520'],
  Epson: ['Epson LQ-570', 'Epson Stylus C62', 'Epson Stylus Photo 890'],
  Generic: ['Generic / Text Only', 'MS Publisher Color Printer'],
  HP: ['HP DeskJet 970Cxi', 'HP LaserJet 4', 'HP LaserJet 1300'],
  Lexmark: ['Lexmark E210', 'Lexmark Z55'],
};

/** « Assistant Ajout d'imprimante ». */
export const AddPrinterMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t } = useTranslation('Panels', { keyPrefix: 'printer' });
  const { t: tCommon } = useTranslation('common', { keyPrefix: 'dialog' });
  const hasPrinter = usePrintersStore((state) => state.settings.printers.length > 0);
  const [isLocal, setIsLocal] = useState(true);
  // Les ports de l'ordinateur, sous le numéro que leur donne le Gestionnaire de périphériques.
  const { lpt1, com1 } = usePortsStore((state) => state.settings);
  const ports = [`LPT${lpt1.number}:`, `COM${com1.number}:`, 'USB001', 'FILE:'];
  const [port, setPort] = useState(ports[0]);
  const [maker, setMaker] = useState('HP');
  const [model, setModel] = useState(MODELS.HP[0]);
  const [name, setName] = useState(MODELS.HP[0]);
  const [isDefault, setIsDefault] = useState(!hasPrinter);
  const chooseModel = (next: string) => {
    setModel(next);
    setName(next);
  };

  return (
    <Wizard
      windowId={windowId}
      icon={PrinterIcon}
      onFinish={() => addPrinter({ name: name.trim(), model, port }, isDefault)}
      pages={[
        { title: t('welcome'), isCover: true, content: <><p>{t('intro')}</p><p>{t('continue')}</p></> },
        {
          title: t('kind'),
          subtitle: t('kindNote'),
          canGoOn: isLocal,
          content: (
            <>
              <p>{t('kindQuestion')}</p>
              <Radio name="kind" label={t('local')} checked={isLocal} onChange={() => setIsLocal(true)} />
              <Radio name="kind" label={t('remote')} checked={!isLocal} onChange={() => setIsLocal(false)} />
              {!isLocal && <p>{t('noRemote')}</p>}
            </>
          ),
        },
        {
          title: t('port'),
          subtitle: t('portNote'),
          content: (
            <label className={styles.field}>
              {t('portQuestion')}
              <Select value={port} onChange={({ target }) => setPort(target.value)}>
                {ports.map((value) => <option key={value}>{value}</option>)}
              </Select>
            </label>
          ),
        },
        {
          title: t('software'),
          subtitle: t('softwareNote'),
          content: (
            <div className={styles.row} style={{ alignItems: 'flex-start' }}>
              <label className={styles.field}>
                {t('maker')}
                <Select size={8} value={maker} onChange={({ target }) => { setMaker(target.value); chooseModel(MODELS[target.value][0]); }}>
                  {Object.keys(MODELS).map((value) => <option key={value}>{value}</option>)}
                </Select>
              </label>
              <label className={styles.field}>
                {t('models')}
                <Select size={8} value={model} onChange={({ target }) => chooseModel(target.value)}>
                  {MODELS[maker].map((value) => <option key={value}>{value}</option>)}
                </Select>
              </label>
            </div>
          ),
        },
        {
          title: t('name'),
          subtitle: t('nameNote'),
          canGoOn: name.trim() !== '',
          content: (
            <>
              <label className={styles.field}>
                {t('nameLabel')}
                <Input value={name} onChange={({ target }) => setName(target.value)} />
              </label>
              <p>{t('defaultQuestion')}</p>
              <Radio name="default" label={tCommon('yes')} checked={isDefault} onChange={() => setIsDefault(true)} />
              <Radio name="default" label={tCommon('no')} checked={!isDefault} onChange={() => setIsDefault(false)} />
            </>
          ),
        },
        {
          title: t('done'),
          isCover: true,
          content: (
            <>
              <p>{t('summary')}</p>
              <dl className={styles.facts}>
                <dt>{t('nameLabel')}</dt><dd>{name}</dd>
                <dt>{t('portLabel')}</dt><dd>{port}</dd>
                <dt>{t('modelLabel')}</dt><dd>{model}</dd>
                <dt>{t('defaultLabel')}</dt><dd>{tCommon(isDefault ? 'yes' : 'no')}</dd>
              </dl>
              <p>{t('finish')}</p>
            </>
          ),
        },
      ]}
    />
  );
};
