"use client";

import { useState } from "react";

export default function DeleteAccountSection() {
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDeleteRequest() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/account/delete",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      // const result = await response.json();
      const contentType = response.headers.get("content-type");
      

let result: any;

if (contentType?.includes("application/json")) {
  result = await response.json();
} else {
  const text = await response.text();

  console.error("NON-JSON DELETE RESPONSE:", text);

  throw new Error(
    `Delete API returned ${response.status} instead of JSON.`
  );
}

      console.log(
        "ACCOUNT DELETE RESPONSE:",
        result
      );

      if (!response.ok) {
        throw new Error(
          result.error ||
            "Unable to process account deletion."
        );
      }

      // alert(
      //   `Authenticated customer: ${result.customer.email}`
      // );
   alert ("Your account deletion request has been submitted. You will be logged out and redirected to the homepage.");

    window.location.href = "/";
    } catch (error) {
      console.error(error);

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-12 border-t border-red-200 pt-10">
      <div className="rounded-lg border border-red-200 bg-red-50/40 p-6">

        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-red-600">
          Danger Zone
        </p>

        <h2 className="font-serif text-2xl text-[var(--ink)]">
          Delete your account
        </h2>

        <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)]">
          Permanently delete your customer account and
          request removal of your personal data from the
          store.
        </p>

        {!showConfirm ? (
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className="mt-6 border border-red-500 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
          >
            Delete my account
          </button>
        ) : (
          <div className="mt-6 rounded-md border border-red-300 bg-white p-5">

            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Are you sure?
            </h3>

            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              This action cannot be easily undone.
              Your account deletion request will be
              submitted to the store.
            </p>

            {error && (
              <p className="mt-4 text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  setShowConfirm(false)
                }
                className="border border-black/15 px-5 py-3 text-sm font-semibold text-[var(--ink)] transition hover:bg-black/5 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleDeleteRequest}
                className="bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? "Processing..."
                  : "Confirm deletion"}
              </button>

            </div>
          </div>
        )}

      </div>
    </section>
  );
}