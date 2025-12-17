export interface Profile {
    id: string;
    full_name: string | null;
    company_name: string | null;
    avatar_url: string | null;
    logo_url: string | null;
    primary_color: string | null;
    website: string | null;
    lead_form_config?: any; // Define strictly if known
    updated_at: string | null;
}
