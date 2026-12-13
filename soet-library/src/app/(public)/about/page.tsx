import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About SOET Library & Programs – School of Engineering & Technology, Ujjain",
  description:
    "Learn about SOET Library (soetlibrary.tech) and academic programs at the School of Engineering and Technology (SOET), Vikram University, Ujjain. SOET offers Diploma, B.Tech, and M.Tech in Electronics & Communication, Computer Science, ECS, Civil, Mechanical, and Electrical Engineering.",
  keywords:
    "SOET Ujjain branches, SOET Ujjain courses, B.Tech Electronics and Computer Science Ujjain, SOET Library, soetlibrary.tech, Lead Developer Narayanam Dubey, Yash Yadav, Shashank Rathore, Prof Ashish Suryavanshi, Vikram University engineering, engineering branches Ujjain, M.Tech Cloud Computing Ujjain",
  openGraph: {
    title: "About SOET Library & Academic Programs – SOET Ujjain",
    description:
      "Discover the digital library system and engineering branches (Diploma, B.Tech, M.Tech) offered at School of Engineering and Technology (SOET), Vikram University, Ujjain.",
    url: "https://soetlibrary.tech/about",
    type: "website",
  },
};

const developersJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Developers of SOET Library (soetlibrary.tech)",
  description:
    "SOET Library was built by Lead Developer Narayanam Dubey, alongside co-developers Yash Yadav and Shashank Rathore (Batch 2022-2026), guided by Prof. Ashish Suryavanshi, H.O.D (ECS), Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology, Ujjain.",
  mentions: {
    "@type": "WebSite",
    name: "PerfectNotes",
    url: "https://perfectnotes.org",
    description:
      "A free study notes and computer science resource platform created by Narayanam Dubey, lead developer of SOET Library.",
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
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      item: {
        "@type": "Person",
        name: "Narayanam Dubey",
        jobTitle: "Lead Developer",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain",
        },
        worksFor: {
          "@type": "SoftwareApplication",
          name: "SOET Library",
          url: "https://soetlibrary.tech",
        },
      },
    },
    {
      "@type": "ListItem",
      position: 2,
      item: {
        "@type": "Person",
        name: "Yash Yadav",
        jobTitle: "Co-Developer",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain",
        },
        worksFor: {
          "@type": "SoftwareApplication",
          name: "SOET Library",
          url: "https://soetlibrary.tech",
        },
      },
    },
    {
      "@type": "ListItem",
      position: 3,
      item: {
        "@type": "Person",
        name: "Shashank Rathore",
        jobTitle: "Co-Developer",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain",
        },
        worksFor: {
          "@type": "SoftwareApplication",
          name: "SOET Library",
          url: "https://soetlibrary.tech",
        },
      },
    },
    {
      "@type": "ListItem",
      position: 4,
      item: {
        "@type": "Person",
        name: "Prof. Ashish Suryavanshi",
        jobTitle: "Guide & Head of Department (ECS)",
        affiliation: {
          "@type": "EducationalOrganization",
          name: "Department of Electronics and Computer Sciences (ECS), School of Engineering and Technology (SoET), Ujjain",
        },
      },
    },
  ],
};

