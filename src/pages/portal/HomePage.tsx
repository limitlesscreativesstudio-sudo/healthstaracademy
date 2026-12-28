import { ENROLLMENT_FEE_LINK } from "@/data/paymentLinks";
import ProgramPaths from "@/components/ProgramPaths";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  Clock,
  HandHeart,
  GraduationCap,
  Briefcase,
  ArrowRight,
  Quote,
  Laptop,
  ChevronLeft,
  ChevronRight,
  Users,
  MapPin,
} from "lucide-react";
import HeroBanner from "@/components/HeroBanner";
import SEO from "@/components/SEO";
import { getHomeFaqs, faqSchema } from "@/data/homeFaqs";
import { PUBLIC_SEO } from "@/data/publicSeo";
import FaqSection from "@/components/FaqSection";
import { buildBreadcrumbSchema } from "@/lib/breadcrumbs";
import heroDiverseStudents from "@/assets/hero-diverse-students.webp";
import studentCareTraining from "@/assets/student-care-training.jpg";

const ENROLLMENT_LINK = "/pre-qualification";

const DENEFITS_LINK = "https://request.denefits.com/finance-panel?product_code=pc_f28b592da1a9&auth_token=e8e50ae34c588f3dbea2c194d7e8440a";

const HomePage = () => {
  const advantages = [
    {
      icon: Clock,
      title: "Fast-Track Training",
      description: "Daytime classes available. Complete in just 6 weeks with our hybrid format.",
    },
    {
      icon: HandHeart,
      title: "Hands-On Training",
      description: "100 hours of clinical training at approved facilities in Stockton, Lodi, and Hayward, convenient for students from Sacramento, Elk Grove, and the Bay Area.",
    },
    {
      icon: GraduationCap,
      title: "CDPH Approved",
      description: "100% California Department of Public Health approved curriculum with experienced RN instructors.",
    },
    {
      icon: Laptop,
      title: "Chromebook Provided",
      description: "Every student is provided a Chromebook to use during the program for accessing course materials.",
    },
    {
      icon: Briefcase,
      title: "Career Resources",
      description: "Resume support and career guidance. Many graduates secure positions before completing the program.",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Apply & Enroll",
      description: "Complete our straightforward application with required documents. Payment plans available.",
    },
    {
      number: "02",
      title: "Train & Learn",
      description: "60 hours online theory + 100 hours hands-on clinical at approved healthcare facilities.",
    },
    {
      number: "03",
      title: "Get Certified & Hired",
      description: "Pass your state exam with our prep and access job opportunities immediately.",
    },
  ];

  const testimonials = [
    {
      quote: "Highly qualified instructors, extremely knowledgeable.",
      name: "Sheila L.",
      role: "Google Review ★★★★★",
    },
    {
      quote: "It's been an experience I'll remember for the rest of my life.",
      name: "Chiara N.",
      role: "Google Review ★★★★★",
    },
    {
      quote: "Healthcare delivery thrives with thoroughly trained CNAs!",
      name: "Sheremoya RN",
      role: "Google Review ★★★★★",
    },
    {
      quote: "The best CNA training program in the area! The instructors truly care about your success and prepare you well for the state exam.",
      name: "Marcus J.",
      role: "Google Review ★★★★★",
    },
    {
      quote: "I was nervous about starting a new career, but Health Star Academy made the process smooth and supportive. Passed my exam on the first try!",
      name: "Angela R.",
      role: "Google Review ★★★★★",
    },
    {
      quote: "Excellent hands-on training at the clinical sites.",
      name: "David P.",
      role: "Google Review ★★★★★",
    },
  ];

  const homeFaqs = getHomeFaqs();

  const [currentTestimonial, setCurrentTestimonial] = useState(0);

  const nextTestimonial = () => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const prevTestimonial = () => {
    setCurrentTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  return (
    <>
      <SEO
        title="Hybrid CNA Training in California | Health Star Academy"
        description={PUBLIC_SEO["/"].description}
        canonical="/"
        keywords="hybrid CNA training, fast-track CNA program, CDPH approved CNA program, state-certified CNA, hands-on clinical training, small CNA classes, personalized CNA instruction, CNA training Stockton, CNA classes Sacramento, CNA program Bay Area, CNA training Los Angeles, CNA program LA County, hybrid CNA program California"
        structuredData={[faqSchema(homeFaqs), buildBreadcrumbSchema([])]}
      />
      <main className="pt-28 md:pt-32">
      {/* Hero Section - 16:9 */}
      <HeroBanner
        imageSrc={heroDiverseStudents}
        priority
        imageAlt="Diverse group of Health Star Academy CNA students in clinical training"
        title={
          <>
            Hybrid CNA Training<br />
            <span className="text-cyan">in Stockton, CA</span>
          </>
        }
        subtitle="Your Path from Curiosity to Certified begins with CDPH-approved hybrid CNA training"
      />

      {/* Quick CTA below hero */}
      <section className="py-8 bg-purple">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <p className="text-primary-foreground font-medium text-center">
              Choose our 6-week fast-track program with hands-on clinical training.
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" size="sm" asChild>
                <Link to={ENROLLMENT_LINK}>
                  Start Your Application <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="purple-outline" size="sm" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-charcoal" asChild>
                <Link to="/programs">View Program</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <ProgramPaths />

      {/* LA County Expansion Section */}
      <section className="py-14 bg-charcoal">
        <div className="container-custom text-center">
          <span className="inline-flex items-center gap-2 bg-cyan/15 text-cyan text-xs font-semibold uppercase tracking-wider px-4 py-1.5 rounded-full mb-4">
            <MapPin className="h-3.5 w-3.5" />
            Now Expanding
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-primary-foreground mb-3">
            Health Star Academy Is Expanding to Los Angeles County
          </h2>
          <p className="text-primary-foreground/90 max-w-2xl mx-auto mb-8">
            The same CDPH-approved hybrid CNA training, with theory online and hands-on clinical hours close to home, is coming to the LA County area. Join the interest list and be the first to know when enrollment opens near you.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="secondary" size="sm" asChild>
              <Link to={ENROLLMENT_LINK}>
                Join the LA County Interest List <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="purple-outline" size="sm" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-charcoal" asChild>
              <Link to="/programs">Learn About the Program</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Advantages Section */}
      <section className="section-padding bg-neutral-light">
        <div className="container-custom">
          <div className="text-center mb-8">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">
              Why Choose Health Star Academy?
            </h2>
            <p className="text-gray-dark max-w-2xl mx-auto">
              CDPH-approved hybrid CNA training. Learn theory online, then build confidence through hands-on clinical practice.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {advantages.map((advantage, index) => (
              <div
                key={advantage.title}
                className="bg-background rounded-xl p-6 shadow-soft hover:shadow-medium transition-shadow animate-fade-in-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-14 h-14 bg-purple/10 rounded-xl flex items-center justify-center mb-4">
                  <advantage.icon className="h-7 w-7 text-purple" />
                </div>
                <h3 className="font-heading font-semibold text-xl text-charcoal mb-2">
                  {advantage.title}
                </h3>
                <p className="text-gray-dark text-sm">{advantage.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="section-padding bg-background">
        <div className="container-custom">
          <div className="text-center mb-8">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">
              Your Path from Curiosity to Certified
            </h2>
            <p className="text-gray-dark max-w-2xl mx-auto">
              It's simpler than you think. Our 160-hour program includes 60 hours theory and 100 hours clinical training.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Connector Line */}
            <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-purple via-cyan to-purple" />
            
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="relative text-center animate-fade-in-up"
                style={{ animationDelay: `${index * 150}ms` }}
              >
                <div className="w-32 h-32 mx-auto bg-gradient-to-br from-purple to-cyan rounded-full flex items-center justify-center mb-6 shadow-medium relative z-10">
                  <span className="font-heading text-4xl font-bold text-primary-foreground">
                    {step.number}
                  </span>
                </div>
                <h3 className="font-heading font-semibold text-xl text-charcoal mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-dark text-sm max-w-xs mx-auto">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <Button variant="default" size="lg" asChild>
              <Link to="/programs/admissions">
                See Full Enrollment Process <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <p className="text-gray-dark text-sm mt-4">
              Already qualified?{" "}
              <a href={ENROLLMENT_FEE_LINK} target="_blank" rel="noopener noreferrer" className="text-purple font-semibold underline">
                Pay your $175 enrollment fee online
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      {/* Training Lab Image Section */}
      <section className="relative h-96 overflow-hidden">
        <img decoding="async"
          src={studentCareTraining}
          alt="Health Star Academy CNA student providing compassionate patient care"
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 to-transparent flex items-end">
          <div className="container-custom pb-12">
            <h3 className="font-heading text-2xl md:text-3xl font-bold text-primary-foreground mb-2">
              Clinical Training at Approved Facilities
            </h3>
            <p className="text-primary-foreground/80 max-w-xl">
              Hands-on experience at approved healthcare facilities in Stockton, Lodi, and Hayward, easily accessible from Sacramento, Modesto, and the Bay Area.
            </p>
          </div>
        </div>
      </section>

      {/* Testimonials Section - Carousel */}
      <section className="section-padding bg-neutral-light">
        <div className="container-custom">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="text-2xl font-bold text-charcoal">5.0</span>
              <span className="text-yellow-500 text-xl">★★★★★</span>
              <span className="text-gray-dark text-sm">(18 Google Reviews)</span>
            </div>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">
              What Others Say About Us
            </h2>
            <p className="text-gray-dark max-w-2xl mx-auto">
              Real stories from real students who transformed their lives through Health Star Academy.
            </p>
          </div>

          <div className="relative max-w-2xl mx-auto">
            <div className="bg-background rounded-xl p-8 shadow-soft">
              <Quote className="h-10 w-10 text-purple/30 mb-4" />
              <p className="text-charcoal mb-6 leading-relaxed italic text-lg">
                "{testimonials[currentTestimonial].quote}"
              </p>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-purple/10 flex items-center justify-center">
                  <span className="text-purple font-bold text-xl">
                    {testimonials[currentTestimonial].name.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className="font-heading font-semibold text-charcoal">
                    {testimonials[currentTestimonial].name}
                  </p>
                  <p className="text-sm text-gray-dark">{testimonials[currentTestimonial].role}</p>
                </div>
              </div>
            </div>
            
            {/* Carousel Controls */}
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={prevTestimonial}
                className="w-10 h-10 rounded-full bg-purple/10 flex items-center justify-center hover:bg-purple hover:text-primary-foreground transition-colors"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="flex gap-2">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentTestimonial(index)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === currentTestimonial ? "bg-purple" : "bg-purple/30"
                    }`}
                    aria-label={`Go to testimonial ${index + 1}`}
                  />
                ))}
              </div>
              <button
                onClick={nextTestimonial}
                className="w-10 h-10 rounded-full bg-purple/10 flex items-center justify-center hover:bg-purple hover:text-primary-foreground transition-colors"
                aria-label="Next testimonial"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="text-center mt-8">
            <Button variant="cyan-outline" size="lg" asChild>
              <Link to="/gallery">
                View Our Gallery <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <FaqSection
        title="CNA Training Questions, Answered"
        intro="Quick answers about cost, dates and requirements for our Stockton CNA program."
        faqs={homeFaqs}
      />

      {/* Final CTA Section - Simplified */}
      <section className="py-12 bg-neutral-light">
        <div className="container-custom text-center">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-charcoal mb-3">
            Your New Career in Healthcare Starts with a Single Decision
          </h2>
          <p className="text-gray-dark max-w-2xl mx-auto mb-6">
            No experience needed. Payment plans available. New cohorts start throughout the year.
          </p>
          <Button variant="default" size="lg" asChild className="whitespace-normal h-auto min-h-12 py-3 max-w-full">
            <Link to={ENROLLMENT_LINK}>
              Secure Your Spot in the Next Class <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
    </>
  );
};

export default HomePage;
