import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Bell, Shield, LogOut, HelpCircle, FileText, Building2,
  Palette, Upload, Globe, Mail, Phone, MapPin, Image, FileEdit, LayoutTemplate,
  Save, Check, Download
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { db, uploadPublicFile } from "@/lib/database";
import { doc, getDoc, setDoc } from "@/lib/database";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";

// Helper for live preview
function hexToHsl(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return '262.1 83.3% 57.8%'; // Default
  let r = parseInt(result[1], 16);
  let g = parseInt(result[2], 16);
  let b = parseInt(result[3], 16);
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h: number = 0, s: number;
  const l: number = (max + min) / 2;
  if (max == min) { h = s = 0; } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `${(h * 360).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

interface BrandSettings {
  full_name: string;
  company_name: string;
  logo_url: string;
  company_description: string;
  company_website: string;
  company_email: string;
  company_phone: string;
  company_address: string;
  terms_and_conditions: string;
  primary_color: string;
  secondary_color: string;
  portfolio_headline: string;
  portfolio_subheadline: string;
  portfolio_cta_text: string;
  social_links: {
    facebook?: string;
    twitter?: string;
    linkedin?: string;
    instagram?: string;
  };
  lead_form_config?: {
    layout: 'default' | 'split' | 'minimal';
  };
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState("branding");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [brandSettings, setBrandSettings] = useState<BrandSettings>({
    full_name: '',
    company_name: '',
    logo_url: '',
    company_description: '',
    company_website: '',
    company_email: '',
    company_phone: '',
    company_address: '',
    terms_and_conditions: '',
    primary_color: '#8B5CF6',
    secondary_color: '#1E1B4B',
    portfolio_headline: 'Our Portfolio',
    portfolio_subheadline: 'Explore our completed and ongoing projects showcasing our expertise and creativity.',
    portfolio_cta_text: 'Start Your Project',
    social_links: {},
    lead_form_config: { layout: 'default' }
  });

  const { data: profileData, isLoading } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const docRef = doc(db, "profiles", user.id);
      const docSnap = await getDoc(docRef);

      const data = docSnap.exists() ? docSnap.data() as BrandSettings : null;
      if (data) {
        setBrandSettings({
          full_name: data.full_name || '',
          company_name: data.company_name || '',
          logo_url: data.logo_url || '',
          company_description: data.company_description || '',
          company_website: data.company_website || '',
          company_email: data.company_email || '',
          company_phone: data.company_phone || '',
          company_address: data.company_address || '',
          terms_and_conditions: data.terms_and_conditions || '',
          primary_color: data.primary_color || '#8B5CF6',
          secondary_color: data.secondary_color || '#1E1B4B',
          portfolio_headline: data.portfolio_headline || 'Our Portfolio',
          portfolio_subheadline: data.portfolio_subheadline || 'Explore our completed and ongoing projects showcasing our expertise and creativity.',
          portfolio_cta_text: data.portfolio_cta_text || 'Start Your Project',
          social_links: data.social_links || {},
          lead_form_config: data.lead_form_config || { layout: 'default' }
        });
      }
      return data;
    },
    enabled: !!user
  });

  // Real-time color preview
  useEffect(() => {
    const root = document.documentElement;
    if (brandSettings.primary_color) {
      root.style.setProperty('--primary', hexToHsl(brandSettings.primary_color));
    }
  }, [brandSettings.primary_color]);

  const updateProfile = useMutation({
    mutationFn: async (updates: Partial<BrandSettings>) => {
      if (!user?.id) throw new Error("No user ID");
      const docRef = doc(db, "profiles", user.id);
      await setDoc(docRef, {
        ...updates,
        updated_at: new Date().toISOString()
      }, { merge: true });
    },
    onSuccess: (_, variables) => {
      // Immediate update of global state
      queryClient.setQueryData(['profile', user?.id], (oldData: any) => ({
        ...oldData,
        ...variables
      }));

      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success("Settings updated successfully");
    },
    onError: (error) => {
      console.error("Update error:", error);
      toast.error("Failed to update settings");
    }
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user!.id}-logo-${Date.now()}.${fileExt}`;
      const publicUrl = await uploadPublicFile("brand-assets", fileName, file);

      setBrandSettings(prev => ({ ...prev, logo_url: publicUrl }));
      await updateProfile.mutateAsync({ logo_url: publicUrl });
      toast.success("Logo uploaded successfully");
    } catch (error) {
      console.error('Upload error:', error);
      toast.error("Failed to upload logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveAll = () => {
    updateProfile.mutate({
      ...brandSettings
    } as any);
  };

  const exportAgencyData = async () => {
    const tables = [
      'profiles', 'clients', 'client_activity', 'leads', 'lead_services',
      'services', 'projects', 'project_images', 'tasks', 'events', 'invoices',
      'forms', 'templates', 'proposals', 'notifications', 'portfolio_views'
    ];

    try {
      const results = await Promise.all(
        tables.map(async (table) => {
          const { data, error } = await supabase.from(table).select('*');
          if (error) throw error;
          return [table, data] as const;
        })
      );

      const backup = {
        exported_at: new Date().toISOString(),
        agencyos_version: 'mvp-supabase',
        data: Object.fromEntries(results),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `agencyos-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success('Agency data exported');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Unable to export agency data');
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 flex items-center justify-center min-h-screen">
        <div className="text-muted-foreground animate-pulse">Loading settings...</div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings & Branding</h1>
          <p className="text-muted-foreground mt-1">Manage your agency's brand identity, profile, and system preferences.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={exportAgencyData}>
            <Download className="w-4 h-4 mr-2" /> Export
          </Button>
          <Button variant="outline" onClick={() => signOut()}>
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
          <Button onClick={handleSaveAll} disabled={updateProfile.isPending} className="min-w-[120px]">
            {updateProfile.isPending ? "Saving..." : <><Save className="w-4 h-4 mr-2" /> Save Changes</>}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 bg-muted/50 p-1 h-auto mb-8">
          <TabsTrigger value="branding" className="data-[state=active]:bg-background py-3">
            <Palette className="w-4 h-4 mr-2" /> Branding
          </TabsTrigger>
          <TabsTrigger value="profile" className="data-[state=active]:bg-background py-3">
            <Building2 className="w-4 h-4 mr-2" /> Company Info
          </TabsTrigger>
          <TabsTrigger value="portfolio" className="data-[state=active]:bg-background py-3">
            <Image className="w-4 h-4 mr-2" /> Portfolio
          </TabsTrigger>
          <TabsTrigger value="forms" className="data-[state=active]:bg-background py-3">
            <LayoutTemplate className="w-4 h-4 mr-2" /> Forms
          </TabsTrigger>
          <TabsTrigger value="terms" className="data-[state=active]:bg-background py-3">
            <FileText className="w-4 h-4 mr-2" /> Terms
          </TabsTrigger>
        </TabsList>

        {/* BRANDING TAB */}
        <TabsContent value="branding" className="space-y-6 animate-in fade-in-50 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="md:col-span-1">
              <CardHeader>
                <CardTitle>Logo</CardTitle>
                <CardDescription>Your brand's visual identity</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center p-6 space-y-4">
                <div className="relative w-40 h-40 group">
                  {brandSettings.logo_url ? (
                    <img
                      src={brandSettings.logo_url}
                      alt="Logo"
                      className="w-full h-full object-contain rounded-xl border-2 border-dashed border-muted p-2"
                    />
                  ) : (
                    <div className="w-full h-full rounded-xl border-2 border-dashed border-muted flex items-center justify-center bg-muted/10 text-muted-foreground">
                      <Upload className="w-8 h-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center">
                    <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                      Change Logo
                    </Button>
                  </div>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleLogoUpload}
                  accept="image/*"
                  className="hidden"
                />
                <p className="text-xs text-muted-foreground text-center">
                  Recommended dimension: 200x200px.<br />Supports PNG, JPG.
                </p>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Brand Colors</CardTitle>
                <CardDescription>Define your agency's color palette</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Label>Color Presets</Label>
                  <div className="flex flex-wrap gap-3">
                    {[
                      { name: 'Royal Blue', primary: '#2563EB', secondary: '#1E3A8A' },
                      { name: 'Vibrant Purple', primary: '#8B5CF6', secondary: '#1E1B4B' },
                      { name: 'Emerald', primary: '#10B981', secondary: '#064E3B' },
                      { name: 'Sunset', primary: '#F97316', secondary: '#7C2D12' },
                      { name: 'Midnight', primary: '#0F172A', secondary: '#64748B' },
                      { name: 'Rose', primary: '#E11D48', secondary: '#881337' },
                    ].map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => setBrandSettings({
                          ...brandSettings,
                          primary_color: preset.primary,
                          secondary_color: preset.secondary
                        })}
                        className="group relative flex flex-col items-center gap-1.5 p-2 rounded-xl border hover:border-primary/50 hover:bg-muted/50 transition-all"
                      >
                        <div className="flex -space-x-2">
                          <div className="w-8 h-8 rounded-full border-2 border-background shadow-sm" style={{ backgroundColor: preset.primary }} />
                          <div className="w-8 h-8 rounded-full border-2 border-background shadow-sm" style={{ backgroundColor: preset.secondary }} />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground">
                          {preset.name}
                        </span>
                        {brandSettings.primary_color === preset.primary && (
                          <div className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full ring-2 ring-background" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label>Primary Color</Label>
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl border shadow-sm shrink-0 transition-transform hover:scale-105" style={{ backgroundColor: brandSettings.primary_color }} />
                      <div className="flex-1 space-y-2">
                        <Input
                          value={brandSettings.primary_color}
                          onChange={(e) => setBrandSettings({ ...brandSettings, primary_color: e.target.value })}
                          className="font-mono"
                        />
                        <Input
                          type="color"
                          value={brandSettings.primary_color}
                          onChange={(e) => setBrandSettings({ ...brandSettings, primary_color: e.target.value })}
                          className="p-1 h-8 w-full cursor-pointer"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">Used for buttons, links, and major accents.</p>
                  </div>

                  <div className="space-y-3">
                    <Label>Secondary Color</Label>
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl border shadow-sm shrink-0 transition-transform hover:scale-105" style={{ backgroundColor: brandSettings.secondary_color }} />
                      <div className="flex-1 space-y-2">
                        <Input
                          value={brandSettings.secondary_color}
                          onChange={(e) => setBrandSettings({ ...brandSettings, secondary_color: e.target.value })}
                          className="font-mono"
                        />
                        <Input
                          type="color"
                          value={brandSettings.secondary_color}
                          onChange={(e) => setBrandSettings({ ...brandSettings, secondary_color: e.target.value })}
                          className="p-1 h-8 w-full cursor-pointer"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">Used for headings, dark backgrounds, and footer.</p>
                  </div>
                </div>

                <Separator />

                <div>
                  <Label className="mb-4 block">Preview</Label>
                  <div className="rounded-xl border p-6 flex flex-col gap-4" style={{ backgroundColor: '#ffffff' }}>
                    <div className="h-4 w-1/3 rounded" style={{ backgroundColor: brandSettings.primary_color }}></div>
                    <div className="h-32 w-full rounded-lg bg-muted/20 border-2 border-dashed flex items-center justify-center text-sm text-muted-foreground">
                      Content Area
                    </div>
                    <Button style={{ backgroundColor: brandSettings.primary_color, color: 'white' }} className="w-fit">
                      Primary Color Button
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* COMPANY INFO TAB */}
        <TabsContent value="profile" className="space-y-6 animate-in fade-in-50 duration-300">
          <Card>
            <CardHeader>
              <CardTitle>Company Details</CardTitle>
              <CardDescription>Your business information displayed on proposals and invoices.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Company Name</Label>
                <Input
                  value={brandSettings.company_name}
                  onChange={(e) => setBrandSettings({ ...brandSettings, company_name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Full Name (My Name)</Label>
                <Input
                  value={brandSettings.full_name}
                  onChange={(e) => setBrandSettings({ ...brandSettings, full_name: e.target.value })}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Company Description</Label>
                <Textarea
                  rows={3}
                  value={brandSettings.company_description}
                  onChange={(e) => setBrandSettings({ ...brandSettings, company_description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Website</Label>
                <div className="relative">
                  <Globe className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input className="pl-9" value={brandSettings.company_website} onChange={(e) => setBrandSettings({ ...brandSettings, company_website: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input className="pl-9" value={brandSettings.company_email} onChange={(e) => setBrandSettings({ ...brandSettings, company_email: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <div className="relative">
                  <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input className="pl-9" value={brandSettings.company_phone} onChange={(e) => setBrandSettings({ ...brandSettings, company_phone: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <div className="relative">
                  <MapPin className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input className="pl-9" value={brandSettings.company_address} onChange={(e) => setBrandSettings({ ...brandSettings, company_address: e.target.value })} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Social Media</CardTitle>
              <CardDescription>Connect your profiles.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Facebook</Label>
                <Input
                  value={brandSettings.social_links.facebook || ''}
                  onChange={(e) => setBrandSettings({ ...brandSettings, social_links: { ...brandSettings.social_links, facebook: e.target.value } })}
                  placeholder="facebook.com/..."
                />
              </div>
              <div className="space-y-2">
                <Label>Twitter / X</Label>
                <Input
                  value={brandSettings.social_links.twitter || ''}
                  onChange={(e) => setBrandSettings({ ...brandSettings, social_links: { ...brandSettings.social_links, twitter: e.target.value } })}
                  placeholder="twitter.com/..."
                />
              </div>
              <div className="space-y-2">
                <Label>LinkedIn</Label>
                <Input
                  value={brandSettings.social_links.linkedin || ''}
                  onChange={(e) => setBrandSettings({ ...brandSettings, social_links: { ...brandSettings.social_links, linkedin: e.target.value } })}
                  placeholder="linkedin.com/..."
                />
              </div>
              <div className="space-y-2">
                <Label>Instagram</Label>
                <Input
                  value={brandSettings.social_links.instagram || ''}
                  onChange={(e) => setBrandSettings({ ...brandSettings, social_links: { ...brandSettings.social_links, instagram: e.target.value } })}
                  placeholder="instagram.com/..."
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PORTFOLIO TAB */}
        <TabsContent value="portfolio" className="space-y-6 animate-in fade-in-50 duration-300">
          <Card>
            <CardHeader>
              <CardTitle>Public Portfolio Settings</CardTitle>
              <CardDescription>Customize the appearance of your public portfolio page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Headline</Label>
                <Input
                  value={brandSettings.portfolio_headline}
                  onChange={(e) => setBrandSettings({ ...brandSettings, portfolio_headline: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Sub-headline</Label>
                <Textarea
                  rows={3}
                  value={brandSettings.portfolio_subheadline}
                  onChange={(e) => setBrandSettings({ ...brandSettings, portfolio_subheadline: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Call to Action (Button Text)</Label>
                <Input
                  value={brandSettings.portfolio_cta_text}
                  onChange={(e) => setBrandSettings({ ...brandSettings, portfolio_cta_text: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* FORM SETTINGS TAB */}
        <TabsContent value="forms" className="space-y-6 animate-in fade-in-50 duration-300">
          <Card>
            <CardHeader>
              <CardTitle>Global Lead Form Layout</CardTitle>
              <CardDescription>Default layout for your lead capture forms.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {['default', 'split', 'minimal'].map((layout) => (
                  <div
                    key={layout}
                    onClick={() => setBrandSettings({
                      ...brandSettings,
                      lead_form_config: { layout: layout as any }
                    })}
                    className={`
                            cursor-pointer rounded-xl border-2 p-6 transition-all hover:bg-muted/50 relative overflow-hidden group
                            ${brandSettings.lead_form_config?.layout === layout ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border'}
                        `}
                  >
                    <div className="mb-4 aspect-video rounded-lg bg-background border shadow-sm flex items-center justify-center p-4">
                      {layout === 'default' && <div className="w-1/2 h-3/4 bg-muted rounded flex flex-col gap-2 p-2"><div className="w-full h-2 bg-muted-foreground/20 rounded" /><div className="w-full h-2 bg-muted-foreground/20 rounded" /><div className="mt-auto w-full h-6 bg-primary/20 rounded" /></div>}
                      {layout === 'split' && <div className="flex gap-2 w-full h-full"><div className="w-1/2 bg-muted rounded p-2"><div className="w-full h-2 bg-muted-foreground/20 rounded" /></div><div className="w-1/2 bg-muted rounded p-2 flex flex-col justify-center"><div className="w-16 h-16 rounded-full bg-muted-foreground/10 mx-auto mb-2" /></div></div>}
                      {layout === 'minimal' && <div className="w-1/2 h-auto bg-muted rounded p-2 text-center"><div className="w-10 h-10 rounded-full bg-muted-foreground/10 mx-auto mb-2" /><div className="w-full h-2 bg-muted-foreground/20 rounded mb-2" /></div>}
                    </div>
                    <div className="text-center">
                      <h3 className="font-semibold capitalize">{layout} Layout</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {layout === 'default' && "Standard centered form"}
                        {layout === 'split' && "Side-by-side with details"}
                        {layout === 'minimal' && "Clean and simple"}
                      </p>
                    </div>
                    {brandSettings.lead_form_config?.layout === layout && (
                      <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TERMS TAB */}
        <TabsContent value="terms" className="space-y-6 animate-in fade-in-50 duration-300">
          <Card>
            <CardHeader>
              <CardTitle>Terms & Conditions</CardTitle>
              <CardDescription>Default legal text for proposals and invoices.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={brandSettings.terms_and_conditions}
                onChange={(e) => setBrandSettings({ ...brandSettings, terms_and_conditions: e.target.value })}
                placeholder="Enter your terms..."
                className="font-mono text-sm leading-relaxed min-h-[400px]"
              />
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}
