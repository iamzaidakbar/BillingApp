# Staff Login Implementation Plan

## Overview

Implementation plan for adding staff login functionality with role-based access control (Admin/Staff), separate login pages, audit trail, and staff management.

---

## Phase 1: Database Schema & Model Changes

**Goal**: Add role field to Admin model, prepare for audit trail

### Backend Changes

#### 1.1 Update Admin Model (`backend/src/models/Admin.ts`)

- [ ] Add `role` field: `'admin' | 'staff'` (default: `'admin'`)
- [ ] Add `createdBy` field: `ObjectId` reference to Admin (for staff created by admin)
- [ ] Add `isActive` field: `Boolean` (default: `true`) - for soft deletion
- [ ] Add `deletedAt` field: `Date` (optional) - for soft deletion tracking
- [ ] Add `deletedBy` field: `ObjectId` reference to Admin (who deleted the staff)
- [ ] Migration: Set all existing admins to `role: 'admin'`

#### 1.2 Create Audit Trail Schema (Optional - for comprehensive history)

- [ ] Create `AuditLog` model for tracking all actions:
  - `userId`: ObjectId (who performed action)
  - `userRole`: String ('admin' | 'staff')
  - `action`: String ('create', 'update', 'delete', 'login', etc.)
  - `resourceType`: String ('Booking', 'Customer', 'Staff', 'Sale', etc.)
  - `resourceId`: ObjectId
  - `changes`: Object (before/after values)
  - `ipAddress`: String
  - `userAgent`: String
  - `timestamp`: Date

#### 1.3 Update Existing Models for Audit Trail

Add `createdBy` and `updatedBy` to key models:

- [ ] `Sale` model
- [ ] `Booking` model
- [ ] `Customer` model (hotel)
- [ ] `MiniMartCustomer` model
- [ ] `Item` model
- [ ] `Category` model
- [ ] `Room` model
- [ ] `Purchase` model
- [ ] `Invoice` model

**Note**: This is optional but recommended. For Phase 1, focus on Admin model changes.

---

## Phase 2: Backend Authentication System

**Goal**: Separate login endpoints for admin and staff, role-based JWT tokens

### Backend Changes

#### 2.1 Update Auth Types (`backend/src/types/auth.types.ts`)

- [ ] Update `LoginDTO` to include optional `userType: 'admin' | 'staff'`
- [ ] Update `LoginResponse` to include `role: 'admin' | 'staff'`
- [ ] Update JWT payload interface to include `role: string`
- [ ] Add `CreateStaffDTO` interface:
  ```typescript
  {
    username: string;
    password: string;
    nickname?: string;
    email?: string;
    phone?: string;
  }
  ```

#### 2.2 Update Auth Controller (`backend/src/controllers/auth.controller.ts`)

- [ ] Modify `login` method:
  - Accept optional `userType` parameter
  - Query Admin collection with role filter
  - Return role in JWT payload and response
- [ ] Create `loginStaff` method:
  - Similar to login but only allows `role: 'staff'`
  - Separate endpoint: `/api/auth/staff/login`
- [ ] Create `createStaff` method (admin-only):
  - Validate admin role (via middleware)
  - Create staff with `role: 'staff'` and `createdBy: adminId`
  - Endpoint: `POST /api/auth/staff/create`
- [ ] Create `getAllStaff` method (admin-only):
  - List all staff members (exclude deleted)
  - Endpoint: `GET /api/auth/staff`
- [ ] Create `deleteStaff` method (admin-only):
  - Soft delete staff (set `isActive: false`, `deletedAt: Date.now()`, `deletedBy: adminId`)
  - Prevent login for deleted staff
  - Endpoint: `DELETE /api/auth/staff/:id`

#### 2.3 Update Auth Routes (`backend/src/routes/auth.routes.ts`)

- [ ] Add staff login route: `POST /api/auth/staff/login`
- [ ] Add staff management routes (protected with admin middleware):
  - `POST /api/auth/staff/create` - Create staff
  - `GET /api/auth/staff` - List all staff
  - `GET /api/auth/staff/:id` - Get staff details
  - `PUT /api/auth/staff/:id` - Update staff (admin-only)
  - `DELETE /api/auth/staff/:id` - Delete staff (soft delete)

#### 2.4 Update Auth Middleware (`backend/src/middleware/auth.ts`)

