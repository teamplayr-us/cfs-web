import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import TeamInfoForm from "@/components/TeamInfoForm";
import { CONTACT_EMAIL } from "@/data/links";
import { findTeamLink, listTeamAthletes } from "@/lib/teamLinks";

// Club coaches' private team page: add each athlete's high school, height
// and GPA for the College Coach Hub. Link comes from Airtable "Team Links".

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Team Athlete Info | College Flag Showcase Series",
  robots: { index: false, follow: false },
};

const EYEBROW = "College Flag Showcase – Dallas · Dec 11–13, 2026";

export default async function TeamInfoPage({ params }: { params: { token: string } }) {
  const link = await findTeamLink(decodeURIComponent(params.token)).catch(() => null);
  const athletes = link ? await listTeamAthletes(link).catch(() => null) : null;

  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">{EYEBROW} · For club coaches</span>
            <h1 className="reg-title">{link ? link.team : "Team Athlete Info"}</h1>
            {link && athletes ? (
              <p>
                Add each athlete&apos;s high school, height, GPA and positions. College
                coaches at the event see it on her card in the College Coach
                Hub. Everything saves as you go. Leave anything you don&apos;t
                know blank.
              </p>
            ) : (
              <p>
                This link isn&apos;t working. Write to us at{" "}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> and
                we&apos;ll send a new one.
              </p>
            )}
          </div>
          {link && athletes && (
            <TeamInfoForm token={decodeURIComponent(params.token)} athletes={athletes} />
          )}
          <p className="reg-fineprint pool-foot">
            Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </div>
      </section>
      <Footer />
    </>
  );
}
