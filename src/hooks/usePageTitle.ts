import { useEffect } from 'react';

const baseTitle = 'Smart Print Studio | Your Future Photo & Document Printing Workspace';

export function usePageTitle(title: string, suffix = 'Smart Print Studio') {
  useEffect(() => {
    document.title = `${title} | ${suffix}`;
    return () => {
      document.title = baseTitle;
    };
  }, [title, suffix]);
}
