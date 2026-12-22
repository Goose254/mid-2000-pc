import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSystemSettingsStore } from '@/common/stores/systemSettingsStore';
import { useCurrentUser } from '@/common/stores/usersStore';
import { Button } from '@/components/atoms/Button/Button';
import { Input } from '@/components/atoms/Input/Input';
import { At, PageGroup } from '@/components/organisms/DialogPage/DialogPage';
import { DetailsList } from '@/components/organisms/DialogPage/lists';
import { PageDialog } from '@/components/organisms/DialogPage/PageDialog';

type Scope = 'userVariables' | 'systemVariables';
type Variables = Record<string, string>;

/** Hauts du cadre, de la liste et des boutons de chaque groupe. */
const PLACES: Record<Scope, [group: number, list: number, buttons: number]> = {
  userVariables: [20, 41, 146],
  systemVariables: [188, 210, 315],
};

/** Remplace `oldName`, s'il existe, par la nouvelle variable. */
const withVariable = (variables: Variables, oldName: string | null, name: string, value: string): Variables => {
  const others = Object.entries(variables).filter(([other]) => other !== oldName && other.toLowerCase() !== name.toLowerCase());
  return Object.fromEntries([...others, [name, value]].sort(([a], [b]) => a.localeCompare(b)));
};

/** « Variables d'environnement ». */
export const VariablesDialog: React.FC<{ windowId: string; onClose: () => void }> = ({ windowId, onClose }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'variables' });
  const user = useCurrentUser();
  const { settings, change } = useSystemSettingsStore();
  const [draft, setDraft] = useState<Record<Scope, Variables>>({ userVariables: settings.userVariables, systemVariables: settings.systemVariables });
  const [selected, setSelected] = useState<Record<Scope, string | null>>({
    userVariables: Object.keys(settings.userVariables)[0] ?? null,
    systemVariables: Object.keys(settings.systemVariables)[0] ?? null,
  });
  const [editing, setEditing] = useState<{ scope: Scope; name: string | null } | null>(null);

  return (
    <PageDialog windowId={windowId} title={t('title')} size={[378, 398]} ok={[212, 364]} cancel={[292, 364]} onSubmit={() => change(draft)} onClose={onClose}>
      {(Object.keys(PLACES) as Scope[]).map((scope) => {
        const [group, list, buttons] = PLACES[scope];
        const name = selected[scope];
        const label = scope === 'userVariables' ? t('user', { name: user?.name }) : t('system');
        return (
          <PageGroup key={scope} box={[10, group, 357, 162]} label={label}>
            <At box={[21, list, 336, 94]}>
              <DetailsList
                label={label}
                columns={[{ label: t('variable'), width: 120 }, { label: t('value') }]}
                rows={Object.entries(draft[scope]).map(([id, value]) => ({ id, cells: [id, value] }))}
                selected={name}
                onSelect={(id) => setSelected({ ...selected, [scope]: id })}
                onOpen={(id) => setEditing({ scope, name: id })}
              />
            </At>
            <At box={[120, buttons, 75, 23]}><Button onClick={() => setEditing({ scope, name: null })}>{t('new')}</Button></At>
            <At box={[201, buttons, 75, 23]}><Button disabled={name === null} onClick={() => setEditing({ scope, name })}>{t('edit')}</Button></At>
            <At box={[282, buttons, 75, 23]}>
              <Button
                disabled={name === null}
                onClick={() => {
                  const rest = Object.fromEntries(Object.entries(draft[scope]).filter(([other]) => other !== name));
                  setDraft({ ...draft, [scope]: rest });
                  setSelected({ ...selected, [scope]: Object.keys(rest)[0] ?? null });
                }}
              >
                {t('delete')}
              </Button>
            </At>
          </PageGroup>
        );
      })}
      {editing && (
        <VariableDialog
          windowId={windowId}
          title={t(`${editing.name === null ? 'new' : 'edit'}${editing.scope === 'userVariables' ? 'User' : 'System'}`)}
          name={editing.name ?? ''}
          value={editing.name === null ? '' : draft[editing.scope][editing.name]}
          onSubmit={(name, value) => {
            setDraft({ ...draft, [editing.scope]: withVariable(draft[editing.scope], editing.name, name, value) });
            setSelected({ ...selected, [editing.scope]: name });
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </PageDialog>
  );
};

interface VariableDialogProps {
  windowId: string;
  title: string;
  name: string;
  value: string;
  onSubmit: (name: string, value: string) => void;
  onClose: () => void;
}

const VariableDialog: React.FC<VariableDialogProps> = ({ windowId, title, onSubmit, onClose, ...initial }) => {
  const { t } = useTranslation('SystemProperties', { keyPrefix: 'variables' });
  const [name, setName] = useState(initial.name);
  const [value, setValue] = useState(initial.value);
  return (
    <PageDialog
      windowId={windowId}
      title={title}
      size={[352, 114]}
      ok={[184, 81]}
      cancel={[266, 81]}
      isValid={/^[^=\s][^=]*$/.test(name.trim()) && value !== ''}
      onSubmit={() => onSubmit(name.trim(), value)}
      onClose={onClose}
    >
      <At box={[10, 23, 110]}>{t('name')}</At>
      <At box={[123, 20, 218, 20]}><Input aria-label={t('name')} value={name} onChange={({ target }) => setName(target.value)} /></At>
      <At box={[10, 52, 110]}>{t('content')}</At>
      <At box={[123, 49, 218, 20]}><Input aria-label={t('content')} value={value} onChange={({ target }) => setValue(target.value)} /></At>
    </PageDialog>
  );
};
