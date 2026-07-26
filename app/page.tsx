import FloatingCta from "@/components/FloatingCta";
import Footer from "@/components/Footer";
import Gallery from "@/components/Gallery";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import MenuSection from "@/components/MenuSection";
import Signature from "@/components/Signature";
import Story from "@/components/Story";
import Visit from "@/components/Visit";

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Marquee />
        <Story />
        <Signature />
        <MenuSection />
        <Gallery />
        <Visit />
      </main>
      <Footer />
      <FloatingCta />
    </>
  );
}
