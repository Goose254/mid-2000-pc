/** Ce que la page « Les licences » d'Essayez-Moi montre et enregistre. */
import i18n from 'i18next';

import { formatNumber, linkAfter } from '@/apps/HomePage/engine/numbers';
import { SHAREWARE, sharewareName } from './catalog';
import { iconUrl } from './icons';
import { hasLicence, unlockAll, useLicencesStore } from './licences';

const text = (key: string, values: Record<string, string> = {}): string => i18n.t(`InternetExplorer:licences.${key}`, values);

const table = (): string =>
  `<table class="list"><tr><th></th><th>${text('program')}</th><th>${text('price')}</th><th>${text('state')}</th></tr>${SHAREWARE.map(({ id, price }) => {
    const number = formatNumber(price, i18n.language);
    const state = hasLicence(id) ? `<span class="yes">${text('owned')}</span>` : text('trial');
    return `<tr><td><img src="${iconUrl(id)}" alt=""></td><td><a href="http://www.essayez-moi.pc/${id}">${sharewareName(id)}</a></td><td>${text('points', { price: number + linkAfter(number, i18n.language) })}</td><td>${state}</td></tr>`;
  }).join('')}</table>`;

/** Valeurs de la page ; le formulaire « Tout débloquer » arrive dans l'adresse. */
export const licenceValues = (parameters: URLSearchParams): Record<string, string> => {
  if (parameters.has('ok')) unlockAll(parameters.get('tout') === '1');
  return { licences: table(), unlocksAll: useLicencesStore.getState().settings.unlocksAll ? ' checked' : '' };
};
