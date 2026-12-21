import Link from 'next/link';
import LegalPage from '../components/common/LegalPage';

export default function Terms() {
  return (
    <LegalPage
      title="Terms & Conditions"
      description="The rules for using Visit Zimbabwe: tourism information, enquiries and reservations, accounts, acceptable use, liability and governing law."
      sections={[
        { id: 'acceptance', label: '1. Acceptance and about us' },
        { id: 'service', label: '2. What this service is, and what it is not' },
        { id: 'accounts', label: '3. Accounts' },
        { id: 'acceptable-use', label: '4. Acceptable use' },
        { id: 'enquiries', label: '5. Enquiries, reservations and payments' },
        { id: 'content', label: '6. Content and intellectual property' },
        { id: 'disclaimers', label: '7. Information, links and disclaimers' },
        { id: 'changes', label: '8. Changes, governing law and contact' },
      ]}
    >

        <div className="space-y-10">
          <section>
            <h2 id="acceptance">1. Acceptance and about us</h2>
            <p>
              By using the site you accept these terms; if you do not, please
              stop using it. We run this informational tourism website for
              Zimbabwe from Harare, Zimbabwe. Contact us at{' '}
              <a href="mailto:info@zimbabwetourism.net">
                info@zimbabwetourism.net
              </a>{' '}
              or through the <Link href="/contact">contact form</Link>.
            </p>
          </section>

          <section>
            <h2 id="service">2. What this service is, and what it is not</h2>
            <p>
              We publish information about Zimbabwean destinations, attractions,
              tours, events and travel practicalities, with maps and guides. We
              are not a travel agency or tour operator. For some tours,
              signed-in travellers can make a reservation request online. The
              site records the selected departure, party size and price snapshot
              and may hold places for a short period before our team confirms
              the booking by email. Online payments for a reservation are
              started through a third-party payment provider.
            </p>
            <ul>
              <li>Listings, articles, maps and guide content.</li>
              <li>
                Online reservation requests for tours with published
                departures, plus email enquiries for other tours and the contact
                form.
              </li>
              <li>
                An optional account that keeps a signed-in session, booking
                history and reviews.
              </li>
            </ul>
            <p>
              An online reservation is a request to book, not a confirmed
              contract. A place is only confirmed once we tell you, and places
              may be released when the hold shown in your account expires. Any
              arrangement with a supplier is a contract with them.
            </p>
          </section>

          <section>
            <h2 id="accounts">3. Accounts</h2>
            <p>
              An account needs a username, an email address and a password; our
              API stores the password only as a hash. Signing in sets the cookies
              in the <Link href="/cookies">Cookie Policy</Link>. Keep your
              password confidential and tell us promptly if someone else may have
              access, as you are responsible for activity through your account.
            </p>
            <ul>
              <li>Give accurate details and do not impersonate anyone.</li>
              <li>
                We may suspend an account that breaks these terms or puts the
                site or other visitors at risk.
              </li>
              <li>
                You can ask us to close your account; account data is covered by
                the <Link href="/privacy">Privacy Policy</Link>.
              </li>
            </ul>
          </section>

          <section>
            <h2 id="acceptable-use">4. Acceptable use</h2>
            <p>Use the site for lawful, personal travel research. Do not:</p>
            <ul>
              <li>break Zimbabwean law or plan anything harmful;</li>
              <li>scrape content at scale or resell data without permission;</li>
              <li>
                send spam or misleading enquiries, or use the forms to advertise;
              </li>
              <li>impersonate anyone, or bypass security or rate limits;</li>
              <li>upload malware, interfere with the site, or send abuse.</li>
            </ul>
            <p>We may block access and report serious misuse to the authorities.</p>
          </section>

          <section>
            <h2 id="enquiries">5. Enquiries, reservations and payments</h2>
            <p>
              The forms and booking flow email our team through a transactional
              email provider. Sending an email enquiry does not create a
              booking, hold a place or fix a price. A reservation request creates
              a booking record, may hold places for a limited period and
              records the price shown at the time you reserve. Online payments
              are completed through a third-party payment provider; we do not
              store card details. We never ask for card numbers, passwords or
              identity documents through the site; never send them, and treat
              unexpected requests for money as suspicious.
            </p>
            <p>
              The cancellation window and refund percentage shown in your booking
              record apply to amounts paid. Cancelling releases any held places.
              Any online payment, payment arranged directly with our team and
              any resulting refund are handled according to that booking record.
            </p>
          </section>

          <section>
            <h2 id="content">6. Content and intellectual property</h2>
            <p>
              The text, photographs, maps, layout and logos here are ours or used
              under licence. You may print pages for personal, non-commercial trip
              planning and quote short extracts with a link back. Do not
              republish or sell our content, or use it to populate another
              service, without our written permission. If you believe something
              here infringes your rights, email us with the details.
            </p>
          </section>

          <section>
            <h2 id="disclaimers">7. Information, links and disclaimers</h2>
            <p>
              Listings change quickly and some come from suppliers, so confirm
              essentials before you pay. Maps, coordinates and distances are
              approximate and not for navigation or rescue. Articles are general
              information, not professional advice: check official sources for
              visas, health and security. Links to other sites are for
              convenience; their terms and privacy practices apply.
            </p>
            <p>
              The site is provided &ldquo;as is&rdquo; and &ldquo;as
              available&rdquo;. To the extent the law allows, we do not promise
              that it will be uninterrupted, error-free or free of harmful code,
              or that its information is complete, and nothing on it guarantees
              the safety or quality of a supplier, tour or destination.
            </p>
            <h3>Limitation of liability</h3>
            <p>
              To the extent permitted by the laws of Zimbabwe, we are not liable
              for indirect or consequential loss, loss of profit or opportunity,
              or losses from travel arrangements or reliance on site content.
              Because the site is free, our total liability is limited to the
              maximum the law allows. Nothing here excludes liability for fraud,
              for death or personal injury caused by negligence, or for anything
              that cannot lawfully be excluded.
            </p>
          </section>

          <section>
            <h2 id="changes">8. Changes, governing law and contact</h2>
            <p>
              We may update these terms; the new version will be posted here with
              a new date, and continuing to use the site means you accept it.
              These terms are governed by the laws of Zimbabwe, and the courts of
              Zimbabwe have exclusive jurisdiction over disputes. Please email us
              first so that we can try to resolve it informally.
            </p>
            <p>
              Questions can be sent to{' '}
              <a href="mailto:info@zimbabwetourism.net">
                info@zimbabwetourism.net
              </a>
              ; we are based in Harare, Zimbabwe.
            </p>
          </section>
        </div>
    </LegalPage>
  );
}
