export interface User {
  id: string;
  email: string;
  name: string;
  role: "student" | "user" | "librarian" | "faculty" | "admin";
  faculty_privileges_enabled?: boolean;
  phone?: string;
  roll_number?: string;
  student_id?: string;
  department?: string;
  branch?: string;
  course?: string;
  batch?: string;
  admission_year?: number;
  graduation_year?: number;
  current_year?: number;
  current_semester?: number;
  university?: string;
  profile_completed?: boolean;
  is_active?: boolean;
  approval_status?: string;
  auth_provider?: string;
  password_set?: boolean;
  is_removed?: boolean;
  created_at?: string;
  updated_at?: string;
  profile_pic?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn?: string;
  category?: string;
  publisher?: string;
  publication_year?: number;
  total_copies: number;
  available_copies: number;
  shelf_location?: string;
  description?: string;
  cover_image_url?: string;
  cover_image_back_url?: string;
  qr_code?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  book_id: string;
  status: "borrowed" | "returned" | "overdue";
  issue_date: string;
  due_date: string;
  return_date?: string;
  fine_amount?: number;
  issued_by?: string;
  returned_by?: string;
  remarks?: string;
  created_at?: string;
  user?: User;
  book?: Book;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type:
    | "overdue_reminder"
    | "due_soon_reminder"
    | "book_issued"
    | "book_returned"
    | "custom"
    | "general";
  is_read: boolean;
  created_at: string;
}