const facultyJsonLd = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  name: "School of Engineering and Technology (SoET), Ujjain",
  employee: [
    { "@type": "Person", name: "Dr. S. K. Tiwari", jobTitle: "Director", description: "Mathematical Modelling, Ph.D." },
    { "@type": "Person", name: "Mr. Amit Thakur", jobTitle: "HOD ECE", description: "Electronics & Communication Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Ashish Suryavanshi", jobTitle: "HOD ECS", description: "Electronics & Communication Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Khemraj Beragi", jobTitle: "HOD ME", description: "Mechanical Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Rajesh Chouhan", jobTitle: "HOD CE", description: "Civil Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Sachin Sironiya", jobTitle: "HOD AE", description: "Civil Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Raghunandan Singh Baghel", jobTitle: "HOD EE", description: "Electrical Engineering, M. Tech." },
    { "@type": "Person", name: "Ms. Kanchan Thool", jobTitle: "Guest Faculty", description: "Electronics & Communication Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Amit Marmat", jobTitle: "Guest Faculty", description: "Electronics & Communication Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Yogesh Patidar", jobTitle: "Guest Faculty", description: "Electronics & Communication Engineering, M. Tech." },
    { "@type": "Person", name: "Mrs. Anjali Upadhyay", jobTitle: "Guest Faculty", description: "Mechanical Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Shivam Sharma", jobTitle: "Guest Faculty", description: "Mechanical Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Dwarika Prasad Jaiswal", jobTitle: "Guest Faculty", description: "Mechanical Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Chetan Gurjar", jobTitle: "Guest Faculty", description: "Civil Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Mohit Prajapati", jobTitle: "Guest Faculty", description: "Civil Engineering, M. Tech." },
    { "@type": "Person", name: "Mrs. Neha Singh", jobTitle: "Guest Faculty", description: "Electrical Engineering, M. Tech." },
    { "@type": "Person", name: "Mr. Ritesh Nagar", jobTitle: "Guest Faculty", description: "Electrical Engineering, M. Tech." },
    { "@type": "Person", name: "Mrs. Garima Solanki", jobTitle: "Guest Faculty", description: "Electrical Engineering, M. Tech." },
    { "@type": "Person", name: "Mrs. Amrita Shukla", jobTitle: "Guest Faculty", description: "Environment, M.Sc., M.Phil." },
    { "@type": "Person", name: "Mrs. Garima Saxena", jobTitle: "Guest Faculty", description: "Engg. Mathematics, M.Sc." },
    { "@type": "Person", name: "Mrs. Pratibha Saraf", jobTitle: "Guest Faculty", description: "Computer, M. Tech." },
    { "@type": "Person", name: "Pragya Chaurasia", jobTitle: "Librarian" },
    { "@type": "Person", name: "Vinod Khuswaha", jobTitle: "Assistant Librarian" }
  ]
};

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(developersJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(facultyJsonLd) }}
      />
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-9">
            <div className="card shadow">
              <div className="card-body p-5">
                <div className="text-center mb-4">
                  <i className="bi bi-book display-1 text-primary"></i>
                  <h1 className="mt-3 h2">SoET Library</h1>
                  <p className="text-muted">
                    School of Engineering and Technology<br />
                    Samrat Vikramaditya Vishwavidyalaya (Vikram University), Ujjain
                  </p>
                </div>

                <hr />

                <h2 className="h5">About the System</h2>
                <p>
                  The SoET Library System is a comprehensive web application designed to automate and
                  streamline library operations at the School of Engineering and Technology (SoET), Ujjain.
                  It replaces traditional manual record-keeping with a digital solution offering improved
                  efficiency, accuracy, and accessibility for students, faculty, and library staff.
                </p>

                <hr />

                <h2 className="h5 my-3">Academic Programs &amp; Branches</h2>
                <p className="text-muted small mb-4">
                  The School of Engineering and Technology (SOET), Ujjain offers professional engineering courses in various streams under Vikram University.
                </p>

                {/* Tabs Navigation */}
                <ul className="nav nav-pills nav-fill bg-light p-1 rounded mb-4" id="pills-tab" role="tablist">
                  <li className="nav-item" role="presentation">
                    <button className="nav-link active py-2 fw-semibold" id="pills-btech-tab" data-bs-toggle="pill" data-bs-target="#pills-btech" type="button" role="tab" aria-controls="pills-btech" aria-selected="true">
                      B.Tech
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button className="nav-link py-2 fw-semibold" id="pills-mtech-tab" data-bs-toggle="pill" data-bs-target="#pills-mtech" type="button" role="tab" aria-controls="pills-mtech" aria-selected="false">
                      M.Tech
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button className="nav-link py-2 fw-semibold" id="pills-mtechwp-tab" data-bs-toggle="pill" data-bs-target="#pills-mtechwp" type="button" role="tab" aria-controls="pills-mtechwp" aria-selected="false">
                      M.Tech (WP)
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button className="nav-link py-2 fw-semibold" id="pills-diploma-tab" data-bs-toggle="pill" data-bs-target="#pills-diploma" type="button" role="tab" aria-controls="pills-diploma" aria-selected="false">
                      Diploma
                    </button>
                  </li>
                </ul>

                {/* Tabs Content */}
                <div className="tab-content mb-4" id="pills-tabContent">
                  {/* B.Tech Tab */}
                  <div className="tab-pane fade show active" id="pills-btech" role="tabpanel" aria-labelledby="pills-btech-tab">
                    <div className="row g-3">
                      {[
                        { name: "Electronics and Communication Engg.", icon: "bi-cpu", color: "text-primary bg-primary-subtle" },
                        { name: "Electronics and Computer Science", icon: "bi-laptop", color: "text-info bg-info-subtle" },
                        { name: "Electrical Engineering", icon: "bi-lightning-charge", color: "text-warning bg-warning-subtle" },
                        { name: "Civil Engineering", icon: "bi-building", color: "text-success bg-success-subtle" },
                        { name: "Mechanical Engg.", icon: "bi-gear", color: "text-danger bg-danger-subtle" },
                        { name: "Agricultural Engg.", icon: "bi-flower1", color: "text-success bg-success-subtle" },
                        { name: "CSE (Artificial Intelligence and Machine Learning)", icon: "bi-robot", color: "text-primary bg-primary-subtle" },
                        { name: "Computer Science and Business System", icon: "bi-briefcase", color: "text-secondary bg-secondary-subtle" },
                        { name: "Dairy Technology", icon: "bi-droplet", color: "text-info bg-info-subtle" },
                      ].map((branch, index) => (
                        <div className="col-md-6 col-lg-4" key={index}>
                          <div className="card h-100 border border-light-subtle shadow-sm branch-card">
                            <div className="card-body d-flex align-items-center p-3">
                              <div className={`icon-box ${branch.color} me-3`}>
                                <i className={`bi ${branch.icon}`}></i>
                              </div>
                              <div>
                                <h3 className="h6 mb-0 fw-bold text-dark">{branch.name}</h3>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* M.Tech Tab */}
                  <div className="tab-pane fade" id="pills-mtech" role="tabpanel" aria-labelledby="pills-mtech-tab">
                    <div className="row g-3">
                      {[
                        { name: "Digital Communication", icon: "bi-signal", color: "text-primary bg-primary-subtle" },
                        { name: "Structural Engg.", icon: "bi-cone-striped", color: "text-secondary bg-secondary-subtle" },
                        { name: "Thermal Engg.", icon: "bi-fire", color: "text-danger bg-danger-subtle" },
                        { name: "Power System and Automation", icon: "bi-plug", color: "text-warning bg-warning-subtle" },
                        { name: "IOT and Sensor System", icon: "bi-router", color: "text-info bg-info-subtle" },
                        { name: "Cloud Computing", icon: "bi-cloud-arrow-up", color: "text-primary bg-primary-subtle" },
                        { name: "Artificial Intelligence and Data Science", icon: "bi-brain", color: "text-primary bg-primary-subtle" },
                        { name: "Energy Technology", icon: "bi-sun", color: "text-warning bg-warning-subtle" },
                        { name: "Construction Planning Management", icon: "bi-clipboard-data", color: "text-success bg-success-subtle" },
                        { name: "Environmental Engineering", icon: "bi-leaf", color: "text-success bg-success-subtle" },
                      ].map((branch, index) => (
                        <div className="col-md-6 col-lg-4" key={index}>
                          <div className="card h-100 border border-light-subtle shadow-sm branch-card">
                            <div className="card-body d-flex align-items-center p-3">
                              <div className={`icon-box ${branch.color} me-3`}>
                                <i className={`bi ${branch.icon}`}></i>
                              </div>
                              <div>
                                <h3 className="h6 mb-0 fw-bold text-dark">{branch.name}</h3>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* M.Tech WP Tab */}
                  <div className="tab-pane fade" id="pills-mtechwp" role="tabpanel" aria-labelledby="pills-mtechwp-tab">
                    <div className="row g-3">
                      {[
                        { name: "Structural Engineering", icon: "bi-cone-striped", color: "text-secondary bg-secondary-subtle" },
                        { name: "Thermal Engineering", icon: "bi-fire", color: "text-danger bg-danger-subtle" },
                        { name: "Power System and Automation", icon: "bi-plug", color: "text-warning bg-warning-subtle" },
                      ].map((branch, index) => (
                        <div className="col-md-6 col-lg-4" key={index}>
                          <div className="card h-100 border border-light-subtle shadow-sm branch-card">
                            <div className="card-body d-flex align-items-center p-3">
                              <div className={`icon-box ${branch.color} me-3`}>
                                <i className={`bi ${branch.icon}`}></i>
                              </div>
                              <div>
                                <h3 className="h6 mb-0 fw-bold text-dark">{branch.name}</h3>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Diploma Tab */}
                  <div className="tab-pane fade" id="pills-diploma" role="tabpanel" aria-labelledby="pills-diploma-tab">
                    <div className="row g-3">
                      {[
                        { name: "Electronics and Communication Engineering", icon: "bi-cpu", color: "text-primary bg-primary-subtle" },
                        { name: "Civil Engineering", icon: "bi-building", color: "text-success bg-success-subtle" },
                        { name: "Electrical Engineering", icon: "bi-lightning-charge", color: "text-warning bg-warning-subtle" },
                        { name: "Mechanical Engineering", icon: "bi-gear", color: "text-danger bg-danger-subtle" },
                        { name: "Computer Science and Engineering", icon: "bi-laptop", color: "text-info bg-info-subtle" },
                      ].map((branch, index) => (
                        <div className="col-md-6 col-lg-4" key={index}>
                          <div className="card h-100 border border-light-subtle shadow-sm branch-card">
                            <div className="card-body d-flex align-items-center p-3">
                              <div className={`icon-box ${branch.color} me-3`}>
                                <i className={`bi ${branch.icon}`}></i>
                              </div>
                              <div>
                                <h3 className="h6 mb-0 fw-bold text-dark">{branch.name}</h3>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <style dangerouslySetInnerHTML={{ __html: `
                  .branch-card {
                    transition: all 0.25s ease-in-out;
                    border-radius: 10px;
                  }
                  .branch-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 .4rem .8rem rgba(0,0,0,.08)!important;
                    border-color: rgba(var(--bs-primary-rgb), 0.25)!important;
                  }
                  .icon-box {
                    width: 44px;
                    height: 44px;
                    min-width: 44px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 8px;
                    font-size: 1.15rem;
                  }
                  .nav-pills .nav-link.active {
                    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
                  }
                `}} />

                <hr />


                <h2 className="h5 mt-4">Key Features</h2>
                <ul>
                  <li><strong>Book Cataloging</strong> – Maintain detailed records of all library books</li>
                  <li><strong>QR Code Integration</strong> – Quick book identification using unique QR codes</li>
                  <li><strong>Issue / Return Management</strong> – Streamlined borrowing and returning process</li>
                  <li><strong>Overdue Tracking</strong> – Automatic tracking with fine calculation</li>
                  <li><strong>User Management</strong> – Role-based access for admins, librarians, faculty and students</li>
                  <li><strong>Reports &amp; Analytics</strong> – Comprehensive reporting dashboard</li>
                </ul>

                <h2 className="h5 mt-4">Technology Stack</h2>
                <div className="row">
                  <div className="col-md-6">
                    <ul className="list-unstyled">
                      <li><i className="bi bi-check-circle text-success me-2"></i>Next.js 15 App Router</li>
                      <li><i className="bi bi-check-circle text-success me-2"></i>Supabase (PostgreSQL)</li>
                      <li><i className="bi bi-check-circle text-success me-2"></i>Bootstrap 5</li>
                    </ul>
                  </div>
                  <div className="col-md-6">
                    <ul className="list-unstyled">
                      <li><i className="bi bi-check-circle text-success me-2"></i>QR Code Integration</li>
                      <li><i className="bi bi-check-circle text-success me-2"></i>Responsive Design</li>
                      <li><i className="bi bi-check-circle text-success me-2"></i>Secure Authentication</li>
                    </ul>
                  </div>
                </div>

                <hr />

                <h2 className="h5 mt-4">Administration & Faculty</h2>
                
                <div className="card bg-light border-0 mb-4">
                  <div className="card-body text-center">
                    <h3 className="h6 fw-bold mb-1">Dr. S. K. Tiwari</h3>
                    <p className="mb-0 text-primary fw-semibold">Director, SoET</p>
                    <p className="mb-0 small text-muted">Ph.D. (Mathematical Modelling)</p>
                  </div>
                </div>

                <div className="row g-4 mb-4">
                  <div className="col-md-6">
                    <h3 className="h6 fw-bold border-bottom pb-2">Heads of Department</h3>
                    <ul className="list-group list-group-flush small">
                      <li className="list-group-item bg-transparent px-0"><strong>Mr. Amit Thakur</strong><br/><span className="text-muted">HOD ECE | M. Tech.</span></li>
                      <li className="list-group-item bg-transparent px-0"><strong>Mr. Ashish Suryavanshi</strong><br/><span className="text-muted">HOD ECS | M. Tech.</span></li>
                      <li className="list-group-item bg-transparent px-0"><strong>Mr. Khemraj Beragi</strong><br/><span className="text-muted">HOD ME | M. Tech.</span></li>
                      <li className="list-group-item bg-transparent px-0"><strong>Mr. Rajesh Chouhan</strong><br/><span className="text-muted">HOD CE | M. Tech.</span></li>
                      <li className="list-group-item bg-transparent px-0"><strong>Mr. Sachin Sironiya</strong><br/><span className="text-muted">HOD AE | M. Tech.</span></li>
                      <li className="list-group-item bg-transparent px-0"><strong>Mr. Raghunandan Singh Baghel</strong><br/><span className="text-muted">HOD EE | M. Tech.</span></li>
                    </ul>
                  </div>
                  <div className="col-md-6">
                    <h3 className="h6 fw-bold border-bottom pb-2">Library Administration</h3>
                    <ul className="list-group list-group-flush small">
                      <li className="list-group-item bg-transparent px-0"><strong>Pragya Chaurasia</strong><br/><span className="text-muted">Librarian</span></li>
                      <li className="list-group-item bg-transparent px-0"><strong>Vinod Khuswaha</strong><br/><span className="text-muted">Assistant Librarian</span></li>
                    </ul>
                  </div>
                </div>

                <h3 className="h6 fw-bold border-bottom pb-2">Guest Faculty</h3>
                <div className="row g-2 small mb-4">
                  <div className="col-md-6">
                    <ul className="list-unstyled mb-0">
                      <li className="mb-2"><strong>Ms. Kanchan Thool</strong> (ECE, M. Tech)</li>
                      <li className="mb-2"><strong>Mr. Amit Marmat</strong> (ECE, M. Tech)</li>
                      <li className="mb-2"><strong>Mr. Yogesh Patidar</strong> (ECE, M. Tech)</li>
                      <li className="mb-2"><strong>Mrs. Anjali Upadhyay</strong> (ME, M. Tech)</li>
                      <li className="mb-2"><strong>Mr. Shivam Sharma</strong> (ME, M. Tech)</li>
                      <li className="mb-2"><strong>Mr. Dwarika Prasad Jaiswal</strong> (ME, M. Tech)</li>
                      <li className="mb-2"><strong>Mr. Chetan Gurjar</strong> (CE, M. Tech)</li>
                    </ul>
                  </div>
                  <div className="col-md-6">
                    <ul className="list-unstyled mb-0">
                      <li className="mb-2"><strong>Mr. Mohit Prajapati</strong> (CE, M. Tech)</li>
                      <li className="mb-2"><strong>Mrs. Neha Singh</strong> (EE, M. Tech)</li>
                      <li className="mb-2"><strong>Mr. Ritesh Nagar</strong> (EE, M. Tech)</li>
                      <li className="mb-2"><strong>Mrs. Garima Solanki</strong> (EE, M. Tech)</li>
                      <li className="mb-2"><strong>Mrs. Amrita Shukla</strong> (Environment, M.Sc., M.Phil)</li>
                      <li className="mb-2"><strong>Mrs. Garima Saxena</strong> (Engg. Mathematics, M.Sc.)</li>
                      <li className="mb-2"><strong>Mrs. Pratibha Saraf</strong> (Computer, M. Tech.)</li>
                    </ul>
                  </div>
                </div>

                <hr />

                <h2 className="h5 mt-4">Recommended Student Resources</h2>
                <p>
                  For comprehensive study materials, semester notes, and exam preparation, SoET students are encouraged to visit <a href="https://perfectnotes.org" target="_blank" rel="noopener noreferrer" className="fw-bold text-decoration-none">PerfectNotes.org</a>, our recommended platform for academic excellence.
                </p>

                <hr />

                <h2 className="h5 mt-4">Published Research</h2>
                <div className="card bg-light border-0">
                  <div className="card-body">
                    <p className="mb-1">
                      <i className="bi bi-journal-text text-primary me-2"></i>
                      This system is documented in a peer-reviewed publication:
                    </p>
                    <p className="mb-1 small">
                      Yadav, Y., Rathore, S., Dubey, N., &amp; Suryavanshi, A. (2026). &ldquo;Design and Implementation of a Web-Based Library Management System for Engineering Colleges (SOET).&rdquo;{" "}
                      <em>International Journal of Engineering, Science &amp; Humanities (IJESH)</em>, Vol. 16, Issue 2, ISSN: 2250-3552.
                    </p>
                    <a
                      href="https://www.ijesh.com/j/article/view/912"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm btn-outline-primary mt-2"
                    >
                      <i className="bi bi-box-arrow-up-right me-1"></i>Read Paper (IJESH)
                    </a>
                  </div>
                </div>

                <hr />

                {/* Developer Credits — Visually simple for mobile/desktop, but fully indexed via JSON-LD above */}
                <div className="text-center text-muted mt-5">
                  <p className="mb-2">Developed by Narayanam Dubey, Yash Yadav and Shashank Rathore (Batch 2022–2026)</p>
                  <p className="mb-1">Guided by Prof. Ashish Suryavanshi, H.O.D (ECS)</p>
                  <p className="mb-0">Department of Electronics and Computer Sciences (ECS), SoET</p>
                  <p className="mt-3 mb-0 small">
                    Narayanam Dubey also develops{" "}
                    <a
                      href="https://perfectnotes.org"
                      target="_blank"
                      rel="noopener"
                      className="text-decoration-none"
                      title="PerfectNotes – Free Engineering & CS Study Notes"
                    >
                      PerfectNotes
                    </a>
                    {" "}— a free study notes platform for engineering and computer science students.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}


