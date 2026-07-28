import type { Metadata } from "next";
import NotFoundBody from "@/components/NotFound";

export const metadata: Metadata = {
  title: "الصفحة غير موجودة | Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <NotFoundBody />;
}
