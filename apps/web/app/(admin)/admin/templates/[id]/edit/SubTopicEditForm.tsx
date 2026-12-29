"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  updateSubTopic,
  deleteSubTopic,
  updateSubTopicSections,
  updateSubTopicHiddenSections,
  type ActionResult,
} from "../../actions";
import RichTextarea from "@/components/admin/RichTextarea";
import ImageUploader from "@/components/admin/ImageUploader";
import WordCounter from "@/components/admin/WordCounter";
import ContentPageTemplateAssignmentCard from "@/components/admin/content-page-template-builder/ContentPageTemplateAssignmentCard";
import CustomFieldsEditor from "@/components/admin/custom-fields/CustomFieldsEditor";
import {
  hiddenSectionIds,
  serializeHiddenSectionIds,
} from "@/lib/content-page-template/section-visibility";

interface SubTopic {
  id: string;
  title: string;
  slug: string;
  body: string;
  status?: string | null;
  author?: string | null;
  featuredImageAssetId?: string | null;
  displaySections?: unknown;
  categoryId?: string | null;
  category?: { id: string; title: string; slug: string } | null;
  featuredImage?: { id: string } | null;
  sectionLinks: {
    section: { id: string; title: string; slug: string; order: number };
  }[];
}

interface TopicOption {
  id: string;
  title: string;
}

interface SectionOption {
  id: string;
  title: string;
}

export interface AuthorOption {
  label: string;
}

