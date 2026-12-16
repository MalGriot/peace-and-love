// Shared chrome: injects nav + footer + chat widget markup so satellite pages
// stay in sync without a server-side include. Call renderChrome('music'|'wellness'|'contact').
// `base` is a relative path prefix (e.g. '../../') for pages nested away from
// the site root, such as journal/<slug>/index.html — every root-relative
// asset/page link below is prefixed with it so nested pages still resolve.
function renderChrome(active, base) {
  base = base || '';
  const links = [];
  const linkHtml = links
    .map(([href, label, key]) => `<a href="${base}${href}"${key === active ? ' class="is-active"' : ''}>${label}</a>`)
    .join('');

  // Full site map for the staggered-menu nav panel, every page, in accordion order.
  const menuItems = [
    ['index.html', 'Home', 'home'],
    ['releases.html', 'Releases', 'discography'],
    ['live-sets.html', 'Live Sets', 'performance'],
    ['hosting.html', 'Hosting', 'hosting'],
    ['poetry.html', 'Poetry', 'poetry'],
    ['acting.html', 'Acting', 'acting'],
    ['voiceover.html', 'Voice Over', 'voiceover'],
    ['wellness.html', 'Wellness', 'wellness'],
    ['about.html', 'About', 'about'],
    ['press.html', 'Press', 'press'],
    ['contact.html', 'Contact', 'contact'],
    ['journal/self/index.html', 'Self', 'self'],
  ];
  const menuItemHtml = menuItems
    .map(([href, label, key], i) => `
      <li class="sm-panel-itemWrap">
        <a class="sm-panel-item${key === active ? ' is-active' : ''}${key === 'self' ? ' sm-panel-item--self' : ''}" href="${base}${href}" style="--sm-delay:${(i * 0.045).toFixed(3)}s">
          <span class="sm-panel-itemLabel">${label}</span>
        </a>
      </li>`)
    .join('');

  // Acting page offers headshot + CV downloads instead of the EPK.
  const dlIcon = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 21h16"/></svg>';
  const dlHeader = active === 'acting'
    ? `<span class="sm-dl-group"><a href="${base}img/1722241513433.jpg" class="sm-epk" download aria-label="Download headshot">Headshot${dlIcon}</a><a href="${base}cv/Mal-Griot-CV.pdf" class="sm-epk" download aria-label="Download CV (PDF)">CV${dlIcon}</a></span>`
    : `<a href="${base}epk/Mal-Griot-EPK.pdf" class="sm-epk" download aria-label="Download the EPK (PDF)">EPK${dlIcon}</a>`;
  const dlPanel = active === 'acting'
    ? `<a href="${base}img/1722241513433.jpg" class="sm-panel-epk" download>Download headshot</a><a href="${base}cv/Mal-Griot-CV.pdf" class="sm-panel-epk" download>Download CV (PDF)</a>`
    : `<a href="${base}epk/Mal-Griot-EPK.pdf" class="sm-panel-epk" download>Download the EPK (PDF)</a>`;

  const navHtml = `
    <div class="staggered-menu-wrapper">
      <header class="staggered-menu-header">
        <a href="${base}index.html" class="sm-logo"><img src="${base}img/brand/nav-mark-gold.png" alt="" class="sm-logo-img" width="22" height="22">Mal Griot</a>
        ${dlHeader}
        <button type="button" class="sm-toggle" aria-label="Open menu" aria-expanded="false">
          <span class="sm-toggle-text">Menu</span>
          <span class="sm-icon" aria-hidden="true">
            <span class="sm-icon-line"></span>
            <span class="sm-icon-line sm-icon-line-v"></span>
          </span>
        </button>
        <div class="tour-card nav-menu__tour" id="navTour">
          <button type="button" class="tour-card-close" id="navTourClose" aria-label="Close">&times;</button>
          <p class="tour-card-title">Site menu</p>
          <ul class="tour-card-list">
            <li><span class="tour-card-icon">☰</span>Every page, one tap away</li>
            <li><span class="tour-card-icon">◐</span>Switch light / dark mode inside, or just press "L"</li>
          </ul>
        </div>
      </header>
      <aside class="staggered-menu-panel" aria-hidden="true">
        <button type="button" class="sm-panel-close" aria-label="Close menu">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/></svg>
        </button>
        <button type="button" class="theme-toggle" aria-pressed="false" aria-label="Switch to light mode">
          <span class="theme-toggle__icon theme-toggle__icon--moon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M20.2 14.6A8.6 8.6 0 019.4 3.8a8.8 8.8 0 102.9 17.1 8.6 8.6 0 017.9-6.3z"/></svg>
          </span>
          <span class="theme-toggle__track"><span class="theme-toggle__thumb"></span></span>
          <span class="theme-toggle__icon theme-toggle__icon--sun" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.4 4.4l1.7 1.7M17.9 17.9l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.4 19.6l1.7-1.7M17.9 6.1l1.7-1.7"/></svg>
          </span>
        </button>
        ${dlPanel}
        <ul class="sm-panel-list">${menuItemHtml}</ul>
      </aside>
      <div class="sm-backdrop"></div>
    </div>`;

  const footerHtml = `
    <footer class="site-footer">
      <div class="site-footer__top">
        <div>
          <div class="site-footer__mark">Mal Griot</div>
          <p class="site-footer__tagline">Music, performance and voice work | Queens, NYC-rooted; India-based.</p>
        </div>
        <ul class="site-footer__links">${linkHtml}</ul>
        <div class="site-footer__social">
          <a href="https://instagram.com/yep.that.malcolm" target="_blank" rel="noopener" aria-label="Instagram"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg></a>
          <a href="https://open.spotify.com/artist/61bgVlMQw2S0t6d8mVPVIS" target="_blank" rel="noopener" aria-label="Spotify"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.72-.18-.6.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg></a>
          <a href="https://soundcloud.com/mal-griot" target="_blank" rel="noopener" aria-label="SoundCloud"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z"/></svg></a>
          <a href="https://www.linkedin.com/in/malgriot/" target="_blank" rel="noopener" aria-label="LinkedIn"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 110-4.128 2.064 2.064 0 010 4.128zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z"/></svg></a>
          <a href="https://wa.me/917718816239" target="_blank" rel="noopener" aria-label="WhatsApp"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zm-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884zm8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg></a>
          <a href="mailto:yep.that.malcolm@gmail.com" aria-label="Email"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M2 5.5A2.5 2.5 0 014.5 3h15A2.5 2.5 0 0122 5.5v13a2.5 2.5 0 01-2.5 2.5h-15A2.5 2.5 0 012 18.5v-13zm2.2.3l7.8 6.3 7.8-6.3H4.2zM20 7.6l-7.5 6a1 1 0 01-1 0L4 7.6V18.5c0 .28.22.5.5.5h15a.5.5 0 00.5-.5V7.6z"/></svg></a>
        </div>
      </div>
      <div class="site-footer__bottom">
        <span>&copy; 2026 Mal Griot. All rights reserved.</span>
      </div>
    </footer>`;

  const navSlot = document.getElementById('chrome-nav');
  const footerSlot = document.getElementById('chrome-footer');
  const chatSlot = document.getElementById('chrome-chat');
  const playerSlot = document.getElementById('chrome-player');
  if (navSlot) navSlot.outerHTML = navHtml;
  if (footerSlot) footerSlot.outerHTML = footerHtml;
  if (chatSlot) chatSlot.outerHTML = chatWidgetHtml(base);

  // The mini-player only shows by default on pages with their own New Album
  // listening stage (Voice, the Music/discography page), and on Poetry and
  // About (whose playlists play through this same shared mini-player instead
  // of a bar of their own, so it needs to exist from page load). On the other
  // satellite pages it stays out of the DOM entirely until the visitor has
  // pressed play at least once (tracked in localStorage).
  // Home (index.html) never gets it, since it doesn't call renderChrome at all.
  if (playerSlot) {
    let activated = false;
    try { activated = localStorage.getItem('griotPlayerActivated') === '1'; } catch (e) {}
    if (active === 'music' || active === 'discography' || active === 'poetry' || active === 'about' || activated) {
      playerSlot.outerHTML = playerHtml;
    } else {
      playerSlot.remove();
    }
  }
}

