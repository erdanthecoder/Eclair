import { Link } from 'react-router-dom'

const UPDATED = '29 November 2026'

function Shell({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="legal">
      <div className="eyebrow">Last updated {UPDATED}</div>
      <h1>{title}</h1>
      <div className="card legal-body">{children}</div>
    </div>
  )
}

export function Privacy() {
  return (
    <Shell title={<>Privacy <em>Policy</em></>}>
      <p>Tədqiqat ("we") helps students learn and revise. This page explains what we collect, why, and the choices you have. We keep it short and plain on purpose.</p>
      <h2>What we collect</h2>
      <ul>
        <li><b>Account details:</b> your name and email address. If you sign in with Google, we receive your name, email address and profile picture from Google.</li>
        <li><b>What you create:</b> resources, notes, questions, flashcards, books, uploaded files and pictures, reviews and support messages.</li>
        <li><b>Study activity:</b> quiz results, how sure you said you were, flashcard progress, exam dates you add, and study time, so we can build your daily plan and memory map.</li>
        <li><b>Preferences:</b> your look mode and similar settings, stored in your own browser.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run your account and show your resources, plan, memory map and progress.</li>
        <li>To review public resources and keep Tədqiqat safe and useful.</li>
        <li>To answer your support messages.</li>
      </ul>
      <p>We do <b>not</b> sell your data, show ads, or use your private notes for advertising.</p>
      <h2>Who can see what</h2>
      <ul>
        <li><b>Private</b> resources and your study activity are visible only to you.</li>
        <li><b>Published</b> resources, your display name, picture, bio and badges are visible to signed-in Tədqiqat users.</li>
        <li>The Tədqiqat team can see what is needed to review public resources and answer support requests.</li>
      </ul>
      <h2>Services we use</h2>
      <p>Tədqiqat is built on trusted providers who process data on our behalf: <b>Supabase</b> (accounts, database and file storage), <b>Google Firebase</b> (Google sign-in and website hosting) and <b>GitHub</b> (website hosting).</p>
      <h2>Security</h2>
      <p>Data is sent over encrypted connections and protected by database-level access rules. You can turn on two-step verification with an authenticator app in Settings → Security.</p>
      <h2>Your choices</h2>
      <ul>
        <li>Edit your profile and delete your resources at any time.</li>
        <li>Ask us to export or delete your account and data through <Link to="/support">Tədqiqat Support</Link> (when signed in).</li>
      </ul>
      <h2>Young learners</h2>
      <p>If you are under 13, or under the minimum age for online services in your country, please use Tədqiqat only with a parent's or guardian's permission.</p>
      <h2>Changes</h2>
      <p>If we change this policy, we will update the date at the top of this page.</p>
    </Shell>
  )
}

export function Terms() {
  return (
    <Shell title={<>Terms of <em>Use</em></>}>
      <p>Welcome to Tədqiqat. By using it, you agree to these simple rules.</p>
      <h2>Your account</h2>
      <ul>
        <li>Keep your login safe. You are responsible for activity on your account.</li>
        <li>Give accurate information, and don't pretend to be someone else.</li>
      </ul>
      <h2>Your content</h2>
      <ul>
        <li>You own what you create. By publishing a resource, you allow Tədqiqat to show it to other users.</li>
        <li>Only upload content you have the right to share. Respect copyright: don't upload whole books or materials you don't have permission to share.</li>
        <li>Public resources are reviewed and may be declined or removed if they are inaccurate, unsafe or break these rules.</li>
      </ul>
      <h2>Be kind and honest</h2>
      <ul>
        <li>No harassment, hate, spam, cheating services or harmful content.</li>
        <li>Reviews should be honest and about the resource, not the person.</li>
      </ul>
      <h2>Badges and Go+</h2>
      <p>Teacher verified, Verified creator and Go+ badges are given at Tədqiqat's discretion and can be removed if misused. Paid features, when they launch, will have their own clear terms.</p>
      <h2>No guarantees</h2>
      <p>We work hard to make Tədqiqat accurate and reliable, but it is provided "as is". Always check important information with your teachers and official exam materials.</p>
      <h2>Changes</h2>
      <p>We may update these terms. If we do, we'll change the date at the top of this page.</p>
      <p>Questions? Visit the <Link to="/about">About</Link> page or contact <Link to="/support">Tədqiqat Support</Link>.</p>
    </Shell>
  )
}
