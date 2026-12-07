import { Link, useParams } from 'react-router';

import { usePageMeta } from '../../lib/meta';

function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="page-h"><div className="wrap"><h1>{title}</h1><p className="sub">{subtitle}</p></div></div>;
}

export function HomePage() {
  usePageMeta('Goso Play – your music player for Android', 'Play music and videos, shape the sound with a five-band equalizer, and organize playlists.');
  return (
    <main id="main-content">
      <section className="hero"><div className="wrap">
        <div className="hero-copy">
          <p className="pill">Your music player for Android</p>
          <h1>Your music.<br />Your moments.</h1>
          <p className="lead">A music and video player with a five-band equalizer, playlists, and one deep-violet Goso Night look.</p>
          <div className="cta"><Link className="btn" to="/download">Download for Android</Link><Link className="btn ghost" to="/learn">Learn how it works</Link></div>
        </div>
        <div className="phones" aria-label="Goso Play app screenshots">
          <img src="/assets/screenshot-1-library.jpg" alt="Goso Play music library" />
          <img src="/assets/screenshot-2-now-playing.jpg" alt="Goso Play now playing screen" />
          <img src="/assets/screenshot-3-equalizer.jpg" alt="Goso Play equalizer" />
        </div>
      </div></section>
      <section className="blk"><div className="wrap"><h2 className="t">Everything you need to listen</h2><p className="sub">Simple to use, and made to sound great.</p>
        <div className="grid">
          {[
            ['Your whole library', 'Find songs on your phone, with search, favorites, and a mini-player that stays with you.'],
            ['Videos your way', 'Rotate, change speed, fit or fill the screen, and lock the controls while you watch.'],
            ['Five-band equalizer', 'Shape the sound with presets, a custom EQ curve, and a bass control.'],
            ['Playlists', 'Create playlists, reorder songs, and explore picks curated by Goso Play.'],
            ['Sync with an account', 'Sign up to sync playlists and favorites, or use guest mode on your device.'],
            ['Goso Night', 'One deep-violet theme, designed for comfortable listening day or night.'],
          ].map(([title, copy]) => <article className="card" key={title}><h3>{title}</h3><p>{copy}</p></article>)}
        </div>
      </div></section>
      <section className="blk alt"><div className="wrap"><h2 className="t">Latest release</h2><p className="note">Release information will appear here when the website is connected to its Supabase project.</p><Link className="btn sm soft" to="/whats-new">All release notes</Link></div></section>
      <section className="blk"><div className="wrap"><h2 className="t">Get started in three steps</h2><ol className="steps"><li><div><b>Download</b><span>Get the latest APK from the Download page.</span></div></li><li><div><b>Install</b><span>Open the file and allow the install when Android asks.</span></div></li><li><div><b>Listen</b><span>Allow access to your music and videos, then tap a song.</span></div></li></ol><p className="cta"><Link className="btn" to="/download">Download Goso Play</Link><Link className="btn soft" to="/library">Free music &amp; videos</Link></p></div></section>
    </main>
  );
}

export function DownloadPage() {
  usePageMeta('Download Goso Play for Android', 'Download the latest verified Goso Play Android release and view installation instructions.');
  return <main id="main-content"><PageHeader title="Download Goso Play" subtitle="Always get the newest verified version here." /><section className="blk"><div className="wrap"><p className="note">No verified release is published yet. Please check back soon.</p><h2 className="t">How to install</h2><ol className="steps"><li><div><b>Download the APK</b><span>Tap the download button on your Android phone. The file name ends in .apk.</span></div></li><li><div><b>Allow the install</b><span>Open the file. If Android asks, allow installs from your browser or Files app for this one time.</span></div></li><li><div><b>Tap Install</b><span>Only install APKs you have verified and trust.</span></div></li></ol></div></section></main>;
}

export function ReleasesPage() {
  usePageMeta("What's new | Goso Play", 'Verified Goso Play Android release notes and version history.');
  return <main id="main-content"><PageHeader title="What's new" subtitle="Release notes for Goso Play on Android." /><section className="blk"><div className="wrap"><p className="empty">No published releases are available yet.</p></div></section></main>;
}