// The "Mal" chat widget markup, used by renderChrome() on every satellite
// page and directly by index.html (which has no nav/footer, so it doesn't
// call renderChrome() at all). All interactive behavior lives in chat.js's
// initChat(), wired up from this file's DOMContentLoaded listener below.
function chatWidgetHtml(base) {
  base = base || '';
  return `
    <div class="chat-widget" id="chat">
      <div class="tour-card chat-widget__tour" id="chatTour">
        <button type="button" class="tour-card-close" id="chatTourClose" aria-label="Close">&times;</button>
        <p class="tour-card-title">Chat with Mal</p>
        <ul class="tour-card-list">
          <li><span class="tour-card-icon">💬</span>Ask about music, gigs, or booking</li>
          <li><span class="tour-card-icon">⚡</span>Get quick answers, any time</li>
        </ul>
      </div>
      <button type="button" class="chat-widget__btn" id="chatBtn" aria-label="Open chat">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
      </button>
      <div class="chat-widget__panel">
        <div class="chat-widget__header">
          <img class="chat-widget__avatar" src="${base}img/about.jpg" alt="Mal Griot">
          <div>
            <p class="chat-widget__title">Mal</p>
            <p class="chat-widget__status" id="chatStatus">
              <span class="status-dot" id="chatStatusDot"></span>
              <span id="chatStatusText">Online</span>
            </p>
          </div>
        </div>
        <div class="chat-widget__messages" id="chatMessages"></div>
        <div class="chat-widget__reply-preview" id="chatReplyPreview" hidden>
          <span id="chatReplyPreviewText"></span>
          <button type="button" class="chat-widget__reply-cancel" id="chatReplyCancel" aria-label="Cancel reply">&times;</button>
        </div>
        <form class="chat-widget__form" id="chatForm">
          <input class="chat-widget__input" id="chatInput" type="text" maxlength="500" placeholder="Say something..." autocomplete="off">
          <button type="submit" class="chat-widget__send" aria-label="Send">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </div>
    </div>`;
}

// Persistent mini-player markup, injected into the #chrome-player slot on
// the music page always, and on the other satellite pages only once the
// visitor has activated it (see renderChrome above). Never appears on
// index.html, which has no slot and never calls renderChrome.
const playerHtml = `
  <div class="mini-player" id="miniPlayer">
    <div class="tour-card mini-player__tour" id="miniTour">
      <button type="button" class="tour-card-close" id="miniTourClose" aria-label="Close">&times;</button>
      <p class="tour-card-title">Mal's mini player</p>
      <ul class="tour-card-list">
        <li><span class="tour-card-icon">⏮ ⏭</span>Skip between tracks</li>
        <li><span class="tour-card-icon">⏯</span>Play / pause</li>
        <li><span class="tour-card-icon">✥</span>Drag it anywhere on screen</li>
      </ul>
    </div>
    <button type="button" class="mini-player__skip" id="miniPrev" aria-label="Previous track">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zM20 6L10 12l10 6z"/></svg>
    </button>
    <button type="button" class="mini-player__toggle" id="miniToggle" aria-label="Play or pause">
      <svg id="miniIconPlay" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
      <svg id="miniIconPause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="display:none"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
    </button>
    <img class="mini-player__art" id="miniArt" alt="" draggable="false">
    <div class="mini-player__info">
      <div class="mini-player__title-stack">
        <div class="mini-player__title-plain" id="miniTitlePlain">breathe love d e e p</div>
        <div class="mini-player__title-mask">
          <div class="mini-player__title-track" id="miniTitleTrack">
            <span id="miniTitle">breathe love d e e p</span>
            <span aria-hidden="true" id="miniTitleDup">breathe love d e e p</span>
          </div>
        </div>
      </div>
      <div class="mini-player__artist-stack">
        <div class="mini-player__artist-plain" id="miniArtistPlain">Mal Griot</div>
        <div class="mini-player__artist-mask">
          <div class="mini-player__artist-track" id="miniArtistTrack">
            <span id="miniArtist">Mal Griot</span>
            <span aria-hidden="true" id="miniArtistDup">Mal Griot</span>
          </div>
        </div>
      </div>
    </div>
    <button type="button" class="mini-player__skip" id="miniNext" aria-label="Next track">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM4 6l10 6-10 6z"/></svg>
    </button>
  </div>
  <iframe id="scFrame" class="sc-widget" scrolling="no" frameborder="no" allow="autoplay"
    src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fmal-griot%2Fsets%2Fbreathelovedeep&auto_play=false&show_artwork=true">
  </iframe>
  <div id="spotifyPersist" class="sc-widget"></div>`;

// Loads Spotify's iFrame Controller API once (lazily, on first need) and hands
// it to every caller: both this file's own cross-page resume controller and
// releases.html's inline release-panel players share this single loader so
// they don't race to set window.onSpotifyIframeApiReady out from under each
// other.
function loadSpotifyIframeApi(cb) {
  if (window.__spotifyIframeApi) { cb(window.__spotifyIframeApi); return; }
  if (window.__spotifyIframeApiQueue) { window.__spotifyIframeApiQueue.push(cb); return; }
  window.__spotifyIframeApiQueue = [cb];
  window.onSpotifyIframeApiReady = (IFrameAPI) => {
    window.__spotifyIframeApi = IFrameAPI;
    const queue = window.__spotifyIframeApiQueue;
    window.__spotifyIframeApiQueue = null;
    queue.forEach((fn) => fn(IFrameAPI));
  };
  const script = document.createElement('script');
  script.src = 'https://open.spotify.com/embed/iframe-api/v1';
  script.async = true;
  document.head.appendChild(script);
}
window.griotLoadSpotifyIframeApi = loadSpotifyIframeApi;

// Wires the mini-player up once its markup exists in the DOM (on every page).
// Guards every element that's specific to the voice.html listening stage
// (#listenVinyl, #sleeveArt, #listenTracks, #listenStage) since they don't
// exist on the other pages, and the player still works there, just without
// those extra visuals.
// Lets the big hero vinyl (#listenVinyl, only interactive while
// .listen__stage carries .is-playing - see shared.css) be grabbed and
// spun like a real record to scrub playback back or forth, with a vinyl
// scratch SFX that tracks how fast it's being spun. `onScrubbed` is called
// once per drag that actually moved the disc, so the caller can swallow
// the click its pointerup would otherwise also fire on the stage.
function initVinylScrub(vinyl, stage, widget, onScrubbed) {
  if (!vinyl) return;
  const spin = vinyl.querySelector('.listen__vinyl-spin');
  const MS_PER_ROTATION = 9000; // one full turn of the disc scrubs ~9s of audio
  const sfx = createVinylScrubSfx();

  let dragging = false;
  let lastAngle = 0;
  let totalDeg = 0;
  let startPositionMs = 0;

  function angleFromEvent(e) {
    const rect = vinyl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
  }

  function onPointerDown(e) {
    if (!stage.classList.contains('is-playing')) return;
    dragging = true;
    totalDeg = 0;
    lastAngle = angleFromEvent(e);
    vinyl.classList.add('is-scrubbing');
    if (spin) spin.style.animationPlayState = 'paused';
    widget.getPosition((ms) => { startPositionMs = ms || 0; });
    sfx.start();
    try { vinyl.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const angle = angleFromEvent(e);
    let diff = angle - lastAngle;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    totalDeg += diff;
    lastAngle = angle;
    if (spin) spin.style.transform = `rotate(${totalDeg}deg)`;
    const targetMs = Math.max(0, startPositionMs + (totalDeg / 360) * MS_PER_ROTATION);
    widget.seekTo(targetMs);
    sfx.update(diff);
  }

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    vinyl.classList.remove('is-scrubbing');
    if (spin) { spin.style.animationPlayState = ''; spin.style.transform = ''; }
    sfx.stop();
    try { vinyl.releasePointerCapture(e.pointerId); } catch (err) {}
    if (Math.abs(totalDeg) > 2) onScrubbed();
  }

  vinyl.addEventListener('pointerdown', onPointerDown);
  vinyl.addEventListener('pointermove', onPointerMove);
  vinyl.addEventListener('pointerup', endDrag);
  vinyl.addEventListener('pointercancel', endDrag);
}

