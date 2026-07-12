import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Plus, Trash2, Edit, Copy, Eye, GripVertical, Check, Settings, Code, FileText, Calendar, AlignLeft, List, CheckSquare } from "lucide-react";
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { cn } from "@/lib/utils";
import { db } from "@/lib/database";
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy } from "@/lib/database";

// Types
interface FormField {
    id: string;
    type: 'text' | 'email' | 'phone' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'date' | 'file';
    label: string;
    placeholder?: string;
    required: boolean;
    options?: string[]; // For select, radio
    width?: 'full' | 'half';
}

interface LeadForm {
    id: string;
    title: string;
    description: string | null;
    fields: FormField[];
    settings: {
        submitButtonText: string;
        successMessage: string;
        notificationEmail?: string;
        theme?: 'light' | 'dark' | 'system';
    };
    is_active: boolean;
    created_at: string;
}

const FIELD_TYPES = [
    { type: 'text', label: 'Text Input', icon: Code, description: 'Short text answer' },
    { type: 'email', label: 'Email', icon: MailIcon, description: 'Email address validation' },
    { type: 'phone', label: 'Phone', icon: PhoneIcon, description: 'Phone number input' },
    { type: 'textarea', label: 'Long Text', icon: AlignLeft, description: 'Longer paragraph text' },
    { type: 'select', label: 'Dropdown', icon: List, description: 'Select from options' },
    { type: 'date', label: 'Date', icon: Calendar, description: 'Date picker' },
    { type: 'checkbox', label: 'Checkbox', icon: CheckSquare, description: 'Single check option' },
];

function MailIcon(props: any) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg> }
function PhoneIcon(props: any) { return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg> }


