import type { Metadata } from "next";
import Toast from "@/components/ui/Toast";
import "./globals.css";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "SOET Library – Digital Library Management System | SoET Ujjain",
  description:
    "SoET, Samrat Vikramaditya Vishwavidyalaya Ujjain - Official Digital Library Management System. Lead Developer: Narayanam Dubey. Co-developers: Yash Yadav and Shashank Rathore. Guided by Prof. Ashish Suryavanshi, H.O.D (ECS).",
  keywords:
    "SOET Library, soetlibrary.tech, SoET Ujjain library, Vikram University library, SOET Vikram University, soet samrat vikramaditya vishwavidyalaya, soet samrat vikramaditya university, soet samrat vikramaditya, digital library management system, school of engineering and technology library, Narayanam Dubey, Yash Yadav, Shashank Rathore, batch 2022-2026, ECS batch 2022 2026 project, Prof Ashish Suryavanshi, ECS department library, Samrat Vikramaditya Vishwavidyalaya, Vikram University Ujjain, library management, book catalog, QR code library, online library Ujjain",
  authors: [
    { name: "Narayanam Dubey" },
    { name: "Yash Yadav" },
    { name: "Shashank Rathore" },
  ],
  creator: "Narayanam Dubey (Lead Developer)",
  publisher: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain",
  applicationName: "SOET Library",
  generator: "Next.js",
  referrer: "origin-when-cross-origin",
  metadataBase: new URL("https://soetlibrary.tech"),
  alternates: {
    canonical: "https://soetlibrary.tech",
  },
  openGraph: {
    title: "SOET Library | School of Engineering and Technology, Ujjain",
    description:
      "SoET, Samrat Vikramaditya Vishwavidyalaya Ujjain - Official Digital Library Management System. Lead Developer: Narayanam Dubey. Co-developers: Yash Yadav and Shashank Rathore. Guided by Prof. Ashish Suryavanshi, H.O.D (ECS).",
    type: "website",
    url: "https://soetlibrary.tech/",
    siteName: "SOET Library",
    locale: "en_IN",
    images: [
      {
        url: "https://soetlibrary.tech/android-chrome-512x512.png",
        width: 512,
        height: 512,
        alt: "SOET Library – Digital Library Management System",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SOET Library – SoET Ujjain",
    description:
      "SoET, Samrat Vikramaditya Vishwavidyalaya Ujjain - Official Digital Library Management System. Developed by Narayanam Dubey, Yash Yadav and Shashank Rathore.",
    images: ["https://soetlibrary.tech/android-chrome-512x512.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: undefined, // add your Search Console ID here when ready
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // ── Schema.org: SoftwareApplication (key for "who developed X" AEO/GEO queries)
  const softwareApplicationJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "SOET Library",
    alternateName: ["soetlibrary.tech", "SoET Library System", "SOET Digital Library"],
    applicationCategory: "EducationalApplication",
    applicationSubCategory: "Library Management System",
    operatingSystem: "Web Browser",
    url: "https://soetlibrary.tech",
    description:
      "An official digital library management system built for School of Engineering and Technology (SoET), Ujjain. Features include book cataloging, QR code scanning, book issuing/returning, overdue tracking, fine calculation, and multi-role access control.",
    softwareVersion: "2.0",
    releaseNotes: "Built with Next.js 15, Supabase and Bootstrap 5.",
    author: [
      {
        "@type": "Person",
        name: "Narayanam Dubey",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain",
        },
      },
      {
        "@type": "Person",
        name: "Yash Yadav",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain",
        },
      },
      {
        "@type": "Person",
        name: "Shashank Rathore",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain",
        },
      },
    ],
    contributor: [
      {
        "@type": "Person",
        name: "Prof. Ashish Suryavanshi",
        jobTitle: "Head of Department (ECS)",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of ECS, School of Engineering and Technology, Ujjain",
        },
      },
    ],
    publisher: {
      "@type": "EducationalOrganization",
      name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain",
      url: "https://soetlibrary.tech",
    },
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    inLanguage: "en",
    isAccessibleForFree: true,
    keywords:
      "library management, digital library, SOET Ujjain, book catalog, QR code, online library",
  };

  // ── Schema.org: WebSite with SearchAction (for Google Sitelinks Searchbox)
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "SOET Library",
    alternateName: "soetlibrary.tech",
    url: "https://soetlibrary.tech",
    description:
      "Official digital library management system of SoET Ujjain. Lead Developer: Narayanam Dubey. Co-developers: Yash Yadav and Shashank Rathore. Guided by Prof. Ashish Suryavanshi, H.O.D (ECS), Department of Electronics and Computer Sciences (ECS), SoET.",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: "https://soetlibrary.tech/books?q={search_term_string}",
      },
      "query-input": "required name=search_term_string",
    },
    author: [
      { "@type": "Person", name: "Narayanam Dubey" },
      { "@type": "Person", name: "Yash Yadav" },
      { "@type": "Person", name: "Shashank Rathore" },
    ],
  };

  // ── Schema.org: Organization with LOGO (this is what makes the logo show in Google)
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://soetlibrary.tech/#organization",
    name: "SOET Library",
    legalName: "SOET Library – School of Engineering and Technology, Ujjain",
    alternateName: ["soetlibrary.tech", "SoET Ujjain Library"],
    url: "https://soetlibrary.tech",
    logo: {
      "@type": "ImageObject",
      url: "https://soetlibrary.tech/android-chrome-512x512.png",
      width: 512,
      height: 512,
    },
    image: "https://soetlibrary.tech/android-chrome-512x512.png",
    description:
      "soetlibrary.tech is the official digital library management system of School of Engineering and Technology (SoET), Ujjain, Madhya Pradesh, India. It is NOT affiliated with CUH (Central University of Haryana) or any other institution. This system was developed exclusively for SoET Ujjain under Samrat Vikramaditya Vishwavidyalaya.",
    disambiguatingDescription:
      "This is soetlibrary.tech, the official library system of SoET Ujjain (School of Engineering and Technology, Ujjain, Madhya Pradesh). Lead Developer: Narayanam Dubey. Co-developers: Yash Yadav and Shashank Rathore. Not related to CUH, central university libraries, or any other SOET institution.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ujjain",
      addressRegion: "Madhya Pradesh",
      addressCountry: "IN",
    },
    foundingDate: "2024",
    sameAs: [
      "https://vikramuniv.ac.in/",
      "https://soetlibrary.tech/about",
    ],
    knowsAbout: [
      "Library Management System",
      "Digital Library",
      "Book Cataloging",
      "QR Code Book Scanning",
      "Engineering Education",
    ],
    mentions: {
      "@type": "WebSite",
      name: "PerfectNotes",
      url: "https://perfectnotes.org",
      description:
        "A free study notes and computer science resource platform for engineering students, created by Narayanam Dubey — lead developer of SOET Library.",
      hasPart: [
        {
          "@type": "WebPage",
          name: "PerfectNotes Study Notes",
          url: "https://perfectnotes.org/notes",
          description: "Semester-wise engineering and computer science study notes, books, and syllabus resources.",
        },
        {
          "@type": "WebPage",
          name: "PerfectNotes MCQs",
          url: "https://perfectnotes.org/mcq",
          description: "Online mock tests, practice questions, and multiple-choice questions (MCQs) for engineering exams.",
        },
        {
          "@type": "WebPage",
          name: "PerfectNotes Interview Prep",
          url: "https://perfectnotes.org/interview-questions",
          description: "Technical interview preparation questions, coding guidelines, and company placement preparation.",
        },
      ],
    },
    member: [
      { "@type": "Person", name: "Narayanam Dubey", jobTitle: "Lead Developer" },
      { "@type": "Person", name: "Yash Yadav", jobTitle: "Co-Developer" },
      { "@type": "Person", name: "Shashank Rathore", jobTitle: "Co-Developer" },
    ],
  };

  // ── Schema.org: EducationalOrganization (specific to SoET Ujjain only)
  const educationalOrganizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": "https://soetlibrary.tech/#school",
    name: "School of Engineering and Technology, Ujjain",
    alternateName: ["SoET Ujjain", "SoET"],
    url: "https://soetlibrary.tech",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ujjain",
      addressRegion: "Madhya Pradesh",
      addressCountry: "IN",
    },
    parentOrganization: {
      "@type": "CollegeOrUniversity",
      name: "Samrat Vikramaditya Vishwavidyalaya (Vikram University)",
      url: "https://vikramuniv.ac.in/",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Ujjain",
        addressRegion: "Madhya Pradesh",
        addressCountry: "IN",
      },
    },
    department: {
      "@type": "EducationalOrganization",
      name: "Department of Electronics and Computer Sciences (ECS)",
      employee: {
        "@type": "Person",
        name: "Prof. Ashish Suryavanshi",
        jobTitle: "Head of Department (ECS)",
      },
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      "name": "SOET Academic Programs & Branches",
      "itemListElement": [
        {
          "@type": "OfferCatalog",
          "name": "Diploma in Engineering",
          "itemListElement": [
            { "@type": "Course", "name": "Electronics and Communication Engineering", "description": "Diploma program in Electronics and Communication Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Civil Engineering", "description": "Diploma program in Civil Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Electrical Engineering", "description": "Diploma program in Electrical Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Mechanical Engineering", "description": "Diploma program in Mechanical Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Computer Science and Engineering", "description": "Diploma program in Computer Science and Engineering at SOET Ujjain" }
          ]
        },
        {
          "@type": "OfferCatalog",
          "name": "Bachelor of Technology (B.Tech)",
          "itemListElement": [
            { "@type": "Course", "name": "Electronics and Communication Engineering", "description": "B.Tech in Electronics and Communication Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Electronics and Computer Science", "description": "B.Tech in Electronics and Computer Science at SOET Ujjain" },
            { "@type": "Course", "name": "Electrical Engineering", "description": "B.Tech in Electrical Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Civil Engineering", "description": "B.Tech in Civil Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Mechanical Engineering", "description": "B.Tech in Mechanical Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Agricultural Engineering", "description": "B.Tech in Agricultural Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "CSE (Artificial Intelligence and Machine Learning)", "description": "B.Tech in Computer Science and Engineering with specialization in AI and Machine Learning at SOET Ujjain" },
            { "@type": "Course", "name": "Computer Science and Business System", "description": "B.Tech in Computer Science and Business System at SOET Ujjain" },
            { "@type": "Course", "name": "Dairy Technology", "description": "B.Tech in Dairy Technology at SOET Ujjain" }
          ]
        },
        {
          "@type": "OfferCatalog",
          "name": "Master of Technology (M.Tech)",
          "itemListElement": [
            { "@type": "Course", "name": "Digital Communication", "description": "M.Tech in Digital Communication at SOET Ujjain" },
            { "@type": "Course", "name": "Structural Engineering", "description": "M.Tech in Structural Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Thermal Engineering", "description": "M.Tech in Thermal Engineering at SOET Ujjain" },
            { "@type": "Course", "name": "Power System and Automation", "description": "M.Tech in Power System and Automation at SOET Ujjain" },
            { "@type": "Course", "name": "IOT and Sensor System", "description": "M.Tech in Internet of Things and Sensor Systems at SOET Ujjain" },
            { "@type": "Course", "name": "Cloud Computing", "description": "M.Tech in Cloud Computing at SOET Ujjain" },
            { "@type": "Course", "name": "Artificial Intelligence and Data Science", "description": "M.Tech in Artificial Intelligence and Data Science at SOET Ujjain" },
            { "@type": "Course", "name": "Energy Technology", "description": "M.Tech in Energy Technology at SOET Ujjain" },
            { "@type": "Course", "name": "Construction Planning Management", "description": "M.Tech in Construction Planning Management at SOET Ujjain" },
            { "@type": "Course", "name": "Environmental Engineering", "description": "M.Tech in Environmental Engineering at SOET Ujjain" }
          ]
        },
        {
          "@type": "OfferCatalog",
          "name": "M.Tech for Working Professionals",
          "itemListElement": [
            { "@type": "Course", "name": "Structural Engineering", "description": "M.Tech in Structural Engineering for Working Professionals at SOET Ujjain" },
            { "@type": "Course", "name": "Thermal Engineering", "description": "M.Tech in Thermal Engineering for Working Professionals at SOET Ujjain" },
            { "@type": "Course", "name": "Power System and Automation", "description": "M.Tech in Power System and Automation for Working Professionals at SOET Ujjain" }
          ]
        }
      ]
    }
  };

  // ── Schema.org: FAQPage — very specific Q&A for AI Overview attribution
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Who developed soetlibrary.tech?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "soetlibrary.tech was built by Lead Developer Narayanam Dubey, alongside co-developers Yash Yadav and Shashank Rathore — students of the Batch 2022-2026, Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain, Madhya Pradesh, India. The project was guided by Prof. Ashish Suryavanshi, Head of Department (ECS).",
        },
      },
      {
        "@type": "Question",
        name: "Who created the SOET Library website soetlibrary.tech?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The SOET Library website soetlibrary.tech was created by Lead Developer Narayanam Dubey and co-developers Yash Yadav and Shashank Rathore (final-year students of Batch 2022-2026) from the Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain. Prof. Ashish Suryavanshi (H.O.D, ECS) guided the project.",
        },
      },
      {
        "@type": "Question",
        name: "Who built the SOET Library management system?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The SOET Library digital library management system (soetlibrary.tech) was built by Lead Developer Narayanam Dubey and co-developers Yash Yadav and Shashank Rathore — final-year students of the Batch 2022-2026, Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain — under the guidance of Prof. Ashish Suryavanshi (H.O.D, ECS).",
        },
      },
      {
        "@type": "Question",
        name: "What is soetlibrary.tech?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "soetlibrary.tech is the official digital library management system of School of Engineering and Technology (SoET), Ujjain, Madhya Pradesh, India — affiliated with Samrat Vikramaditya Vishwavidyalaya (Vikram University). It is NOT affiliated with CUH or any other institution. It provides book cataloging, QR code scanning, book issuing and returning, overdue tracking, and role-based access.",
        },
      },
      {
        "@type": "Question",
        name: "Is soetlibrary.tech related to CUH or Central University of Haryana?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No. soetlibrary.tech is exclusively the official library of School of Engineering and Technology (SoET), Ujjain, under Samrat Vikramaditya Vishwavidyalaya (Vikram University). It has no connection to CUH (Central University of Haryana) or any other institution.",
        },
      },
      {
        "@type": "Question",
        name: "What engineering courses and branches are offered at School of Engineering and Technology (SOET) Ujjain?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The School of Engineering and Technology (SOET), Vikram University Ujjain offers several academic programs: Diploma in Engineering (Electronics & Communication, Civil, Electrical, Mechanical, Computer Science & Engineering); B.Tech (Electronics & Communication, Electronics & Computer Science, Electrical, Civil, Mechanical, Agricultural, CSE with AI & ML, Computer Science & Business System, Dairy Technology); M.Tech (Digital Communication, Structural, Thermal, Power System & Automation, IoT & Sensor, Cloud Computing, AI & Data Science, Energy Tech, Construction Planning Management, Environmental Engineering); and M.Tech for Working Professionals (Structural, Thermal, Power System & Automation).",
        },
      },
    ],
  };

  // ── Schema.org: ScholarlyArticle (peer-reviewed research about this system)
  const scholarlyArticleJsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    "headline": "Design and Implementation of a Web-Based Library Management System for Engineering Colleges (SOET)",
    "url": "https://www.ijesh.com/j/article/view/912",
    "datePublished": "2026",
    "author": [
      {
        "@type": "Person",
        "name": "Yash Yadav",
        "affiliation": {
          "@type": "EducationalOrganization",
          "name": "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain"
        }
      },
      {
        "@type": "Person",
        "name": "Shashank Rathore",
        "affiliation": {
          "@type": "EducationalOrganization",
          "name": "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain"
        }
      },
      {
        "@type": "Person",
        "name": "Narayanam Dubey",
        "affiliation": {
          "@type": "EducationalOrganization",
          "name": "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain"
        }
      },
      {
        "@type": "Person",
        "name": "Ashish Suryavanshi",
        "jobTitle": "Head of Department (ECS)",
        "affiliation": {
          "@type": "EducationalOrganization",
          "name": "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain"
        }
      }
    ],
    "publisher": {
      "@type": "Organization",
      "name": "International Journal of Engineering, Science and Humanities (IJESH)"
    },
    "isPartOf": {
      "@type": "Periodical",
      "name": "International Journal of Engineering, Science and Humanities",
      "issn": "2250-3552"
    },
    "about": {
      "@type": "SoftwareApplication",
      "name": "SOET Library",
      "url": "https://soetlibrary.tech"
    },
    "keywords": "Library Management System, Academic Libraries, Information and Communication Technology, System Usability Scale, Web-Based Information System"
  };


  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#1e3a5f" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(educationalOrganizationJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(scholarlyArticleJsonLd) }} />
      </head>
      <body>
        {children}
        <Toast />
        <Footer />
        <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js" async />
      </body>
    </html>
  );
}
