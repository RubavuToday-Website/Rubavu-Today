import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getMyPostById, updatePost } from "../../services/api";
import ArticleEditor from "../../components/article/ArticleEditor";
import { useToast, CardSkeleton as SkeletonCard } from "../../components/employee/EmployeeUI";
import { DEPARTMENTS } from "./employeeHelpers";

export default function EditArticle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        /* Ownership and visibility are decided by the backend; the response
           carries the capability map for this specific post. */
        const data = await getMyPostById(id);

        if (cancelled) return;

        if (!data) {
          setError("Unable to find this article.");
        } else {
          setPost(data);
        }
      } catch (err) {
        if (!cancelled) setError("Unable to load this article.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  /* Keep working on the article: stays a private draft. */
  const handleSaveDraft = useCallback(
    async (formData) => {
      if (saving) return;
      setSaving(true);
      try {
        formData.set("status", "draft");
        await updatePost(id, formData);
        toast.success("Draft yahindurwe neza. Uzabasha kwita ariko.");
        navigate("/employee/articles", { replace: true });
      } catch (err) {
        toast.error("Unable to save the draft. Please try again.");
      } finally {
        setSaving(false);
      }
    },
    [saving, id, navigate, toast]
  );

  /* Send the article to the Chief Editor for review. */
  const handleSubmitReview = useCallback(
    async (formData) => {
      if (saving) return;
      setSaving(true);
      try {
        formData.set("status", "pending");
        await updatePost(id, formData);
        toast.success("Changes saved. The article is pending review.");
        navigate("/employee/articles", { replace: true });
      } catch (err) {
        toast.error("Unable to update the article. Please try again.");
      } finally {
        setSaving(false);
      }
    },
    [saving, id, navigate, toast]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-40"><SkeletonCard /></div>
        <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-5">
          {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 px-6 py-14 text-center">
        <h2 className="text-lg font-bold text-slate-800">You cannot edit this article.</h2>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <button
          onClick={() => navigate("/employee/articles")}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          ← Back to my articles
        </button>
      </div>
    );
  }

  /* The backend capability map is the source of truth for edit access. */
  const capabilities = post?.permissions || {};
  const canEdit = Boolean(capabilities.canEditText || capabilities.canEditImage);

  if (!canEdit) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-14 text-center">
        <h2 className="text-lg font-bold text-slate-800">You cannot edit this article.</h2>
        <p className="mt-2 text-sm text-slate-600">You do not have permission to edit this article.</p>
        <button
          onClick={() => navigate("/employee/articles")}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          ← Back to my articles
        </button>
      </div>
    );
  }

  const currentStatus = String(post?.status || "").toLowerCase();
  const isDraft = currentStatus === "draft";

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Edit Article</h2>
          <p className="text-sm text-slate-500">
            {isDraft
              ? "This is a private draft. Make your changes and submit it for review."
              : "Changes will remain pending until an editor approves them."}
          </p>
        </div>
        <button
          onClick={() => navigate("/employee/articles")}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          ← Go back
        </button>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <ArticleEditor
          initial={post}
          categories={DEPARTMENTS}
          submitLabel="Submit for review"
          saving={saving}
          hideStatusField
          onSubmit={handleSubmitReview}
          draftLabel="Save as draft"
          onDraft={handleSaveDraft}
          onCancel={() => navigate("/employee/articles")}
          canChangeArticleLanguage={false}
        />
      </div>
    </div>
  );
}