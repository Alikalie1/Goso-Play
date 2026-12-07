(function () {
  var C = window.GOSO || {};
  var page = document.body.getAttribute('data-page');
  var sb = null;
  try { if (C.SUPABASE_URL && C.SUPABASE_ANON_KEY && window.supabase) sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY); } catch (e) { sb = null; }

  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs) {
    var n = document.createElement(tag), a = attrs || {};
    for (var k in a) {
      var v = a[k];
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.indexOf('on') === 0) n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(function (c) { if (c == null || c === false) return; n.append(c.nodeType ? c : document.createTextNode(c)); });
    }
    return n;
  }

  var SAMPLE = [{
    version: '1.0.0', version_code: 1, released_at: '2026-12-10', channel: 'stable',
    apk_url: '', apk_size_mb: null, sha256: '', min_android: 'Android 7.0 or newer', is_critical: false,
    notes: [
      { type: 'new', text: 'First public release of Goso Play.' },
      { type: 'new', text: 'Music and video player with a five-band equalizer.' },
      { type: 'new', text: 'Playlists, favorites and the Goso Night theme.' }
    ]
  }];

  function fmtDate(d) { try { return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return d; } }
  function dlUrl(url, name) { return url && url.indexOf('/storage/v1/object/public/') > -1 ? url + (url.indexOf('?') > -1 ? '&' : '?') + 'download=' + encodeURIComponent(name || '') : url; }
  function typeBadge(t) { var m = { new: 'New', improved: 'Improved', fixed: 'Fixed', security: 'Security' }; return el('span', { class: 'badge ' + t, text: m[t] || 'Update' }); }

  function getReleases() {
    if (!sb) return Promise.resolve({ list: SAMPLE, demo: true });
    return sb.from('app_releases').select('*').eq('is_published', true).order('version_code', { ascending: false })
      .then(function (r) { return (r.error || !r.data || !r.data.length) ? { list: SAMPLE, demo: true } : { list: r.data, demo: false }; })
      .catch(function () { return { list: SAMPLE, demo: true }; });
  }
  function getMedia() {
    if (!sb) return Promise.resolve({ list: [], demo: true });
    return sb.from('media_downloads').select('*').eq('is_published', true).order('created_at', { ascending: false })
      .then(function (r) { return { list: r.data || [], demo: !!r.error }; })
      .catch(function () { return { list: [], demo: true }; });
  }

  var LOGO = '<svg width="34" height="34" viewBox="0 0 1024 1024" aria-hidden="true"><rect width="1024" height="1024" rx="226" fill="#7C3AED"/><path d="M710 314 A280 280 0 1 0 792 512 L665 512" fill="none" stroke="#fff" stroke-width="72" stroke-linecap="round" stroke-linejoin="round"/><path d="M448 410 L448 614 L592 512 Z" fill="#FBBF24" stroke="#FBBF24" stroke-width="30" stroke-linejoin="round"/></svg>';

  function chrome() {
    var links = [['/', 'Home', 'home'], ['/download', 'Download', 'download'], ['/releases', "What's new", 'releases'], ['/learn', 'Learn', 'learn'], ['/library', 'Music & videos', 'library']];
    var nav = el('nav', { id: 'nav', 'aria-label': 'Main' }, links.map(function (l) { return el('a', { href: l[0], class: page === l[2] ? 'on' : '' , text: l[1] }); }));
    var mb = el('button', { class: 'icon-btn menu', 'aria-label': 'Open navigation menu', 'aria-expanded': 'false', onclick: function (event) { var open = nav.classList.toggle('open'); event.currentTarget.setAttribute('aria-expanded', String(open)); }, text: '\u2630' });
    var brand = el('a', { class: 'brand', href: '/' });
    brand.innerHTML = LOGO; brand.append('Goso Play');
    var h = el('header', { class: 'top' }, el('div', { class: 'wrap nav' }, brand, nav, mb));
    var skip = el('a', { class: 'skip-link', href: '#main-content', text: 'Skip to content' });
    document.body.prepend(skip);
    document.body.prepend(h);
    var f = el('footer', {}, el('div', { class: 'wrap' },
      el('span', { text: '\u00A9 ' + new Date().getFullYear() + ' Goso Play' }),
      el('a', { href: '/privacy', text: 'Privacy policy' }),
      el('a', { href: '/delete-account', text: 'Delete your account' }),
      C.SUPPORT_EMAIL
        ? el('a', { href: 'mailto:' + C.SUPPORT_EMAIL, text: 'Contact support', class: 'sp' })
        : el('span', { class: 'sp', text: 'Support email not configured' })));
    document.body.append(f);
    document.querySelectorAll('[data-email]').forEach(function (n) {
      if (C.SUPPORT_EMAIL) {
        var link = el('a', { href: 'mailto:' + C.SUPPORT_EMAIL, text: C.SUPPORT_EMAIL });
        n.replaceWith(link);
      }
    });
  }

  function notesList(notes) {
    return el('ul', {}, (notes || []).map(function (n) { return el('li', {}, typeBadge(n.type), el('span', { text: n.text })); }));
  }

  function renderLatestCard(box, r) {
    var v = r.list[0];
    box.append(el('div', { class: 'card' },
      el('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, el('span', { class: 'badge new', text: 'Latest' }), el('strong', { text: 'Version ' + v.version }), el('span', { style: 'color:var(--mu)', text: fmtDate(v.released_at) }), v.is_critical ? el('span', { class: 'badge crit', text: 'Important update' }) : null),
      el('div', { style: 'margin-top:14px' }, notesList(v.notes.slice(0, 4)).cloneNode(true)),
      el('div', { style: 'margin-top:18px;display:flex;gap:10px;flex-wrap:wrap' }, el('a', { class: 'btn sm', href: 'download.html', text: 'Download' }), el('a', { class: 'btn sm soft', href: 'releases.html', text: 'All release notes' }))));
  }

  function initHome() { getReleases().then(function (r) { var b = $('#latest'); if (b) renderLatestCard(b, r); if (r.demo) $('#demo').hidden = false; }); }

  function initDownload() {
    getReleases().then(function (r) {
      var v = r.list[0], box = $('#dl');
      var fileName = 'GosoPlay-' + v.version + '.apk';
      var btn = v.apk_url ? el('a', { class: 'btn', href: dlUrl(v.apk_url, fileName), rel: 'noopener', text: 'Download APK (' + v.version + ')' }) : el('a', { class: 'btn', href: '#', 'aria-disabled': 'true', text: 'Download coming soon' });
      var play = C.PLAY_STORE_URL ? el('a', { class: 'btn soft', href: C.PLAY_STORE_URL, rel: 'noopener', text: 'Get it on Google Play' }) : null;
      var hash = v.sha256 ? el('div', {}, el('code', { class: 'hash', text: v.sha256 }), ' ', el('button', { class: 'btn sm soft', text: 'Copy', onclick: function (e) { navigator.clipboard && navigator.clipboard.writeText(v.sha256); e.target.textContent = 'Copied'; } })) : el('span', { text: 'Not published yet' });
      var qr = el('div', { id: 'qr' });
      box.append(el('div', { class: 'card dl-card' },
        el('div', {}, el('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, el('span', { class: 'badge new', text: 'Latest' }), v.is_critical ? el('span', { class: 'badge crit', text: 'Important update' }) : null),
          el('h2', { class: 't', style: 'margin-top:8px', text: 'Goso Play ' + v.version }),
          el('p', { class: 'sub', text: 'Released ' + fmtDate(v.released_at) + '. Works on ' + (v.min_android || 'Android 7.0 or newer') + '.' }),
          el('div', { style: 'display:flex;gap:12px;flex-wrap:wrap;margin-top:20px' }, btn, play),
          el('div', { class: 'meta' }, el('div', {}, el('small', { text: 'Version' }), el('strong', { text: v.version })), el('div', {}, el('small', { text: 'Size' }), el('strong', { text: v.apk_size_mb ? v.apk_size_mb + ' MB' : 'Not set' })), el('div', {}, el('small', { text: 'Channel' }), el('strong', { text: v.channel || 'stable' }))),
          el('div', { class: 'note' }, el('strong', { text: 'Checksum (SHA-256): ' }), hash)),
        el('div', { style: 'text-align:center' }, qr, el('p', { style: 'color:var(--mu);font-size:14px;margin-top:8px', text: 'Scan with your phone' }))));
      if (window.QRCode) new QRCode(qr, { text: location.href.split('#')[0], width: 150, height: 150, colorDark: '#14082E', colorLight: '#ffffff' });
      if (r.demo) $('#demo').hidden = false;
      var prev = $('#prev');
      r.list.slice(1, 6).forEach(function (o) { prev.append(el('p', {}, el('strong', { text: 'Version ' + o.version }), ' \u2013 ' + fmtDate(o.released_at) + ' ', o.apk_url ? el('a', { href: dlUrl(o.apk_url, 'GosoPlay-' + o.version + '.apk'), text: 'Download' }) : '')); });
      if (!r.list.slice(1).length) prev.append(el('p', { style: 'color:var(--mu)', text: 'No earlier versions yet.' }));
    });
  }

  function initReleases() {
    getReleases().then(function (r) {
      var box = $('#list');
      r.list.forEach(function (v) {
        box.append(el('article', { class: 'rel', id: 'v' + v.version }, el('h3', {}, 'Version ' + v.version, v.is_critical ? el('span', { class: 'badge crit', text: 'Important' }) : null), el('time', { text: fmtDate(v.released_at) }), notesList(v.notes)));
      });
      if (r.demo) $('#demo').hidden = false;
    });
  }

  var GUIDE = [
    { t: 'Getting started', items: [
      ['Install Goso Play', '<ol><li>Open the Download page on your Android phone and tap <b>Download APK</b>.</li><li>When the download finishes, tap the file. Make sure the file name ends in <b>.apk</b>.</li><li>If Android asks, allow installs from this source, then tap <b>Install</b>.</li></ol>'],
      ['Create an account or skip', 'Sign up with your name, gender, email and a password to sync playlists and favorites. You can also tap <b>Skip for now</b> and use the app as a guest. Guests can play music and videos on their phone.'],
      ['Allow access to your music and videos', 'The first time you open the library, Android asks for permission to read audio and video files. Tap <b>Allow</b>. Goso Play only reads your media to show it in the app. If you tapped Don\u2019t allow, open Settings, then Apps, then Goso Play, then Permissions.']] },
    { t: 'Music', items: [
      ['Play a song', 'Open <b>Songs</b>, then tap a song. A mini-player appears at the bottom. Tap it for the full player with the seek bar, shuffle, repeat, previous and next.'],
      ['Search and favorites', 'Use the search box on the Songs tab. Tap the heart on a song to add it to Favorites. Favorites need an account.'],
      ['Shuffle and repeat', 'Tap the shuffle icon to play in random order. Tap repeat once for all songs, twice to repeat the current song, and a third time to turn it off.']] },
    { t: 'Videos', items: [
      ['Watch a video', 'Open the <b>Videos</b> tab and tap a video. Tap the screen to show or hide the controls.'],
      ['Rotate, speed, fit and lock', 'Use the rotate button to switch between portrait and landscape. The speed button cycles 1x, 1.25x, 1.5x and 2x. <b>Fit</b> shows the whole picture and <b>Fill</b> zooms to cover the screen. <b>Lock</b> hides every control until you tap the unlock button.']] },
    { t: 'Equalizer', items: [
      ['Change the sound', 'Open the <b>Equalizer</b> tab, turn it on, and drag the gold handles up or down for each band, from bass on the left to treble on the right. Pick a preset such as Rock, Pop, Jazz, Bass or Vocal, or make your own.'],
      ['Bass boost', 'Drag the dial up for more bass. If you hear distortion, lower it.']] },
    { t: 'Playlists and favorites', items: [
      ['Create a playlist', 'Open <b>Playlists</b>, tap <b>+</b>, name it, then add songs from the song menu or the <b>Add songs</b> row.'],
      ['Reorder or remove songs', 'Open a playlist, tap <b>Edit</b>, then use the arrows to move songs or the cross to remove one. Removing a song never deletes it from your phone.'],
      ['Playlists from Goso Play', 'The <b>From Goso Play</b> section holds playlists we curate. A curated song plays only if the same song is on your phone.']] },
    { t: 'Updates and downloads', items: [
      ['Update Goso Play', 'When a new version is out, the app shows an update notice. Tap it to open the Download page, download the new APK and install it over the old one. Your account and playlists stay.'],
      ['Music and video downloads', 'The <b>Music & videos</b> page has free downloads we are allowed to share. Tap <b>Download</b> to save a file to your phone, then open it in Goso Play.']] },
    { t: 'Troubleshooting', items: [
      ['\u201CApp not installed\u201D or \u201Cinvalid package\u201D', '<ul><li>Check the file ends in <b>.apk</b>, not .aab or .zip.</li><li>Download it again on stable Wi-Fi, because a cut-off download is invalid.</li><li>Uninstall an older copy first, then install again.</li><li>Check your Android version meets the requirement on the Download page.</li></ul>'],
      ['My songs don\u2019t show up', 'Check that you allowed access to music and videos. Files in hidden folders or with unsupported formats may not appear. Close and reopen the app after adding new files.'],
      ['No sound or the equalizer does nothing', 'Turn the equalizer on, raise the phone volume, and try the Flat preset. If the problem stays, restart the app and tell us your phone model.'],
      ['I forgot my password', 'On the login screen tap <b>Forgot password?</b> and follow the link we email you.'],
      ['Delete my account', 'See the <a href="/delete-account">Delete your account</a> page.']] }
  ];

  function initLearn() {
    var box = $('#guide'), q = $('#q'), all = [];
    GUIDE.forEach(function (g) {
      var h = el('h2', { style: 'margin:30px 0 12px;font-size:22px', text: g.t }), grp = [];
      box.append(h);
      g.items.forEach(function (it) {
        var d = el('details', {}, el('summary', { text: it[0] }), el('div', { class: 'ans' }));
        $('.ans', d).innerHTML = it[1];
        box.append(d); grp.push(d);
        all.push({ d: d, h: h, g: grp, text: (it[0] + ' ' + $('.ans', d).textContent).toLowerCase() });
      });
    });
    q.addEventListener('input', function () {
      var s = q.value.trim().toLowerCase(), shown = {}, any = false;
      all.forEach(function (a) { var m = !s || a.text.indexOf(s) > -1; a.d.hidden = !m; if (m) { shown[a.h.textContent] = 1; any = true; if (s) a.d.open = true; } else a.d.open = false; });
      all.forEach(function (a) { a.h.hidden = !shown[a.h.textContent]; });
      $('#none').hidden = any;
    });
  }

  var LIC = { own: 'Made by Goso Play', cc0: 'Public domain (CC0)', 'cc-by': 'CC BY', licensed: 'Licensed to Goso Play' };
  function initLibrary() {
    var kind = 'audio', items = [], grid = $('#media');
    function draw() {
      var s = $('#q').value.trim().toLowerCase();
      grid.textContent = '';
      var list = items.filter(function (m) { return m.kind === kind && (!s || (m.title + ' ' + (m.artist || '')).toLowerCase().indexOf(s) > -1); });
      if (!list.length) { grid.append(el('div', { class: 'empty', text: 'Nothing here yet. Check back soon.' })); return; }
      list.forEach(function (m) {
        var ext = (m.file_url.split('?')[0].split('.').pop() || (kind === 'audio' ? 'mp3' : 'mp4'));
        var fname = (m.title || 'goso-play').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.' + ext;
        var cover = el('img', { class: 'cv', alt: '', loading: 'lazy', src: m.cover_url || 'assets/icon-512.png' });
        var player = m.kind === 'audio' ? el('audio', { controls: true, preload: 'none', src: m.file_url }) : el('video', { controls: true, preload: 'none', playsinline: true, src: m.file_url, poster: m.cover_url || '' });
        grid.append(el('article', { class: 'card' }, m.kind === 'audio' ? cover : null, player,
          el('div', {}, el('strong', { text: m.title }), el('div', { style: 'color:var(--mu);font-size:14px', text: m.artist || 'Goso Play' })),
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, el('span', { class: 'badge', text: LIC[m.license] || 'Free download' }), m.size_mb ? el('span', { style: 'color:var(--mu);font-size:13px', text: m.size_mb + ' MB' }) : null),
          m.credit ? el('div', { style: 'color:var(--mu);font-size:13px', text: 'Credit: ' + m.credit }) : null,
          el('a', { class: 'btn sm', href: dlUrl(m.file_url, fname), download: fname, rel: 'noopener', text: 'Download' })));
      });
    }
    document.querySelectorAll('.tab').forEach(function (t) { t.addEventListener('click', function () { kind = t.dataset.kind; document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === t); x.setAttribute('aria-pressed', String(x === t)); }); draw(); }); });
    $('#q').addEventListener('input', draw);
    getMedia().then(function (r) { items = r.list; if (r.demo) $('#demo').hidden = false; draw(); });
  }

  chrome();
  if (page === 'home') initHome();
  if (page === 'download') initDownload();
  if (page === 'releases') initReleases();
  if (page === 'learn') initLearn();
  if (page === 'library') initLibrary();
})();
