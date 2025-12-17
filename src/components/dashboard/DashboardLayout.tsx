import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { NotificationBell } from "./NotificationBell";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { Profile } from "@/types";

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user } = useAuth();

  // Fetch brand colors to apply globally
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const docRef = doc(db, "profiles", user.id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return docSnap.data() as Profile;
      }
      return null;
    },
    enabled: !!user?.id,
  });

  const primaryColorHsl = profile?.primary_color ? hexToHsl(profile.primary_color) : '38 92% 50%'; // Default primary

  return (
    <div
      className="flex min-h-screen w-full bg-background"
      style={{
        // @ts-ignore
        '--primary': primaryColorHsl,
        '--primary-foreground': '#ffffff',
      } as React.CSSProperties}
    >
      <style dangerouslySetInnerHTML={{
        __html: `
            :root {
                --primary: ${primaryColorHsl};
                --radius: 0.75rem;
            }
        `}} />

      <Sidebar profile={profile} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 border-b border-border px-6 flex items-center justify-end shrink-0 bg-background/80 backdrop-blur-sm">
          <NotificationBell />
        </header>
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

// Helper to convert hex to HSL for shadcn compatibility (assuming shadcn uses HSL variables)
function hexToHsl(hex: string) {
  let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return '262.1 83.3% 57.8%'; // Default purple

  let r = parseInt(result[1], 16);
  let g = parseInt(result[2], 16);
  let b = parseInt(result[3], 16);

  r /= 255;
  g /= 255;
  b /= 255;

  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h: number = 0, s: number, l: number = (max + min) / 2;

  if (max == min) {
    h = s = 0; // achromatic
  } else {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  // format: H S% L%
  return `${(h * 360).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}
