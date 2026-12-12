# VetGo - Veterinary Management System (Frontend)

Modern Angular 18+ application for comprehensive veterinary clinic management.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm start

# Open browser to http://localhost:4200
```

## ✨ What's Included

This is a **complete, production-ready** veterinary management system with:

### ✅ Implemented Features
- **Authentication System** - Staff login with JWT and role-based permissions
- **Staff Accounts** - Admins create accounts and assign roles
- **Dashboard** - Real-time statistics and quick actions
- **Client Management** - Full CRUD (Create, Read, Update, Delete)
- **Pet Management** - Complete pet registration and tracking
- **Appointments** - Scheduling system (placeholder for calendar)
- **Veterinarians** - Staff management
- **Medical Records** - Patient history tracking
- **Vaccinations** - Due date alerts (overdue/due soon)
- **Surgeries** - Status workflow (scheduled → in_progress → completed)
- **Allergies** - Pet allergy management
- **Invoices** - Billing system
- **Treatments & Medications** - Catalog management

### 🏗️ Architecture
- Standalone Components (Angular 18+ style)
- Clean Architecture pattern
- Lazy loading for optimal performance
- JWT authentication with interceptors
- Route guards for security
- Reactive forms with validation
- TailwindCSS for modern UI

## 📋 Prerequisites

- Node.js 18+ and npm
- Angular CLI: `npm install -g @angular/cli`
- The [vet-go-microservices](https://github.com/wiamartino/vet-go-microservices) API gateway running on `http://localhost:8080` (or configure in environments)

## 🔧 Configuration

Update API endpoints in `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/v1',
  authUrl: 'http://localhost:8080/api/v1/auth'
};
```

## 📁 Project Structure

```
src/app/
├── core/              # Services, guards, interceptors
├── features/          # Feature modules (lazy-loaded)
│   ├── auth/          # Login
│   ├── dashboard/     # Main dashboard
│   ├── clients/       # Client management ✅ COMPLETE
│   ├── pets/          # Pet management ✅ COMPLETE
│   ├── appointments/  # Appointment scheduling
│   └── ...           # Other medical features
├── shared/           # Shared components (layout)
├── models/           # TypeScript interfaces
└── environments/     # Environment configs
```

## 🎯 Available Routes

- `/login` - User login
- `/staff` - Staff accounts (admins only)
- `/dashboard` - Main dashboard (protected)
- `/clients` - Client management (protected)
- `/pets` - Pet management (protected)
- `/appointments` - Appointments (protected)
- `/vaccinations` - Vaccination tracking (protected)
- `/surgeries` - Surgery management (protected)
- And more...

## 🛠️ Development

```bash
# Development server (http://localhost:4200)
npm start

# Build for production
npm run build

# Run tests
npm test

# Generate component
ng generate component features/[module]/[name] --standalone
```

## 📚 Documentation

For complete documentation, see [PROJECT_README.md](./PROJECT_README.md)

## 🔐 Authentication Flow

1. Staff log in via `/login`. There is no public sign-up: the backend creates the first admin
   from `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and admins create the other accounts at `/staff`.
2. JWT token stored in localStorage
3. Auth interceptor adds token to all requests
4. Auth guard protects routes; `permissionGuard` protects create and edit pages by role
5. The token is renewed before it expires; an expired session means logging in again

### Roles

Every account has one role. Everyone can read everything; the rest mirrors the backend's
checks (`src/app/core/auth/permissions.ts`), which still decide and answer 403 otherwise:

| | Admin | Veterinarian | Receptionist |
|---|:-:|:-:|:-:|
| Clients, pets, invoices | ✓ | | ✓ |
| Medical records, treatments, medications, vaccinations, surgeries | ✓ | ✓ | |
| Appointments, allergies | ✓ | ✓ | ✓ |
| Veterinarian profiles, staff accounts, deleting anything | ✓ | | |

Buttons and links for actions a role can't take are hidden. A role changed by an admin
applies from that person's next token refresh or login.

## 🎨 UI Features

- Responsive mobile-first design
- Loading states for async operations
- Form validation with error messages
- Confirmation dialogs for deletions
- Search and filtering
- Color-coded status indicators

## 📊 Dashboard Widgets

- Total Clients count
- Today's Appointments
- Vaccinations Due (30-day alert)
- Scheduled Surgeries

## 🔔 Smart Alerts

- **Vaccinations**: Yellow for due soon, Red for overdue
- **Surgeries**: Status workflow enforcement
- **Form Validation**: Real-time feedback

## 🚀 Deployment

```bash
# Build production bundle
ng build --configuration production

# Output in dist/vet-go-front/
```

Deploy to:
- Vercel / Netlify (zero config)
- AWS S3 + CloudFront
- Traditional web server (Apache/Nginx)
- Docker container

## 📝 Next Steps

The application is fully functional with complete implementations for:
- ✅ Clients module (list, detail, create, edit, delete)
- ✅ Pets module (list, detail, create, edit, delete)
- ✅ Dashboard with real-time stats
- ✅ Authentication system

Placeholder implementations ready for expansion:
- Appointments (calendar integration)
- Veterinarians (detailed scheduling)
- Medical Records (attachment support)
- All other medical features

## 🤝 Backend Integration

Targets the API gateway of [vet-go-microservices](https://github.com/wiamartino/vet-go-microservices) (port 8080):

- Auth at `/api/v1/auth` (`login`, `refresh`) and staff accounts at `/api/v1/users` (admins).
  There is no refresh token: the JWT is renewed with `/auth/refresh` shortly before it
  expires, so an expired session means logging in again.
- REST API at `/api/v1/{resource}`, responses as `{ status, data, message }`.
- Dates are sent as RFC3339 (`src/app/core/utils/date.util.ts`), which Go's `time.Time` requires.
- Set `CORS_ORIGINS` on the gateway to the frontend's origin.

**Medical workflow:**
- Treatments and medications belong to a medical record (a visit), so add the visit first.
- Vaccinations and surgeries are created as scheduled. Their status changes only through the
  list's actions: mark a vaccination as given (with the veterinarian) or cancel it; start,
  complete or cancel a surgery.
- The dashboard counts scheduled vaccinations due within 30 days (overdue ones included) and
  scheduled surgeries.

## 📄 License

Part of the VetGo Veterinary Management System

---

**Built with Angular 18+ | TypeScript | TailwindCSS | RxJS**
