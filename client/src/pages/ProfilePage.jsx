// src/pages/ProfilePage.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useJoinClassMutation, useGetMySubjectsQuery } from "../features/student/studentApi";
import { useGetClassesQuery } from "../features/teacher/teacherApi";
import { useLogoutMutation, useUpdateProfileMutation } from "../features/auth/authApi";
import { endSession } from "../features/auth/session";
import { setUser } from "../features/auth/authSlice";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Loader2, LogOut } from "lucide-react";
import Page from "../components/common/Page";
import PageHeader from "../components/common/PageHeader";
import { Notice } from "../components/common/Feedback";
import { classMeta } from "../lib/format";

const Section = ({ title, children }) => (
  <section className="rounded-lg border border-border bg-card">
    <h2 className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">{title}</h2>
    <div className="p-5">{children}</div>
  </section>
);

const ProfilePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  const [logout] = useLogoutMutation();
  const [updateProfile, { isLoading: saving }] = useUpdateProfileMutation();
  const [joinClass, { isLoading: joining }] = useJoinClassMutation();
  const [classCode, setClassCode] = useState("");
  const [message, setMessage] = useState(null);
  const [rollNumber, setRollNumber] = useState(user?.rollNumber || "");
  const [rollMessage, setRollMessage] = useState(null);

  const isStudent = user?.role === "Student";
  const isTeacher = user?.role === "Teacher";

  const { data: subjectData } = useGetMySubjectsQuery(undefined, { skip: !isStudent });
  const { data: teacherClasses } = useGetClassesQuery(undefined, { skip: !isTeacher });

  const joinedClasses = subjectData?.data || [];
  // College details come from the class the teacher created, never typed by the student
  const college = joinedClasses[0]?.collegeName || teacherClasses?.[0]?.college?.name;

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch (err) {
      console.error("Logout failed", err);
    }
    dispatch(endSession());
    navigate("/login");
  };

  const handleSaveRoll = async (e) => {
    e.preventDefault();
    setRollMessage(null);
    if (!rollNumber.trim()) return setRollMessage({ type: "error", text: "Enter your roll number." });
    try {
      const res = await updateProfile({ rollNumber }).unwrap();
      dispatch(setUser({ ...user, ...res.user }));
      setRollMessage({ type: "success", text: "Roll number saved." });
    } catch (err) {
      setRollMessage({ type: "error", text: err?.data?.message || "Could not save your roll number." });
    }
  };

  const handleJoinClass = async () => {
    if (!classCode.trim()) return;
    setMessage(null);
    try {
      await joinClass(classCode.trim()).unwrap();
      setMessage({ type: "success", text: "You have joined the class." });
      setClassCode("");
    } catch (err) {
      setMessage({ type: "error", text: err?.data?.message || "Could not join the class. Check the code and try again." });
    }
  };

  const details = [
    { label: "Name", value: user?.name },
    { label: "Email", value: user?.email },
    { label: "Role", value: user?.role },
    { label: "College", value: college || (isStudent ? "Appears after you join a class" : "Appears after you create a class") },
    ...(isStudent ? [{ label: "Roll number", value: user?.rollNumber || "Not added yet" }] : []),
  ];

  return (
    <Page narrow>
      <PageHeader
        title="Profile"
        actions={
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut /> Log out
          </Button>
        }
      />

      <section className="rounded-lg border border-border bg-card">
        <dl className="grid gap-x-8 gap-y-4 p-5 sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label}>
              <dt className="text-xs text-muted-foreground">{d.label}</dt>
              <dd className="mt-0.5 break-words text-sm font-medium text-foreground">{d.value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      {isStudent && (
        <Section title="Roll number">
          <form onSubmit={handleSaveRoll} className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {user?.rollNumber
                ? "Your teacher sees this next to every practical you submit."
                : "You can add a roll number for your teacher’s class roster. It is optional and is not needed to submit practicals."}
            </p>
            <div className="flex max-w-sm gap-2">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="rollNumber" className="sr-only">Roll number</Label>
                <Input id="rollNumber" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="e.g. 23CS014" maxLength={20} disabled={saving} />
              </div>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : user?.rollNumber ? "Update" : "Save"}
              </Button>
            </div>
            {rollMessage && <Notice type={rollMessage.type}>{rollMessage.text}</Notice>}
          </form>
        </Section>
      )}

      {isStudent && (
        <Section title="Classes">
          <p className="text-sm text-muted-foreground">
            {joinedClasses.length > 0 ? (
              <>
                You have joined <span className="font-medium text-foreground">{joinedClasses.length}</span>{" "}
                {joinedClasses.length === 1 ? "class" : "classes"}.{" "}
                <Link to="/student/my-classes" className="font-medium text-primary hover:underline">
                  View my subjects
                </Link>
              </>
            ) : (
              "You have not joined any classes yet."
            )}
          </p>

          <div className="mt-5 space-y-1.5">
            <Label htmlFor="profileClassCode">Join another class</Label>
            <div className="flex gap-2">
              <Input
                id="profileClassCode"
                className="font-mono"
                placeholder="Enter class code"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                maxLength={8}
              />
              <Button onClick={handleJoinClass} disabled={joining}>
                {joining ? "Joining…" : "Join"}
              </Button>
            </div>
          </div>
          {message && (
            <div className="mt-3">
              <Notice type={message.type}>{message.text}</Notice>
            </div>
          )}
        </Section>
      )}

      {isTeacher && (
        <Section title="Classes you created">
          {teacherClasses && teacherClasses.length > 0 ? (
            <ul className="divide-y divide-border rounded-md border border-border">
              {teacherClasses.map((cls) => (
                <li key={cls._id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <Link to={`/teacher/class/${cls._id}`} className="block truncate text-sm font-medium text-foreground hover:underline">{cls.className}</Link>
                    <p className="truncate text-xs text-muted-foreground">{classMeta(cls)}</p>
                  </div>
                  <span className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                    {cls.classCode}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">You have not created any classes yet.</p>
          )}
          <Button asChild className="mt-5">
            <Link to="/teacher/create-class">Create a class</Link>
          </Button>
        </Section>
      )}
    </Page>
  );
};

export default ProfilePage;
