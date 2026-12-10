"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { PublicJobItem } from "@/lib/jobs";
import type { JobLevel, JobType } from "@/models/Job";

const roleFilterPills = [
  "ALL",
  "Full-time",
  "Internship",
  "Research / Fellow",
  "Founding Team",
] as const;

export default function JobsClient({
  jobs: initialJobs,
  isAuthenticated,
  canPostJob,
}: {
  jobs: PublicJobItem[];
  isAuthenticated: boolean;
  canPostJob: boolean;
}) {
  const [jobs, setJobs] = useState<PublicJobItem[]>(initialJobs);
  const [searchQuery, setSearchQuery] = useState("");
  const [activePill, setActivePill] = useState<(typeof roleFilterPills)[number]>("ALL");
  const [workModeFilter, setWorkModeFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [directReferralsOnly, setDirectReferralsOnly] = useState(false);

  const [selectedJob, setSelectedJob] = useState<PublicJobItem | null>(null);
  const [referralSent, setReferralSent] = useState(false);
  const [referralError, setReferralError] = useState<string | null>(null);
  const [referralNote, setReferralNote] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [submittingReferral, setSubmittingReferral] = useState(false);

  const [showPostModal, setShowPostModal] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [postingJob, setPostingJob] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newWorkMode, setNewWorkMode] = useState<"Remote" | "Hybrid" | "On-site">("Hybrid");
  const [newType, setNewType] = useState<JobType>("Full-time");
  const [newLevel, setNewLevel] = useState<JobLevel>("mid");
  const [newCompensation, setNewCompensation] = useState("");
  const [newSkills, setNewSkills] = useState("");
  const [newDescription, setNewDescription] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedJob(null);
        setShowPostModal(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (q) {
        const hay = [
          job.title,
          job.company,
          job.location,
          job.type,
          job.postedBy,
          ...job.skills,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activePill !== "ALL" && job.type !== activePill) return false;
      if (workModeFilter !== "all" && job.workMode.toLowerCase() !== workModeFilter) return false;
      if (levelFilter !== "all" && job.level !== levelFilter) return false;
      if (directReferralsOnly && !job.directReferral) return false;
      return true;
    });
  }, [jobs, searchQuery, activePill, workModeFilter, levelFilter, directReferralsOnly]);

  async function handleReferralSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedJob || !referralNote.trim()) return;
    setSubmittingReferral(true);
    setReferralError(null);
    try {
      const res = await fetch(`/api/jobs/${selectedJob.id}/referrals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeUrl: resumeUrl.trim() || undefined,
          coverNote: referralNote.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setReferralError(data.error ?? "Failed to send referral request.");
        return;
      }
      setReferralSent(true);
    } finally {
      setSubmittingReferral(false);
    }
  }

  async function handleCreateJob(e: FormEvent) {
    e.preventDefault();
    setPostingJob(true);
    setPostError(null);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          company: newCompany,
          location: newLocation,
          workMode: newWorkMode,
          type: newType,
          level: newLevel,
          compensation: newCompensation || undefined,
          skills: newSkills,
          description: newDescription || undefined,
          directReferral: true,
        }),
      });
      const data = (await res.json()) as { error?: string; job?: PublicJobItem };
      if (!res.ok || !data.job) {
        setPostError(data.error ?? "Failed to post role.");
        return;
      }
      setJobs((prev) => [data.job!, ...prev]);
      setShowPostModal(false);
      setNewTitle("");
      setNewCompany("");
      setNewLocation("");
      setNewCompensation("");
      setNewSkills("");
      setNewDescription("");
    } finally {
      setPostingJob(false);
    }
  }

  return (
    <div className="bg-background text-foreground">
      <section className="px-6 pt-[32px] pb-[40px] lg:px-[48px]">
        <div className="mx-auto max-w-[1184px]">
          <div className="flex flex-col justify-between gap-[24px] pb-[24px] lg:flex-row lg:items-end">
            <div className="flex max-w-[768px] flex-col gap-[7px]">
              <div className="flex items-center gap-[8px]">
                <span className="size-[8px] shrink-0 rounded-[12px] bg-accent" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase leading-[13.2px] tracking-[1.1px] text-accent">
                  DISPATCH BOARD · VERIFIED HIRING DESK
                </span>
              </div>
              <h1 className="pt-px font-serif text-[36px] font-normal leading-[1.2] tracking-[-1px] text-foreground sm:text-[40px] sm:leading-[48px]">
                Alumni Jobs &amp; Referrals
              </h1>
              <p className="text-[15px] font-normal leading-[23.25px] text-muted">
                Roles shared directly by IIIT Lucknow graduates — apply or request direct referrals.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-4">
              {canPostJob ? (
                <button
                  type="button"
                  onClick={() => setShowPostModal(true)}
                  className="inline-flex cursor-pointer items-center gap-[6px] rounded-[4px] bg-accent px-[20px] py-[10px] text-[14px] font-medium text-white hover:opacity-90"
                >
                  <Image src="/figma/jobs/icon-plus.svg" alt="" width={18} height={18} className="size-[18px]" />
                  <span>Post a Role</span>
                </button>
              ) : (
                <Link
                  href={isAuthenticated ? "/onboarding?verify=1" : "/login?next=/jobs"}
                  className="inline-flex items-center gap-[6px] rounded-[4px] bg-accent px-[20px] py-[10px] text-[14px] font-medium text-white hover:opacity-90"
                >
                  <span>{isAuthenticated ? "Verify to Post a Role" : "Sign in to Post a Role"}</span>
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 rounded-[2px] border border-border bg-[#f5f3ed] sm:grid-cols-3">
            <div className="px-4 py-4">
              <div className="font-mono text-[11px] font-semibold text-muted uppercase">OPEN ROLES</div>
              <div className="font-serif text-2xl font-semibold">{jobs.length} Active</div>
            </div>
            <div className="border-t border-border px-4 py-4 sm:border-t-0 sm:border-l">
              <div className="font-mono text-[11px] font-semibold text-muted uppercase">DIRECT REFERRALS</div>
              <div className="font-serif text-2xl font-semibold">
                {jobs.filter((j) => j.directReferral).length} Roles
              </div>
            </div>
            <div className="border-t border-border px-4 py-4 sm:border-t-0 sm:border-l">
              <div className="font-mono text-[11px] font-semibold text-muted uppercase">FILTERED MATCHES</div>
              <div className="font-serif text-2xl font-semibold text-accent">
                {filteredJobs.length} Shown
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-[#edeae1]/60 px-6 py-[13px] lg:px-[48px]">
        <div className="mx-auto flex max-w-[1184px] flex-wrap items-center gap-[12px]">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, company, skill, location..."
            className="h-[34px] min-w-[220px] flex-1 rounded-[2px] border border-border bg-white px-3 text-[13px]"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            {roleFilterPills.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => setActivePill(pill)}
                className={`cursor-pointer rounded-[2px] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase ${
                  activePill === pill
                    ? "bg-foreground text-white"
                    : "border border-border bg-white text-muted hover:text-foreground"
                }`}
              >
                {pill}
              </button>
            ))}
          </div>

          <select
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value)}
            className="rounded-[2px] border border-border bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="all">All Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="on-site">On-site</option>
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded-[2px] border border-border bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="all">All Levels</option>
            <option value="intern">Intern</option>
            <option value="mid">Mid</option>
            <option value="senior">Senior</option>
            <option value="founding">Founding</option>
          </select>

          <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold uppercase">
            <input
              type="checkbox"
              checked={directReferralsOnly}
              onChange={(e) => setDirectReferralsOnly(e.target.checked)}
              className="size-4 accent-accent"
            />
            Direct Referrals
          </label>
        </div>
      </section>

      <section className="mx-auto max-w-[1184px] px-6 py-10 lg:px-0">
        <div className="divide-y divide-border overflow-hidden rounded-[2px] border border-border bg-white">
          {filteredJobs.map((job) => (
            <article
              key={job.id}
              className="flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[2px] bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold uppercase">
                    {job.type}
                  </span>
                  <span className="rounded-[2px] border border-border px-2 py-0.5 font-mono text-[11px] text-muted uppercase">
                    {job.workMode}
                  </span>
                  {job.compensation && (
                    <span className="rounded-[2px] bg-surface px-2 py-0.5 font-mono text-[11px] text-brand uppercase">
                      {job.compensation}
                    </span>
                  )}
                </div>

                <h2 className="font-serif text-2xl font-medium text-foreground">{job.title}</h2>
                <p className="text-sm text-muted">
                  {job.company} · {job.location} · Posted by {job.postedBy}
                </p>
                {job.description && (
                  <p className="max-w-2xl text-sm text-muted">{job.description}</p>
                )}
                {job.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-[2px] border border-border bg-[#f5f3ed] px-2 py-0.5 font-mono text-[10px] uppercase"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                {job.applyUrl && (
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[4px] border border-border px-3.5 py-2 text-xs font-medium hover:border-foreground"
                  >
                    External Link ↗
                  </a>
                )}
                {job.directReferral && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJob(job);
                      setReferralSent(false);
                      setReferralError(null);
                      setReferralNote("");
                      setResumeUrl("");
                    }}
                    className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                  >
                    Request Referral →
                  </button>
                )}
              </div>
            </article>
          ))}

          {filteredJobs.length === 0 && (
            <div className="p-12 text-center">
              <p className="font-serif text-2xl text-foreground">No matching job listings yet.</p>
              <p className="mt-1 text-sm text-muted">
                Verified alumni and members can post openings directly to the board.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Referral Modal */}
      {selectedJob && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="w-full max-w-[500px] rounded-[4px] border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="font-mono text-[11px] font-semibold text-accent uppercase">
                  INTERNAL REFERRAL REQUEST
                </span>
                <h2 className="mt-1 font-serif text-2xl">{selectedJob.title}</h2>
                <p className="text-xs text-muted">
                  {selectedJob.company} · {selectedJob.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 text-xs"
              >
                ✕
              </button>
            </div>

            {!isAuthenticated ? (
              <div className="mt-5 space-y-4">
                <p className="text-sm text-muted">
                  Please sign in with your verified IIITL account to submit a referral request.
                </p>
                <Link
                  href="/login?next=/jobs"
                  className="inline-flex rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white"
                >
                  Sign in →
                </Link>
              </div>
            ) : referralSent ? (
              <div className="mt-5 space-y-4">
                <div
                  role="status"
                  className="rounded-[4px] border border-status-active/30 bg-status-active/10 p-4 text-sm text-status-active"
                >
                  Referral request submitted and relayed to {selectedJob.postedBy}. Track status in
                  your dashboard.
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedJob(null)}
                  className="cursor-pointer rounded-[4px] border border-border px-4 py-2 text-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleReferralSubmit} className="mt-5 space-y-4">
                {referralError && (
                  <p className="rounded-[4px] border border-accent/30 bg-accent/10 p-3 text-xs text-accent">
                    {referralError}
                  </p>
                )}
                <div>
                  <label className="block font-mono text-[11px] font-semibold uppercase">
                    CV / Portfolio URL
                  </label>
                  <input
                    type="url"
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="mt-1 w-full rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-semibold uppercase">
                    Cover Note
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={referralNote}
                    onChange={(e) => setReferralNote(e.target.value)}
                    placeholder="Share your batch, relevant projects, and fit..."
                    className="mt-1 w-full rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className="cursor-pointer rounded-[4px] border border-border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReferral}
                    className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {submittingReferral ? "Sending..." : "Send Request →"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Post Role Modal */}
      {showPostModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowPostModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-[4px] border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-border pb-3">
              <h2 className="font-serif text-2xl">Post an Alumni Role</h2>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 text-xs"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateJob} className="mt-4 grid gap-3 sm:grid-cols-2">
              {postError && (
                <p className="rounded-[4px] border border-accent/30 bg-accent/10 p-2 text-xs text-accent sm:col-span-2">
                  {postError}
                </p>
              )}
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Role title"
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                type="text"
                required
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                placeholder="Company"
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="Location"
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
              />
              <select
                value={newWorkMode}
                onChange={(e) => setNewWorkMode(e.target.value as "Remote" | "Hybrid" | "On-site")}
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
              >
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="On-site">On-site</option>
              </select>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as JobType)}
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
              >
                <option value="Full-time">Full-time</option>
                <option value="Internship">Internship</option>
                <option value="Research / Fellow">Research / Fellow</option>
                <option value="Founding Team">Founding Team</option>
              </select>
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as JobLevel)}
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
              >
                <option value="intern">Intern / New Grad</option>
                <option value="mid">Mid-level</option>
                <option value="senior">Senior / Staff</option>
                <option value="founding">Founding Team</option>
              </select>
              <input
                type="text"
                value={newCompensation}
                onChange={(e) => setNewCompensation(e.target.value)}
                placeholder="Comp / Stipend (optional)"
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newSkills}
                onChange={(e) => setNewSkills(e.target.value)}
                placeholder="Skills (comma-separated)"
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm sm:col-span-2"
              />
              <textarea
                rows={3}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Role overview & referral instructions..."
                className="rounded-[4px] border border-border bg-white px-3 py-2 text-sm sm:col-span-2"
              />
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="cursor-pointer rounded-[4px] border border-border px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingJob}
                  className="cursor-pointer rounded-[4px] bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  {postingJob ? "Posting..." : "Publish Role →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
