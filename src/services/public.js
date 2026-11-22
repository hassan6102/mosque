import { memo } from '../lib/cache';
import { getById, listPublished, findWhere } from './db';
import { todayStr } from '../lib/utils';

export const getSettings = () => memo('settings', async () => (await getById('site_settings', 'main')) || {}, 10 * 60 * 1000);
export const getContact = () => memo('contact', async () => (await getById('site_settings', 'contact')) || {}, 10 * 60 * 1000);

export const getFooterPages = () =>
  memo('footerPages', () => findWhere('pages', [['published', '==', true], ['showInMenu', '==', true]], 10), 10 * 60 * 1000);

export const getGeneralMethods = () =>
  memo('methods', async () => {
    const items = await findWhere('donation_methods', [['active', '==', true]], 20);
    return items.sort((a, b) => Number(!!b.isMain) - Number(!!a.isMain));
  });

export const getHomeData = () =>
  memo('home', async () => {
    const today = todayStr();
    const [cases, events, sheikhs, lectures, projects] = await Promise.all([
      listPublished('cases', { where: [['status', '==', 'active']], size: 6 }),
      listPublished('events', { where: [['date', '>=', today]], order: ['date', 'asc'], size: 4 }),
      listPublished('sheikhs', { order: null, size: 8 }),
      listPublished('lectures', { size: 3 }),
      listPublished('charity_projects', { size: 3 }),
    ]);
    return { cases: cases.items, events: events.items, sheikhs: sheikhs.items, lectures: lectures.items, projects: projects.items };
  });

export const getSheikhsList = () =>
  memo('sheikhsList', async () => {
    const r = await listPublished('sheikhs', { order: null, size: 100 });
    return r.items.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  });
