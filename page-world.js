/* Runs in YouTube's MAIN world. Reads the player response (which the isolated
   content script cannot see) and posts the caption track list back. */
(function () {
  'use strict';
  if (window.__ytSubLlmPageWorld) return;
  window.__ytSubLlmPageWorld = true;
  const TAG = 'YTS_LLM_PAGE';

  function getVideoIdFromLocation() {
    try {
      const u = new URL(location.href);
      if (u.pathname === '/watch') return u.searchParams.get('v') || '';
      const m = u.pathname.match(/^\/(shorts|live|embed)\/([\w-]{6,})/);
      if (m) return m[2];
    } catch (e) { /* ignore */ }
    return '';
  }

  function readPlayerResponse() {
    let pr = null;
    try {
      if (window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.videoDetails) {
        pr = window.ytInitialPlayerResponse;
      }
    } catch (e) { /* ignore */ }
    try {
      const el = document.getElementById('movie_player');
      const fn = el && (el.getPlayerResponse || (el.wrappedJSObject && el.wrappedJSObject.getPlayerResponse));
      if (typeof fn === 'function') {
        const r = fn.call(el);
        if (r && r.videoDetails) pr = r;
      }
    } catch (e) { /* ignore */ }
    return pr;
  }

  function buildPayload() {
    const pr = readPlayerResponse();
    const videoId = (pr && pr.videoDetails && pr.videoDetails.videoId) || getVideoIdFromLocation();
    const r = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer;
    const rawTracks = (r && r.captionTracks) || [];
    const tracks = [];
    for (const t of rawTracks) {
      if (!t || !t.baseUrl) continue;
      let name = t.languageCode || '';
      try {
        if (t.name) {
          if (t.name.simpleText) name = t.name.simpleText;
          else if (t.name.runs && t.name.runs[0]) name = t.name.runs[0].text || name;
        }
      } catch (e) { /* ignore */ }
      tracks.push({
        baseUrl: t.baseUrl,
        name,
        languageCode: t.languageCode || '',
        kind: t.kind || '',
        vssId: t.vssId || ''
      });
    }
    // InnerTube context for /youtubei/v1/get_panel (transcript). The content
    // script overrides context.client.hl to pick the caption language.
    let innertubeContext = null;
    try {
      const ctx = window.ytcfg && typeof window.ytcfg.get === 'function'
        ? window.ytcfg.get('INNERTUBE_CONTEXT')
        : null;
      if (ctx) innertubeContext = JSON.parse(JSON.stringify(ctx));
    } catch (e) { /* ignore */ }
    return {
      videoId,
      title: (pr && pr.videoDetails && pr.videoDetails.title) || document.title,
      defaultAudioLanguage:
        (pr && pr.videoDetails && pr.videoDetails.defaultAudioLanguage) || '',
      innertubeContext,
      tracks
    };
  }

  window.addEventListener('message', function (ev) {
    if (ev.source !== window) return;
    const d = ev.data;
    if (!d || d.tag !== TAG || d.type !== 'GET_PLAYER_RESPONSE') return;
    let payload = { videoId: getVideoIdFromLocation(), title: document.title, defaultAudioLanguage: '', innertubeContext: null, tracks: [] };
    try {
      payload = buildPayload();
    } catch (e) { /* reply with empty tracks */ }
    window.postMessage({ tag: TAG, type: 'PLAYER_RESPONSE', reqId: d.reqId, payload }, '*');
  });
})();