// A soft, filtered-noise "needle drag" sound for the vinyl scrub above,
// synthesized with Web Audio (no audio file to ship/load). Loudness and
// tone both track how fast the disc is being spun, so a slow nudge reads
// as a light touch and a fast spin reads as a proper scratch.
function createVinylScrubSfx() {
  let ctx = null;
  let source = null;
  let filter = null;
  let gain = null;

  function ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  return {
    start() {
      const c = ensureCtx();
      if (!c) return;
      const buffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      source = c.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 500;
      filter.Q.value = 0.9;
      gain = c.createGain();
      gain.gain.value = 0.0001;
      source.connect(filter).connect(gain).connect(c.destination);
      source.start();
    },
    update(degPerMove) {
      if (!gain || !filter || !ctx) return;
      const speed = Math.min(60, Math.abs(degPerMove));
      const level = Math.min(0.22, 0.03 + speed * 0.006);
      const freq = 350 + speed * 22;
      gain.gain.setTargetAtTime(level, ctx.currentTime, 0.03);
      filter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.04);
    },
    stop() {
      if (!gain || !ctx) return;
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      const dyingSource = source;
      setTimeout(() => { try { dyingSource.stop(); } catch (err) {} }, 220);
      source = null; filter = null; gain = null;
    },
  };
}

