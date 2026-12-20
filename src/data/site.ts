import { withBase } from '../lib/url';

/** Visible job title under the name in the nav, and in the home document title. */
export const siteRole = 'AI-Native Product Designer';

/** The fuller title search engines see (home <title>, description and structured data). */
export const searchRole = 'AI-Native Product Designer & Design Engineer';

/** Contact links. */
export const contact = {
  mail: 'mailto:stanleyulasika@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ifeanyiulasika',
  resume: withBase('/resume/Ifeanyi_Ulasika_Resume.pdf'),
};

/**
 * Cal.com booking ("Let’s Chat"). The button opens the Cal.com modal (src/scripts/cal.ts); without
 * JS it is a plain link to the booking page.
 */
export const cal = {
  url: 'https://cal.com/ifeanyi-ulasika-uefzik/virtual-cofee',
  link: 'ifeanyi-ulasika-uefzik/virtual-cofee',
  namespace: 'virtual-cofee',
  config: { layout: 'week_view', useSlotsViewOnSmallScreen: 'true', theme: 'auto' },
};

export type PageId = 'home' | 'work' | 'playground' | 'about';