- [ ] Update JWT payload extraction to include `role`
- [ ] Add `role` to `AuthRequest` interface:
  ```typescript
  admin?: {
    adminId: string;
    username: string;
    role: 'admin' | 'staff';
  }
  ```

#### 2.5 Create Authorization Middleware (`backend/src/middleware/authorize.ts`)

- [ ] Create `requireAdmin` middleware:
  - Checks if `req.admin.role === 'admin'`
  - Returns 403 if not admin
- [ ] Create `requireRole` middleware (flexible):
  - Accepts roles array: `requireRole(['admin', 'staff'])`
  - Returns 403 if user role not in array

---

## Phase 3: Backend Route Protection

**Goal**: Protect routes based on role, allow staff view-only access

### Backend Changes

#### 3.1 Update Route Files

Apply authorization middleware to all routes:

**Admin-Only Routes** (use `requireAdmin`):

- [ ] `POST /api/categories` - Create category
- [ ] `PUT /api/categories/:id` - Update category
- [ ] `DELETE /api/categories/:id` - Delete category
- [ ] `POST /api/items` - Create item
- [ ] `PUT /api/items/:id` - Update item
- [ ] `DELETE /api/items/:id` - Delete item
- [ ] `GET /api/reports/*` - All reports (financial data)
- [ ] `DELETE /api/hotel/customers/:id` - Delete customer
- [ ] `POST /api/hotel/rooms` - Create room
- [ ] `PUT /api/hotel/rooms/:id` - Update room
- [ ] `DELETE /api/hotel/rooms/:id` - Delete room
- [ ] `POST /api/invoices` - Create invoice
- [ ] `PUT /api/invoices/:id` - Update invoice
- [ ] `DELETE /api/invoices/:id` - Delete invoice
- [ ] `POST /api/minimart/purchases` - Create purchase
- [ ] `PUT /api/minimart/purchases/:id` - Update purchase
- [ ] `DELETE /api/minimart/purchases/:id` - Delete purchase
- [ ] `PUT /api/auth/profile` - Update profile (staff can update own profile)

**View-Only Routes** (use `requireRole(['admin', 'staff'])`):

- [ ] `GET /api/categories` - List categories
- [ ] `GET /api/categories/:id` - Get category
- [ ] `GET /api/items` - List items
- [ ] `GET /api/items/:id` - Get item
- [ ] `GET /api/sales` - List sales
- [ ] `GET /api/sales/:id` - Get sale
- [ ] `POST /api/sales` - Create sale (staff can process sales at POS)
- [ ] `GET /api/hotel/customers` - List customers
- [ ] `GET /api/hotel/customers/:id` - Get customer
- [ ] `GET /api/hotel/bookings` - List bookings
- [ ] `GET /api/hotel/bookings/:id` - Get booking
- [ ] `GET /api/hotel/rooms` - List rooms
- [ ] `GET /api/hotel/rooms/:id` - Get room
- [ ] `POST /api/hotel/bookings/checkin` - Check-in (staff can do this)
- [ ] `POST /api/hotel/bookings/checkout` - Check-out (staff can do this)
- [ ] `GET /api/invoices` - List invoices
- [ ] `GET /api/invoices/:id` - Get invoice

#### 3.2 Update Service Layers

- [ ] Add `createdBy` and `updatedBy` parameters to service methods
- [ ] Update all create operations to store `createdBy: adminId`
- [ ] Update all update operations to store `updatedBy: adminId`
- [ ] Filter deleted staff from queries (where applicable)

---

## Phase 4: Frontend Authentication Pages

**Goal**: Create separate login pages for admin and staff

### Frontend Changes

#### 4.1 Create Staff Login Page (`frontend/src/pages/StaffLoginPage.tsx`)

- [ ] Create new StaffLoginPage component
- [ ] Similar UI to AdminLoginPage but distinct branding
- [ ] Call `/api/auth/staff/login` endpoint
- [ ] Store token in localStorage (same key: `'token'`)
- [ ] Redirect to `/staff/dashboard` after login

#### 4.2 Update Admin Login Page (`frontend/src/pages/LoginPage.tsx`)

- [ ] Keep existing functionality (admin login)
- [ ] Call `/api/auth/login` endpoint (or add userType: 'admin')
- [ ] Redirect to `/admin` after login
- [ ] Add link to staff login page (optional)

