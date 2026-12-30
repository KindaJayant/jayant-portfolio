// Only production page views. Do not report study inputs, fragments or email clicks.
if (location.hostname === 'jayantsinghbisht.vercel.app' && !navigator.webdriver &&
    !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
  const {inject} = await import('./vendor/vercel-analytics-2.0.1.mjs');
  inject({mode:'production', debug:false, beforeSend(event) {
    if(event.type !== 'pageview') return null;
    const url = new URL(event.url, location.origin);
    return {...event, url:url.origin + url.pathname};
  }});
}
