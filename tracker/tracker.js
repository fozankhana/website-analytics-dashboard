(function () {
  var script = document.currentScript;
  if (!script) return;

  var siteId = script.getAttribute('data-site-id');
  var endpoint = script.getAttribute('data-endpoint') || '/api/collect';

  if (!siteId) return;

  var lastPath = null;
  var pageStartTime = null;

  function utmParam(name) {
    try {
      return new URLSearchParams(location.search).get(name) || null;
    } catch (e) {
      return null;
    }
  }

  function send(event, extra) {
    var payload = JSON.stringify(Object.assign({
      siteId: siteId,
      event: event,
      url: location.href,
      referrer: document.referrer || null,
      screenWidth: screen.width,
      utmSource: utmParam('utm_source'),
      utmMedium: utmParam('utm_medium'),
      utmCampaign: utmParam('utm_campaign'),
      utmContent: utmParam('utm_content'),
      utmTerm: utmParam('utm_term')
    }, extra || {}));

    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
      } else {
        fetch(endpoint, {
          method: 'POST',
          body: payload,
          keepalive: true,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (e) { /* swallow */ }
  }

  function trackPageview() {
    var current = location.pathname;
    if (current === lastPath) return;

    if (lastPath !== null && pageStartTime !== null) {
      send('pageleave', { duration: Math.round((Date.now() - pageStartTime) / 1000) });
    }

    lastPath = current;
    pageStartTime = Date.now();
    send('pageview');
  }

  var origPush = history.pushState;
  history.pushState = function () {
    origPush.apply(this, arguments);
    trackPageview();
  };

  var origReplace = history.replaceState;
  history.replaceState = function () {
    origReplace.apply(this, arguments);
    trackPageview();
  };

  window.addEventListener('popstate', trackPageview);

  window.addEventListener('pagehide', function () {
    if (pageStartTime !== null) {
      send('pageleave', { duration: Math.round((Date.now() - pageStartTime) / 1000) });
    }
  });

  trackPageview();
})();