export function LearnPage() {
  usePageMeta('Learn Goso Play', 'Guides for installing Goso Play and using music, video, equalizer, and playlists.');
  return <main id="main-content"><PageHeader title="Learn Goso Play" subtitle="Quick answers to help you get listening." /><section className="blk"><div className="wrap"><h2 className="t">Getting started</h2><details><summary>Install Goso Play</summary><p className="answer">Download a verified APK on your Android phone, open it, and follow Android's installation prompts.</p></details><details><summary>Play music and videos</summary><p className="answer">Allow access to your device media, then open Songs or Videos and select an item.</p></details><details><summary>Use the equalizer</summary><p className="answer">Open Equalizer, enable it, adjust the five bands, and choose a preset.</p></details><p className="sub">More guides: <Link to="/learn/install">Installation</Link>, <Link to="/learn/permissions">Permissions</Link>, <Link to="/learn/music">Music</Link>, <Link to="/learn/video">Video</Link>, <Link to="/learn/equalizer">Equalizer</Link>, <Link to="/learn/playlists">Playlists</Link>, <Link to="/learn/accounts">Accounts</Link>, <Link to="/learn/updates">Updates</Link>, <Link to="/learn/troubleshooting">Troubleshooting</Link>.</p></div></section></main>;
}

export function LearnArticlePage() {
  const { slug } = useParams();
  const title = slug ? slug.replace(/^./, (character) => character.toUpperCase()) : 'Guide';
  usePageMeta(`${title} guide | Goso Play`, `Learn about ${title.toLowerCase()} in Goso Play.`);
  return <main id="main-content"><PageHeader title={title} subtitle="Goso Play guide." /><section className="blk"><div className="wrap prose"><p>This guide is being prepared.</p><Link to="/learn">Back to all guides</Link></div></section></main>;
}

export function LibraryPage() {
  usePageMeta('Free music and videos | Goso Play', 'Explore media shared by Goso Play.');
  return <main id="main-content"><PageHeader title="Music & videos" subtitle="Listen, explore, and download media shared by Goso Play." /><section className="blk"><div className="wrap"><p className="empty">No downloads are available yet. Check back soon.</p></div></section></main>;
}

const legalCopy = {
  privacy: { title: 'Privacy Policy', description: 'Learn how Goso Play handles account information, device media, and optional cloud features.', paragraphs: ['Goso Play handles account information and optional cloud features through Supabase. Device music and video remain on your phone.', 'When you create an account, you provide an email address, name, and gender. Signed-in features may store playlists, favorites, playback history, playback preferences, and equalizer presets.', 'Media-library access is used to display and play audio and video on your device. Media files are not uploaded. Signed-in cloud playback can sync track metadata and playback history.', 'To request account deletion or ask about your information, use the Delete your account page or contact support.'] },
  terms: { title: 'Terms and Conditions', description: 'Terms for using Goso Play.', paragraphs: ['Use Goso Play in accordance with applicable laws and respect the rights in your media.', 'Some features depend on your device, permissions, network connection, and third-party services.'] },
  'delete-account': { title: 'Delete your account', description: 'How to request deletion of your Goso Play account and associated cloud data.', paragraphs: ['Account deletion is not yet available from this website or the app. Contact support to request deletion; the support contact will be configured before this page is published.', 'Local music and video files are stored on your device and are not deleted by an account request.'] },
} satisfies Record<string, { title: string; description: string; paragraphs: string[] }>;

export function LegalPage({ type }: { type: keyof typeof legalCopy }) {
  const content = legalCopy[type];
  usePageMeta(`${content.title} | Goso Play`, content.description);
  return <main id="main-content"><PageHeader title={content.title} subtitle="Goso Play" /><section className="blk"><div className="wrap prose">{content.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div></section></main>;
}

export function SupportPage() {
  usePageMeta('Support | Goso Play', 'Get help with Goso Play.');
  return <main id="main-content"><PageHeader title="Support" subtitle="Get help with Goso Play." /><section className="blk"><div className="wrap prose"><p>Contact support will be available when the production support address is configured.</p></div></section></main>;
}

export function NotFoundPage() {
  usePageMeta('Page not found | Goso Play', 'This Goso Play page could not be found.', true);
  return <main id="main-content"><PageHeader title="Page not found" subtitle="That page may have moved or no longer exists." /><section className="blk"><div className="wrap"><Link className="btn" to="/">Return home</Link></div></section></main>;
}
