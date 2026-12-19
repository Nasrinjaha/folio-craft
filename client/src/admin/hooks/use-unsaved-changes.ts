// Warns before leaving a form with unsaved changes (docs/admin.md#post-editor): an in-app
// navigation is held by React Router's blocker; a reload or tab close gets the browser's prompt.
import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

export function useUnsavedChanges(dirty: boolean) {
  const dirtyRef = useRef(dirty);
  // Set right before a deliberate navigation, e.g. to the new post's URL after saving.
  const allowRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (allowRef.current) {
      allowRef.current = false;
      return false;
    }
    return dirtyRef.current && currentLocation.pathname !== nextLocation.pathname;
  });

  return {
    blocker,
    /** Lets the next navigation through without asking. */
    allowNextNavigation: () => {
      allowRef.current = true;
    },
  };
}
