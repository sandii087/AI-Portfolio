import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Projects from "@/components/Projects";
import EvaluationLab from "@/components/EvaluationLab";
import StackSection from "@/components/StackSection";
import Experience from "@/components/Experience";
import CurrentWork from "@/components/CurrentWork";
import Certifications from "@/components/Certifications";
import EducationSkills from "@/components/EducationSkills";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <About />
        <Experience />
        <Projects />
        <section id="lab" className="container-wide scroll-mt-28 py-20 sm:py-28">
          <EvaluationLab />
        </section>
        <StackSection />
        <CurrentWork />
        <Certifications />
        <EducationSkills />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
