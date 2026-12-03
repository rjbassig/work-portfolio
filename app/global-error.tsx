"use client";

import { ErrorPage } from "@/components/error-page";
import { errorCopy } from "@/components/error-copy";
import "./globals.css";

export default function GlobalError() {
  return <html lang="en"><body><ErrorPage code="ERROR 500" tip={errorCopy["500"]} /></body></html>;
}
