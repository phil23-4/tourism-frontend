import Link from 'next/link';
import LegalPage from '../components/common/LegalPage';

export default function Cookies() {
  return (
    <LegalPage
      title="Cookie Policy"
      description="The three first-party cookies Visit Zimbabwe uses to keep you signed in, how long they last, and how to manage or delete them."
      sections={[
        { id: 'what-cookies-are', label: '1. What cookies are' },
        { id: 'cookies-we-set', label: '2. Cookies we set' },
        { id: 'strictly-necessary', label: '3. Why they are strictly necessary' },
        { id: 'no-tracking', label: '4. No advertising or tracking cookies' },
        { id: 'third-party', label: '5. Third-party content' },
        { id: 'manage-cookies', label: '6. How to manage or delete cookies' },
        { id: 'changes', label: '7. Changes' },
        { id: 'contact', label: '8. Contact' },
      ]}
    >

        <div className="space-y-10">
          <p>
            This policy explains how this site uses cookies. It should be read
            with our <Link href="/privacy">Privacy Policy</Link>, which covers the
            personal data we handle more generally.
          </p>

          <section>
            <h2 id="what-cookies-are">1. What cookies are</h2>
            <p>
              A cookie is a small text file that a website asks your browser to
              store and sends back on later requests, so the site can remember
              something between page loads. First-party cookies are set by this
              site; third-party cookies come from another domain whose content
              appears on a page.
            </p>
            <p>
              We keep your cookie choice in local storage. If live chat is
              enabled, the chat widget may also use cookies and local storage as
              described below.
            </p>
          </section>

          <section>
            <h2 id="cookies-we-set">2. Cookies we set</h2>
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
            <p>
              When live chat is enabled, the Channel Talk widget (provided by
              Channel.io) may set its own cookies or local-storage entries to
              identify the browser and keep a conversation between pages and
              visits. These are functional chat storage, not advertising. When
              you are signed in, the chat is linked to your account and your
              display name and email address are shared with Channel. Channel
              processes this data under its own{' '}
              <a
                href="https://channel.io/us/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline underline-offset-4"
              >
                privacy policy
              </a>
              .
            </p>
          </section>

          <section>
            <h2 id="strictly-necessary">3. Why they are strictly necessary</h2>
            <p>
              The site cannot keep you signed in without these cookies. They do
              not track you across other websites, build a profile or feed
              advertising. Because they provide the session you ask for, they need
              no consent banner; you can still block or delete them in your
              browser.
            </p>
          </section>

          <section>
            <h2 id="no-tracking">4. No advertising or tracking cookies</h2>
            <p>
              We set no advertising, social media or cross-site tracking cookies
              and run no advertising pixels. Optional analytics and error
              reporting work only when the deployment configures an endpoint; if
              configured, they send performance and failure reports, and any
              cookies that endpoint sets are controlled by its provider.
            </p>
          </section>

          <section>
            <h2 id="third-party">5. Third-party content</h2>
            <p>
              Pages load Mapbox maps, Cloudinary images and video, the Channel
              Talk chat widget when chat is enabled, and are hosted by Vercel.
              Those providers may set cookies and receive your IP address and
              basic request data; we do not control any cookies they set, and
              their own policies apply.
            </p>
          </section>

          <section>
            <h2 id="manage-cookies">6. How to manage or delete cookies</h2>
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
            <h2 id="changes">7. Changes</h2>
            <p>
              If we add cookies or change how these are used, we will update this
              page and the date above so that the table matches what the site sets.
            </p>
          </section>

          <section>
            <h2 id="contact">8. Contact</h2>
            <p>
              Questions about cookies can be sent to{' '}
              <a href="mailto:info@zimbabwetourism.net">info@zimbabwetourism.net</a>.
              We are based in Harare, Zimbabwe. See also our{' '}
              <Link href="/terms">Terms &amp; Conditions</Link> and{' '}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>
          </section>
        </div>
    </LegalPage>
  );
}
