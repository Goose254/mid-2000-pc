import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './search.module.scss';

import type { InternetExplorerLaunchArgs } from '@/apps/InternetExplorer/main';
import { HOME_URL } from '@/apps/InternetExplorer/address';
import { openHelp } from '@/apps/HelpCenter/openHelp';
import { ROOT_PATH } from '@/common/fs';
import { startWork } from '@/common/machine/activity';
import { useAppsStore } from '@/common/stores/appsStore';
import { isInstalled } from '@/common/stores/componentsStore';
import { SearchCharacterId, useSearchStore } from '@/common/stores/searchStore';
import { tried } from '@/common/tips/triedStore';
import { Button } from '@/components/atoms/Button/Button';
import { Checkbox } from '@/components/atoms/Checkbox/Checkbox';
import { PaneHeader } from '@/components/atoms/PaneHeader/PaneHeader';
import { Input } from '@/components/atoms/Input/Input';
import { Radio } from '@/components/atoms/Radio/Radio';
import { Select } from '@/components/atoms/Select/Select';
import GoIcon from '@/assets/icons/address-go.png';
import PreferencesIcon from '@/assets/icons/task-checklist.png';
import CharacterIcon from '@/assets/icons/task-network.png';
import InternetSearchIcon from '@/assets/icons/task-web-search.png';
import HelpIcon from '@/assets/icons/help.svg';
import { SearchQuery } from '../locations';
import { drives, folderDisplayName, SPECIAL_PATHS } from '../model';
import { useExplorer } from '../useExplorer';
import { SearchCharacter } from './SearchCharacter';

type FormStep = 'media' | 'documents' | 'all';
type Step = 'menu' | 'preferences' | 'results' | FormStep;
const isForm = (step: Step): step is FormStep => step === 'media' || step === 'documents' || step === 'all';
const CHARACTERS: (SearchCharacterId | null)[] = ['dog', 'wizard', 'courtney', 'earl', null];

const AGES: SearchQuery['modified'][] = ['any', 'week', 'month', 'year'];
/** Le temps que le chien fasse son travail. */
const SEARCH_MS = 1800;

const Choice: React.FC<{ label: string; onClick: () => void; disabled?: boolean; icon?: string }> = ({ label, onClick, disabled, icon = GoIcon }) => (
  <li>
    <button type="button" className={styles.choice} disabled={disabled} onClick={onClick}>
      <img src={icon} alt="" />
      <span>{label}</span>
    </button>
  </li>
);