function initMiniPlayer() {
  const miniPlayer = document.getElementById('miniPlayer');
  if (!miniPlayer) return;

  const miniToggle = document.getElementById('miniToggle');
  const miniTitle = document.getElementById('miniTitle');
  const miniTitleDup = document.getElementById('miniTitleDup');
  const miniTitleTrack = document.getElementById('miniTitleTrack');
  const miniTitlePlain = document.getElementById('miniTitlePlain');
  const miniArt = document.getElementById('miniArt');
  const miniIconPlay = document.getElementById('miniIconPlay');
  const miniIconPause = document.getElementById('miniIconPause');
  const miniTour = document.getElementById('miniTour');
  const miniTourClose = document.getElementById('miniTourClose');
  const miniArtist = document.getElementById('miniArtist');
  const miniArtistDup = document.getElementById('miniArtistDup');
  const miniArtistTrack = document.getElementById('miniArtistTrack');
  const miniArtistPlain = document.getElementById('miniArtistPlain');
  const defaultArtist = miniArtist ? miniArtist.textContent : 'Mal Griot';
  const vinyl = document.getElementById('listenVinyl');
  const vinylLabel = document.getElementById('listenVinylLabel');
  const sleeveArt = document.getElementById('sleeveArt');
  if (sleeveArt) sleeveArt.crossOrigin = 'anonymous';
  const tracksWrap = document.getElementById('listenTracks');
  const stage = document.getElementById('listenStage');
  const iframe = document.getElementById('scFrame');
  let sounds = [];
  let currentIndex = 0;
  let currentlyPlaying = false;
  let albumArtFallback = null;
  // Set whenever a non-SoundCloud source (currently: a Spotify release panel)
  // takes over the mini-player, see window.griotMiniPlayer below. While set,
  // the transport buttons drive that source instead of the SC widget.
  let externalSource = null;
  const miniNextBtn = document.getElementById('miniNext');
  const miniPrevBtn = document.getElementById('miniPrev');

  let currentReleaseName = 'breathe love d e e p';
  // The "New Album" hero stage (sleeve art, vinyl, its own tile row) always
  // stays pinned to breathe love d e e p, even while a different release is
  // loaded into this same shared widget from a Discography panel. Only the
  // mini-player (title/art/transport) follows whatever's actually playing.
  const BLD_URL = 'https://soundcloud.com/mal-griot/sets/breathelovedeep';
  let isBLDActive = true;
  let currentReleaseUrl = BLD_URL;

  // Fixed ambient wash (see .bld-glow in shared.css) that fades in and
  // breathes only while breathe love d e e p is actually playing, on
  // whatever page it's playing from. Shared across every renderChrome()
  // page, same as the mini-player itself, so create it once here rather
  // than only on the album page.
  let bldGlowEl = document.querySelector('.bld-glow');
  if (!bldGlowEl) {
    bldGlowEl = document.createElement('div');
    bldGlowEl.className = 'bld-glow';
    bldGlowEl.setAttribute('aria-hidden', 'true');
    document.body.prepend(bldGlowEl);
  }

  // --- Cross-page playback resume -----------------------------------------
  // Full page navigations on this static site tear down the audio/iframes
  // entirely, and there's no way to keep sound playing gaplessly through a real
  // reload short of an SPA-style page-swap. What we *can* do is snapshot
  // source/track/position/playing-state into sessionStorage as it changes and
  // on unload, then on the next page reconstruct the same source and resume
  // close to that position (subject to the browser's autoplay policy, which
  // may require a user gesture before audio can actually resume automatically).
  const RESUME_KEY = 'griotPlayerResume';
  let scPositionMs = 0;
  let spotifyPositionSec = 0;
  let spotifyController = null;
  let spotifyResumeState = null; // {uri, title, art, playing} of whatever's live via externalSource

  function readResumeState() {
    try {
      const raw = sessionStorage.getItem(RESUME_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveResumeState(state) {
    try { sessionStorage.setItem(RESUME_KEY, JSON.stringify(Object.assign({ ts: Date.now() }, state))); } catch (e) {}
  }

  let lastScSaveTs = 0;
  function persistSoundCloudState(force) {
    if (externalSource) return;
    const now = Date.now();
    if (!force && now - lastScSaveTs < 3000) return;
    lastScSaveTs = now;
    saveResumeState({
      source: 'soundcloud',
      url: currentReleaseUrl,
      title: currentReleaseName,
      index: currentIndex,
      position: Math.floor((scPositionMs || 0) / 1000),
      playing: currentlyPlaying,
    });
  }

  let lastSpotifySaveTs = 0;
  function persistSpotifyState(force) {
    if (!spotifyResumeState) return;
    const now = Date.now();
    if (!force && now - lastSpotifySaveTs < 3000) return;
    lastSpotifySaveTs = now;
    saveResumeState({
      source: 'spotify',
      uri: spotifyResumeState.uri,
      title: spotifyResumeState.title,
      artist: spotifyResumeState.artist,
      art: spotifyResumeState.art,
      position: Math.floor(spotifyPositionSec || 0),
      playing: spotifyResumeState.playing,
    });
  }

  window.addEventListener('pagehide', () => {
    if (externalSource) persistSpotifyState(true);
    else persistSoundCloudState(true);
  });

  function dismissTour() {
    if (miniTour) miniTour.classList.remove('is-visible');
    miniPlayer.classList.remove('is-pulsing');
  }

  function setPlaying(isPlaying) {
    currentlyPlaying = isPlaying;
    miniIconPlay.style.display = isPlaying ? 'none' : 'block';
    miniIconPause.style.display = isPlaying ? 'block' : 'none';
    // The hero vinyl and its 10 track discs only ever spin for breathe love
    // d e e p itself. If a Discography release (SoundCloud, via isBLDActive,
    // or Spotify, via externalSource) is what's actually playing, BLD's own
    // visuals stay in their base/paused state instead of following along.
    const bldPlaying = isPlaying && isBLDActive && !externalSource;
    if (stage) stage.classList.toggle('is-playing', bldPlaying);
    if (tracksWrap) {
      const activeTile = tracksWrap.querySelector('.listen__track.is-active');
      if (activeTile) activeTile.classList.toggle('is-playing', bldPlaying);
    }
    bldGlowEl.classList.toggle('is-active', bldPlaying);
    if (isPlaying) dismissTour();
  }

  function activate(index) {
    currentIndex = index;
    const s = sounds[index];
    if (!s) return;
    const title = s.title || currentReleaseName;
    // "breathe love d e e p" is always one phrase: never let "d e e p" split
    // across a wrap or marquee boundary, so it's wrapped in a no-wrap span.
    const marqueeHtml = `${title}  |  <span class="nb">${currentReleaseName}</span>`;
    miniTitle.innerHTML = marqueeHtml;
    if (miniTitleDup) miniTitleDup.innerHTML = marqueeHtml;
    if (miniTitlePlain) miniTitlePlain.textContent = title;
    if (miniTitleTrack) {
      // Only run the marquee if the text actually overflows its box. A
      // short title just sits still instead of scrolling for no reason.
      miniTitleTrack.classList.remove('is-scrolling');
      const checkOverflow = () => {
        const mask = miniTitleTrack.parentElement;
        const firstSpan = miniTitleTrack.firstElementChild;
        const overflowing = firstSpan.scrollWidth > mask.clientWidth;
        miniTitleTrack.classList.toggle('is-scrolling', overflowing);
      };
      requestAnimationFrame(checkOverflow);
      // The web font can finish loading (and reflow the text wider) after that
      // first check runs, so re-check once fonts are actually ready too.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(checkOverflow);
      }
    }
    const art = s.artwork_url || (s.user && s.user.avatar_url) || albumArtFallback;
    const bigArt = art ? art.replace('-large', '-t500x500') : null;
    if (isBLDActive && sleeveArt && bigArt) {
      sleeveArt.src = bigArt;
      if (vinylLabel) vinylLabel.src = bigArt;
    }
    if (miniArt && bigArt) miniArt.src = bigArt;
    if (isBLDActive && tracksWrap) {
      Array.prototype.forEach.call(tracksWrap.children, (el, i) => {
        const active = i === index;
        el.classList.toggle('is-active', active);
        el.classList.toggle('is-playing', active && currentlyPlaying);
      });
    }
  }

  function buildTracks(widget) {
    // Only the BLD hero stage's own tile row rebuilds from the loaded
    // sounds. While a Discography release is active it stays exactly as
    // BLD last left it (its own click handlers still point at BLD's sounds).
    if (!tracksWrap || !isBLDActive) return;
    tracksWrap.innerHTML = '';
    albumArtFallback = sounds.map((s) => s.artwork_url || (s.user && s.user.avatar_url)).find(Boolean) || null;
    sounds.forEach((s, i) => {
      const tile = document.createElement('div');
      tile.className = 'listen__track';
      const art = s.artwork_url || (s.user && s.user.avatar_url) || albumArtFallback;
      const thumb = art ? art.replace('-large', '-t200x200') : null;
      const trackTitle = s.title || `Track ${i + 1}`;
      tile.innerHTML =
        '<div class="listen__track-disc"><div class="listen__track-disc-spin">' +
        (thumb ? `<img class="listen__track-disc-label" src="${thumb}" alt="">` : '') +
        '<span class="listen__track-disc-hole"></span></div></div>' +
        (thumb ? `<img class="listen__track-art" src="${thumb}" alt="${trackTitle}" crossorigin="anonymous">` : '') +
        `<span class="num">${String(i + 1).padStart(2, '0')}</span>` +
        `<span class="listen__track-tip">${trackTitle}</span>`;
      tile.setAttribute('tabindex', '0');
      tile.addEventListener('click', (e) => {
        e.stopPropagation();
        // A Discography release may have since taken over this shared widget,
        // and these indexes only make sense against BLD's own sounds, so make
        // sure BLD is actually reloaded (via the same public event Discography
        // panels use) before skipping into it, so the mini-player's title/art
        // and this tile row itself get fully re-synced too, not just the audio.
        if (isBLDActive) {
          widget.skip(i);
          widget.seekTo(0); // always start the picked track from its own beginning
          widget.play();
          return;
        }
        const onReady = () => {
          window.removeEventListener('griot:release-ready', onReady);
          widget.skip(i);
          widget.seekTo(0);
          widget.play();
        };
        window.addEventListener('griot:release-ready', onReady);
        window.dispatchEvent(new CustomEvent('griot:load-release', { detail: { url: BLD_URL, title: 'breathe love d e e p' } }));
      });
      tracksWrap.appendChild(tile);
    });
  }

  function boot() {
    const widget = SC.Widget(iframe);

    function togglePlay() {
      widget.isPaused((paused) => {
        if (paused) { widget.play(); } else { widget.pause(); }
      });
    }

    // The widget can return artwork_url/avatar as null for tracks further
    // down the playlist on early getSounds() calls, before their metadata
    // has fully hydrated. Poll a few times, spaced out, until every sound
    // has art (or give up and keep the album-cover fallback). Hoisted out of
    // the READY binding so it can also run as the callback of widget.load()
    // (READY only fires once, on the widget's first boot: it does not
    // re-fire when a different release is loaded into the same widget).
    function refreshTracks() {
      let attempts = 0;
      function attempt() {
        widget.getSounds((list) => {
          sounds = list || [];
          buildTracks(widget);
          activate(currentIndex);
          window.dispatchEvent(new CustomEvent('griot:release-ready', { detail: { sounds } }));
          attempts++;
          const allHydrated = sounds.length && sounds.every((s) => s.artwork_url || (s.user && s.user.avatar_url));
          if (!allHydrated && attempts < 5) setTimeout(attempt, 1500);
        });
      }
      attempt();
    }

    widget.bind(SC.Widget.Events.READY, refreshTracks);
    widget.bind(SC.Widget.Events.PLAY, () => {
      setPlaying(true);
      try { localStorage.setItem('griotPlayerActivated', '1'); } catch (e) {}
      window.dispatchEvent(new CustomEvent('griot:mini-player-playing'));
      persistSoundCloudState(true);
    });
    widget.bind(SC.Widget.Events.PAUSE, () => { setPlaying(false); persistSoundCloudState(true); });
    widget.bind(SC.Widget.Events.FINISH, () => { setPlaying(false); persistSoundCloudState(true); });
    widget.bind(SC.Widget.Events.PLAY_PROGRESS, (e) => {
      widget.getCurrentSoundIndex((i) => { if (i !== currentIndex) activate(i); });
      scPositionMs = (e && e.currentPosition) || scPositionMs;
      persistSoundCloudState(false);
    });

    // Hooks for external code (the Discography section's release panels) to
    // drive this same shared widget without reaching into this closure.
    window.addEventListener('griot:pause-mini-player', () => {
      widget.pause();
    });
    window.addEventListener('griot:load-release', (e) => {
      if (!e.detail || !e.detail.url) return;
      currentReleaseName = e.detail.title || currentReleaseName;
      currentReleaseUrl = e.detail.url;
      currentIndex = 0;
      scPositionMs = 0;
      isBLDActive = e.detail.url === BLD_URL;
      widget.load(e.detail.url, { show_artwork: true, callback: refreshTracks });
    });
    window.addEventListener('griot:play-track-index', (e) => {
      if (!e.detail || !Number.isInteger(e.detail.index)) return;
      if (e.detail.index < 0 || e.detail.index >= sounds.length) return;
      widget.skip(e.detail.index);
      widget.play();
    });

    miniToggle.addEventListener('click', () => {
      if (externalSource) { externalSource.onToggle(); return; }
      togglePlay();
    });
    miniNextBtn.addEventListener('click', () => {
      if (externalSource) { if (externalSource.onNext) externalSource.onNext(); return; }
      widget.next();
    });
    // A single click restarts the current track from 0:00; a second click
    // within the window below counts as a double-click and skips to the
    // previous track instead. Counted by hand (rather than a native
    // 'dblclick' listener) so exactly one of the two actions ever fires.
    let prevClickCount = 0;
    let prevClickTimer = null;
    miniPrevBtn.addEventListener('click', () => {
      prevClickCount++;
      if (prevClickCount === 1) {
        prevClickTimer = setTimeout(() => {
          prevClickCount = 0;
          if (externalSource) { if (externalSource.onPrev) externalSource.onPrev(); return; }
          widget.seekTo(0);
        }, 280);
      } else {
        clearTimeout(prevClickTimer);
        prevClickCount = 0;
        if (externalSource) { if (externalSource.onPrev) externalSource.onPrev(); return; }
        widget.prev();
      }
    });

    if (stage) {
      // A vinyl drag (see initVinylScrub below) ends with a pointerup that
      // also fires a click on the stage; swallow exactly that one click so
      // scrubbing never also toggles play/pause.
      let swallowStageClick = false;
      stage.addEventListener('click', () => {
        if (swallowStageClick) { swallowStageClick = false; return; }
        togglePlay();
      });
      stage.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          togglePlay();
        }
      });
      initVinylScrub(vinyl, stage, widget, () => { swallowStageClick = true; });
    }

    // Resume a SoundCloud track left playing (or paused) on a previous page.
    // Only acts on state saved within the last hour, and only when this page
    // didn't already land here mid-Spotify-playback (that's handled by
    // resumeSpotifyIfNeeded below instead).
    const resumeState = readResumeState();
    if (resumeState && resumeState.source === 'soundcloud' && Date.now() - resumeState.ts < 60 * 60 * 1000) {
      const finishResume = () => {
        const seekMs = Math.max(0, (resumeState.position || 0) * 1000);
        if (resumeState.index > 0) {
          widget.skip(resumeState.index);
          setTimeout(() => {
            if (seekMs > 0) widget.seekTo(seekMs);
            if (!resumeState.playing) widget.pause();
          }, 400);
        } else {
          if (seekMs > 0) setTimeout(() => widget.seekTo(seekMs), 200);
          if (resumeState.playing) widget.play();
        }
      };
      if (resumeState.url && resumeState.url !== BLD_URL) {
        const onReady = () => {
          window.removeEventListener('griot:release-ready', onReady);
          finishResume();
        };
        window.addEventListener('griot:release-ready', onReady);
        window.dispatchEvent(new CustomEvent('griot:load-release', { detail: { url: resumeState.url, title: resumeState.title } }));
      } else {
        const onReady = () => {
          window.removeEventListener('griot:release-ready', onReady);
          finishResume();
        };
        window.addEventListener('griot:release-ready', onReady);
      }
    }
  }

  if (window.SC && window.SC.Widget) {
    boot();
  } else {
    const script = document.createElement('script');
    script.src = 'https://w.soundcloud.com/player/api.js';
    script.onload = boot;
    document.head.appendChild(script);
  }

  miniPlayer.classList.add('is-visible', 'is-pulsing');
  if (miniTourClose) miniTourClose.addEventListener('click', (e) => { e.stopPropagation(); dismissTour(); });
  miniPlayer.addEventListener('click', dismissTour, { once: true });

  initMiniPlayerDrag(miniPlayer);

  // Public hook for non-SoundCloud sources (currently: Spotify release
  // panels, see releases.html) to take over the mini-player's display and
  // transport controls. The SC widget itself is paused separately via the
  // existing griot:pause-mini-player event before this is called.
  window.griotMiniPlayer = {
    setExternal(source) {
      externalSource = source;
      miniTitle.innerHTML = source.title;
      if (miniTitleDup) miniTitleDup.innerHTML = source.title;
      if (miniTitlePlain) miniTitlePlain.textContent = source.title;
      if (miniTitleTrack) {
        miniTitleTrack.classList.remove('is-scrolling');
        requestAnimationFrame(() => {
          const mask = miniTitleTrack.parentElement;
          const firstSpan = miniTitleTrack.firstElementChild;
          miniTitleTrack.classList.toggle('is-scrolling', firstSpan.scrollWidth > mask.clientWidth);
        });
      }
      if (miniArt && source.art) miniArt.src = source.art;
      const artistText = source.artist || defaultArtist;
      if (miniArtist) miniArtist.textContent = artistText;
      if (miniArtistDup) miniArtistDup.textContent = artistText;
      if (miniArtistPlain) miniArtistPlain.textContent = artistText;
      if (miniArtistTrack) {
        miniArtistTrack.classList.remove('is-scrolling');
        requestAnimationFrame(() => {
          const mask = miniArtistTrack.parentElement;
          const firstSpan = miniArtistTrack.firstElementChild;
          miniArtistTrack.classList.toggle('is-scrolling', firstSpan.scrollWidth > mask.clientWidth);
        });
      }
      miniNextBtn.style.visibility = source.onNext ? '' : 'hidden';
      miniPrevBtn.style.visibility = source.onPrev ? '' : 'hidden';
      setPlaying(!!source.isPlaying);
      miniPlayer.classList.add('is-visible');
      dismissTour();
      if (source.uri) {
        try { localStorage.setItem('griotPlayerActivated', '1'); } catch (e) {}
        spotifyResumeState = { uri: source.uri, title: source.title, artist: source.artist, art: source.art, playing: !!source.isPlaying };
        persistSpotifyState(true);
      }
    },
    updateExternalPlaying(isPlaying) {
      if (!externalSource) return;
      setPlaying(isPlaying);
      if (spotifyResumeState) spotifyResumeState.playing = isPlaying;
      persistSpotifyState(true);
    },
    // Called on every Spotify playback_update tick (see releases.html) so a
    // seek/resume elsewhere always has a fresh playhead to snapshot.
    updateExternalProgress(positionSec) {
      if (!externalSource) return;
      spotifyPositionSec = positionSec || 0;
      persistSpotifyState(false);
    },
    clearExternal() {
      if (!externalSource) return;
      externalSource = null;
      spotifyResumeState = null;
      miniNextBtn.style.visibility = '';
      miniPrevBtn.style.visibility = '';
      if (miniArtist) miniArtist.textContent = defaultArtist;
      if (miniArtistDup) miniArtistDup.textContent = defaultArtist;
      if (miniArtistPlain) miniArtistPlain.textContent = defaultArtist;
      if (miniArtistTrack) miniArtistTrack.classList.remove('is-scrolling');
      activate(currentIndex);
      setPlaying(false);
    },
    isExternalActive() {
      return !!externalSource;
    }
  };

  resumeSpotifyIfNeeded();

  // Reconstruct a Spotify track left playing (or paused) on a previous page,
  // via a hidden controller mounted into #spotifyPersist. releases.html's own
  // visible release-panel player takes over instead the moment its panel is
  // opened (see buildSpotifyPanel there), same as any other Spotify playback.
  function resumeSpotifyIfNeeded() {
    const resumeState = readResumeState();
    if (!resumeState || resumeState.source !== 'spotify' || !resumeState.uri) return;
    if (Date.now() - resumeState.ts > 60 * 60 * 1000) return;
    const container = document.getElementById('spotifyPersist');
    if (!container) return;
    loadSpotifyIframeApi((IFrameAPI) => {
      IFrameAPI.createController(container, { uri: resumeState.uri, width: '1', height: '1' }, (controller) => {
        spotifyController = controller;
        controller.addListener('playback_update', (e) => {
          window.griotMiniPlayer.updateExternalPlaying(!e.data.isPaused);
          window.griotMiniPlayer.updateExternalProgress(e.data.position);
        });
        controller.addListener('ready', () => {
          window.griotMiniPlayer.setExternal({
            title: resumeState.title,
            artist: resumeState.artist,
            art: resumeState.art,
            uri: resumeState.uri,
            isPlaying: !!resumeState.playing,
            onToggle: () => controller.togglePlay(),
          });
          if (resumeState.position > 0) controller.seek(resumeState.position);
          if (resumeState.playing) controller.play();
        });
      });
    });
  }
}

