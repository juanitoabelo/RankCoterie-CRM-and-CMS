"use client";

import { deleteCustomSubmissionForm } from "./actions";

/** Delete button for one form submission. Asks for confirmation first. */
export default function DeleteSubmissionButton({ submissionId }: { submissionId: string }) {
  return (
    <form
      action={deleteCustomSubmissionForm}
      onSubmit={(event) => {
        if (!window.confirm("Delete this submission and its uploaded files?")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="submissionId" value={submissionId} />
      <button type="submit" className="text-red-700 underline">
        Delete
      </button>
    </form>
  );
}
