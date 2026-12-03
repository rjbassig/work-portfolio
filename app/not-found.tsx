import { ErrorPage } from "@/components/error-page";

export default function NotFound() {
  return <ErrorPage code="ERROR 404" tip="Check the URL for typos or return to the homepage." />;
}