export default function LeadForms() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [selectedForm, setSelectedForm] = useState<LeadForm | null>(null);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("fields"); // fields | settings | preview

    // Fetch Forms
    const { data: forms = [], isLoading } = useQuery({
        queryKey: ["lead-forms", user?.id],
        queryFn: async () => {
            if (!user?.id) return [];
            const q = query(
                collection(db, "forms"),
                where("user_id", "==", user.id),
                orderBy("created_at", "desc")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as LeadForm[];
        },
        enabled: !!user,
    });

    // Create Form Mutation
    const createForm = useMutation({
        mutationFn: async (newForm: Partial<LeadForm>) => {
            if (!user?.id) return;
            await addDoc(collection(db, "forms"), {
                user_id: user.id,
                title: newForm.title || "New Lead Form",
                description: newForm.description,
                fields: newForm.fields || [],
                settings: newForm.settings || { submitButtonText: 'Submit', successMessage: 'Thank you!' },
                created_at: new Date().toISOString(),
                is_active: newForm.is_active !== undefined ? newForm.is_active : true
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["lead-forms"] });
            toast.success("Form created successfully");
            setIsEditorOpen(false);
        }
    });

    // Update Form Mutation
    const updateForm = useMutation({
        mutationFn: async (form: LeadForm) => {
            await updateDoc(doc(db, "forms", form.id), {
                title: form.title,
                description: form.description,
                fields: form.fields,
                settings: form.settings,
                is_active: form.is_active
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["lead-forms"] });
            toast.success("Form saved successfully");
            setIsEditorOpen(false);
        }
    });

    // Delete Form Mutation
    const deleteForm = useMutation({
        mutationFn: async (id: string) => {
            await deleteDoc(doc(db, "forms", id));
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["lead-forms"] });
            toast.success("Form deleted");
        }
    });

    const handleEdit = (form: LeadForm) => {
        // Clone to avoid direct mutation issues
        setSelectedForm(JSON.parse(JSON.stringify(form)));
        setIsEditorOpen(true);
    };

    const handleCreateNew = () => {
        setSelectedForm({
            id: '', // Placeholder
            title: 'New Lead Form',
            description: 'Fill out the form below to get in touch.',
            fields: [
                { id: '1', type: 'text', label: 'Full Name', required: true, width: 'full' },
                { id: '2', type: 'email', label: 'Email Address', required: true, width: 'full' }
            ],
            settings: {
                submitButtonText: 'Send Request',
                successMessage: 'Thank you for your message! We will contact you shortly.',
                theme: 'light'
            },
            is_active: true,
            created_at: new Date().toISOString()
        });
        setIsEditorOpen(true);
    };

    const handleSave = () => {
        if (!selectedForm) return;

        if (selectedForm.id) {
            updateForm.mutate(selectedForm);
        } else {
            createForm.mutate(selectedForm);
        }
    };

    const addField = (type: FormField['type']) => {
        if (!selectedForm) return;
        const newField: FormField = {
            id: Math.random().toString(36).substr(2, 9),
            type,
            label: `New ${type} field`,
            required: false,
            width: 'full'
        };
        setSelectedForm({
            ...selectedForm,
            fields: [...selectedForm.fields, newField]
        });
    };

    const removeField = (id: string) => {
        if (!selectedForm) return;
        setSelectedForm({
            ...selectedForm,
            fields: selectedForm.fields.filter(f => f.id !== id)
        });
    };

    const updateField = (id: string, updates: Partial<FormField>) => {
        if (!selectedForm) return;
        setSelectedForm({
            ...selectedForm,
            fields: selectedForm.fields.map(f => f.id === id ? { ...f, ...updates } : f)
        });
    };

    // Drag and Drop Field Component
    const DraggableField = ({ field, index, moveField }: { field: FormField, index: number, moveField: (dragIndex: number, hoverIndex: number) => void }) => {
        const ref = (node: HTMLDivElement | null) => {
            drag(drop(node));
        };

        const [, drop] = useDrop({
            accept: 'FIELD',
            hover(item: { index: number }) {
                if (!ref) return;
                const dragIndex = item.index;
                const hoverIndex = index;
                if (dragIndex === hoverIndex) return;
                moveField(dragIndex, hoverIndex);
                item.index = hoverIndex;
            },
        });

        const [{ isDragging }, drag] = useDrag({
            type: 'FIELD',
            item: { index },
            collect: (monitor) => ({
                isDragging: monitor.isDragging(),
            }),
        });

        return (
            <div ref={ref} className={cn("relative group bg-background border rounded-lg shadow-sm transition-all hover:border-primary/50", isDragging && 'opacity-50 ring-2 ring-primary bg-primary/5')}>
                <div className="flex items-center gap-3 p-4">
                    <div className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-primary">
                        <GripVertical className="w-5 h-5" />
                    </div>

                    <div className="flex-1 space-y-3">
                        <div className="flex justify-between items-start">
                            <div className="space-y-1 w-full mr-4">
                                <Label className="text-xs text-muted-foreground uppercase tracking-wider">{field.type}</Label>
                                <Input
                                    value={field.label}
                                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                                    className="font-medium h-9"
                                    placeholder="Field Label"
                                />
                            </div>
                            <div className="flex items-center pt-5">
                                <Button variant="ghost" size="icon" onClick={() => removeField(field.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="flex items-center gap-6 pt-2 border-t">
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id={`req-${field.id}`}
                                    checked={field.required}
                                    onCheckedChange={(c) => updateField(field.id, { required: c })}
                                />
                                <Label htmlFor={`req-${field.id}`} className="text-sm font-normal text-muted-foreground">Required</Label>
                            </div>

                            {/* Width Toggle - Optional */}
                            {/* <div className="flex items-center space-x-2">
                                 <Switch
                                    id={`width-${field.id}`}
                                    checked={field.width === 'full'}
                                    onCheckedChange={(c) => updateField(field.id, { width: c ? 'full' : 'half' })}
                                />
                                <Label htmlFor={`width-${field.id}`} className="text-sm font-normal text-muted-foreground">Full Width</Label>
                            </div> */}

                            {field.type === 'select' && (
                                <div className="flex-1">
                                    <Input
                                        placeholder="Option1, Option2, Option3"
                                        className="h-8 text-sm"
                                        value={field.options?.join(', ') || ''}
                                        onChange={(e) => updateField(field.id, { options: e.target.value.split(',').map(s => s.trim()) })}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const moveField = (dragIndex: number, hoverIndex: number) => {
        if (!selectedForm) return;
        const draggedField = selectedForm.fields[dragIndex];
        const newFields = [...selectedForm.fields];
        newFields.splice(dragIndex, 1);
        newFields.splice(hoverIndex, 0, draggedField);
        setSelectedForm({ ...selectedForm, fields: newFields });
    };


    if (isLoading) {
        return (
            <div className="p-4 md:p-8">
                <PageHeader title="Lead Forms" description="Create and manage your custom lead capture forms." />
                <div className="text-muted-foreground animate-pulse mt-8">Loading forms...</div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 space-y-8">
            <PageHeader
                title="Lead Forms"
                description="Easily build and manage forms to capture leads."
                action={
                    <Button onClick={handleCreateNew} className="gap-2 shadow-lg hover:shadow-primary/25">
                        <Plus className="w-4 h-4" />
                        Create Form
                    </Button>
                }
            />

            {/* Forms Grid */}
            {forms.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {forms.map((form) => (
                        <Card key={form.id} className="group hover:border-primary/50 transition-all duration-300 hover:shadow-lg">
                            <CardHeader className="pb-3">
                                <div className="flex justify-between items-start mb-2">
                                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                                        <FileText className="w-6 h-6" />
                                    </div>
                                    {form.is_active && <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">Active</span>}
                                </div>
                                <CardTitle className="leading-snug">{form.title}</CardTitle>
                                <CardDescription className="line-clamp-2 min-h-[40px]">
                                    {form.description || "No description provided."}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="text-sm text-muted-foreground pb-4">
                                {form.fields?.length || 0} fields configured
                            </CardContent>
                            <CardFooter className="flex justify-between border-t pt-4 bg-muted/20">
                                <Button variant="ghost" size="sm" className="hover:bg-background hover:shadow-sm" onClick={() => {
                                    navigator.clipboard.writeText(`${window.location.origin}/forms/${form.id}`);
                                    toast.success("Link copied!");
                                }}>
                                    <Copy className="w-3.5 h-3.5 mr-2" /> Link
                                </Button>
                                <div className="flex gap-1">
                                    <Button variant="ghost" size="icon" className="hover:bg-background hover:shadow-sm hover:text-primary" onClick={() => handleEdit(form)}>
                                        <Edit className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="hover:bg-background hover:shadow-sm hover:text-destructive" onClick={() => deleteForm.mutate(form.id)}>
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-2xl bg-muted/10 text-center space-y-4">
                    <div className="bg-background p-4 rounded-full shadow-sm">
                        <FileText className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold">No forms created yet</h3>
                        <p className="text-muted-foreground">Detailed forms help you qualify leads better.</p>
                    </div>
                    <Button onClick={handleCreateNew}>Create your first form</Button>
                </div>
            )}

            {/* Form Editor Dialog */}
            <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
                <DialogContent className="max-w-6xl h-[92vh] flex flex-col p-0 gap-0 bg-background overflow-hidden border-none shadow-2xl rounded-none sm:rounded-xl">
                    <div className="flex items-center justify-between p-4 border-b shrink-0 bg-muted/10">
                        <div>
                            <DialogTitle>Form Builder</DialogTitle>
                            <DialogDescription className="hidden sm:block">Design your perfect lead capture form.</DialogDescription>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="ghost" onClick={() => setIsEditorOpen(false)}>Cancel</Button>
                            <Button onClick={handleSave} disabled={updateForm.isPending || createForm.isPending}>
                                {updateForm.isPending || createForm.isPending ? 'Saving...' : 'Save Form'}
                            </Button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-hidden flex flex-col">
                        {selectedForm && (
                            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col h-full">
                                <div className="border-b px-6 bg-background">
                                    <TabsList className="bg-transparent h-12 gap-6 p-0">
                                        <TabsTrigger value="fields" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none shadow-none px-0 h-full">Builder</TabsTrigger>
                                        <TabsTrigger value="settings" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none shadow-none px-0 h-full">Settings</TabsTrigger>
                                        <TabsTrigger value="preview" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none shadow-none px-0 h-full">Preview</TabsTrigger>
                                    </TabsList>
                                </div>

                                {/* BUILDER CANVAS */}
                                <TabsContent value="fields" className="flex-1 overflow-hidden m-0 relative flex bg-muted/20">
                                    <DndProvider backend={HTML5Backend}>
                                        {/* Field Palette (Sidebar) */}
                                        <div className="w-72 shrink-0 border-r bg-background overflow-y-auto p-4 custom-scrollbar">
                                            <h3 className="font-semibold text-sm mb-4">Form Elements</h3>
                                            <div className="grid grid-cols-1 gap-3">
                                                {FIELD_TYPES.map((ft) => (
                                                    <Button
                                                        key={ft.type}
                                                        variant="outline"
                                                        className="justify-start gap-3 h-auto py-3 px-4 bg-background hover:bg-muted text-left hover:border-primary/50 group"
                                                        onClick={() => addField(ft.type as FormField['type'])}
                                                    >
                                                        <ft.icon className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                                                        <div>
                                                            <div className="text-sm font-medium">{ft.label}</div>
                                                            <div className="text-[10px] text-muted-foreground font-normal opacity-80">{ft.description}</div>
                                                        </div>
                                                        <Plus className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-50" />
                                                    </Button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Form Canvas (Main Area) */}
                                        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                                            <div className="max-w-2xl mx-auto bg-white shadow-xl rounded-xl min-h-[600px] flex flex-col border border-border/50">
                                                {/* Form Header Section */}
                                                <div className="p-4 md:p-8 border-b bg-gradient-to-b from-white to-gray-50/50 rounded-t-xl text-center space-y-3 group hover:bg-gray-50 transition-colors cursor-text">
                                                    <Input
                                                        value={selectedForm.title}
                                                        onChange={(e) => setSelectedForm({ ...selectedForm, title: e.target.value })}
                                                        className="text-3xl font-bold text-center border-none shadow-none focus-visible:ring-0 px-0 h-auto bg-transparent placeholder:text-muted-foreground/30"
                                                        placeholder="Form Title"
                                                    />
                                                    <Input
                                                        value={selectedForm.description || ''}
                                                        onChange={(e) => setSelectedForm({ ...selectedForm, description: e.target.value })}
                                                        className="text-muted-foreground text-center border-none shadow-none focus-visible:ring-0 px-0 h-auto bg-transparent"
                                                        placeholder="Add a description for your form..."
                                                    />
                                                </div>

                                                {/* Form Fields Droppable Area */}
                                                <div className="flex-1 p-8 space-y-4 bg-dots-pattern">
                                                    {selectedForm.fields.length === 0 ? (
                                                        <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50 border-2 border-dashed border-muted rounded-xl p-10">
                                                            <div className="p-4 bg-muted rounded-full mb-4">
                                                                <GripVertical className="w-6 h-6" />
                                                            </div>
                                                            <p>Drag and drop fields here</p>
                                                            <span className="text-sm">or click from the sidebar</span>
                                                        </div>
                                                    ) : (
                                                        selectedForm.fields.map((field, index) => (
                                                            <DraggableField
                                                                key={field.id}
                                                                field={field}
                                                                index={index}
                                                                moveField={moveField}
                                                            />
                                                        ))
                                                    )}
                                                </div>

                                                {/* Footer Preview */}
                                                <div className="p-6 border-t mt-auto bg-gray-50 rounded-b-xl">
                                                    <Button className="w-full" disabled>{selectedForm.settings.submitButtonText}</Button>
                                                </div>
                                            </div>
                                        </div>
                                    </DndProvider>
                                </TabsContent>

                                <TabsContent value="settings" className="flex-1 overflow-auto p-8 m-0 bg-muted/20">
                                    <div className="max-w-2xl mx-auto bg-background p-8 rounded-xl border shadow-sm space-y-6">
                                        <div>
                                            <h3 className="text-lg font-semibold">General Settings</h3>
                                            <p className="text-sm text-muted-foreground">Configure form behavior and messages.</p>
                                        </div>
                                        <div className="flex flex-col gap-4">
                                            <div className="grid gap-2">
                                                <Label>Submit Button Text</Label>
                                                <Input
                                                    value={selectedForm.settings.submitButtonText}
                                                    onChange={(e) => setSelectedForm({ ...selectedForm, settings: { ...selectedForm.settings, submitButtonText: e.target.value } })}
                                                />
                                            </div>
                                            <div className="grid gap-2">
                                                <Label>Success Message</Label>
                                                <Textarea
                                                    value={selectedForm.settings.successMessage}
                                                    onChange={(e) => setSelectedForm({ ...selectedForm, settings: { ...selectedForm.settings, successMessage: e.target.value } })}
                                                    rows={4}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </TabsContent>

                                <TabsContent value="preview" className="flex-1 overflow-auto p-8 m-0 bg-muted flex items-center justify-center">
                                    <div className="max-w-xl w-full bg-white rounded-xl shadow-2xl p-10 pointer-events-none opacity-90 scale-[0.95] origin-center ring-1 ring-border">
                                        <div className="text-center mb-8">
                                            <h2 className="text-2xl font-bold mb-2 text-foreground">{selectedForm.title}</h2>
                                            <p className="text-muted-foreground">{selectedForm.description}</p>
                                        </div>
                                        <div className="space-y-4">
                                            {selectedForm.fields.map((field) => (
                                                <div key={field.id} className="space-y-1.5">
                                                    <Label>{field.label} {field.required && <span className="text-red-500">*</span>}</Label>
                                                    {field.type === 'textarea' ? (
                                                        <Textarea placeholder={field.placeholder} className="bg-muted/10" />
                                                    ) : field.type === 'select' ? (
                                                        <div className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-muted-foreground">Select option...</div>
                                                    ) : field.type === 'checkbox' ? (
                                                        <div className="flex items-center space-x-2 pt-1">
                                                            <div className="h-4 w-4 rounded border border-primary/50" />
                                                            <span className="text-sm text-foreground">Yes, I agree</span>
                                                        </div>
                                                    ) : (
                                                        <Input type={field.type} placeholder={field.placeholder} className="bg-muted/10" />
                                                    )}
                                                </div>
                                            ))}
                                            <Button className="w-full mt-6" size="lg">{selectedForm.settings.submitButtonText}</Button>
                                        </div>
                                    </div>
                                </TabsContent>
                            </Tabs>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