/** Assistant Recherche : une question, un formulaire, puis les résultats à droite. */
export const SearchPane: React.FC = () => {
  const { t } = useTranslation('Explorer', { keyPrefix: 'search' });
  const { state, dispatch, currentFolderPath, navigate, items } = useExplorer();
  const { location } = state;
  const shown = location.kind === 'search' ? location.query : undefined;

  const { settings, change } = useSearchStore();
  const { character } = settings;
  const [step, setStep] = useState<Step>(shown ? 'results' : 'menu');
  const [form, setForm] = useState<FormStep>('all');
  const [isSearching, setIsSearching] = useState(false);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [modified, setModified] = useState<SearchQuery['modified']>('any');
  const [media, setMedia] = useState({ pictures: true, music: true });
  const [folder, setFolder] = useState<string>(
    (location.kind === 'search' ? location.folder : currentFolderPath) ?? ROOT_PATH
  );

  const roots = drives().flatMap(({ location: root }) => (root?.kind === 'folder' ? [root.path] : []));
  const places: string[] = [...roots, SPECIAL_PATHS.myDocuments, SPECIAL_PATHS.desktop, SPECIAL_PATHS.myPictures, SPECIAL_PATHS.myMusic];
  if (!places.includes(folder)) places.unshift(folder);

  const goTo = (next: Step) => {
    if (isForm(next)) setForm(next);
    setStep(next);
  };

  const query: SearchQuery = {
    name,
    text: form === 'all' ? text : '',
    folder: form === 'all' ? folder : ROOT_PATH,
    modified: form === 'media' ? 'any' : modified,
  };
  if (form === 'media') query.kinds = [...(media.pictures ? ['pictures' as const] : []), ...(media.music ? ['music' as const] : [])];
  if (form === 'documents') query.kinds = ['documents'];

  useEffect(() => {
    if (!isSearching) return;
    const timer = window.setTimeout(() => {
      setIsSearching(false);
      setStep('results');
      navigate({ kind: 'search', query });
      if (query.text) tried('chercher-un-fichier');
    }, SEARCH_MS);
    return () => window.clearTimeout(timer);
    // La recherche part avec ce que contenait le formulaire au clic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSearching]);
  useEffect(() => (isSearching ? startWork('search') : undefined), [isSearching]);

  const close = () => dispatch({ type: 'togglePane', pane: 'search' });

  const nameField = (
    <label>
      {t('name')}
      <Input value={name} autoFocus onChange={(event) => setName(event.target.value)} />
    </label>
  );
  const modifiedField = (
    <label>
      {t('modified')}
      <Select value={modified} onChange={(event) => setModified(event.target.value as SearchQuery['modified'])}>
        {AGES.map((age) => (
          <option key={age} value={age}>
            {t(`age.${age}`)}
          </option>
        ))}
      </Select>
    </label>
  );

  return (
    <aside className={styles.pane} aria-label={t('title')}>
      <PaneHeader title={t('title')} closeLabel={t('close')} onClose={close} />
      <div className={styles.body}>
        <div className={`${styles.bubble} ${character ? styles.speaks : ''}`}>
          {isSearching && (
            <>
              <h3>{t('searching')}</h3>
              <p>{t('searchingIn', { folder: folderDisplayName(query.folder) })}</p>
              <div className={styles.buttons}>
                <Button onClick={() => setIsSearching(false)}>{t('stop')}</Button>
              </div>
            </>
          )}

          {!isSearching && step === 'menu' && (
            <>
              <h3>{t('question')}</h3>
              <ul>
                <Choice label={t('choice.media')} onClick={() => goTo('media')} />
                <Choice label={t('choice.documents')} onClick={() => goTo('documents')} />
                <Choice label={t('choice.all')} onClick={() => goTo('all')} />
                <Choice label={t('choice.computers')} disabled onClick={() => undefined} />
                <Choice label={t('choice.help')} icon={HelpIcon} onClick={() => openHelp()} />
              </ul>
              <p>{t('also')}</p>
              <ul>
                <Choice
                  label={t('choice.internet')}
                  icon={InternetSearchIcon}
                  disabled={!isInstalled('iexplore.exe')}
                  onClick={() =>
                    void useAppsStore
                      .getState()
                      .launchApp('iexplore.exe', { url: `${HOME_URL}recherche?q=` } satisfies InternetExplorerLaunchArgs)
                  }
                />
                <Choice label={t('choice.preferences')} icon={PreferencesIcon} onClick={() => goTo('preferences')} />
                <Choice
                  label={t(character ? 'choice.hideCharacter' : 'choice.showCharacter')}
                  icon={CharacterIcon}
                  onClick={() => change({ character: character ? null : 'dog' })}
                />
              </ul>
            </>
          )}

          {!isSearching && step === 'preferences' && (
            <div className={styles.preference}>
              <h3>{t('companion')}</h3>
              {CHARACTERS.map((id) => (
                <Radio
                  key={id}
                  name="character"
                  label={t(`character.${id ?? 'none'}`)}
                  checked={character === id}
                  onChange={() => {
                    change({ character: id });
                    if (id && id !== 'dog') tried('chien-de-recherche');
                  }}
                />
              ))}
              <div className={styles.buttons}>
                <Button onClick={() => goTo('menu')}>{t('back')}</Button>
              </div>
            </div>
          )}

          {!isSearching && isForm(step) && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setIsSearching(true);
              }}
            >
              <h3>{t(`form.${step}`)}</h3>
              {step === 'media' && (
                <>
                  <Checkbox label={t('pictures')} checked={media.pictures} onChange={(event) => setMedia({ ...media, pictures: event.target.checked })} />
                  <Checkbox label={t('music')} checked={media.music} onChange={(event) => setMedia({ ...media, music: event.target.checked })} />
                </>
              )}
              {step === 'documents' && modifiedField}
              {nameField}
              {step === 'all' && (
                <>
                  <label>
                    {t('text')}
                    <Input value={text} onChange={(event) => setText(event.target.value)} />
                  </label>
                  <label>
                    {t('folder')}
                    <Select value={folder} onChange={(event) => setFolder(event.target.value)}>
                      {places.map((place) => (
                        <option key={place} value={place}>
                          {folderDisplayName(place)}
                        </option>
                      ))}
                    </Select>
                  </label>
                  {modifiedField}
                </>
              )}
              <div className={styles.buttons}>
                <Button type="button" onClick={() => goTo('menu')}>
                  {t('back')}
                </Button>
                <Button type="submit">{t('submit')}</Button>
              </div>
            </form>
          )}

          {!isSearching && step === 'results' && (
            <>
              <h3>{shown ? t('found', { count: items.length }) : t('finished')}</h3>
              <p>{t(shown && items.length === 0 ? 'nothing' : 'satisfied')}</p>
              <ul>
                <Choice label={t('choice.done')} onClick={close} />
                <Choice label={t('choice.refine')} onClick={() => goTo(form)} />
                <Choice label={t('choice.restart')} onClick={() => goTo('menu')} />
              </ul>
            </>
          )}
        </div>
        {character && <SearchCharacter character={character} isSearching={isSearching} hasFound={step === 'results' && items.length > 0} />}
      </div>
    </aside>
  );
};
