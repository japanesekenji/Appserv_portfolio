/**
 * Everything about AppServ that is a fact and not design: contact details and links.
 */
export const site = {
  name: 'AppServ',
  /** The address the demo form and the footer use. */
  email: 'hello.appserv@appserv.tech',
  /** Where the site lives, for the canonical link and the share image. No slash at the end. */
  url: 'https://appserv.tech',
  /**
   * Where the demo form posts JSON. Set VITE_CONTACT_ENDPOINT in `.env` to a form service or your own API. While it
   * is empty, the form opens the visitor's own email app with the message filled in.
   */
  contactEndpoint: (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined) ?? '',
};
