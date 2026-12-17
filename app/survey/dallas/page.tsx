import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import AthleteSurveyForm from "@/components/AthleteSurveyForm";

export const metadata: Metadata = {
  title: "College Coach Check-In — College Flag Showcase – Dallas | College Flag Showcase Series",
  description: "Tell us whether your athlete has heard from college coaches since College Flag Showcase – Dallas.",
  robots: { index: false, follow: false },
};

export default function DallasSurveyPage() {
  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">College Flag Showcase &ndash; Dallas &middot; Dec 11&ndash;13, 2026</span>
            <h1 className="reg-title">Heard From Colleges?</h1>
            <p>
              We want every showcase to create real connections between
              athletes and college programs. Tell us whether your athlete
              talked with college coaches in Dallas, and whether any have
              reached out or made an offer since. It takes about a minute.
              Had more than one athlete in Dallas? Fill it in once for each.
            </p>
          </div>
          <AthleteSurveyForm />
        </div>
      </section>
      <Footer />
    </>
  );
}
