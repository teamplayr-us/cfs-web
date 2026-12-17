import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import AthleteSurveyForm from "@/components/AthleteSurveyForm";

export const metadata: Metadata = {
  title: "Athlete Survey — College Flag Showcase – Dallas | College Flag Showcase Series",
  description: "Tell us how College Flag Showcase – Dallas went for your athlete.",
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
            <h1 className="reg-title">How Was Dallas?</h1>
            <p>
              Tell us how the weekend went. It takes about 3 minutes, and your
              answers shape how we build the next events. Had more than one
              athlete in Dallas? Fill it in once for each.
            </p>
          </div>
          <AthleteSurveyForm />
        </div>
      </section>
      <Footer />
    </>
  );
}