// Makes the mini-player draggable and snaps it to the nearest of six docks
// (top/bottom x left/center/right) on release. Docks stay clear of the site
// nav (top clearance) and the chat widget (extra clearance on bottom-right)
// so the player never sits on top of either. The chosen dock persists in
// localStorage so it stays put across page loads.
function initMiniPlayerDrag(miniPlayer) {
  const EDGE = 24;
  const TOP_CLEARANCE = 86;
  const CHAT_CLEARANCE = 104;
  const ANCHORS = ['bottom-center', 'top-center', 'top-left', 'top-right', 'bottom-left', 'bottom-right'];

  function place(anchor) {
    // Explicitly "auto" (not "") every offset that this anchor doesn't use.
    // Clearing to "" falls back to the stylesheet's own left/bottom defaults,
    // which left both an inline and a stylesheet offset active on the same
    // axis at once and stretched the pill across the gap between them.
    miniPlayer.style.left = miniPlayer.style.right = miniPlayer.style.top = miniPlayer.style.bottom = 'auto';
    miniPlayer.style.translate = '0 0';
    if (anchor === 'bottom-center') {
      miniPlayer.style.left = '50%'; miniPlayer.style.bottom = EDGE + 'px'; miniPlayer.style.translate = '-50% 0';
    } else if (anchor === 'top-center') {
      miniPlayer.style.left = '50%'; miniPlayer.style.top = TOP_CLEARANCE + 'px'; miniPlayer.style.translate = '-50% 0';
    } else if (anchor === 'top-left') {
      miniPlayer.style.left = EDGE + 'px'; miniPlayer.style.top = TOP_CLEARANCE + 'px';
    } else if (anchor === 'top-right') {
      miniPlayer.style.right = EDGE + 'px'; miniPlayer.style.top = TOP_CLEARANCE + 'px';
    } else if (anchor === 'bottom-left') {
      miniPlayer.style.left = EDGE + 'px'; miniPlayer.style.bottom = EDGE + 'px';
    } else if (anchor === 'bottom-right') {
      miniPlayer.style.right = CHAT_CLEARANCE + 'px'; miniPlayer.style.bottom = EDGE + 'px';
    }
    miniPlayer.dataset.anchor = anchor;
  }

  let anchor = 'bottom-center';
  try {
    const saved = localStorage.getItem('griotPlayerAnchor');
    if (saved && ANCHORS.indexOf(saved) !== -1) anchor = saved;
  } catch (e) {}
  place(anchor);

  let dragging = false;
  let moved = false;
  let startX = 0, startY = 0, originLeft = 0, originTop = 0;

  miniPlayer.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const rect = miniPlayer.getBoundingClientRect();
    startX = e.clientX; startY = e.clientY;
    originLeft = rect.left; originTop = rect.top;
    dragging = true; moved = false;
    miniPlayer.setPointerCapture(e.pointerId);
    miniPlayer.classList.add('is-dragging');
  });

  miniPlayer.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    if (!moved) return;
    miniPlayer.style.left = (originLeft + dx) + 'px';
    miniPlayer.style.top = (originTop + dy) + 'px';
    miniPlayer.style.right = miniPlayer.style.bottom = 'auto';
    miniPlayer.style.translate = '0 0';
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    miniPlayer.classList.remove('is-dragging');
    if (!moved) return;

    const rect = miniPlayer.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const horiz = cx < window.innerWidth / 3 ? 'left' : cx > (window.innerWidth * 2) / 3 ? 'right' : 'center';
    const vert = cy < window.innerHeight / 2 ? 'top' : 'bottom';
    anchor = vert + '-' + horiz;
    if (ANCHORS.indexOf(anchor) === -1) anchor = 'bottom-center';
    place(anchor);
    try { localStorage.setItem('griotPlayerAnchor', anchor); } catch (e) {}
  }

  miniPlayer.addEventListener('pointerup', endDrag);
  miniPlayer.addEventListener('pointercancel', endDrag);
  window.addEventListener('resize', () => place(anchor));
}

