"use client";

import { ErrorPage } from "@/components/error-page";
import { errorCopy } from "@/components/error-copy";

export default function Error() {
  return <ErrorPage code="ERROR 500" tip={errorCopy["500"]} />;
}
