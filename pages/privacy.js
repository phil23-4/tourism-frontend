import Link from 'next/link';
import LegalPage from '../components/common/LegalPage';

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="What personal data Visit Zimbabwe collects, why we use it, who we share it with, how long we keep it and the rights you have."
      sections={[
        { id: 'who-we-are', label: '1. Who we are' },
        { id: 'data-we-collect', label: '2. Personal data we collect' },
        { id: 'how-we-use', label: '3. How and why we use it' },
        { id: 'legal-bases', label: '4. Our legal bases' },
        { id: 'cookies', label: '5. Cookies' },
        { id: 'sharing', label: '6. Who we share data with' },
        { id: 'retention', label: '7. How long we keep it' },
        { id: 'security', label: '8. Security' },
        { id: 'rights', label: '9. Your rights' },
        { id: 'children', label: '10. Children' },
        { id: 'transfers', label: '11. International transfers' },
        { id: 'changes', label: '12. Changes and contact' },
      ]}
    >

        <div className="space-y-10">
          <p>
            This policy explains what personal data this Zimbabwe tourism website
            collects, why we use it and what you can do about it. It covers this
            site only; linked operator sites have their own policies.
          </p>

          <section>
            <h2 id="who-we-are">1. Who we are</h2>
            <p>
              We run this site from Harare, Zimbabwe and decide how the data below
              is used, so we are its controller. Privacy questions:{' '}
              <a href="mailto:info@zimbabwetourism.net">info@zimbabwetourism.net</a>.
            </p>
          </section>

          <section>
            <h2 id="data-we-collect">2. Personal data we collect</h2>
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
            <h3>Booking data</h3>
            <p>
              The tour, departure date, party size, total price, booking and
              payment status, optional notes, cancellation details and the
              account it belongs to. These records are managed by our tourism
              API and used to hold places and communicate about the booking.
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
            <h2 id="how-we-use">3. How and why we use it</h2>
            <ul>
              <li>To run your account and keep you signed in.</li>
              <li>To answer your enquiry or message.</li>
              <li>To manage bookings, holds, cancellations and related emails.</li>
              <li>To protect the forms and site from spam and abuse.</li>
              <li>To diagnose errors and measure performance.</li>
              <li>To meet legal obligations.</li>
              <li>Never to advertise to you or sell your data.</li>
            </ul>
          </section>

          <section>
            <h2 id="legal-bases">4. Our legal bases</h2>
            <ul>
              <li><strong>Contract:</strong> account and booking data needed to manage your account and reservations.</li>
              <li><strong>Legitimate interests:</strong> enquiries and security.</li>
              <li><strong>Consent:</strong> location, and optional analytics.</li>
              <li><strong>Legal obligation:</strong> data the law says we must keep.</li>
            </ul>
          </section>

          <section>
            <h2 id="cookies">5. Cookies</h2>
            <p>
              Signing in sets three strictly necessary first-party cookies (
              <code>jwt</code>, <code>refresh</code> and <code>user</code>) that
              keep you signed in. We set no advertising or cross-site tracking
              cookies; the <Link href="/cookies">Cookie Policy</Link> gives each
              one&apos;s purpose and duration. If live chat is enabled, the
              Channel Talk widget may also use cookies or local storage to keep
              your conversation between pages.
            </p>
          </section>

          <section>
            <h2 id="sharing">6. Who we share data with</h2>
            <p>We share data only with the providers that run this site:</p>
            <ul>
              <li>our tourism API, which stores accounts, profiles, bookings, reviews and tour listings;</li>
              <li>our email provider, which sends enquiry and booking messages by SMTP;</li>
              <li>Mapbox, which serves the interactive maps;</li>
              <li>Cloudinary, which delivers images and video;</li>
              <li>
                Channel Talk (Channel.io), which provides the live-chat widget and
                handles the conversations you start; it receives your chat
                messages and, when you are signed in, your member id, display
                name and email address;
              </li>
              <li>Vercel, which hosts the site and keeps request logs.</li>
            </ul>
            <p>Each gets only what it needs; we do not sell data or share it for ads.</p>
          </section>

          <section>
            <h2 id="retention">7. How long we keep it</h2>
            <ul>
              <li>Account details while open, plus a short backup and log tail.</li>
              <li>Booking records while needed to manage your trip and for accounting, legal and dispute-handling obligations.</li>
              <li>Enquiries as long as needed to answer and record them.</li>
              <li>Logs for the period set by our hosting provider.</li>
              <li>Cookies per the <Link href="/cookies">Cookie Policy</Link>, or on sign-out.</li>
            </ul>
          </section>

          <section>
            <h2 id="security">8. Security</h2>
            <p>
              The site uses HTTPS, passwords are hashed, auth cookies use
              SameSite=Lax and Secure in production, and the forms are rate
              limited. Access is limited, but no system is perfectly secure; use a
              strong password and tell us of any problem.
            </p>
          </section>

          <section>
            <h2 id="rights">9. Your rights</h2>
            <p>
              You can ask for a copy of your data, have it corrected or deleted,
              restrict or object to its use, withdraw consent, or ask for it in a
              portable format. Email us with the account, booking or enquiry concerned; we
              may verify your identity and reply within the period the law
              requires. You may also complain to Zimbabwe&rsquo;s data protection
              regulator.
            </p>
          </section>

          <section>
            <h2 id="children">10. Children</h2>
            <p>
              The site is intended for adults planning travel; accounts are not for
              under-18s, and we do not knowingly collect their data. If you think a
              child sent us personal data, contact us and we will delete it.
            </p>
          </section>

          <section>
            <h2 id="transfers">11. International transfers</h2>
            <p>
              Some providers may process data outside Zimbabwe, so we transfer only
              what the service needs and rely on the safeguards they offer.
            </p>
          </section>

          <section>
            <h2 id="changes">12. Changes and contact</h2>
            <p>
              We may update this policy as the site changes; the current version is
              always here with a new date. Privacy questions:{' '}
              <a href="mailto:info@zimbabwetourism.net">info@zimbabwetourism.net</a>.
            </p>
          </section>
        </div>
    </LegalPage>
  );
}
