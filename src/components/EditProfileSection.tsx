"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  firstName: string;
  lastName: string;
};

export default function EditProfileSection({
  firstName,
  lastName,
}: Props) {
    const router = useRouter();
  const [editing, setEditing] =
    useState(false);

  const [firstNameValue, setFirstNameValue] =
    useState(firstName);

  const [lastNameValue, setLastNameValue] =
    useState(lastName);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  async function handleSave() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/customer/profile",
        {
          method: "PATCH",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            firstName: firstNameValue,
            lastName: lastNameValue,
          }),
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.error ||
            "Unable to update your profile."
        );
      }

      setFirstNameValue(
        result.customer.firstName || ""
      );

      setLastNameValue(
        result.customer.lastName || ""
      );

      setEditing(false);
      router.refresh();

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="border border-[var(--line)] px-5 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
      >
        Edit profile
      </button>
    );
  }

  return (
    <div className="mt-6 border-t border-[var(--line)] pt-6">

      <h3 className="text-base font-semibold text-[var(--ink)]">
        Edit your profile
      </h3>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">

        <div>
          <label
            htmlFor="firstName"
            className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]"
          >
            First name
          </label>

          <input
            id="firstName"
            type="text"
            value={firstNameValue}
            onChange={(event) =>
              setFirstNameValue(
                event.target.value
              )
            }
            className="mt-2 w-full border border-[var(--line)] bg-white px-4 py-3 text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
        </div>

        <div>
          <label
            htmlFor="lastName"
            className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]"
          >
            Last name
          </label>

          <input
            id="lastName"
            type="text"
            value={lastNameValue}
            onChange={(event) =>
              setLastNameValue(
                event.target.value
              )
            }
            className="mt-2 w-full border border-[var(--line)] bg-white px-4 py-3 text-[var(--ink)] outline-none focus:border-[var(--ink)]"
          />
        </div>

      </div>

      {error && (
        <p className="mt-4 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-5 flex gap-3">

        <button
          type="button"
          disabled={loading}
          onClick={handleSave}
          className="bg-[var(--coral)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading
            ? "Saving..."
            : "Save changes"}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setFirstNameValue(firstName);
            setLastNameValue(lastName);
            setError("");
            setEditing(false);
          }}
          className="border border-[var(--line)] px-5 py-3 text-sm font-semibold text-[var(--ink)]"
        >
          Cancel
        </button>

      </div>

    </div>
  );
}