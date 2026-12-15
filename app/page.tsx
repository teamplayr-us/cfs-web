import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import PathwayProof from "@/components/PathwayProof";
import FromTheField from "@/components/FromTheField";
import CoreOffering from "@/components/CoreOffering";
import WhyDifferent from "@/components/WhyDifferent";
import TourStops from "@/components/TourStops";
import CommittedColleges from "@/components/CommittedColleges";
import Sponsors from "@/components/Sponsors";
import { allParticipatingColleges } from "@/data/colleges";
import InterestCTA from "@/components/InterestCTA";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <Hero />
      <PathwayProof />
      <FromTheField />
      <CoreOffering />
      <WhyDifferent />
      <TourStops />
      <CommittedColleges
        slots={allParticipatingColleges()}
        title="Participating Colleges"
        lede="Programs confirmed to attend and evaluate in the series. This board updates as college coaches register for each event."
      />
      <Sponsors />
      <InterestCTA />
      <Footer />
    </>
  );
}
