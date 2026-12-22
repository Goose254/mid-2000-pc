/** Parties variables du site Windows Update : analyse, choix, installation, historique. */
import i18n from 'i18next';
import { InstalledUpdate, installUpdates, pendingUpdates, UpdateId, UPDATES, updateSize, useUpdatesStore } from '@/common/stores/updatesStore';

const SITE = 'http://www.windowsupdate.pc/';
const text = (key: string, values: Record<string, string | number> = {}): string => i18n.t(`InternetExplorer:update.${key}`, values);

const sizeText = (size: number): string =>
  size < 1024
    ? `${size} ${text('kb')}`
    : `${(size / 1024).toLocaleString(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${text('mb')}`;

const nameOf = (id: UpdateId): string => text(`name.${id}`);

const listOf = (ids: UpdateId[], isChosen: boolean): string =>
  ids
    .map(
      (id) => `<div class="update"><label><input type="checkbox" name="${id}" value="1"${isChosen || UPDATES[id].kind === 'critical' ? ' checked' : ''}> <b>${nameOf(id)}</b></label>
<p>${text('sizeLine', { size: sizeText(UPDATES[id].size) })}</p><p>${text(`about.${id}`)}</p></div>`
    )
    .join('');

/** Ce qui apparaît une fois l'analyse finie ; en rapide, seulement le prioritaire. */
const scanResults = (isExpress: boolean): string => {
  const pending = pendingUpdates().filter((id) => !isExpress || UPDATES[id].kind === 'critical');
  if (pending.length === 0) return `<h2>${text('none')}</h2><p>${text(isExpress ? 'noneExpress' : 'noneCustom')}</p><p><a href="${SITE}">${text('home')}</a></p>`;
  const groups = isExpress ? [pending] : (['critical', 'optional', 'hardware'] as const).map((kind) => pending.filter((id) => UPDATES[id].kind === kind));
  const size = updateSize(pending.filter((id) => UPDATES[id].kind === 'critical'));
  return `<form action="${SITE}installer">
<div class="total"><span>${text('total', { count: pending.length, size: sizeText(size) })}</span> <input type="submit" value="${text('install')}"></div>
${groups
  .filter((group) => group.length > 0)
  .map((group) => `<h3>${text(`kind.${UPDATES[group[0]].kind}`)} (${group.length})</h3>${listOf(group, isExpress)}`)
  .join('')}</form>`;
};

const installation = (parameters: URLSearchParams): string => {
  const added = installUpdates([...parameters.keys()]);
  if (added.length === 0) return `<h2>${text('nothing')}</h2><p><a href="${SITE}">${text('home')}</a></p>`;
  const seconds = added.length * 1.2;
  const steps = added.map((id, index) => `<li style="animation-delay:${((index + 1) * 1.2).toFixed(1)}s">${nameOf(id)}</li>`).join('');
  return `<h2>${text('installing')}</h2><div class="bar"><i style="animation-duration:${seconds.toFixed(1)}s"></i></div>
<ul class="steps">${steps}</ul>
<div class="then" style="animation-delay:${seconds.toFixed(1)}s"><h2>${text('done')}</h2><p>${text('doneText', { count: added.length })}</p><p><a href="${SITE}historique">${text('seeHistory')}</a></p></div>`;
};

export const updateRow = ({ id, time }: InstalledUpdate): { name: string; date: string } => ({
  name: nameOf(id),
  date: new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(time),
});

const historyRows = (): string => {
  const { installed } = useUpdatesStore.getState().settings;
  if (installed.length === 0) return `<tr><td colspan="3">${text('noHistory')}</td></tr>`;
  return installed
    .map(updateRow)
    .map(({ name, date }) => `<tr><td class="ok">${text('success')}</td><td>${name}</td><td>${date}</td></tr>`)
    .join('');
};

/** Contenu de `{{update}}` pour chaque page du site. */
export const updateHtml = (page: string, parameters: URLSearchParams): string => {
  switch (page) {
    case 'update-scan':
      return scanResults(parameters.get('mode') !== 'complet');
    case 'update-install':
      return installation(parameters);
    case 'update-history':
      return historyRows();
    default:
      return '';
  }
};
