import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { DynamicFormRenderer } from "@/components/lead/DynamicFormRenderer";
import { Zap } from "lucide-react";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

interface LeadForm {
    id: string;
    user_id: string;
    title: string;
    description: string | null;
    fields: any;
    settings: any;
}

export default function PublicForm() {
    const { formId } = useParams<{ formId: string }>();

    const { data: form, isLoading } = useQuery({
        queryKey: ["public-form", formId],
        queryFn: async () => {
            if (!formId) return null;
            const docRef = doc(db, "forms", formId);
            const docSnap = await getDoc(docRef);
            if (!docSnap.exists()) throw new Error("Form not found");
            return { id: docSnap.id, ...docSnap.data() } as LeadForm;
        },
        enabled: !!formId,
    });

    const { data: profile } = useQuery({
        queryKey: ["form-owner-profile", form?.user_id],
        queryFn: async () => {
            if (!form?.user_id) return null;
            const docRef = doc(db, "profiles", form.user_id);
            const docSnap = await getDoc(docRef);
            return docSnap.exists() ? docSnap.data() : null;
        },
        enabled: !!form?.user_id
    });

    if (isLoading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-muted-foreground">Loading...</div>
            </div>
        );
    }

    if (!form) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-foreground mb-2">Form Not Found</h1>
                    <p className="text-muted-foreground">This form doesn't exist or has been removed.</p>
                </div>
            </div>
        );
    }

    // Calculate HSL for primary color
    const primaryColorHsl = profile?.primary_color ? hexToHsl(profile.primary_color) : '38 92% 50%';

    // Set document title
    useEffect(() => {
        if (form?.title) {
            const companyName = profile?.company_name || profile?.full_name || "AgencyOS";
            document.title = `${form.title} | ${companyName}`;
        }
    }, [form, profile]);

    return (
        <div
            className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5"
            style={{
                // @ts-ignore
                '--primary': primaryColorHsl,
            } as React.CSSProperties}
        >
            <style dangerouslySetInnerHTML={{
                __html: `
                    :root {
                        --primary: ${primaryColorHsl};
                    }
                `}}
            />

            {/* Header */}
            <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-10">
                <div className="container max-w-4xl mx-auto px-4 py-4">
                    <div className="flex items-center gap-3">
                        {profile?.logo_url ? (
                            <img src={profile.logo_url} alt="Logo" className="w-10 h-10 rounded-xl object-cover" />
                        ) : (
                            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                                <Zap className="w-6 h-6 text-primary-foreground" />
                            </div>
                        )}
                        <div>
                            <h1 className="font-semibold text-foreground">
                                {profile?.company_name || profile?.full_name || "Get in Touch"}
                            </h1>
                            <p className="text-sm text-muted-foreground">{form.title}</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Form */}
            <main className="container max-w-2xl mx-auto px-4 py-12">
                <div className="glass rounded-2xl p-8 border border-white/20 shadow-xl bg-white/50 dark:bg-black/40 backdrop-blur-md">
                    <div className="text-center mb-8">
                        <h2 className="text-2xl font-bold text-foreground mb-2">{form.title}</h2>
                        {form.description && (
                            <p className="text-muted-foreground">
                                {form.description}
                            </p>
                        )}
                    </div>

                    <DynamicFormRenderer form={form} />
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-border py-6 mt-12">
                <div className="container max-w-4xl mx-auto px-4 text-center text-sm text-muted-foreground">
                    Powered by Agency OS
                </div>
            </footer>
        </div>
    );
}

// Check if hexToHsl needs to be added. 
function hexToHsl(hex: string) {
    let result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return '38 92% 50%'; // Default primary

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
