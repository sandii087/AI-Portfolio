import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Projects from "@/components/Projects";
import EvaluationLabTeaser from "@/components/EvaluationLabTeaser";
import StackSection from "@/components/StackSection";
import Experience from "@/components/Experience";
import CurrentWork from "@/components/CurrentWork";
import GitHubActivity from "@/components/GitHubActivity";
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
        <EvaluationLabTeaser />
        <StackSection />
        <CurrentWork />
        <GitHubActivity />
        <Certifications />
        <EducationSkills />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
