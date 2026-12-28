import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FileText, Users, ClipboardCheck, CreditCard, GraduationCap, ArrowRight, ChevronDown, ChevronUp, HelpCircle, Download, Laptop, CheckCircle, BookOpen, CalendarCheck, UserCheck, DollarSign, Clock, Heart, HandHeart } from "lucide-react";
import HeroBanner from "@/components/HeroBanner";
import SEO from "@/components/SEO";
import { buildBreadcrumbSchema } from "@/lib/breadcrumbs";
import studentBloodPressure from "@/assets/student-blood-pressure.jpg";
import { useState, useMemo, type ReactNode } from "react";
import { getNextUpcomingCohort, getCohortDeadlines } from "@/data/cohortSchedule";
import { ENROLLMENT_FEE_LINK } from "@/data/paymentLinks";

const ENROLLMENT_LINK = "/pre-qualification";

const AdmissionsPage = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const nextCohort = useMemo(() => getNextUpcomingCohort(), []);

  const enrollmentSteps = [
    { step: 1, icon: ClipboardCheck, title: "Pre-Qualification Questionnaire", description: "Complete our pre-qualification questionnaire to ensure you have everything needed to start the program. If anything is missing, you'll need to obtain it and resubmit before moving to the next step.", link: "/pre-qualification" },
    { step: 2, icon: FileText, title: "Enrollment Application & Enrollment Fee", description: `Complete and sign the enrollment application by ${getCohortDeadlines(nextCohort).applyByLabel} for the ${nextCohort.startDate} cohort. Submit necessary documents and pay the $175 non-refundable enrollment fee to secure your spot.`, sendTo: true },
    { step: 3, icon: UserCheck, title: "LiveScan Background Check", description: "You'll receive an email with instructions to complete your LiveScan background check at an approved location." },
    { step: 4, icon: CalendarCheck, title: "Select Cohort & Pay Tuition", description: `Choose your preferred cohort start date (next available: ${nextCohort.startDate}) and complete tuition payment. All required documents must be submitted by ${getCohortDeadlines(nextCohort).applyByLabel}.` },
    { step: 5, icon: GraduationCap, title: "Enrollment, Handbook Review & Orientation", description: "Once payment is complete, you're enrolled in Canvas LMS. You'll receive the student handbook to review and sign, then attend orientation where you'll receive all tools needed—including a Chromebook provided for use during the program—to access course materials." },
  ];

  const requirements = [
    "Must be at least 17 years of age (parental or guardian consent required if under 18)",
    "Physical Government Issued ID (Driver's License, CA ID, Passport, Green Card)",
    "Social Security Card",
    "Must Pass Criminal Background Check (LiveScan)",
    "Proof of good health (physical exam, PPD TB Test or Chest X-ray)",
    "GED/High School Diploma preferred (or pass entrance exam with 75% or above)",
    "$175 non-refundable enrollment fee",
  ];

  const faqs: { question: string; answer: string; answerNode?: ReactNode }[] = [
    { question: "Do you offer payment plans?", answer: "Yes! We accept payments through Stripe, which offers flexible options including Klarna, Afterpay, Zip, and Apple Pay for full tuition payment or payment plans. We've also partnered with Self-Help Federal Credit Union and Denefits for additional financing. Denefits offers no credit check financing with guaranteed approvals and instant pre-approval decisions." },
    { question: "What is the refund policy?", answer: "Students who withdraw within 5 days of the program start date are entitled to a tuition refund minus a $495 administrative fee (maximum refund: $2,004). After 5 days, no tuition refund is available. The $175 enrollment fee is non-refundable in all cases. See our Refund Policy page for full details." },
    { question: "What's the difference between the $175 enrollment fee and the $495 administrative fee?", answer: "They are two separate fees. The $175 enrollment fee is paid upfront with your enrollment application and covers application review and seat reservation — it is non-refundable. The $495 administrative fee only applies if you enroll and then withdraw within 5 days of program start; it is deducted from your tuition refund. Students who complete the program never pay the $495 fee." },
    { question: "Is there a separate, non-refundable application or registration fee?", answer: "Yes, there is a $175 non-refundable enrollment fee that must be paid when submitting your enrollment application." },
    { question: "What is the attendance policy, and what are the procedures for making up missed classes or clinical hours?", answer: "Students may miss no more than 2 days throughout the program. Any missed days must be made up to complete the program requirements." },
    { question: "What if I have a criminal record?", answer: "Certain offenses may prevent state CNA certification. Contact us to discuss your situation confidentially. We'll help you understand your options." },
    { question: "Can I work while attending?", answer: "Absolutely! Our hybrid format with flexible online theory and scheduled clinicals is designed for working adults." },
    { question: "Do I need a high school diploma?", answer: "A GED/High School Diploma is preferred but not required. If you don't have one, you can pass our entrance exam with 75% or above to qualify." },
    { question: "How long is the program?", answer: "The program is 160 total hours: 60 hours online theory + 100 hours clinical. Our daytime program takes 6 weeks." },
    { question: "Where are the clinical sites?", answer: "Clinical training is held at approved healthcare facilities in Stockton, Lodi, and Hayward—with plans to expand throughout California." },
    { question: "Do I get any equipment or materials?", answer: "Yes! All students are provided a Chromebook to use during the program for accessing course materials (must be returned upon completion). Your tuition also includes textbooks, workbook, uniform, BP cuff/stethoscope, and lab supplies." },
    { question: `What is the deadline for the ${nextCohort.startDate} cohort, and what happens if my documents are submitted late?`, answer: `The application deadline for the ${nextCohort.startDate} cohort is ${getCohortDeadlines(nextCohort).applyByLabel}. All required documents, enrollment application, and tuition payment must be completed by this date. If your documents are submitted after the deadline, your enrollment may be deferred to the next available cohort. We cannot guarantee a spot in your preferred cohort if materials are received late. Contact us at (209) 323-4169 if you need assistance meeting the deadline.` },
    {
      question: "My CNA certificate expired. Do I have to take the whole program again?",
      answer: "Not always. The California Department of Public Health (CDPH) says that if your CNA certificate has been expired for less than two years and you did not meet the renewal requirements, you can reactivate it by submitting the renewal application (CDPH 283C) and passing the Competency Evaluation Examination with a CDPH approved testing vendor within two years of your certificate's expiration date. Your own status is decided by CDPH, so read the full steps on the CDPH renewal page before you plan. If you need to train again, start with the 2 minute eligibility check.",
      answerNode: (
        <p className="text-gray-dark leading-relaxed">
          Not always. The California Department of Public Health (CDPH) says that if your CNA certificate has been expired for less than two years and you did not meet the renewal requirements, you can reactivate it by submitting the renewal application (CDPH 283C) and passing the Competency Evaluation Examination with a CDPH approved testing vendor within two years of your certificate's expiration date. Your own status is decided by CDPH, so read the full steps on the <a href="https://www.cdph.ca.gov/Programs/CHCQ/LCP/Pages/How-to-Complete-Your-Renewal-Application.aspx" target="_blank" rel="noopener noreferrer" className="text-purple hover:underline">CDPH renewal page</a> before you plan. If you need to train again, start with the <Link to="/pre-qualification" className="text-purple hover:underline">2 minute eligibility check</Link>.
        </p>
      ),
    },
  ];

  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  return (
    <>
      <SEO
        title="CNA Admissions & Enrollment | Health Star Academy"
        description="Apply to our CDPH-approved CNA program. $2,499 tuition + $175 enrollment fee. Denefits financing available, no credit check. New cohorts monthly."
        canonical="/programs/admissions"
        keywords="CNA enrollment Stockton, CNA admission requirements California, CNA tuition cost, Denefits CNA financing, CNA payment plan, apply CNA program Sacramento"
        structuredData={[faqStructuredData, buildBreadcrumbSchema([{ name: "Programs", path: "/programs" }, { name: "Admissions", path: "/programs/admissions" }])]}
      />
      <main className="pt-28 md:pt-32">
      {/* Hero Section - 16:9 */}
      <HeroBanner
        imageSrc={studentBloodPressure}
        imageAlt="Health Star Academy student practicing vital signs"
        title={
          <>
            Your Application<br />
            Checklist:<br />
            <span className="text-cyan-deep">Simple & Clear</span>
          </>
        }
        subtitle="Daytime and Weekend Cohorts Open for 2027"
      />

      {/* Pre-Qualification CTA */}
      <section className="bg-cyan/10 py-6">
        <div className="container-custom text-center">
          <Link to="/pre-qualification">
            <Button variant="secondary" size="lg" className="whitespace-normal h-auto min-h-12 py-3 max-w-full">Start Pre-Qualification Questionnaire <ArrowRight className="ml-2 h-5 w-5" /></Button>
          </Link>
        </div>
      </section>

      {/* 5-Step Enrollment Process */}
      <section className="section-padding bg-background">
        <div className="container-custom">
          <div className="text-center mb-8">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">5-Step Enrollment Process</h2>
            <p className="text-gray-dark max-w-2xl mx-auto">From pre-qualification to your first day of class, we guide you through every step.</p>
          </div>

          <div className="max-w-4xl mx-auto">
            {enrollmentSteps.map((item, index) => (
              <div key={item.step} className="flex gap-6 mb-6 last:mb-0 animate-fade-in-up" style={{ animationDelay: `${index * 100}ms` }}>
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 bg-purple rounded-full flex items-center justify-center shadow-medium flex-shrink-0">
                    <item.icon className="h-7 w-7 text-primary-foreground" />
                  </div>
                  {index < enrollmentSteps.length - 1 && <div className="w-0.5 h-full bg-purple/20 mt-4" />}
                </div>
                <div className="pb-8">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-cyan/10 text-cyan-deep-deep px-3 py-1 rounded-full text-sm font-semibold">Step {item.step}</span>
                  </div>
                  <h3 className="font-heading font-semibold text-xl text-charcoal mb-2">{item.title}</h3>
                  <p className="text-gray-dark leading-relaxed">{item.description}</p>
                  {item.sendTo && (
                    <>
                      <p className="text-gray-dark leading-relaxed mt-2">
                        Once you complete your application, email it to{" "}
                        <a href="mailto:info@healthstaracademy.org?subject=Completed%20Enrollment%20Application" className="text-purple font-semibold hover:underline whitespace-nowrap">info@healthstaracademy.org</a>.
                      </p>
                      <Button variant="default" size="lg" asChild className="mt-4 whitespace-normal h-auto min-h-12 py-3 max-w-full">
                        <a href={ENROLLMENT_FEE_LINK} target="_blank" rel="noopener noreferrer">
                          <CreditCard className="mr-2 h-5 w-5" />
                          Pay Enrollment Fee ($175)
                        </a>
                      </Button>
                      <p className="text-gray-dark text-sm leading-relaxed mt-2">
                        Please pay it after you qualify in Step 1, since the fee is not refundable.
                      </p>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chromebook Highlight */}
      <section className="bg-cyan/10 py-8">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-center md:text-left">
            <div className="w-20 h-20 bg-cyan rounded-full flex items-center justify-center flex-shrink-0">
              <Laptop className="h-10 w-10 text-charcoal" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-2xl text-charcoal mb-2">Chromebook Included — $249 Value!</h3>
              <p className="text-gray-dark max-w-xl">Every student receives a Chromebook during orientation to access course materials. It's part of our commitment to removing barriers and setting you up for success.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Prerequisites & Requirements */}
      <section className="section-padding bg-neutral-light">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-4">Enrollment Requirements</h2>
              <p className="text-gray-dark mb-6 leading-relaxed">To enroll in our CNA program, you'll need to meet these requirements. Our admissions team will help you gather everything.</p>
              <ul className="space-y-4">
                {requirements.map((req, index) => (
                  <li key={index} className="flex items-start gap-3 animate-fade-in-up" style={{ animationDelay: `${index * 50}ms` }}>
                    <div className="w-6 h-6 bg-purple/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <div className="w-2 h-2 bg-purple rounded-full" />
                    </div>
                    <span className="text-charcoal">{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-center">
              <div className="bg-background rounded-xl p-6 shadow-soft text-center">
                <div className="w-16 h-16 bg-cyan/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Download className="h-8 w-8 text-cyan-deep" />
                </div>
                <h3 className="font-heading font-semibold text-2xl text-charcoal mb-3">Ready to Enroll?</h3>
                <p className="text-gray-dark mb-6">Start your application today and secure your spot in the next class.</p>
                <Button variant="secondary" size="lg" asChild>
                  <Link to={ENROLLMENT_LINK}>Enroll Now <ArrowRight className="ml-2 h-5 w-5" /></Link>
                </Button>
                <p className="text-sm text-gray-dark mt-4">
                  Call: <a href="tel:2093234169" className="text-purple hover:underline">(209) 323-4169</a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-padding bg-background" aria-labelledby="qualification-faq">
        <div className="container-custom max-w-3xl space-y-8">
          <h2 id="qualification-faq" className="font-heading text-3xl md:text-4xl font-bold text-charcoal">Do I qualify?</h2>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">Do I qualify for the CNA program?</h2>
            <p className="text-gray-dark leading-relaxed mb-4">If you're thinking about a healthcare career, you may be wondering whether you meet the requirements. Here is the full list for the Health Star Academy CNA program in Stockton. Our CNA program is approved by the California Department of Public Health (CDPH).</p>
            <p className="text-gray-dark mb-3">To enroll, you need to:</p>
            <ol className="list-decimal pl-6 space-y-2 text-gray-dark">
              <li>Be at least 17 years old.</li>
              <li>A high school diploma or GED is preferred. Applicants without one can qualify by passing an entrance exam at orientation (75% or above).</li>
              <li>Complete a background check with fingerprints.</li>
              <li>Complete the online theory portion of the program.</li>
            </ol>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">Do I need a CPR card before I start?</h2>
            <p className="text-gray-dark leading-relaxed">No. CPR certification is not required to attend, and no CPR certification is required while in the program.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">What is the minimum age for CNA training?</h2>
            <p className="text-gray-dark leading-relaxed">Our minimum age is 17. That means recent high school graduates can start CNA training right away, as long as they meet the other requirements.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">Is a background check required?</h2>
            <p className="text-gray-dark leading-relaxed">Yes. A background check with fingerprints is required, and Health Star Academy pays for the background check and fingerprints.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">Are there health requirements?</h2>
            <p className="text-gray-dark leading-relaxed">Yes. A TB test, a physical exam and immunizations are required.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">What is the online theory portion?</h2>
            <p className="text-gray-dark leading-relaxed">Our CNA program is hybrid. You complete 60 hours of online theory, then 100 hours of in person clinical training at partner skilled nursing facilities in Stockton, Lodi and Hayward. Completing the online theory portion is part of the program, and students receive a laptop to use for the length of their cohort. This matches California's standard for CNA training. Approved programs in California include at least 60 hours of classroom instruction and 100 hours of supervised clinical training.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">How long does the program take?</h2>
            <p className="text-gray-dark leading-relaxed">You can finish in as little as 6 weeks on the daytime track. You can also choose the 8 weekend track.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">How do I find out if I'm eligible?</h2>
            <p className="text-gray-dark leading-relaxed">Take the 2 minute eligibility check at <Link to="/pre-qualification" className="text-purple hover:underline">healthstaracademy.org/pre-qualification</Link>. When you're ready to apply, complete the enrollment questionnaire on <Link to="/pre-qualification" className="text-purple hover:underline">healthstaracademy.org</Link>. The next cohort is the {nextCohort.programType || "daytime"} cohort starting {nextCohort.startDate}. Upcoming start dates and enrollment deadlines are listed at <Link to="/programs/cohorts" className="text-purple hover:underline">healthstaracademy.org/programs/cohorts</Link>.</p>
          </div>
          <div>
            <h2 className="font-heading text-2xl font-bold text-charcoal mb-4">Still have questions?</h2>
            <p className="text-gray-dark leading-relaxed">Call: <a href="tel:2093234169" className="text-purple hover:underline">(209) 323 4169</a> (calls only). Text: <a href="sms:9162088097" className="text-purple hover:underline">(916) 208 8097</a>. Email: <a href="mailto:info@healthstaracademy.org" className="text-purple hover:underline">info@healthstaracademy.org</a>. Office hours: Monday to Friday, 9:00 am to 2:00 pm. Address: 5250 Claremont Avenue, Sherwood Executive Center, Suite 127, Stockton, CA 95207.</p>
          </div>
        </div>
      </section>

      {/* Payment Options */}
      <section className="section-padding bg-background">
        <div className="container-custom">
          <div className="text-center mb-8">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">Payment Options</h2>
            <p className="text-gray-dark max-w-2xl mx-auto">We've partnered with trusted payment providers to make your education accessible.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="bg-neutral-light rounded-xl p-6 text-center">
              <CreditCard className="h-10 w-10 text-purple mx-auto mb-4" />
              <h3 className="font-heading font-semibold text-lg text-charcoal mb-2">Stripe Payments</h3>
              <p className="text-gray-dark text-sm">Full tuition or payment plans via Klarna, Afterpay, Zip, Apple Pay & more</p>
            </div>
            <div className="bg-neutral-light rounded-xl p-6 text-center">
              <CheckCircle className="h-10 w-10 text-purple mx-auto mb-4" />
              <h3 className="font-heading font-semibold text-lg text-charcoal mb-2">Self-Help Credit Union</h3>
              <p className="text-gray-dark text-sm">Payment plans, loans, and financing support available</p>
            </div>
            <a 
              href="https://request.denefits.com/finance-panel?product_code=pc_f28b592da1a9&auth_token=e8e50ae34c588f3dbea2c194d7e8440a"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-r from-cyan/20 to-magenta/20 rounded-xl p-6 text-center hover:from-cyan/30 hover:to-magenta/30 transition-all border-2 border-cyan shadow-md hover:shadow-lg"
            >
              <div className="mb-2">
                <span className="bg-cyan text-charcoal text-xs font-bold px-2 py-1 rounded">RECOMMENDED</span>
              </div>
              <Users className="h-10 w-10 text-purple mx-auto mb-4" />
              <h3 className="font-heading font-bold text-lg text-charcoal mb-2">Denefits Financing</h3>
              <p className="text-gray-dark text-sm mb-2">No credit check, guaranteed approvals</p>
              <span className="text-purple font-semibold text-sm">Click to apply now →</span>
            </a>
          </div>

          <div className="text-center mt-8">
            <Button variant="default" size="lg" asChild>
              <Link to="/programs/cohorts">
                View Cohorts & Pricing <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Quick Answers: Cost, Time, Confidence */}
      <section className="section-padding bg-background">
        <div className="container-custom">
          <div className="text-center mb-10">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">
              Worried About Cost, Time, or Failing? Read This First.
            </h2>
            <p className="text-gray-dark max-w-2xl mx-auto">
              Three honest answers to the questions that hold most students back.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto mb-8">
            {/* Cost */}
            <div className="bg-neutral-light rounded-xl p-6 shadow-soft border-t-4 border-purple">
              <div className="w-12 h-12 bg-purple/10 rounded-full flex items-center justify-center mb-4">
                <DollarSign className="h-6 w-6 text-purple" />
              </div>
              <h3 className="font-heading font-bold text-lg text-charcoal mb-2">
                "Can I really afford this?"
              </h3>
              <p className="text-gray-dark text-sm leading-relaxed mb-4">
                Total tuition is <strong>$2,499</strong> with a <strong>$175 enrollment fee</strong> to start.
                We accept Stripe (Klarna, Afterpay, Zip, Apple Pay), Self-Help Federal Credit Union, and{" "}
                <strong>Denefits — no credit check, instant pre-approval</strong>. Most students start for under $200 down.
              </p>
              <Link
                to={ENROLLMENT_LINK}
                className="inline-flex items-center text-purple font-semibold text-sm hover:underline"
              >
                See payment options <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>

            {/* Time */}
            <div className="bg-neutral-light rounded-xl p-6 shadow-soft border-t-4 border-cyan">
              <div className="w-12 h-12 bg-cyan/10 rounded-full flex items-center justify-center mb-4">
                <Clock className="h-6 w-6 text-cyan-deep" />
              </div>
              <h3 className="font-heading font-bold text-lg text-charcoal mb-2">
                "Do I have time for this?"
              </h3>
              <p className="text-gray-dark text-sm leading-relaxed mb-4">
                Daytime track finishes in <strong>just 6 weeks</strong>. Theory is online so you study on your schedule;
                clinicals are at approved sites in <strong>Stockton, Lodi, and Hayward</strong>. Working adults complete this program every cohort.
              </p>
              <Link
                to={ENROLLMENT_LINK}
                className="inline-flex items-center text-cyan-deep font-semibold text-sm hover:underline"
              >
                Start your application <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>

            {/* Confidence / Fear of Failure */}
            <div className="bg-neutral-light rounded-xl p-6 shadow-soft border-t-4 border-magenta">
              <div className="w-12 h-12 bg-magenta/10 rounded-full flex items-center justify-center mb-4">
                <Heart className="h-6 w-6 text-magenta" />
              </div>
              <h3 className="font-heading font-bold text-lg text-charcoal mb-2">
                "What if I'm not good enough?"
              </h3>
              <p className="text-gray-dark text-sm leading-relaxed mb-4">
                You don't need prior experience. Our CDPH-approved curriculum, hands-on clinical practice, and{" "}
                <strong>state exam prep with 175+ practice questions</strong> are built so first-time students pass with confidence.
                Instructors support you every step.
              </p>
              <Link
                to={ENROLLMENT_LINK}
                className="inline-flex items-center text-magenta-dark font-semibold text-sm hover:underline"
              >
                Enroll with confidence <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>

            {/* Community Resources */}
            <div className="bg-neutral-light rounded-xl p-6 shadow-soft border-t-4 border-cyan">
              <div className="w-12 h-12 bg-cyan/10 rounded-full flex items-center justify-center mb-4">
                <HandHeart className="h-6 w-6 text-cyan-deep" />
              </div>
              <h3 className="font-heading font-bold text-lg text-charcoal mb-2">
                "Need help paying?"
              </h3>
              <p className="text-gray-dark text-sm leading-relaxed mb-4">
                You may qualify for outside support. We've gathered <strong>WIOA, CalWORKs, veterans benefits,
                scholarships, childcare, and food assistance</strong> in one place — local programs that have helped
                CNA students before.
              </p>
              <Link
                to="/community-resources"
                className="inline-flex items-center text-cyan-deep font-semibold text-sm hover:underline"
              >
                Explore community resources <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="text-center">
            <Button variant="default" size="lg" asChild>
              <Link to={ENROLLMENT_LINK}>
                Enroll Now <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="section-padding bg-neutral-light">
        <div className="container-custom">
          <div className="text-center mb-8">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">Frequently Asked Questions</h2>
            <p className="text-gray-dark max-w-2xl mx-auto">We understand you have questions. Here are answers to the most common ones.</p>
          </div>

          <div className="max-w-3xl mx-auto">
            {faqs.map((faq, index) => (
              <div key={index} className="border-b border-border last:border-0 animate-fade-in-up" style={{ animationDelay: `${index * 50}ms` }}>
                <button className="w-full py-6 flex items-center justify-between text-left" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)}>
                  <div className="flex items-center gap-4">
                    <HelpCircle className="h-5 w-5 text-purple flex-shrink-0" />
                    <span className="font-semibold text-charcoal pr-4">{faq.question}</span>
                  </div>
                  {openFaq === index ? <ChevronUp className="h-5 w-5 text-purple flex-shrink-0" /> : <ChevronDown className="h-5 w-5 text-gray-dark flex-shrink-0" />}
                </button>
                {/* Closed answers stay in the page so search engines and AI tools can read them. */}
                <div className={openFaq === index ? "pb-6 pl-9 animate-fade-in" : "hidden"}>
                  {faq.answerNode ? faq.answerNode : <p className="text-gray-dark leading-relaxed">{faq.answer}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section - Simplified */}
      <section className="py-12 bg-background">
        <div className="container-custom text-center">
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-charcoal mb-3">Ready to Take the First Step?</h2>
          <p className="text-gray-dark max-w-2xl mx-auto mb-6">Start your journey today. Seats in each cohort are limited.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="default" size="lg" asChild>
              <Link to={ENROLLMENT_LINK}>Start Your Application <ArrowRight className="ml-2 h-5 w-5" /></Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <a href="tel:2093234169">Call (209) 323-4169</a>
            </Button>
          </div>
        </div>
      </section>
    </main>
    </>
  );
};

export default AdmissionsPage;
