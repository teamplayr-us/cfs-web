import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { CONTACT_EMAIL } from "@/data/links";
import { REFUND_POLICY } from "@/lib/policy";

export const metadata: Metadata = {
  title: "Terms & Privacy | College Flag Showcase Series",
  description:
    "Terms of service and privacy policy for collegeflagshowcase.com and College Flag Showcase Series event registration.",
};

const UPDATED = "December 11, 2026";

export default function TermsPage() {
  const email = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">College Flag Showcase Series</span>
            <h1 className="reg-title">Terms &amp; Privacy</h1>
            <p>Last updated {UPDATED}.</p>
          </div>
          <div className="reg-card">
            <div className="waiver-text">
              <section>
                <h2>Terms of Service</h2>
                <h3>1. Using this site</h3>
                <p>
                  These terms apply to collegeflagshowcase.com and to registration for
                  College Flag Showcase Series events. By using the site or registering,
                  you agree to them.
                </p>
                <h3>2. Registration</h3>
                <p>
                  Athletes are registered by a parent or legal guardian, who also signs
                  the <a href="/waiver">participant waiver</a>. The information you give
                  us must be accurate.
                </p>
                <h3>3. Payments and cancellations</h3>
                <p>
                  Payments are processed by Stripe. Prices and discounts are shown at
                  checkout. {REFUND_POLICY}
                </p>
                <h3>4. Event changes</h3>
                <p>
                  Event dates, times, venues, and schedules may change. We will email
                  registered families about significant changes.
                </p>
                <h3>5. Changes to these terms</h3>
                <p>
                  We may update these terms. The date at the top of this page shows the
                  current version.
                </p>
              </section>
              <section>
                <h2>Privacy Policy</h2>
                <h3>What we collect</h3>
                <p>
                  Information entered at registration, including the athlete&apos;s name,
                  date of birth, grad year, positions, club team, hometown, social media
                  handle, shirt size, and medical notes, plus parent or guardian and
                  emergency contact details. We also collect event results, photos, and
                  video, and contact details for college and club coaches. Card details
                  are handled by Stripe; we do not receive card numbers.
                </p>
                <h3>How we use it</h3>
                <p>
                  To run our events, communicate with families and coaches, and help
                  athletes get seen by college programs.
                </p>
                <h3>Who we share it with</h3>
                <ul>
                  <li>College coaches credentialed for our events, for recruiting.</li>
                  <li>Club coaches, if you join the guest player pool.</li>
                  <li>
                    Our partners, including event partners and sponsors we work with to
                    run events and support athletes.
                  </li>
                  <li>
                    Service providers that help us operate, such as payment processing,
                    email, and data hosting.
                  </li>
                  <li>When required by law.</li>
                </ul>
                <p>Medical notes are used for athlete safety and are not shared with coaches.</p>
                <h3>Athletes under 18</h3>
                <p>
                  Information about athletes under 18 is provided by a parent or legal
                  guardian, who consents to its use as described here.
                </p>
                <h3>Your choices</h3>
                <p>
                  To update or delete your information, leave the guest player pool, or
                  stop receiving emails, email {email}.
                </p>
              </section>
            </div>
            <p className="reg-fineprint">Questions? Email {email}.</p>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
