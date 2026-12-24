import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './panels.module.scss';

import type { SingleWindowProps } from '@/apps/singleWindowApp';
import { canSpeak, speak, useSpeechStore } from '@/common/stores/speechStore';
import { tried } from '@/common/tips/triedStore';
import { useSettingsDraft } from '@/common/utils/useSettingsDraft';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { Select } from '@/components/atoms/Select/Select';
import { SheetWindow } from '@/components/organisms/PropertySheet/SheetWindow';
import SpeechIcon from '@/assets/icons/speech.svg';

/** « Propriétés de Voix » (`sapi.cpl`) : la synthèse vocale du navigateur. */
export const SpeechMainWindow: React.FC<SingleWindowProps> = ({ windowId }) => {
  const { t, i18n } = useTranslation('Panels', { keyPrefix: 'speech' });
  const { draft, edit, hasChanges, apply } = useSettingsDraft(useSpeechStore);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [sample, setSample] = useState(() => t('sample'));
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Certains navigateurs ne connaissent leurs voix qu'après un moment.
  useEffect(() => {
    if (!canSpeak()) return;
    const update = () => setVoices(speechSynthesis.getVoices());
    update();
    speechSynthesis.addEventListener('voiceschanged', update);
    return () => {
      speechSynthesis.removeEventListener('voiceschanged', update);
      speechSynthesis.cancel();
    };
  }, []);

  const toggle = () => {
    if (isSpeaking) {
      speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = speak(sample, i18n.language, draft);
    if (!utterance) return;
    tried('faire-parler-ordinateur');
    setIsSpeaking(true);
    utterance.onend = utterance.onerror = () => setIsSpeaking(false);
  };

  return (
    <SheetWindow
      windowId={windowId}
      hasChanges={hasChanges}
      onApply={apply}
      tabs={[
        {
          label: t('tab'),
          content: (
            <div className={styles.panel}>
              <div className={styles.intro}>
                <img src={SpeechIcon} alt="" />
                <p>{t('note')}</p>
              </div>
              <fieldset>
                <legend>{t('voice')}</legend>
                <Select aria-label={t('voice')} style={{ width: '100%' }} value={draft.voice ?? ''} disabled={voices.length === 0} onChange={({ target }) => edit({ voice: target.value || null })}>
                  <option value="">{t(voices.length === 0 ? 'noVoice' : 'defaultVoice')}</option>
                  {voices.map(({ voiceURI, name }) => (
                    <option key={voiceURI} value={voiceURI}>
                      {name}
                    </option>
                  ))}
                </Select>
                <label className={styles.field}>
                  {t('preview')}
                  <Input value={sample} onChange={({ target }) => setSample(target.value)} />
                </label>
                <Button style={{ alignSelf: 'flex-end' }} disabled={voices.length === 0 || sample.trim() === ''} onClick={toggle}>
                  {t(isSpeaking ? 'stop' : 'play')}
                </Button>
              </fieldset>
              <fieldset>
                <legend>{t('rate')}</legend>
                <div className={styles.slider}>
                  <span>{t('slow')}</span>
                  <input type="range" min={0.5} max={2} step={0.1} aria-label={t('rate')} value={draft.rate} onChange={({ target }) => edit({ rate: Number(target.value) })} />
                  <span>{t('fast')}</span>
                </div>
              </fieldset>
            </div>
          ),
        },
      ]}
    />
  );
};
