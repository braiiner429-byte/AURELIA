import { mountLivingPhotography } from './livingPhotography';

document.querySelectorAll<HTMLElement>('[data-living-photography]').forEach(mountLivingPhotography);
void import('./LitePage').then(({ mountLitePage }) => mountLitePage());
