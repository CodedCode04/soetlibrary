"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";
import type { User } from "@/types";

type CompleteProfileForm = {
  name: string;
  phone: string;
  roll_number: string;
  student_id: string;
  course: string;
  branch: string;
  admission_year: string;
  current_semester: string;
  terms_accepted: boolean;
};

const branchOptionsByProgram: Record<string, Array<{ value: string; label: string }>> = {
  BTech: [
    { value: "CE-BTech", label: "Civil Engineering" },
    { value: "ME-BTech", label: "Mechanical Engineering" },
    { value: "EE-BTech", label: "Electrical Engineering" },
    { value: "ECE-BTech", label: "Electronics and Communication Engg." },
    { value: "ECS-BTech", label: "Electronics and Computer Science" },
    { value: "AE-BTech", label: "Agricultural Engineering" },
    { value: "DT-BTech", label: "Dairy Technology" },
  ],
  MTech: [
    { value: "SE-MTech", label: "Structural Engineering" },
    { value: "TE-MTech", label: "Thermal Engineering" },
    { value: "PSA-MTech", label: "Power System & Automation" },
    { value: "DC-MTech", label: "Digital Communication" },
    { value: "IOT-MTech", label: "IOT & Sensor Systems" },
    { value: "CC-Mtech", label: "Cloud Computing" },
  ],
};

const semesterOptionsByProgram: Record<string, number[]> = {
  BTech: [1, 2, 3, 4, 5, 6, 7, 8],
  MTech: [1, 2, 3, 4],
};

const getCurrentPeriodSemesters = (program: string) => {
  const currentMonth = new Date().getMonth() + 1;
  const isEvenPeriod = currentMonth >= 2 && currentMonth <= 7;
  const allSemesters = semesterOptionsByProgram[program] ?? [];

  if (isEvenPeriod) {
    return allSemesters.filter((semester) => semester % 2 === 0);
  }

  return allSemesters.filter((semester) => semester % 2 === 1);
};

const toTitleCase = (value: string) =>
  value.replace(/\b\w/g, (char) => char.toUpperCase());

