import Link from 'next/link';
import PageTemplate from '../components/common/PageTemplate/PageTemplate';

export default function Cookies() {
  return (
    <PageTemplate
      title="Cookie Policy"
      description="The three first-party cookies Visit Zimbabwe uses to keep you signed in, how long they last, and how to manage or delete them."
    >
      <div className="prose prose-lg dark:prose-invert max-w-none">
        {/* Page header, matching the existing legal page layout */}
        <div className="flex h-auto w-full flex-col items-center justify-center rounded-lg bg-gray-900 py-6 md:h-56">
          <div className="flex flex-col items-center gap-y-3 px-6 py-5 text-center">
            <h1 className="mb-0 text-4xl font-bold text-white md:text-6xl">
              COOKIE POLICY
            </h1>
            <p className="text-sm text-gray-300 sm:text-base">
              Last updated: 13 December 2026
            </p>
          </div>
        </div>

        <div className="mt-10 space-y-10">
          <p>
            This policy explains how this site uses cookies. It should be read
            with our <Link href="/privacy">Privacy Policy</Link>, which covers the
            personal data we handle more generally.
          </p>

          <section>
            <h2>1. What cookies are</h2>
            <p>
              A cookie is a small text file that a website asks your browser to
              store and sends back on later requests, so the site can remember
              something between page loads. First-party cookies are set by this
              site; third-party cookies come from another domain whose content
              appears on a page.
            </p>
            <p>
              This site keeps no personal data in local or session storage;
              everything is in the cookies below.
            </p>
          </section>

          <section>
            <h2>2. Cookies we set</h2>
            <p>
              These three first-party cookies are set only when you sign in, and
              removed when you sign out.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  First-party cookies set by this site after sign-in
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Purpose</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Type</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>jwt</code></td>
                    <td>Access token that authenticates API requests.</td>
                    <td>About 30 minutes</td>
                    <td>Strictly necessary</td>
                  </tr>
                  <tr>
                    <td><code>refresh</code></td>
                    <td>Refresh token used to get a new access token.</td>
                    <td>30 days</td>
                    <td>Strictly necessary</td>
                  </tr>
                  <tr>
                    <td><code>user</code></td>
                    <td>Account id, username, email and role, for display.</td>
                    <td>30 days</td>
                    <td>Strictly necessary</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              All three use a path of <code>/</code> and <code>SameSite=Lax</code>,
              and carry the <code>Secure</code> attribute when the site runs in
              production.
            </p>
          </section>

          <section>
            <h2>3. Why they are strictly necessary</h2>
            <p>
              The site cannot keep you signed in without these cookies. They do
              not track you across other websites, build a profile or feed
              advertising. Because they provide the session you ask for, they need
              no consent banner; you can still block or delete them in your
              browser.
            </p>
          </section>

          <section>
            <h2>4. No advertising or tracking cookies</h2>
            <p>
              We set no advertising, social media or cross-site tracking cookies
              and run no advertising pixels. Optional analytics and error
              reporting work only when the deployment configures an endpoint; if
              configured, they send performance and failure reports, and any
              cookies that endpoint sets are controlled by its provider.
            </p>
          </section>

          <section>
            <h2>5. Third-party content</h2>
            <p>
              Pages load Mapbox maps, Cloudinary images and video, and are hosted
              by Vercel. Those providers receive your IP address and basic request
              data; we do not control any cookies they set, and their own policies
              apply.
            </p>
          </section>

          <section>
            <h2>6. How to manage or delete cookies</h2>
            <p>
              You can view, block and delete cookies in your browser settings;
              menu names vary, but look under:
            </p>
            <ul>
              <li><strong>Chrome:</strong> Privacy and security, Delete browsing data.</li>
              <li><strong>Safari:</strong> Privacy, Manage Website Data.</li>
              <li><strong>Firefox:</strong> Privacy &amp; Security, Cookies and Site Data.</li>
              <li><strong>Edge:</strong> Cookies and site permissions.</li>
            </ul>
            <p>
              Blocking the <code>jwt</code>, <code>refresh</code> or{' '}
              <code>user</code> cookie signs you out; signing in again sets them
              again. Clearing all cookies also removes preferences on other sites.
            </p>
          </section>

          <section>
            <h2>7. Changes</h2>
            <p>
              If we add cookies or change how these are used, we will update this
              page and the date above so that the table matches what the site sets.
            </p>
          </section>

          <section>
            <h2>8. Contact</h2>
            <p>
              Questions about cookies can be sent to{' '}
              <a href="mailto:info@zimbabwetourism.net">info@zimbabwetourism.net</a>.
              We are based in Harare, Zimbabwe. See also our{' '}
              <Link href="/terms">Terms &amp; Conditions</Link> and{' '}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </section>
        </div>
      </div>
    </PageTemplate>
  );
}
