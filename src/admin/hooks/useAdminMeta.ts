import { useEffect } from 'react';

/**
 * Sets page title and injects noindex/nofollow robot meta tags while an admin route is mounted.
 */
export function useAdminMeta(title: string) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;

    const createdTags: HTMLMetaElement[] = [];
    const previousContents: Array<{ el: HTMLMetaElement; content: string | null }> = [];

    for (const name of ['robots', 'googlebot']) {
      let tag = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
      if (tag) {
        previousContents.push({ el: tag, content: tag.getAttribute('content') });
      } else {
        tag = document.createElement('meta');
        tag.name = name;
        document.head.appendChild(tag);
        createdTags.push(tag);
      }
      tag.content = 'noindex, nofollow, noarchive';
    }

    return () => {
      document.title = previousTitle;
      for (const item of previousContents) {
        if (item.content === null) {
          item.el.removeAttribute('content');
        } else {
          item.el.setAttribute('content', item.content);
        }
      }
      for (const tag of createdTags) {
        tag.remove();
      }
    };
  }, [title]);
}