// Orchestrates the three first-hover/first-tap explainer cards (mini-player,
// chat widget, nav menu): whichever the visitor reaches first (hover on
// desktop, tap on mobile) shows immediately, then the other two follow
// automatically in turn - mini-player, chat, nav, wrapping past whichever
// one already went - each shown for 7s. If the visitor hovers a different
// one of the three while an earlier card is still open, it pops up right
// away too rather than waiting its turn, so cards can overlap. Runs once
// ever, tracked via the griotToursSeen localStorage flag.
function initFirstHoverTours() {
  let seen = false;
  try { seen = localStorage.getItem('griotToursSeen') === '1'; } catch (e) {}
  if (seen) return;

  const allSteps = [
    { tour: document.getElementById('miniTour'), trigger: document.getElementById('miniPlayer') },
    { tour: document.getElementById('chatTour'), trigger: document.getElementById('chatBtn') },
    { tour: document.getElementById('navTour'), trigger: document.querySelector('.sm-toggle') },
  ].filter((s) => s.tour && s.trigger);
  if (!allSteps.length) return;

  let order = null; // rotated to start with whichever step is reached first
  let shownCount = 0;

  function markDoneIfComplete() {
    if (shownCount >= order.length) {
      try { localStorage.setItem('griotToursSeen', '1'); } catch (e) {}
    }
  }

  function closeStep(step) {
    if (step.timer) { clearTimeout(step.timer); step.timer = null; }
    step.tour.classList.remove('is-visible');
  }

  function cascadeNext(fromStep) {
    const next = order[order.indexOf(fromStep) + 1];
    if (next && !next.shown) showStep(next);
  }

  function showStep(step) {
    if (step.shown) return;
    step.shown = true;
    shownCount++;
    step.trigger.removeEventListener('pointerenter', onTrigger);
    step.trigger.removeEventListener('click', onTrigger);
    step.tour.classList.add('is-visible');
    step.timer = setTimeout(() => { closeStep(step); cascadeNext(step); }, 7000);
    const closeBtn = step.tour.querySelector('.tour-card-close');
    if (closeBtn) closeBtn.addEventListener('click', (ev) => { ev.stopPropagation(); closeStep(step); cascadeNext(step); });
    markDoneIfComplete();
  }

  function onTrigger(e) {
    const step = allSteps.find((s) => s.trigger === e.currentTarget);
    if (!step || step.shown) return;
    if (!order) {
      const startIdx = allSteps.indexOf(step);
      order = allSteps.slice(startIdx).concat(allSteps.slice(0, startIdx));
    }
    showStep(step);
  }

  allSteps.forEach((s) => {
    s.trigger.addEventListener('pointerenter', onTrigger);
    s.trigger.addEventListener('click', onTrigger);
  });
}

