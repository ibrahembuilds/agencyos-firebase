import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, CheckCircle } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, addDoc } from "firebase/firestore";

interface FormField {
    id: string;
    type: 'text' | 'email' | 'phone' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file';
    label: string;
    placeholder?: string;
    required: boolean;
    options?: string[];
    width?: 'full' | 'half';
}

interface LeadForm {
    id: string;
    user_id: string;
    title: string;
    description: string | null;
    fields: any;
    settings: any;
}

interface DynamicFormRendererProps {
    form: LeadForm;
    className?: string;
}

export function DynamicFormRenderer({ form, className }: DynamicFormRendererProps) {
    const fields = form.fields as unknown as FormField[];
    const settings = form.settings as unknown as {
        submitButtonText: string;
        successMessage: string;
        theme?: string
    };

    const [submitted, setSubmitted] = useState(false);
    const [formData, setFormData] = useState<Record<string, string | boolean | number>>({});

    const handleInputChange = (fieldId: string, value: string | boolean | number) => {
        setFormData(prev => ({ ...prev, [fieldId]: value }));
    };

    const submitLead = useMutation({
        mutationFn: async () => {
            // Map form data to lead columns
            let name = "Unknown Lead";
            let email = "";
            let phone = null;
            let company = null;
            let message = "";

            // Smart mapping based on field types and labels
            const customData: Record<string, string | boolean | number> = {};

            fields.forEach(field => {
                const value = formData[field.id];
                const labelLower = field.label.toLowerCase();

                if (!value) return;

                if (field.type === 'email') {
                    email = String(value);
                } else if (field.type === 'phone' || labelLower.includes('phone')) {
                    phone = String(value);
                } else if (labelLower.includes('name') && !labelLower.includes('company')) {
                    name = String(value);
                } else if (labelLower.includes('company') || labelLower.includes('business')) {
                    company = String(value);
                } else if (labelLower.includes('message') || field.type === 'textarea') {
                    message += (message ? "\n\n" : "") + `${field.label}: ${value}`;
                } else {
                    customData[field.label] = value;
                }
            });

            // Fallback if no specific "Name" field found but we have other text fields
            if (name === "Unknown Lead") {
                const firstTextField = fields.find(f => f.type === 'text' && formData[f.id]);
                if (firstTextField) name = String(formData[firstTextField.id]);
            }

            if (!email) throw new Error("Email is required");

            await addDoc(collection(db, 'leads'), {
                user_id: form.user_id,
                name,
                email,
                phone,
                company,
                message: message || null,
                custom_data: customData,
                status: 'new',
                created_at: new Date().toISOString()
            });
        },
        onSuccess: () => {
            setSubmitted(true);
            toast.success("Form submitted successfully");
        },
        onError: (err) => {
            toast.error(err.message || "Failed to submit form");
            console.error(err);
        }
    });

    if (submitted) {
        return (
            <div className={`text-center py-12 ${className}`}>
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold mb-2">Thank you!</h3>
                <p className="text-muted-foreground">
                    {settings.successMessage || "We've received your request and will get back to you soon."}
                </p>
            </div>
        );
    }

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                submitLead.mutate();
            }}
            className={`space-y-6 ${className}`}
        >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {fields.map(field => {
                    const isFullWidth = field.width === 'full' || field.type === 'textarea';
                    return (
                        <div key={field.id} className={isFullWidth ? "col-span-1 md:col-span-2" : "col-span-1"}>
                            <Label className="mb-2 block">
                                {field.label} {field.required && <span className="text-red-500">*</span>}
                            </Label>

                            {field.type === 'textarea' ? (
                                <Textarea
                                    placeholder={field.placeholder}
                                    required={field.required}
                                    onChange={e => handleInputChange(field.id, e.target.value)}
                                />
                            ) : field.type === 'select' ? (
                                <Select onValueChange={val => handleInputChange(field.id, val)} required={field.required}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {field.options?.map(opt => (
                                            <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : field.type === 'checkbox' ? (
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id={field.id}
                                        onCheckedChange={checked => handleInputChange(field.id, checked)}
                                        required={field.required}
                                    />
                                    <label htmlFor={field.id} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                        {field.placeholder || "Yes"}
                                    </label>
                                </div>
                            ) : (
                                <Input
                                    type={field.type}
                                    placeholder={field.placeholder}
                                    required={field.required}
                                    onChange={e => handleInputChange(field.id, e.target.value)}
                                />
                            )}
                        </div>
                    );
                })}
            </div>

            <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={submitLead.isPending}
            >
                {submitLead.isPending ? (
                    <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                    </>
                ) : (
                    settings.submitButtonText || "Submit"
                )}
            </Button>
        </form>
    );
}
