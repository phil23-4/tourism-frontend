import { useEffect } from 'react';
import { useRouter } from 'next/router';
import * as ChannelService from '@channel.io/channel-web-sdk-loader';
import { AUTH_EVENT, getSessionUser } from '../../lib/auth';
import { captureException } from '../../lib/monitoring';

const PLUGIN_KEY = process.env.NEXT_PUBLIC_CHANNEL_PLUGIN_KEY;

function identityKey(user) {
  return user?.id ? `member:${user.id}` : 'anonymous';
}

// Boots the Channel Talk widget once and keeps its identity in sync with the
// app's session. The SDK is client-only; the effect runs after mount.
export default function ChannelTalkProvider() {
  const router = useRouter();

  useEffect(() => {
    if (!PLUGIN_KEY) return undefined;

    ChannelService.loadScript();

    let disposed = false;
    let booted = false;
    let bootedKey = null;
    let sequence = 0;

    async function syncIdentity() {
      const user = getSessionUser();
      const wantedKey = identityKey(user);
      const run = ++sequence;

      let identity = null;

      if (user?.id) {
        try {
          const response = await fetch('/api/channel/identity', {
            credentials: 'same-origin',
            headers: { Accept: 'application/json' },
          });

          if (response.ok) {
            const data = await response.json();
            if (data?.memberId && data?.memberHash) identity = data;
          }
        } catch {
          // Fall back to an anonymous boot so chat stays usable.
        }
      }

      // A newer auth change won; this result is stale.
      if (disposed || run !== sequence) return;

      // If identity lookup failed, record what we actually booted so a later
      // auth event can retry the member identity.
      const nextKey = identity ? wantedKey : 'anonymous';

      if (nextKey === bootedKey) return;

      if (booted) ChannelService.shutdown();

      ChannelService.boot(
        {
          pluginKey: PLUGIN_KEY,
          appearance: 'light',
          ...(identity
            ? {
                memberId: identity.memberId,
                memberHash: identity.memberHash,
                profile: identity.profile,
              }
            : {}),
        },
        (error) => {
          if (error) captureException(error, { source: 'channel-talk-boot' });
        }
      );

      booted = true;
      bootedKey = nextKey;
    }

    syncIdentity();
    window.addEventListener(AUTH_EVENT, syncIdentity);

    // Pages Router keeps _app mounted across route changes, so tell the SDK
    // when the page changes if workflows/marketing features are enabled.
    const onRouteChange = (url) => {
      if (booted) ChannelService.setPage(url);
    };
    router.events.on('routeChangeComplete', onRouteChange);

    return () => {
      disposed = true;
      window.removeEventListener(AUTH_EVENT, syncIdentity);
      router.events.off('routeChangeComplete', onRouteChange);
    };
  }, [router.events]);

  return null;
}