// Staggered-menu nav: hamburger toggle opens a slide-in panel listing every
// page, with a react-bits-style staggered entrance handled via CSS transition
// delays (--sm-delay, set per item in renderChrome's menuItemHtml).
function initStaggeredMenu() {
  const wrapper = document.querySelector('.staggered-menu-wrapper');
  if (!wrapper) return;
  const toggle = wrapper.querySelector('.sm-toggle');
  const toggleText = wrapper.querySelector('.sm-toggle-text');
  const panel = wrapper.querySelector('.staggered-menu-panel');
  const backdrop = wrapper.querySelector('.sm-backdrop');
  const closeBtn = wrapper.querySelector('.sm-panel-close');
  const header = wrapper.querySelector('.staggered-menu-header');

  // The header is fixed and transparent by default, so a scrolled-up heading
  // can land directly behind the logo/menu button. Give it a background once
  // the page has scrolled at all, so it always reads over moving content.
  if (header) {
    const updateScrolled = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });
  }

  function setOpen(open) {
    wrapper.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggleText.textContent = open ? 'Close' : 'Menu';
    panel.setAttribute('aria-hidden', String(!open));
  }

  toggle.addEventListener('click', () => setOpen(!wrapper.classList.contains('is-open')));
  backdrop.addEventListener('click', () => setOpen(false));
  closeBtn.addEventListener('click', () => setOpen(false));
  panel.querySelectorAll('.sm-panel-item').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}

// Light/dark theme. With no stored choice, the theme follows the visitor's
// local time of day (light 7:00-19:00, dark otherwise), stamped on <html> by
// a tiny inline script in each page's <head> before first paint. Pressing the
// nav switch (or "l") is a manual pick: it is persisted in localStorage
// ('griotTheme') and wins over the time of day.
function initThemeToggle() {
  const btn = document.querySelector('.theme-toggle');
  const root = document.documentElement;

  function timeTheme() {
    const h = new Date().getHours();
    return h >= 7 && h < 19 ? 'light' : 'dark';
  }

  function hasManualPick() {
    try {
      const v = localStorage.getItem('griotTheme');
      return v === 'light' || v === 'dark';
    } catch (e) { return false; }
  }

  function effectiveTheme() {
    const cur = root.getAttribute('data-theme');
    return cur === 'light' || cur === 'dark' ? cur : timeTheme();
  }

  function reflect(theme) {
    if (!btn) return;
    const isLight = theme === 'light';
    btn.setAttribute('aria-pressed', String(isLight));
    btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    btn.classList.toggle('is-light', isLight);
  }

  function toggleTheme() {
    const next = effectiveTheme() === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('griotTheme', next); } catch (e) {}
    reflect(next);
  }

  reflect(effectiveTheme());
  // Follow sunrise/sunset while the page stays open, unless the visitor chose.
  setInterval(() => {
    if (hasManualPick()) return;
    const t = timeTheme();
    if (root.getAttribute('data-theme') !== t) {
      root.setAttribute('data-theme', t);
      reflect(t);
    }
  }, 60000);

  if (btn) btn.addEventListener('click', toggleTheme);

  // "l" keyboard shortcut for light/dark toggle, available on every page
  // (including index.html, which has no visible .theme-toggle button) and
  // ignored while typing in a form field so it doesn't hijack text input.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'l' && e.key !== 'L') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable)) return;
    toggleTheme();
  });
}

// react-bits LineSidebar, adapted: cursor-proximity effect for the nav panel
// list. Each .sm-panel-item gets a --effect (0..1) custom property, eased
// toward a target with frame-rate-independent exponential smoothing so
// color/shift/marker all move together. Target is the item's proximity to
// the pointer's Y position, held at 1 for the current page's item.
function initLineSidebarEffect() {
  const list = document.querySelector('.sm-panel-list');
  if (!list) return;
  const items = Array.from(list.querySelectorAll('.sm-panel-item'));
  if (!items.length) return;

  const PROXIMITY_RADIUS = 110;
  const SMOOTHING_MS = 70;
  const smooth = p => p * p * (3 - 2 * p);

  const targets = items.map(() => 0);
  const current = items.map((el) => (el.classList.contains('is-active') ? 1 : 0));
  let raf = null;
  let last = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const k = 1 - Math.exp(-dt / (Math.max(SMOOTHING_MS, 1) / 1000));
    let moving = false;
    items.forEach((el, i) => {
      const target = Math.max(targets[i], el.classList.contains('is-active') ? 1 : 0);
      const cur = current[i];
      const next = cur + (target - cur) * k;
      const settled = Math.abs(target - next) < 0.0015;
      current[i] = settled ? target : next;
      el.style.setProperty('--effect', current[i].toFixed(4));
      if (!settled) moving = true;
    });
    raf = moving ? requestAnimationFrame(frame) : null;
  }

  function startLoop() {
    // Only kick off a fresh rAF chain if nothing is running, since pointermove
    // fires far more often than paint, so cancel+restart here would keep
    // wiping out frame() before it ever executes, leaving --effect frozen
    // until the pointer stops moving. Once running, frame() reads the
    // latest targets itself on every tick.
    if (raf != null) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  list.addEventListener('pointermove', (e) => {
    const listRect = list.getBoundingClientRect();
    const pointerY = e.clientY - listRect.top;
    items.forEach((el, i) => {
      // getBoundingClientRect (not offsetTop) so the item's position is
      // measured in the same coordinate space as pointerY above. offsetTop
      // is relative to the nearest positioned ancestor, which here is the
      // fixed-position .staggered-menu-panel, not this list, and double-counts
      // the panel's top padding.
      const itemRect = el.getBoundingClientRect();
      const center = (itemRect.top - listRect.top) + itemRect.height / 2;
      const distance = Math.abs(pointerY - center);
      targets[i] = smooth(Math.max(0, 1 - distance / PROXIMITY_RADIUS));
    });
    startLoop();
  });

  list.addEventListener('pointerleave', () => {
    targets.fill(0);
    startLoop();
  });
}

// Site-wide rule: any native <video> that starts playing with sound (or gets
// unmuted while already playing) should pause whatever's in the mini-player,
// generalizing the pattern releases.html originally wired up just for its
// featured Sun Burna YouTube embed (see the griot:pause-mini-player listener
// near the bottom of that file) to every <video> on every page, without each
// page having to wire it up itself. Muted background/hover-loop videos (the
// index.html nav previews, hero loops, etc.) never dispatch anything since
// they never play unmuted. Only real, audible video playback competes with
// the mini-player. Capturing-phase listeners on document catch 'play' and
// 'volumechange' from any <video> even though those events don't bubble.
document.addEventListener('play', (e) => {
  if (e.target.tagName === 'VIDEO' && !e.target.muted) {
    window.dispatchEvent(new CustomEvent('griot:pause-mini-player'));
  }
}, true);
document.addEventListener('volumechange', (e) => {
  if (e.target.tagName === 'VIDEO' && !e.target.muted && !e.target.paused) {
    window.dispatchEvent(new CustomEvent('griot:pause-mini-player'));
  }
}, true);

// Shared chrome behavior: mobile menu, chat widget shell toggle.
document.addEventListener('DOMContentLoaded', () => {
  if (typeof initStaggeredMenu === 'function') initStaggeredMenu();
  if (typeof initThemeToggle === 'function') initThemeToggle();
  if (typeof initLineSidebarEffect === 'function') initLineSidebarEffect();

  initChat();
  initMiniPlayer();
  initFirstHoverTours();
  initAnimatedFavicon();
  initEmberField();
  initScrollCue();
  if (typeof initScrollReveal === 'function') initScrollReveal();
  if (typeof initScrollFloat === 'function') initScrollFloat();
  if (typeof initVariableProximity === 'function') initVariableProximity();
});

// Rising ember/ash field: small points that drift upward and flicker in
// brightness, like cinder rising off a fire, replacing the flat static star
// scatter with something alive. Skips entirely under reduced-motion.
function initEmberField() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const field = document.createElement('div');
  field.className = 'ember-field';
  field.setAttribute('aria-hidden', 'true');

  const count = window.innerWidth < 700 ? 26 : 48;
  for (let i = 0; i < count; i++) {
    const ember = document.createElement('span');
    ember.className = 'ember' + (Math.random() < 0.35 ? ' ember--paper' : '');

    const size = (Math.random() * 2 + 0.6).toFixed(2);
    const left = (Math.random() * 100).toFixed(2);
    const riseDuration = (Math.random() * 16 + 14).toFixed(1);
    const riseDelay = (-Math.random() * riseDuration).toFixed(1);
    const sparkleDuration = (Math.random() * 3 + 1.8).toFixed(1);
    const sparkleDelay = (-Math.random() * sparkleDuration).toFixed(1);
    const drift = (Math.random() * 80 - 40).toFixed(0);
    const opMax = (Math.random() * 0.4 + 0.5).toFixed(2);

    ember.style.cssText = `
      left:${left}%;
      width:${size}px;height:${size}px;
      --ember-drift:${drift}px;
      --ember-op-min:.08;
      --ember-op-max:${opMax};
      animation-duration:${riseDuration}s, ${sparkleDuration}s;
      animation-delay:${riseDelay}s, ${sparkleDelay}s;
    `;
    field.appendChild(ember);
  }

  document.body.prepend(field);
}

