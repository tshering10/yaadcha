"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CarFront,
  ContactRound,
  FileText,
  RefreshCw,
  Shield,
} from "lucide-react";

import { getApi } from "@/lib/api";
import type { ApiPage, DocumentType } from "@/features/dashboard/types";

const icons = [BookOpen, ContactRound, CarFront, Shield, FileText];

function fetchDocumentTypes() {
  return getApi<ApiPage<DocumentType>>("/api/document-types?page_size=100");
}

function iconFor(name: string) {
  const normalized = name.toLowerCase();
  if (normalized.includes("passport")) return BookOpen;
  if (normalized.includes("citizen") || normalized.includes("identity")) {
    return ContactRound;
  }
  if (
    normalized.includes("vehicle") ||
    normalized.includes("driving") ||
    normalized.includes("licence") ||
    normalized.includes("license")
  ) {
    return CarFront;
  }
  if (normalized.includes("insurance")) return Shield;
  return icons[4];
}

export function DocumentTypeGrid() {
  const [types, setTypes] = useState<DocumentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTypes = useCallback(async () => {
    try {
      const response = await fetchDocumentTypes();
      setTypes(response.results);
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "We could not load the document catalog.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  function retryLoad() {
    setLoading(true);
    setError("");
    void loadTypes();
  }

  useEffect(() => {
    let isMounted = true;
    fetchDocumentTypes()
      .then((response) => {
        if (isMounted) {
          setTypes(response.results);
          setError("");
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "We could not load the document catalog.",
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading && !types.length) {
    return (
      <p className="mt-8 rounded-lg border border-line bg-paper p-5 text-sm text-muted">
        Loading document types…
      </p>
    );
  }

  if (error && !types.length) {
    return (
      <div className="mt-8 rounded-lg border border-terracotta bg-paper p-5">
        <p className="text-sm leading-5 text-terracotta-deep" role="alert">
          {error}
        </p>
        <button
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-md border border-line px-3 text-sm text-ink hover:bg-beige"
          onClick={retryLoad}
          type="button"
        >
          <RefreshCw aria-hidden="true" size={15} />
          Try again
        </button>
      </div>
    );
  }

  if (!types.length) {
    return (
      <p className="mt-8 rounded-lg border border-line bg-paper p-5 text-sm text-muted">
        No document types are available right now.
      </p>
    );
  }

  return (
    <>
      {error && (
        <p className="mt-4 text-sm text-terracotta-deep" role="alert">
          {error}
        </p>
      )}
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {types.map((type) => {
          const Icon = iconFor(type.name);
          return (
            <li
              className="min-h-[150px] rounded-lg border border-line bg-paper p-5 transition-colors hover:border-gold"
              key={type.id}
            >
              <div className="flex items-center justify-between gap-4">
                <Icon
                  aria-hidden="true"
                  className="text-terracotta-deep"
                  size={20}
                  strokeWidth={1.8}
                />
                {type.last_checked && (
                  <span className="font-mono text-[11px] text-stone">
                    Checked {type.last_checked}
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-ink">
                {type.name}
              </h3>
              {type.requirements && (
                <p className="mt-1.5 whitespace-pre-line text-[13px] leading-[1.5] text-muted">
                  {type.requirements}
                </p>
              )}
              {type.renewal_office && (
                <p className="mt-2 text-xs text-stone">
                  Renewal office: {type.renewal_office}
                </p>
              )}
              {type.source && (
                <a
                  className="mt-2 inline-flex min-h-9 items-center text-xs font-medium text-terracotta-deep underline decoration-transparent underline-offset-4 hover:decoration-current"
                  href={type.source}
                  rel="noreferrer"
                  target="_blank"
                >
                  Official source
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
