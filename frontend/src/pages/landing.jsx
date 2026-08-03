import "../App.css";
import Navbar from "../components/Navbar";
import Hero from "../components/sections/Hero";
import Features from "../components/sections/Features";
import HowItWorks from "../components/sections/HowItWorks";
import Stats from "../components/sections/Stats";
import Footer from "../components/sections/Footer";

export default function LandingPage() {
    return (
        <div className="landingPageContainer">
            <Navbar />

            <main>
                <Hero />
                <section id="features">
                    <Features />
                </section>
                <section id="how-it-works">
                    <HowItWorks />
                </section>
                <Stats />
                {/* <CTA /> */}
            </main>

            <Footer />
        </div>
    );
}