// Spins the gold mark in the browser tab by redrawing it to a canvas each
// frame and swapping the favicon <link> href for the resulting data URL.
function initAnimatedFavicon() {
  const link = document.querySelector('link[rel="icon"]');
  if (!link) return;

  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Derive the same relative base the page's own <link rel="icon"> already
  // uses (e.g. '../../' from journal/<slug>/), rather than assuming root —
  // nested pages like the Journal's would otherwise 404 this asset.
  const iconBase = link.getAttribute('href').replace(/img\/brand\/favicon\.ico$/, '');
  const mark = new Image();
  mark.src = iconBase + 'img/brand/favicon-256.png';

  let angle = 0;
  let lastDraw = 0;
  const degreesPerSecond = 60;
  const frameInterval = 1000 / 24;

  function draw(now) {
    if (!document.hidden && now - lastDraw >= frameInterval) {
      const delta = lastDraw ? now - lastDraw : 0;
      angle = (angle + (degreesPerSecond * delta) / 1000) % 360;
      lastDraw = now;

      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.drawImage(mark, -size / 2, -size / 2, size, size);
      ctx.restore();

      link.href = canvas.toDataURL('image/png');
    }
    requestAnimationFrame(draw);
  }

  mark.onload = () => requestAnimationFrame(draw);
}

// Site-wide "keep scrolling" cue: fades in after 5s of no scroll/pointer/
// key activity, on any page tall enough to actually scroll. Hides again the
// moment the visitor moves, and stops offering it once they're near the
// bottom of the page. Clicking (or Enter/Space when focused) scrolls down
// to the section beneath. Its vertical position is measured live off the
// mini-player's actual on-screen position (rather than guessed with a
// fixed viewport-relative offset), so it clears the pill consistently
// regardless of page, viewport height, or wherever it's been dragged to.
function initScrollCue() {
  const cue = document.createElement('div');
  cue.className = 'scroll-cue';
  cue.setAttribute('role', 'button');
  cue.setAttribute('tabindex', '-1');
  cue.setAttribute('aria-label', 'Scroll to next section');
  cue.innerHTML = '<span class="scroll-cue__line"></span>Scroll';
  document.body.appendChild(cue);

  const IDLE_DELAY = 5000;
  const BASE_BOTTOM = 32; // clearance used when there's no mini-player to clear
  const GAP_ABOVE_PLAYER = 18;
  let idleTimer;

  // Measured live (not once at init) so a page whose height only settles
  // after images/fonts load still gets the cue, and a page that isn't
  // scrollable never shows it.
  function isScrollable() {
    return document.documentElement.scrollHeight > window.innerHeight + 80;
  }

  function nearBottom() {
    return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40;
  }

  function updateCuePosition() {
    const player = document.getElementById('miniPlayer');
    let bottom = BASE_BOTTOM;
    if (player && player.classList.contains('is-visible') && (player.dataset.anchor || 'bottom-center').indexOf('bottom') === 0) {
      const rect = player.getBoundingClientRect();
      const playerBottomOffset = window.innerHeight - rect.bottom;
      bottom = Math.max(BASE_BOTTOM, playerBottomOffset + rect.height + GAP_ABOVE_PLAYER);
    }
    cue.style.bottom = bottom + 'px';
  }

  function showCue() {
    if (isScrollable() && !nearBottom()) {
      updateCuePosition();
      cue.classList.add('is-visible');
      cue.setAttribute('tabindex', '0');
    }
  }

  function resetIdleTimer() {
    cue.classList.remove('is-visible');
    cue.setAttribute('tabindex', '-1');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(showCue, IDLE_DELAY);
  }

  // Phase-aware "next" target, shared by every scroll cue on the site. A
  // page can opt in to a scripted sequence by setting window.griotScrollPhases
  // to an ordered array of phases - each one a DOM element (its top is the
  // target), a number (a raw scrollY target), or a function returning either
  // (for targets tied to live state, e.g. a GSAP ScrollTrigger's pinned
  // range) - so clicking the cue steps through that page's own narrative
  // beats instead of a blind fixed-distance scroll. releases.html uses this
  // for its 5-phase hero collapse -> Jungli -> Sun Burna video -> All
  // Releases sequence. Pages that don't define phases get a sensible
  // default: advance through top-level <section> elements in document
  // order. Either way, once every phase behind the current scroll position
  // is exhausted, it falls back to a plain "next screenful" scroll.
  const SCREEN_FRACTION = 0.92;
  const PHASE_EPSILON = 24; // px of slack so an already-reached phase isn't re-targeted

  let autoSectionPhases = null;
  function defaultPhases() {
    if (autoSectionPhases === null) {
      autoSectionPhases = Array.from(document.querySelectorAll('main > section, body > section'));
    }
    return autoSectionPhases;
  }

  // The site nav (.staggered-menu-header) is a fixed overlay pinned to the
  // very top of the viewport, so landing an element's top exactly at
  // window.scrollY (y=0 in viewport terms) tucks its title straight
  // underneath it. Measured live since the header's own height flexes with
  // viewport width (its padding uses clamp()).
  function navClearance() {
    const header = document.querySelector('.staggered-menu-header');
    return header ? header.getBoundingClientRect().height + 16 : 0;
  }

  function resolvePhaseY(phase) {
    if (typeof phase === 'function') phase = phase();
    if (phase instanceof Element) return phase.getBoundingClientRect().top + window.scrollY - navClearance();
    return typeof phase === 'number' && !isNaN(phase) ? phase : null;
  }

  function nextPhaseY() {
    const explicit = Array.isArray(window.griotScrollPhases) ? window.griotScrollPhases : null;
    const phases = explicit && explicit.length ? explicit : defaultPhases();
    const currentY = window.scrollY;
    for (let i = 0; i < phases.length; i++) {
      const y = resolvePhaseY(phases[i]);
      if (y !== null && y > currentY + PHASE_EPSILON) return y;
    }
    return null;
  }

  function scrollToNext() {
    const targetY = nextPhaseY();
    if (targetY !== null) {
      window.scrollTo({ top: targetY, left: 0, behavior: 'smooth' });
    } else {
      window.scrollBy({ top: window.innerHeight * SCREEN_FRACTION, left: 0, behavior: 'smooth' });
    }
  }

  cue.addEventListener('click', scrollToNext);
  cue.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      scrollToNext();
    }
  });

  window.addEventListener('resize', () => {
    if (cue.classList.contains('is-visible')) updateCuePosition();
  }, { passive: true });

  // Deliberately excludes 'mousemove': hiding on every cursor twitch meant
  // the cue vanished the instant a visitor started moving toward it to
  // click, making it unclickable by mouse. Only genuine navigation - an
  // actual scroll, a key press, or a tap elsewhere on the page - counts as
  // "the visitor's moved on" and hides it. (The cue.contains() guard still
  // matters for 'keydown' and 'touchstart' fired on the cue itself.)
  ['scroll', 'touchstart', 'keydown', 'wheel'].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      if (cue.contains(e.target)) return;
      resetIdleTimer();
    }, { passive: true });
  });

  resetIdleTimer();
}