export default function SubTopicEditForm({
  subtopic,
  topicOptions,
  sectionOptions,
  contentPageTemplates,
  assignedContentPageTemplateId,
  authorOptions,
  defaultAuthor,
}: {
  subtopic: SubTopic;
  topicOptions: TopicOption[];
  sectionOptions: SectionOption[];
  contentPageTemplates: { id: string; name: string; layout: string; isDefault: boolean }[];
  assignedContentPageTemplateId: string | null;
  authorOptions: AuthorOption[];
  defaultAuthor: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(subtopic.title);
  const [body, setBody] = useState(subtopic.body ?? "");
  const [featuredImage, setFeaturedImage] = useState<string>(
    subtopic.featuredImageAssetId ?? ""
  );
  const [categoryId, setCategoryId] = useState(subtopic.categoryId ?? "");
  const [author, setAuthor] = useState(subtopic.author ?? "");
  const [status, setStatus] = useState(subtopic.status ?? "DRAFT");

  const initialLinkedIds = subtopic.sectionLinks.map((sl) => sl.section.id);
  const [linkedSectionIds, setLinkedSectionIds] = useState<string[]>(initialLinkedIds);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(
    () => new Set(hiddenSectionIds(subtopic.displaySections, initialLinkedIds)),
  );
  const [newSectionId, setNewSectionId] = useState("");

  const previewUrl = `/subtopic/${subtopic.slug}`;

  function onSubmit(formData: FormData) {
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    formData.set("slug", slug);
    formData.set("body", body);
    formData.set("categoryId", categoryId);
    formData.set("author", author);
    formData.set("featuredImageAssetId", featuredImage);
    formData.set("displaySections", serializeHiddenSectionIds(hiddenIds));
    formData.set("status", status);
    setMessage(null);
    startTransition(async () => {
      const res = await updateSubTopic(subtopic.id, formData);
      setMessage(res);
    });
  }

  function handleDelete() {
    if (!confirm("Are you sure you want to delete this subtopic?")) return;
    startTransition(async () => {
      await deleteSubTopic(subtopic.id);
      router.push("/admin/templates");
    });
  }

  function toggleSectionVisibility(sectionId: string) {
    const next = new Set(hiddenIds);
    if (next.has(sectionId)) next.delete(sectionId);
    else next.add(sectionId);
    setHiddenIds(next);
    setMessage(null);
    startTransition(async () => {
      const res = await updateSubTopicHiddenSections(subtopic.id, Array.from(next));
      setMessage(res);
    });
  }

  function addSection() {
    if (!newSectionId) return;
    if (linkedSectionIds.includes(newSectionId)) return;
    const addedId = newSectionId;
    const updated = [...linkedSectionIds, addedId];
    setLinkedSectionIds(updated);
    setNewSectionId("");
    startTransition(async () => {
      const res = await updateSubTopicSections(subtopic.id, updated);
      setMessage(res);
    });
  }

  function removeSection(sectionId: string) {
    const updated = linkedSectionIds.filter((id) => id !== sectionId);
    setLinkedSectionIds(updated);
    if (hiddenIds.has(sectionId)) {
      const nextHidden = new Set(hiddenIds);
      nextHidden.delete(sectionId);
      setHiddenIds(nextHidden);
    }
    startTransition(async () => {
      const res = await updateSubTopicSections(subtopic.id, updated);
      setMessage(res);
      if (!res.ok) return;
      const hiddenAfter = Array.from(hiddenIds).filter((id) => id !== sectionId);
      if (hiddenAfter.length !== hiddenIds.size) {
        await updateSubTopicHiddenSections(subtopic.id, hiddenAfter);
      }
    });
  }

  const linkedSections = sectionOptions.filter((s) => linkedSectionIds.includes(s.id));

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/templates" className="hover:text-zinc-700">SubTopics</a> /{" "}
        <span className="text-zinc-700">Edit</span>
      </p>
      <div className="flex items-start justify-between">
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">
          Edit: <span className="text-blue-600">{title}</span>
        </h1>
        <span className="text-xs text-zinc-400">Help with SEO (search engine optimization)</span>
      </div>

      <form action={onSubmit} className="mt-8 space-y-6">
        <CustomFieldsEditor contentType="subtopic" recordId={subtopic.id} />
        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
            {message.ok ? "Saved." : message.error}
          </p>
        )}

        {/* SubTopic URL */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <label className="block text-sm font-medium text-zinc-800">SubTopic URL</label>
          <div className="mt-2 flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
            <span className="text-sm text-zinc-600">{previewUrl}/</span>
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:underline"
            >
              – Preview Page 👁
            </a>
          </div>
        </div>

        {/* SubTopic Title */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <label className="block text-sm font-medium text-zinc-800">SubTopic Title</label>
          <input
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        {/* Content */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <label className="block text-sm font-medium text-zinc-800">SubTopic Content</label>
          <input type="hidden" name="body" value={body} />
          <RichTextarea
            name="_body"
            label=""
            value={body}
            onChange={setBody}
            placeholder="Write subtopic content..."
          />
        </div>

        {/* Featured Image */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <label className="block text-sm font-medium text-zinc-800">
            Upload Featured Image <span className="text-xs text-zinc-400">(Must be .jpg, .png, or .gif with max file size: 500kb)</span>
          </label>
          <input type="hidden" name="featuredImageAssetId" value={featuredImage} />
          {subtopic.featuredImage && (
            <div className="space-y-2">
              <p className="text-xs text-zinc-500">Featured Image:</p>
              <img
                src={`/api/assets/${subtopic.featuredImage.id}`}
                alt=""
                className="h-32 w-48 rounded-lg border border-zinc-200 object-cover"
              />
            </div>
          )}
          <ImageUploader
            name="featuredImageAssetId"
            label="Upload New Image"
            currentAssetId={featuredImage || null}
            onUpload={(id) => setFeaturedImage(id)}
          />
        </div>

        {/* Topic Details */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">Topic Details</h2>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-zinc-800">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="DRAFT">Draft</option>
              <option value="LIVE">Live</option>
            </select>
            <p className="mt-1 text-xs text-zinc-400">
              Only <span className="font-medium">Live</span> SubTopics render at /subtopic/{subtopic.slug}.
            </p>
          </div>

          {/* Related Topic */}
          <div>
            <label className="block text-sm font-medium text-zinc-800">Related Topic</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="">— Select Topic —</option>
              {topicOptions.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          {/* Author */}
          <div>
            <label className="block text-sm font-medium text-zinc-800">Author</label>
            <select
              name="author"
              value={author || defaultAuthor}
              onChange={(e) => setAuthor(e.target.value)}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              {(author || defaultAuthor) &&
                !authorOptions.some((a) => a.label === (author || defaultAuthor)) && (
                  <option value={author || defaultAuthor}>{author || defaultAuthor}</option>
                )}
              {authorOptions.map((a) => (
                <option key={a.label} value={a.label}>{a.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom Single Page Template Assignment */}
        <ContentPageTemplateAssignmentCard
          kind="subtopic"
          pageId={subtopic.id}
          templates={contentPageTemplates}
          assignedTemplateId={assignedContentPageTemplateId}
        />

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
          >
            {isPending ? "Saving..." : `UPDATE/SAVE SUBTOPIC PAGE`}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
          >
            Delete
          </button>
        </div>
      </form>

      {/* Section List */}
      <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-900">Section List</h2>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-zinc-600">Add a Section</label>
            <select
              value={newSectionId}
              onChange={(e) => setNewSectionId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="">— Select Section —</option>
              {sectionOptions
                .filter((s) => !linkedSectionIds.includes(s.id))
                .map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
            </select>
          </div>
          <button
            type="button"
            onClick={addSection}
            disabled={!newSectionId}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40"
          >
            Add Section
          </button>
        </div>
        <p className="text-xs text-zinc-400">
          Use the switch on each linked Section to show or hide it on the SubTopic page.
        </p>
        {linkedSections.length > 0 && (
          <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
            {linkedSections.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-sm text-zinc-800">{s.title}</span>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!hiddenIds.has(s.id)}
                      onChange={() => toggleSectionVisibility(s.id)}
                      className="h-4 w-4 rounded border-zinc-300"
                      aria-label={`Show ${s.title} on the SubTopic page`}
                    />
                    <span className="text-xs text-zinc-600">
                      {hiddenIds.has(s.id) ? "Hidden" : "Shown"}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeSection(s.id)}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {linkedSections.length === 0 && (
          <p className="text-xs text-zinc-400">No sections linked yet.</p>
        )}
      </div>

      <div className="mt-6">
        <WordCounter source={body} />
      </div>
    </div>
  );
}
