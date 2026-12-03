"use client";

import { ErrorPage } from "@/components/error-page";

export default function Error() {
  return <ErrorPage code="ERROR 500" tip="Refresh the page once. If the problem continues, please let me know." />;
}