#### 4.3 Update Routing (`frontend/src/App.tsx`)

- [ ] Add route: `/staff/login` → `<StaffLoginPage />`
- [ ] Keep route: `/login` → `<LoginPage />` (admin login)
- [ ] Update root redirect logic:
  - Check if token exists
  - Check role from token (if available)
  - Redirect to `/admin` or `/staff` based on role

#### 4.4 Create Auth Context/Store

- [ ] Create `AuthContext` or use state management:
  - Store `user`, `role`, `token`
  - Provide methods: `login`, `logout`, `getRole`
- [ ] Parse JWT token on app load to extract role
- [ ] Update `ProtectedRoute` to check role

---

## Phase 5: Frontend Route Protection & Layout

**Goal**: Separate layouts and route protection for admin and staff

### Frontend Changes

#### 5.1 Create Staff Layout (`frontend/src/pages/StaffLayout.tsx`)

- [ ] Create StaffLayout component (similar to AdminLayout)
- [ ] Different sidebar with staff-only menu items:
  - Dashboard
  - POS
  - Check-In
  - Check-Out
  - Bookings (view only)
  - Customers (view only)
  - Rooms (view only)
- [ ] Hide admin-only features (Categories, Items management, Reports, Settings)

#### 5.2 Create Staff Dashboard (`frontend/src/pages/StaffDashboardPage.tsx`)

- [ ] Create simplified dashboard for staff
- [ ] Show:
  - Today's check-ins/check-outs
  - Active bookings
  - Recent sales (if POS access)
- [ ] Hide financial reports and admin stats

#### 5.3 Update ProtectedRoute (`frontend/src/components/ProtectedRoute.tsx`)

- [ ] Add `requiredRole` prop: `'admin' | 'staff' | null` (null = any role)
- [ ] Parse JWT token to extract role
- [ ] Check if user role matches required role
- [ ] Redirect to appropriate login if unauthorized
- [ ] Create `StaffProtectedRoute` wrapper component

#### 5.4 Update App Routes (`frontend/src/App.tsx`)

- [ ] Create separate route groups:
  - `/admin/*` - Admin routes (AdminLayout, requireAdmin)
  - `/staff/*` - Staff routes (StaffLayout, requireStaff)
- [ ] Update all existing routes to be under `/admin/*`
- [ ] Add staff routes:
  - `/staff` → StaffDashboardPage
  - `/staff/pos` → POSPage (if staff allowed)
  - `/staff/hotel/checkin` → CheckInPage
  - `/staff/hotel/checkout` → CheckOutPage
  - `/staff/hotel/bookings` → BookingsPage (view only)
  - `/staff/hotel/customers` → CustomersPage (view only)
  - `/staff/hotel/rooms` → RoomsPage (view only)

---

## Phase 6: Staff Management UI (Admin Only)

**Goal**: Admin interface to create, view, and manage staff

### Frontend Changes

#### 6.1 Create Staff Management Page (`frontend/src/pages/StaffManagementPage.tsx`)

- [ ] Create staff list table:
  - Username, Email, Phone, Created Date, Status (Active/Inactive)
  - Actions: View, Edit, Delete (soft delete)
- [ ] Add "Create Staff" button (modal/form)
- [ ] Create staff form:
  - Username (required)
  - Password (required)
  - Confirm Password (required)
  - Email (optional)
  - Phone (optional)
  - Nickname (optional)
- [ ] Show staff history/deletion info if deleted
- [ ] Filter/search staff
- [ ] Pagination

#### 6.2 Add Staff Management Route

- [ ] Add route: `/admin/staff` → StaffManagementPage
- [ ] Add to AdminLayout sidebar: "Staff Management"

#### 6.3 Create Staff Detail/Edit Modal

- [ ] Show staff details
- [ ] Allow admin to edit staff info
- [ ] Show creation info (createdBy, createdAt)
- [ ] Show deletion info if deleted (deletedBy, deletedAt)

---

## Phase 7: UI Conditional Rendering

**Goal**: Hide edit/delete/create buttons for staff across the app

### Frontend Changes

#### 7.1 Create Role Utility Hook

- [ ] Create `useRole` hook:
  ```typescript
  const { role, isAdmin, isStaff } = useRole();
  ```
- [ ] Parse role from JWT token or context

