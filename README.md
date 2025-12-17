# AgencyOS

AgencyOS is a comprehensive operating system designed for digital agencies to manage their entire workflow in one place. It streamlines client relationships, project management, lead capture, and financial tracking.

## 🚀 Features

### **1. Client Management (CRM)**
- **Centralized Database:** Store and manage all client details.
- **Kanban & Grid Views:** Visualize client status (Need Follow Up, Waiting Payment, In Progress, Completed).
- **Activity Logging:** Track calls, emails, meetings, and notes for each client.

### **2. Lead Capture & Forms**
- **Drag-and-Drop Form Builder:** Create custom lead capture forms with text, email, phone, dropdowns, and more.
- **Dynamic Public Forms:** Share branded, public-facing links for leads to submit inquiries.
- **Auto-Capture:** Submissions are automatically saved to your Leads database with all custom data preserved.

### **3. Proposal System**
- **Template Management:** Create reusable templates for Proposals, Agreements, Contracts, and more.
- **Dynamic Generator:** Generate professional proposals with one click, pre-filled with client info.
- **Branding:** Proposals automatically reflect your agency's brand color and logo.
- **Payment Links:** Integrate Stripe payment links directly into proposals.

### **4. Project & Task Management**
- **Projects:** Track project progress, status, and deadlines.
- **Tasks:** Manage daily to-dos linked to specific projects.

### **5. Dashboard & Analytics**
- **Overview:** Real-time metrics on Revenue, Active Clients, Active Projects, and Task Completion.
- **Visual Charts:** Revenue trends and project status distributions.

### **6. Agency Settings**
- **White-Labeling:** Customize the entire dashboard and public assets with your Company Name, Logo, and Brand Colors.
- **Profile Management:** Manage your agency contact details.

## 🛠 Tech Stack

- **Frontend:** React, TypeScript, Vite
- **UI Framework:** Tailwind CSS, Shadcn UI
- **Backend / Database:** Supabase (PostgreSQL)
- **State / Data Fetching:** TanStack Query (React Query)
- **Icons:** Lucide React

## 📦 Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd agencyos-clean-main
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Environment Setup:**
    - Create a `.env` file in the root directory.
    - Add your Supabase credentials:
      ```env
      VITE_SUPABASE_URL=your_supabase_url
      VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
      ```

4.  **Run Locally:**
    ```bash
    npm run dev
    ```
    The app will be available at `http://localhost:5173`.

## 🗄️ Database Schema

The application uses Supabase with the following key tables:
- `profiles`: Agency settings and branding.
- `clients`: Client directory with status.
- `leads`: Incoming leads with `custom_data` JSONB support.
- `projects` & `tasks`: Workflow management.
- `forms`: Definitions for custom lead forms.
- `templates`: Stored content for proposals and documents.

## 📝 License

[MIT](LICENSE)
