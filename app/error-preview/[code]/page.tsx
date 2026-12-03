import { notFound } from "next/navigation";
import { ErrorPage } from "@/components/error-page";
import { errorCopy, type ErrorCode } from "@/components/error-copy";

const previewCodes: ErrorCode[] = ["401", "403", "503"];

export function generateStaticParams() {
  return previewCodes.map((code) => ({ code }));
}

export default async function ErrorPreview({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (process.env.NODE_ENV === "production") notFound();
  if (!previewCodes.includes(code as ErrorCode)) notFound();
  return <ErrorPage code={`ERROR ${code}`} tip={errorCopy[code as ErrorCode]} />;
}
