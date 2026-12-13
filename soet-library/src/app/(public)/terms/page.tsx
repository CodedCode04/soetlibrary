import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service - SoET Library User Agreement",
  description: "Review the terms of service for using SoET Library. Understand user responsibilities, borrowing policies, and system usage guidelines.",
  keywords: "terms of service, user agreement, SoET Library terms, borrowing policies, usage guidelines",
};

export default function TermsPage() {
  return (
    <div className="container my-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h1 className="mb-4">Terms of Service</h1>
          <p className="text-muted">Last updated: April 2026</p>

          <h3 className="mt-5">1. Agreement to Terms</h3>
          <p>By accessing and using the SoET Library application (&quot;the Application&quot;), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.</p>

          <h3 className="mt-5">2. Use License</h3>
          <p>Permission is granted to temporarily download one copy of the materials (information or software) on SoET Library for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:</p>
          <ul>
            <li>Modify or copy the materials</li>
            <li>Use the materials for any commercial purpose or for any public display</li>
            <li>Attempt to decompile or reverse engineer any software contained on SoET Library</li>
            <li>Remove any copyright or other proprietary notations from the materials</li>
            <li>Transfer the materials to another person or &quot;mirror&quot; the materials on any other server</li>
            <li>Use the Application for any unlawful purpose or to solicit others to do unlawful acts</li>
          </ul>

          <h3 className="mt-5">3. Disclaimer</h3>
          <p>The materials on SoET Library are provided on an &apos;as is&apos; basis. SoET Library makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.</p>

          <h3 className="mt-5">4. Limitations</h3>
          <p>In no event shall SoET Library or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on SoET Library, even if we or our authorized representative has been notified orally or in writing of the possibility of such damage.</p>

          <h3 className="mt-5">5. Accuracy of Materials</h3>
          <p>The materials appearing on SoET Library could include technical, typographical, or photographic errors. SoET Library does not warrant that any of the materials on the Application are accurate, complete, or current. SoET Library may make changes to the materials contained on the Application at any time without notice.</p>

          <h3 className="mt-5">6. Links</h3>
          <p>SoET Library has not reviewed all of the sites linked to its website and is not responsible for the contents of any such linked site. The inclusion of any link does not imply endorsement by SoET Library of the site. Use of any such linked website is at the user&apos;s own risk.</p>

          <h3 className="mt-5">7. Modifications</h3>
          <p>SoET Library may revise these Terms of Service for the Application at any time without notice. By using the Application, you are agreeing to be bound by the then current version of these Terms of Service.</p>

          <h3 className="mt-5">8. Governing Law</h3>
          <p>These terms and conditions are governed by and construed in accordance with the laws of India, and you irrevocably submit to the exclusive jurisdiction of the courts in that location.</p>

          <h3 className="mt-5">9. User Accounts</h3>
          <p>If you create an account on SoET Library, you are responsible for maintaining the confidentiality of your account information and password. You agree to accept responsibility for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.</p>

          <h3 className="mt-5">10. User Conduct</h3>
          <p>You agree that you will not:</p>
          <ul>
            <li>Post content that is unlawful, threatening, abusive, defamatory, obscene, or otherwise objectionable</li>
            <li>Engage in harassment, hate speech, or discrimination</li>
            <li>Attempt to gain unauthorized access to the Application or connected systems</li>
            <li>Interfere with the normal operation of the Application</li>
            <li>Violate any applicable laws or regulations</li>
          </ul>

          <h3 className="mt-5">11. Content Ownership</h3>
          <p>SoET Library retains ownership of all intellectual property rights related to the Application, including but not limited to software, code, design, and content. You retain ownership of any content you submit to the Application, but grant SoET Library a license to use that content for operating and improving the service.</p>

          <h3 className="mt-5">12. Third-Party Services</h3>
          <p>The Application integrates with third-party services such as Google OAuth and Supabase. Your use of these services is subject to their respective terms of service and privacy policies.</p>

          <h3 className="mt-5">13. Limitation of Liability</h3>
          <p>Under no circumstances shall SoET Library, its directors, employees, or agents be liable to you for any indirect, incidental, special, consequential, or punitive damages arising from your use of or inability to use the Application.</p>

          <h3 className="mt-5">14. Termination</h3>
          <p>SoET Library reserves the right to terminate or suspend your account and access to the Application at any time, for any reason, including violation of these Terms of Service.</p>

          <h3 className="mt-5">15. Feedback</h3>
          <p>Any feedback, comments, ideas, improvements, or suggestions provided by you to SoET Library shall become the sole and exclusive property of SoET Library.</p>

          <h3 className="mt-5">16. Contact Information</h3>
          <p>If you have any questions about these Terms of Service, please contact us at:</p>
          <p>
            <strong>SoET Library</strong><br />
            School of Engineering & Technology<br />
            Samrat Vikramaditya Vishwavidyalaya<br />
            Ujjain, India<br />
            Email: <a href="mailto:support@soetlibrary.tech">support@soetlibrary.tech</a>
          </p>
        </div>
      </div>
    </div>
  );
}
