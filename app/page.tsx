import Background from "@/components/Background";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Pipeline from "@/components/Pipeline";
import Projects from "@/components/Projects";
import Experience from "@/components/Experience";
import Achievements from "@/components/Achievements";
import GitHubCard from "@/components/GitHubCard";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import ChatWidget from "@/components/ChatWidget";

export default function Home() {
  return (
    <>
      <Background />
      <Nav />
      <main>
        <Hero />
        <Projects />
        <Pipeline />
        <Experience />
        <Achievements />
        <About />
        <GitHubCard />
        <Contact />
      </main>
      <Footer />
      <BackToTop />
      <ChatWidget />
    </>
  );
}
