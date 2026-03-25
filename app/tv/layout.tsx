import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Hungama Raydar | raydar TV",
  description: "Kiosk view for competitive intelligence on micro dramas",
}

export default function TVLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
