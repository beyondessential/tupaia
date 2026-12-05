import React, { useEffect, useState } from 'react';
import { Link } from '@mui/material';
import styled from 'styled-components';

import { BannerNotification } from '../views/BannerNotification';
import { ConfirmationModal } from './ConfirmationModal';

const StyledLink = styled(Link)`
  &.MuiLink-root {
    color: inherit;
    cursor: pointer;
    text-decoration-color: currentColor;
  }
`;

let pendingRegistration: ServiceWorkerRegistration | null = null;
let notifyComponent: (() => void) | null = null;
/** Guards against reloading twice, as both activation signals can fire */
let reloadScheduled = false;

export function setUpdateReady(registration: ServiceWorkerRegistration) {
  pendingRegistration = registration;
  notifyComponent?.();
}

export const UpdateNotification = () => {
  const [updateAvailable, setUpdateAvailable] = useState(!!pendingRegistration);
  const [showOfflineModal, setShowOfflineModal] = useState(false);

  useEffect(() => {
    notifyComponent = () => setUpdateAvailable(true);
    if (pendingRegistration) {
      setUpdateAvailable(true);
    }

    // Keep pendingRegistration: the waiting worker outlives this component, and clearing it on
    // unmount hid the banner after a remount until the next periodic update check.
    return () => {
      notifyComponent = null;
    };
  }, []);

  if (!updateAvailable) return null;

  const handleClick = () => {
    if (!window.navigator.onLine) {
      setShowOfflineModal(true);
      return;
    }
    setShowOfflineModal(false);

    const waiting = pendingRegistration?.waiting;
    if (!waiting) {
      // The waiting worker already activated (e.g. all tabs were briefly closed).
      // A plain reload will pick up the new assets from the now-active SW.
      window.location.reload();
      return;
    }

    // Reload only once the new worker is in control. `controllerchange` is the usual signal, but
    // it's unreliable in iOS standalone PWAs, so also watch the waiting worker reach 'activated'.
    // There is deliberately no timed fallback: reloading before activation is served by the OLD
    // worker, which re-serves the old cached bundle, so the app silently stays out of date.
    // Listeners go on before messaging the worker so neither signal can be missed.
    const reloadOnce = () => {
      if (reloadScheduled) return;
      reloadScheduled = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);
    waiting.addEventListener('statechange', () => {
      if (waiting.state === 'activated') reloadOnce();
    });

    waiting.postMessage({ type: 'SKIP_WAITING' });
  };

  return (
    <>
      <BannerNotification style={{ backgroundColor: '#002d47' }}>
        A new version of DataTrak is now available,{' '}
        <StyledLink onClick={handleClick}>click here</StyledLink> to get the latest version.
      </BannerNotification>
      <ConfirmationModal
        isOpen={showOfflineModal}
        onClose={() => setShowOfflineModal(false)}
        onConfirm={() => setShowOfflineModal(false)}
        heading="No internet connection"
        description="Updating requires an active internet connection. Please connect to the internet and try again."
        confirmLabel="OK"
        cancelLabel="Dismiss"
      />
    </>
  );
};
