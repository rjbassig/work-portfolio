"use client";

import { ErrorPage } from "@/components/error-page";
import "./globals.css";

export default function GlobalError() {
  return <html lang="en"><body><ErrorPage code="ERROR 500" tip="Refresh the page once. If the problem continues, please let me know." /></body></html>;
}
