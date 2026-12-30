import { Link } from "react-router-dom";
import { IdCard } from "lucide-react";

// Optional profile reminder. Never blocks joining or submitting work.
const RollNumberBanner = ({ user }) => {
  if (!user || user.role !== "Student" || user.rollNumber) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
      <p className="flex items-start gap-2">
        <IdCard className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          <span className="font-medium">Add your roll number if your class uses one.</span> It is optional and is not needed to submit practicals.
        </span>
      </p>
      <Link to="/profile" className="font-medium text-amber-950 underline underline-offset-4">
        Go to Profile
      </Link>
    </div>
  );
};

export default RollNumberBanner;