#### 7.2 Update All Pages

Conditionally render based on role:

**BookingsPage** (`frontend/src/pages/hotel/BookingsPage.tsx`):

- [ ] Hide Edit button if `!isAdmin`
- [ ] Hide Cancel button if `!isAdmin`
- [ ] Hide Extend Checkout button if `!isAdmin`
- [ ] Show View Details button for all roles

**CustomersPage** (`frontend/src/pages/hotel/CustomersPage.tsx`):

- [ ] Hide "Add Customer" button if `!isAdmin`
- [ ] Hide Edit button if `!isAdmin`
- [ ] Hide Delete button if `!isAdmin`
- [ ] Show View button for all roles

**RoomsPage** (`frontend/src/pages/hotel/RoomsPage.tsx`):

- [ ] Hide "Add Room" button if `!isAdmin`
- [ ] Hide Edit button if `!isAdmin`
- [ ] Hide Delete button if `!isAdmin`
- [ ] Show View for all roles

**CategoriesPage** (`frontend/src/pages/CategoriesPage.tsx`):

- [ ] Hide all actions if `!isAdmin` (staff view-only)

**ItemsPage** (`frontend/src/pages/ItemsPage.tsx`):

- [ ] Hide all actions if `!isAdmin` (staff view-only)

**Reports Pages**:

- [ ] Hide entire Reports section if `!isAdmin`

**Settings Page**:

- [ ] Hide Settings page if `!isAdmin`

#### 7.3 Update Sidebar Components

- [ ] Hide menu items based on role
- [ ] Show different menu items for admin vs staff

#### 7.4 Update Navbar

- [ ] Show role badge (Admin/Staff)
- [ ] Different logout behavior if needed

---

## Phase 8: Audit Trail Implementation

**Goal**: Track who created/updated/deleted records

### Backend Changes

#### 8.1 Update Service Methods

- [ ] Add `createdBy` parameter to all create methods
- [ ] Add `updatedBy` parameter to all update methods
- [ ] Store `createdBy` and `updatedBy` in database records
- [ ] For staff deletion: store `deletedBy` and `deletedAt`

#### 8.2 Create Audit Log Service (Optional)

- [ ] Create `auditLogService`:
  - `logAction(userId, action, resourceType, resourceId, changes)`
  - Store in AuditLog collection
- [ ] Call audit log service in key operations:
  - Staff creation/deletion
  - Customer creation/deletion
  - Booking creation/update
  - Sale creation
  - Item/Category creation/update/deletion

#### 8.3 Add Audit Trail Endpoints (Admin Only)

- [ ] `GET /api/audit-logs` - List audit logs (paginated)
- [ ] `GET /api/audit-logs/:resourceType/:resourceId` - Get logs for specific resource
- [ ] Filter by user, action, date range

### Frontend Changes

#### 8.4 Create Audit Trail Page (Admin Only)

- [ ] Create AuditTrailPage component
- [ ] Show table of audit logs:
  - User, Action, Resource Type, Resource ID, Timestamp
  - Filter by user, action, date range
  - Pagination
- [ ] Add route: `/admin/audit-trail` → AuditTrailPage

---

## Phase 9: Testing & Validation

**Goal**: Ensure all functionality works correctly

### Testing Checklist

#### 9.1 Authentication Testing

- [ ] Admin can login via `/login`
- [ ] Staff can login via `/staff/login`
- [ ] Staff cannot login via `/login`
- [ ] Admin cannot login via `/staff/login`
- [ ] Deleted staff cannot login
- [ ] JWT tokens include correct role
- [ ] Token expiration works correctly

#### 9.2 Authorization Testing

- [ ] Staff cannot access `/admin/*` routes (redirected)
- [ ] Admin cannot access `/staff/*` routes (optional)
- [ ] Staff cannot call admin-only API endpoints (403)
- [ ] Staff can call view-only endpoints
- [ ] Admin can access all routes

#### 9.3 UI Testing

- [ ] Staff sees correct menu items
- [ ] Admin sees all menu items
- [ ] Edit/Delete buttons hidden for staff
- [ ] View buttons visible for all roles
- [ ] Staff management page only accessible to admin

#### 9.4 Staff Management Testing

