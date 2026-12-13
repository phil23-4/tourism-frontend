import Link from 'next/link';
import PageTemplate from '../components/common/PageTemplate/PageTemplate';

export default function Privacy() {
  return (
    <PageTemplate
      title="Privacy Policy"
      description="What personal data Visit Zimbabwe collects, why we use it, who we share it with, how long we keep it and the rights you have."
    >
      <div className="prose prose-lg dark:prose-invert max-w-none">
        {/* Page header, matching the existing legal page layout */}
        <div className="flex h-auto w-full flex-col items-center justify-center rounded-lg bg-gray-900 py-6 md:h-56">
          <div className="flex flex-col items-center gap-y-3 px-6 py-5 text-center">
            <h1 className="mb-0 text-4xl font-bold text-white md:text-6xl">
              PRIVACY POLICY
            </h1>
            <p className="text-sm text-gray-300 sm:text-base">Last updated: 13 December 2026</p>
          </div>
        </div>

        <div className="mt-10 space-y-10">
          <p>
            This policy explains what personal data this Zimbabwe tourism website
            collects, why we use it and what you can do about it. It covers this
            site only; linked operator sites have their own policies.
          </p>

          <section>
            <h2>1. Who we are</h2>
            <p>
              We run this site from Harare, Zimbabwe and decide how the data below
              is used, so we are its controller. Privacy questions:{' '}
              <a href="mailto:info@zimbabwetourism.net">info@zimbabwetourism.net</a>.
            </p>
          </section>

          <section>
            <h2>2. Personal data we collect</h2>
            <h3>Account data</h3>
            <p>
              Your username, email address and password hash (never the plain one),
              plus the sign-in cookies described below.
            </p>
            <h3>Enquiry and contact data</h3>
            <p>
              The name, email, subject and message you submit, plus your IP
              address, used to rate-limit the form. Messages reach us by email.
            </p>
            <h3>Technical and log data</h3>
            <p>
              IP address, browser and device type, pages requested, timestamps and
              error details in hosting and API logs, plus performance reports where
              configured.
            </p>
            <h3>Location data</h3>
            <p>
              Only if you press &ldquo;use my location&rdquo;: coordinates stay in
              your browser to calculate distances; we do not store them or send
              them to our API.
            </p>
          </section>

          <section>
            <h2>3. How and why we use it</h2>
            <ul>
              <li>To run your account and keep you signed in.</li>
              <li>To answer your enquiry or message.</li>
              <li>To protect the forms and site from spam and abuse.</li>
              <li>To diagnose errors and measure performance.</li>
              <li>To meet legal obligations.</li>
              <li>Never to advertise to you or sell your data.</li>
            </ul>
          </section>

          <section>
            <h2>4. Our legal bases</h2>
            <ul>
              <li><strong>Contract:</strong> account data you asked us to process.</li>
              <li><strong>Legitimate interests:</strong> enquiries and security.</li>
              <li><strong>Consent:</strong> location, and optional analytics.</li>
              <li><strong>Legal obligation:</strong> data the law says we must keep.</li>
            </ul>
          </section>

          <section>
            <h2>5. Cookies</h2>
            <p>
              Signing in sets three strictly necessary first-party cookies (
              <code>jwt</code>, <code>refresh</code> and <code>user</code>) that
              keep you signed in. We set no advertising or cross-site tracking
              cookies; the <Link href="/cookies">Cookie Policy</Link> gives each
              one&apos;s purpose and duration.
            </p>
          </section>

          <section>
            <h2>6. Who we share data with</h2>
            <p>We share data only with the providers that run this site:</p>
            <ul>
              <li>our tourism API, which stores accounts and lists tours;</li>
              <li>our email provider, which sends enquiry messages by SMTP;</li>
              <li>Mapbox, which serves the interactive maps;</li>
              <li>Cloudinary, which delivers images and video;</li>
              <li>Vercel, which hosts the site and keeps request logs.</li>
            </ul>
            <p>Each gets only what it needs; we do not sell data or share it for ads.</p>
          </section>

          <section>
            <h2>7. How long we keep it</h2>
            <ul>
              <li>Account details while open, plus a short backup and log tail.</li>
              <li>Enquiries as long as needed to answer and record them.</li>
              <li>Logs for the period set by our hosting provider.</li>
              <li>Cookies per the <Link href="/cookies">Cookie Policy</Link>, or on sign-out.</li>
            </ul>
          </section>

          <section>
            <h2>8. Security</h2>
            <p>
              The site uses HTTPS, passwords are hashed, auth cookies use
              SameSite=Lax and Secure in production, and the forms are rate
              limited. Access is limited, but no system is perfectly secure; use a
              strong password and tell us of any problem.
            </p>
          </section>

          <section>
            <h2>9. Your rights</h2>
            <p>
              You can ask for a copy of your data, have it corrected or deleted,
              restrict or object to its use, withdraw consent, or ask for it in a
              portable format. Email us with the account or enquiry concerned; we
              may verify your identity and reply within the period the law
              requires. You may also complain to Zimbabwe&rsquo;s data protection
              regulator.
            </p>
          </section>

          <section>
            <h2>10. Children</h2>
            <p>
              The site is intended for adults planning travel; accounts are not for
              under-18s, and we do not knowingly collect their data. If you think a
              child sent us personal data, contact us and we will delete it.
            </p>
          </section>

          <section>
            <h2>11. International transfers</h2>
            <p>
              Some providers may process data outside Zimbabwe, so we transfer only
              what the service needs and rely on the safeguards they offer.
            </p>
          </section>

          <section>
            <h2>12. Changes and contact</h2>
            <p>
              We may update this policy as the site changes; the current version is
              always here with a new date. Privacy questions:{' '}
              <a href="mailto:info@zimbabwetourism.net">info@zimbabwetourism.net</a>.
            </p>
          </section>
        </div>
      </div>
    </PageTemplate>
  );
}
