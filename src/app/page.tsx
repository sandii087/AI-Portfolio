import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Projects from "@/components/Projects";
import EvaluationLab from "@/components/EvaluationLab";
import Experience from "@/components/Experience";
import CurrentWork from "@/components/CurrentWork";
import Certifications from "@/components/Certifications";
import EducationSkills from "@/components/EducationSkills";
import AskSandeep from "@/components/AskSandeep";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <Projects />
        <section id="lab" className="container-wide scroll-mt-24 py-24 sm:py-32">
          <EvaluationLab />
        </section>
        <Experience />
        <CurrentWork />
        <Certifications />
        <EducationSkills />
        <AskSandeep />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