export default function CompleteProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdate, setIsUpdate] = useState(false);
  const [isGoogleOnly, setIsGoogleOnly] = useState(false);
  const [email, setEmail] = useState("");
  const [modalCurrentPassword, setModalCurrentPassword] = useState("");
  const [modalNewPassword, setModalNewPassword] = useState("");
  const [modalConfirmPassword, setModalConfirmPassword] = useState("");
  const [showModalCurrentPassword, setShowModalCurrentPassword] = useState(false);
  const [showModalNewPassword, setShowModalNewPassword] = useState(false);
  const [showModalConfirmPassword, setShowModalConfirmPassword] = useState(false);
  const [form, setForm] = useState<CompleteProfileForm>({
    name: "",
    phone: "",
    roll_number: "",
    student_id: "",
    course: "",
    branch: "",
    admission_year: "",
    current_semester: "",
    terms_accepted: false,
  });

  useEffect(() => {
    const loadProfile = async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Please login again to continue.");
        router.push("/auth/login");
        return;
      }

      const { data: profileRow } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const mergedProfile: Partial<User> = {
        id: user.id,
        email: user.email ?? "",
        name: user.user_metadata?.name ?? user.user_metadata?.full_name ?? "",
        phone: user.user_metadata?.phone,
        roll_number: user.user_metadata?.roll_number,
        student_id: user.user_metadata?.student_id,
        course: user.user_metadata?.course,
        branch: user.user_metadata?.branch,
        admission_year: user.user_metadata?.admission_year,
        current_semester: user.user_metadata?.current_semester,
        profile_completed: user.user_metadata?.profile_completed,
        auth_provider: user.app_metadata?.provider,
        password_set: !!user.user_metadata?.password_set,
        ...profileRow,
      };

      setEmail(mergedProfile.email ?? "");
      setForm((prev) => ({
        ...prev,
        name: mergedProfile.name ?? "",
        phone: mergedProfile.phone ?? "",
        roll_number: mergedProfile.roll_number ?? "",
        student_id: mergedProfile.student_id ?? "",
        course: mergedProfile.course ?? "",
        branch: mergedProfile.branch ?? "",
        admission_year: mergedProfile.admission_year ? String(mergedProfile.admission_year) : "",
        current_semester: mergedProfile.current_semester ? String(mergedProfile.current_semester) : "",
        terms_accepted: Boolean((mergedProfile as { terms_accepted?: boolean })?.terms_accepted),
      }));

      setIsUpdate(Boolean(mergedProfile.profile_completed));
      setIsGoogleOnly(
        (mergedProfile.auth_provider === "google" || mergedProfile.auth_provider === "google_oauth") &&
          !mergedProfile.password_set,
      );
      setLoading(false);
    };

    void loadProfile();
  }, [router]);

  const availableBranches = useMemo(
    () => (form.course ? branchOptionsByProgram[form.course] ?? [] : []),
    [form.course],
  );

  const availableSemesters = useMemo(
    () => (form.course ? getCurrentPeriodSemesters(form.course) : []),
    [form.course],
  );

  const autoInfo = useMemo(() => {
    const semester = Number(form.current_semester);
    if (!form.course || !semester) {
      return "";
    }
    const currentYear = Math.ceil(semester / 2);
    const yearSuffix = ["st", "nd", "rd", "th"][Math.min(currentYear - 1, 3)] ?? "th";
    const semSuffix = ["st", "nd", "rd", "th", "th", "th", "th", "th"][Math.min(semester - 1, 7)] ?? "th";
    return `You are in ${currentYear}${yearSuffix} Year, ${semester}${semSuffix} Semester`;
  }, [form.course, form.current_semester]);

  const modalPasswordsMatch = useMemo(
    () => !modalConfirmPassword || modalNewPassword === modalConfirmPassword,
    [modalConfirmPassword, modalNewPassword],
  );

  const admissionYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 6 }, (_, index) => currentYear - index);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setIsSubmitting(false);
      toast.error("Please login again to continue.");
      router.push("/auth/login");
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      setIsSubmitting(false);
      toast.error("Session expired. Please login again.");
      router.push("/auth/login");
      return;
    }

    if (!form.terms_accepted) {
      setIsSubmitting(false);
      toast.error("Please accept the terms and conditions.");
      return;
    }

    // Verify student identity against the college database before allowing them to complete profile
    const verifyRes = await fetch("/api/auth/verify-student", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ roll_number: form.roll_number, name: form.name }),
    });

    if (!verifyRes.ok) {
      const verifyData = await verifyRes.json();
      setIsSubmitting(false);
      toast.error(verifyData.error || "Verification failed. Please check your Roll No and Name.");
      return;
    }

    const semesterNumber = Number(form.current_semester);
    const currentYear = semesterNumber ? Math.ceil(semesterNumber / 2) : undefined;

    const payload = {
      id: user.id,
      email: user.email ?? "",        // required – prevents NOT NULL violation on insert
      name: form.name,
      phone: form.phone,
      roll_number: form.roll_number,
      student_id: form.student_id,
      course: form.course,
      branch: form.branch,
      admission_year: Number(form.admission_year),
      current_semester: Number(form.current_semester),
      current_year: currentYear,
      university: "SVV",
      department: "SOET",
      terms_accepted: form.terms_accepted,
      profile_completed: true,
      is_removed: false,              // reset soft-delete if user is re-registering
      is_active: true,
      updated_at: new Date().toISOString(),
    };

    const { error: upsertError } = await supabase.from("users").upsert(payload, { onConflict: "id" });

    const { error: metadataError } = await supabase.auth.updateUser({
      data: {
        ...payload,
      },
    });

    setIsSubmitting(false);

    if (upsertError || metadataError) {
      toast.error((upsertError || metadataError)?.message || "Could not update profile.");
      return;
    }

    toast.success(isUpdate ? "Profile updated successfully." : "Profile completed successfully.");
    router.push(isUpdate ? "/auth/profile" : "/dashboard");
    router.refresh();
  };

  const handleEnrollmentChange = (value: string) => {
    const uppercased = value.toUpperCase();
    setForm((prev) => ({ ...prev, student_id: uppercased }));

    if (uppercased.length >= 3) {
      const yearDigits = uppercased.substring(1, 3);
      if (/^\d{2}$/.test(yearDigits)) {
        const year = 2000 + Number(yearDigits);
        if (year >= 2015 && year <= 2030) {
          setForm((prev) => ({ ...prev, admission_year: String(year) }));
        }
      }
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isGoogleOnly && !modalCurrentPassword) {
      toast.warning("Please enter your current password.");
      return;
    }

    if (!modalNewPassword || modalNewPassword.length < 8) {
      toast.warning("Password must be at least 8 characters long.");
      return;
    }

    if (modalNewPassword !== modalConfirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: modalNewPassword,
      data: { password_set: true },
    });

    if (error) {
      toast.error(error.message || "Password update failed.");
      return;
    }

    toast.success(isGoogleOnly ? "Password created." : "Password changed.");
    setModalCurrentPassword("");
    setModalNewPassword("");
    setModalConfirmPassword("");
    const modalElement = document.getElementById("passwordModal");
    type BootstrapModalInstance = { hide: () => void };
    type BootstrapModalStatic = {
      getInstance: (element: Element) => BootstrapModalInstance | null;
      new (element: Element): BootstrapModalInstance;
    };
    const bootstrapRef = (window as Window & { bootstrap?: { Modal?: BootstrapModalStatic } }).bootstrap;
    if (modalElement && bootstrapRef?.Modal) {
      const modal = bootstrapRef.Modal.getInstance(modalElement) || new bootstrapRef.Modal(modalElement);
      modal.hide();
    }
  };

  if (loading) {
    return <div className="text-center py-5">Loading profile...</div>;
  }

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow-lg">
            <div className="card-header bg-primary text-white text-center py-4">
              <h3 className="mb-0"><i className="bi bi-person-badge"></i> {isUpdate ? "Update" : "Complete"} Your Profile</h3>
              <p className="mb-0 mt-2 opacity-75">
                {isUpdate ? "Update your academic details below" : "Please fill in the required details to access the library"}
              </p>
            </div>
            <div className="card-body p-4">
              {!isUpdate ? (
                <div className="alert alert-info mb-4">
                  <i className="bi bi-info-circle"></i>
                  <strong>Welcome to SOET Library!</strong> Complete your profile to start borrowing books.
                </div>
              ) : null}

              <form onSubmit={handleSubmit} id="profileForm">
                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">University</label>
                    <input
                      type="text"
                      className="form-control bg-light"
                      value="Samrat Vikramaditya Vishwavidyalaya, Ujjain (M.P.)"
                      readOnly
                    />
                    <input type="hidden" name="university" value="SVV" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Department</label>
                    <input
                      type="text"
                      className="form-control bg-light"
                      value="School of Engineering & Technology"
                      readOnly
                    />
                    <input type="hidden" name="department" value="SOET" />
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-12">
                    <label className="form-label fw-bold">Email</label>
                    <input type="email" className="form-control bg-light" value={email} readOnly />
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Full Name <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      name="name"
                      id="fullName"
                      value={form.name}
                      onChange={(event) => setForm((prev) => ({ ...prev, name: toTitleCase(event.target.value) }))}
                      required
                      placeholder="Enter your full name"
                      autoCapitalize="words"
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Phone Number <span className="text-danger">*</span></label>
                    <div className="input-group">
                      <span className="input-group-text">+91</span>
                      <input
                        type="text"
                        className="form-control"
                        name="phone"
                        value={form.phone}
                        onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                        placeholder="10-digit mobile number"
                      />
                    </div>
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Enrollment No. <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control text-uppercase"
                      name="student_id"
                      id="enrollmentNo"
                      value={form.student_id}
                      onChange={(event) => handleEnrollmentChange(event.target.value)}
                      required
                      placeholder="V24R538290020"
                      pattern="[A-Za-z][0-9]{2}[A-Za-z][0-9]+"
                      title="Enter valid enrollment number"
                      style={{ textTransform: "uppercase" }}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Roll No. <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      name="roll_number"
                      id="rollNo"
                      value={form.roll_number}
                      onChange={(event) => setForm((prev) => ({ ...prev, roll_number: event.target.value }))}
                      required
                      placeholder="24326551"
                      pattern="[0-9]+"
                      title="Enter valid roll number"
                    />
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Program <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      name="course"
                      id="programSelect"
                      value={form.course}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          course: event.target.value,
                          branch: "",
                          current_semester: "",
                        }))
                      }
                      required
                    >
                      <option value="">Select Program</option>
                      <option value="BTech">B.Tech (4 years)</option>
                      <option value="MTech">M.Tech (2 years)</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Branch <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      name="branch"
                      id="branchSelect"
                      value={form.branch}
                      onChange={(event) => setForm((prev) => ({ ...prev, branch: event.target.value }))}
                      required
                      disabled={!form.course}
                    >
                      <option value="">{form.course ? "Select Branch" : "Select Program First"}</option>
                      {availableBranches.map((branch) => (
                        <option key={branch.value} value={branch.value}>{branch.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Admission Year <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      name="admission_year"
                      id="admissionYear"
                      value={form.admission_year}
                      onChange={(event) => setForm((prev) => ({ ...prev, admission_year: event.target.value }))}
                      required
                    >
                      <option value="">Select Year</option>
                      {admissionYears.map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                    <small className="text-muted">Year when you joined the college</small>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-bold">Current Semester <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      name="current_semester"
                      id="semesterSelect"
                      value={form.current_semester}
                      onChange={(event) => setForm((prev) => ({ ...prev, current_semester: event.target.value }))}
                      required
                      disabled={!form.course}
                    >
                      <option value="">{form.course ? "Select Semester" : "Select Program First"}</option>
                      {availableSemesters.map((semester) => (
                        <option key={semester} value={semester}>{semester} Semester</option>
                      ))}
                    </select>
                    <small className="text-muted">Your current semester</small>
                  </div>
                </div>

                <div className="row mb-3">
                  <div className="col-12">
                    <div className="alert alert-secondary py-2 mb-0" style={{ display: autoInfo ? "block" : "none" }}>
                      <i className="bi bi-calculator"></i> <span>{autoInfo || "Calculated year will appear here"}</span>
                    </div>
                  </div>
                </div>

                {isUpdate ? (
                  <div className="text-center mb-4 mt-4">
                    {isGoogleOnly ? (
                      <>
                        <button type="button" className="btn btn-outline-success" data-bs-toggle="modal" data-bs-target="#passwordModal">
                          <i className="bi bi-key"></i> Create Password for Email Login
                        </button>
                        <p className="text-muted small mt-2">
                          You logged in with Google. Create a password to also login with email.
                        </p>
                      </>
                    ) : (
                      <button type="button" className="btn btn-outline-warning" data-bs-toggle="modal" data-bs-target="#passwordModal">
                        <i className="bi bi-shield-lock"></i> Change Password
                      </button>
                    )}
                  </div>
                ) : null}

                <div className="form-check mb-4">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    id="terms"
                    checked={form.terms_accepted}
                    onChange={(event) => setForm((prev) => ({ ...prev, terms_accepted: event.target.checked }))}
                    required
                  />
                  <label className="form-check-label" htmlFor="terms">
                    I agree to the <a href="#" data-bs-toggle="modal" data-bs-target="#termsModal">Library Terms & Conditions</a>
                    and understand that:
                    <ul className="mb-0 mt-1">
                      <li>I can borrow up to 3 books at a time</li>
                      <li>Books must be returned within 14 days</li>
                      <li>Late returns will incur a fine of Rs. 5 per day</li>
                    </ul>
                  </label>
                </div>

                <div className="d-grid gap-2">
                  <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting}>
                    <i className="bi bi-check-circle"></i> {isUpdate ? "Update Profile" : "Complete Registration"}
                  </button>
                  {isUpdate ? (
                    <button type="button" className="btn btn-outline-secondary" onClick={() => router.push("/auth/profile")}> 
                      <i className="bi bi-arrow-left"></i> Back to Profile
                    </button>
                  ) : null}
                </div>

                {!isUpdate ? (
                  <div className="text-center mt-4 pt-3 border-top">
                    <p className="text-muted mb-2">Are you a library staff member?</p>
                    <button type="button" className="btn btn-outline-info" onClick={() => router.push("/auth/register")}>
                      <i className="bi bi-person-badge"></i> Request Librarian Access
                    </button>
                  </div>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="modal fade" id="termsModal" tabIndex={-1}>
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">SOET Library - Terms & Conditions</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              <h6>1. Borrowing Rules</h6>
              <ul>
                <li>Students can borrow up to 3 books at a time</li>
                <li>Faculty members can borrow up to 5 books at a time</li>
                <li>Standard loan period is 14 days</li>
                <li>Books can be renewed once if not reserved by others</li>
              </ul>

              <h6>2. Fines & Penalties</h6>
              <ul>
                <li>Late return fine: Rs. 5 per day per book</li>
                <li>Lost book: Full replacement cost + Rs. 100 processing fee</li>
                <li>Damaged book: Cost of repair or replacement</li>
              </ul>

              <h6>3. Library Card</h6>
              <ul>
                <li>Your library account is linked to your enrollment number</li>
                <li>Account will be automatically deactivated upon graduation</li>
                <li>Lost cards must be reported immediately</li>
              </ul>

              <h6>4. General Conduct</h6>
              <ul>
                <li>Maintain silence in the library</li>
                <li>No food or drinks near books</li>
                <li>Handle books with care</li>
              </ul>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary"
                data-bs-dismiss="modal"
                onClick={() => setForm((prev) => ({ ...prev, terms_accepted: true }))}
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      </div>

      {isUpdate ? (
        <div className="modal fade" id="passwordModal" tabIndex={-1} aria-labelledby="passwordModalLabel" aria-hidden="true">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className={`modal-header ${isGoogleOnly ? "bg-success" : "bg-warning"} bg-opacity-25`}>
                <h5 className="modal-title" id="passwordModalLabel">
                  {isGoogleOnly ? (
                    <><i className="bi bi-key"></i> Create Password</>
                  ) : (
                    <><i className="bi bi-shield-lock"></i> Change Password</>
                  )}
                </h5>
                <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <form onSubmit={handlePasswordSubmit}>
                <div className="modal-body">
                  {isGoogleOnly ? (
                    <div className="alert alert-info mb-3">
                      <i className="bi bi-google"></i> You signed in with Google.
                      Create a password to also login with your email address.
                    </div>
                  ) : (
                    <div className="mb-3">
                      <label className="form-label fw-bold">Current Password <span className="text-danger">*</span></label>
                      <div className="input-group">
                        <input
                          type={showModalCurrentPassword ? "text" : "password"}
                          className="form-control"
                          name="currentPassword"
                          id="currentPassword"
                          placeholder="Enter your current password"
                          value={modalCurrentPassword}
                          onChange={(event) => setModalCurrentPassword(event.target.value)}
                        />
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={() => setShowModalCurrentPassword((prev) => !prev)}
                        >
                          <i className={`bi ${showModalCurrentPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label fw-bold">{isGoogleOnly ? "Create Password" : "New Password"} <span className="text-danger">*</span></label>
                    <div className="input-group">
                      <input
                        type={showModalNewPassword ? "text" : "password"}
                        className="form-control"
                        name="newPassword"
                        id="newPassword"
                        placeholder="Enter password (min 8 characters)"
                        required
                        minLength={8}
                        value={modalNewPassword}
                        onChange={(event) => setModalNewPassword(event.target.value)}
                      />
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setShowModalNewPassword((prev) => !prev)}
                      >
                        <i className={`bi ${showModalNewPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                      </button>
                    </div>
                    <div className="form-text">Password must be at least 8 characters long.</div>
                  </div>

                  <div className="mb-0">
                    <label className="form-label fw-bold">Confirm Password <span className="text-danger">*</span></label>
                    <div className="input-group">
                      <input
                        type={showModalConfirmPassword ? "text" : "password"}
                        className={`form-control ${modalPasswordsMatch ? "" : "is-invalid"}`}
                        name="confirmPassword"
                        id="confirmPassword"
                        placeholder="Confirm your password"
                        required
                        value={modalConfirmPassword}
                        onChange={(event) => setModalConfirmPassword(event.target.value)}
                      />
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setShowModalConfirmPassword((prev) => !prev)}
                      >
                        <i className={`bi ${showModalConfirmPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                      </button>
                    </div>
                    <div className="invalid-feedback" id="passwordMismatch" style={{ display: modalPasswordsMatch ? "none" : "block" }}>
                      Passwords do not match!
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                  <button type="submit" className={`btn ${isGoogleOnly ? "btn-success" : "btn-warning"}`}>
                    {isGoogleOnly ? (
                      <><i className="bi bi-key"></i> Create Password</>
                    ) : (
                      <><i className="bi bi-shield-check"></i> Update Password</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