- [ ] Admin can create staff
- [ ] Admin can view all staff
- [ ] Admin can edit staff
- [ ] Admin can delete staff (soft delete)
- [ ] Deleted staff shows in list with status
- [ ] Staff history is preserved

#### 9.5 Audit Trail Testing

- [ ] Created records show `createdBy`
- [ ] Updated records show `updatedBy`
- [ ] Deleted staff shows `deletedBy` and `deletedAt`
- [ ] Audit logs are created correctly (if implemented)

---

## Phase 10: Migration & Deployment

**Goal**: Safely migrate existing data and deploy

### Migration Steps

#### 10.1 Database Migration

- [ ] Create migration script:
  - Add `role` field to all Admin documents (default: `'admin'`)
  - Add `isActive: true` to all Admin documents
  - Add `createdBy` field (optional - set to null for existing)
- [ ] Test migration on development database
- [ ] Backup production database before migration
- [ ] Run migration on production

#### 10.2 Code Deployment

- [ ] Deploy backend first (with backward compatibility)
- [ ] Verify existing admin logins still work
- [ ] Deploy frontend
- [ ] Test admin login flow
- [ ] Create first staff account
- [ ] Test staff login flow

#### 10.3 Rollback Plan

- [ ] Keep backup of old code
- [ ] Document rollback procedure
- [ ] Test rollback in development

---

## Implementation Priority

### Must Have (MVP):

1. Phase 1: Database Schema (Admin model changes)
2. Phase 2: Backend Authentication (separate login endpoints)
3. Phase 4: Frontend Login Pages (separate pages)
4. Phase 5: Frontend Route Protection (basic separation)
5. Phase 7: UI Conditional Rendering (hide admin features)

### Important (V1):

6. Phase 3: Backend Route Protection (secure APIs)
7. Phase 6: Staff Management UI (admin can manage staff)

### Nice to Have (V2):

8. Phase 8: Audit Trail (comprehensive tracking)
9. Phase 9: Testing (comprehensive test suite)
10. Phase 10: Migration (smooth deployment)

---

## File Structure Summary

### New Files to Create:

```
backend/src/
  middleware/authorize.ts
  controllers/staff.controller.ts (or extend auth.controller.ts)
  types/staff.types.ts

frontend/src/
  pages/StaffLoginPage.tsx
  pages/StaffLayout.tsx
  pages/StaffDashboardPage.tsx
  pages/StaffManagementPage.tsx
  hooks/useRole.ts
  context/AuthContext.tsx (optional)
  components/StaffProtectedRoute.tsx
```

### Files to Modify:

```
backend/src/
  models/Admin.ts
  controllers/auth.controller.ts
  routes/auth.routes.ts
  middleware/auth.ts
  types/auth.types.ts
  routes/* (all route files for authorization)

frontend/src/
  pages/LoginPage.tsx
  App.tsx
  components/ProtectedRoute.tsx
  components/Layout/Sidebar.tsx
  pages/hotel/BookingsPage.tsx
  pages/hotel/CustomersPage.tsx
  pages/hotel/RoomsPage.tsx
  pages/CategoriesPage.tsx
  pages/ItemsPage.tsx
  (all pages with edit/delete buttons)
```

---

## Estimated Timeline

- Phase 1-2: 2-3 days (Database + Backend Auth)
- Phase 3: 2-3 days (Route Protection)
- Phase 4-5: 2-3 days (Frontend Auth + Routes)
- Phase 6: 1-2 days (Staff Management UI)
- Phase 7: 2-3 days (UI Conditional Rendering)
- Phase 8: 2-3 days (Audit Trail)
- Phase 9-10: 1-2 days (Testing + Migration)

**Total: ~15-20 days** (depending on team size and complexity)

---

## Notes

1. **Security**: Always validate role on backend. Frontend role checks are for UX only.
2. **Backward Compatibility**: Ensure existing admin tokens still work after migration.
3. **Token Storage**: Consider using httpOnly cookies instead of localStorage for better security.
4. **Role in Token**: Include role in JWT payload for quick access without DB query.
5. **Soft Delete**: Use soft delete for staff to preserve history and audit trails.
6. **Error Messages**: Don't reveal too much in error messages (e.g., "User not found" vs "Invalid credentials").
7. **Rate Limiting**: Apply rate limiting to login endpoints to prevent brute force.
8. **Password Policy**: Enforce strong password policy for staff accounts.
