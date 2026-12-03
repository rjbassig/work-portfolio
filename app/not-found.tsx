import { ErrorPage } from "@/components/error-page";
import { errorCopy } from "@/components/error-copy";

export default function NotFound() {
  return <ErrorPage code="ERROR 404" tip={errorCopy["404"]} />;
}
