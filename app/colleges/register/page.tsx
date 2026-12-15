import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import CoachRegistrationForm from "@/components/CoachRegistrationForm";
import { EVENTS, stopLabel } from "@/data/events";

export const metadata: Metadata = {
  title: "Coach Credentials | College Flag Showcase Series",
  description:
    "Free recruiter credentials for college flag football coaches — expected participant counts and the athlete recruiting package at every event.",
  openGraph: {
    title: "Coach Credentials | College Flag Showcase Series",
    description:
      "Free recruiter credentials for college flag football coaches — expected participant counts and the athlete recruiting package at every event.",
    url: "/colleges/register",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  robots: { index: false },
};

export default function CoachRegisterPage() {
  return (
    <>
      <Nav />
      <section className="section reg-section">
        <div className="wrap">
          <div className="section-head">
            <span className="eyebrow">College Coaches</span>
            <h1 className="reg-title">Get Recruiter Credentials</h1>
            <p>
              Credentials are free for college programs. Pick your events and
              we&apos;ll confirm credentials, participant counts, and combine
              data access by email.
            </p>
          </div>

          <CoachRegistrationForm
            events={EVENTS.filter((e) => !e.completed).map((e) => ({
              slug: e.slug,
              label: `${stopLabel(e)} — ${e.city}`,
            }))}
          />
        </div>
      </section>
      <Footer />
    </>
  );
}
