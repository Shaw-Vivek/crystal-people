export type Review = {
  id: string;
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
};

export type Employee = {
  id: string;
  name: string;
  email: string | null;
  role: "employee" | "manager";
};

export type ReviewWithEmployee = Review & { employees: Pick<Employee, "name"> | null };

export const scoreLabels = ["Output quality", "Attendance", "Teamwork"] as const;
