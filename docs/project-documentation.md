# Mati Groom & Glow Project Documentation Draft

## 1. Project Overview

### 1.1 Problem statement
Customers in Mati City need a clearer way to discover local barbershops and salons, compare services and prices, and understand which listings are approved.

### 1.2 Target users
Customers, shop owners, and administrators.

### 1.3 Objectives
Provide map-based public discovery, owner listing and availability management, administrator approval, and secure session authentication.

### 1.4 Scope and limitations
The system is limited to Mati City and does not present unverified real business information. Synthetic seed records are labeled test data.

### 1.5 Tech stack
HTML5, CSS3, vanilla JavaScript ES modules, Node.js, Express.js, MySQL, mysql2, bcrypt, express-session, Helmet, and express-rate-limit.

## 2. System Features
Public shop search and category/availability filtering, an interactive Mati City map, shop details and services, customer reviews, owner listing and live chair-availability management, administrator approval/rejection of shop listings and Shop Owner accounts, role-matched login, and role-based authorization.

## 3. Activity 1 — Web Essentials and Modern JavaScript
### 3.1 Requirements checklist
Semantic pages, list/detail/create/edit/authentication pages, responsive CSS, image and video elements, ES modules, prevalidation, and inline feedback.

### 3.2 What we built
Eleven public pages share a consistent navigation, footer, color system, and JavaScript entry module.

### 3.3 Media used
The hero uses a synthetic SVG illustration. `public/media/shop-guide.mp4` is reserved for an original or appropriately licensed team recording.

### 3.4 Key code
See `public/js/main.js` and the `type="module"` script tags.

### 3.5 Screenshots
Pending: capture after the application is running. No fake screenshots have been created.

### 3.6 Challenges and solutions
The template was not available, so this draft preserves the required headings; official formatting can be applied once it is provided.

## 4. Activity 2 — Client-side Application Logic
### 4.1 Requirements checklist
Pure email, password, shop, service, rating, and review validation functions plus Philippine Peso and date formatting.

### 4.2 What we built
The functions are in `public/js/logic.js`.

### 4.3 Pure functions
These functions do not access or manipulate the DOM.

### 4.4 Why client-side validation is not enough
Users can bypass browser validation or modify requests. The server independently validates inputs and authorization.

### 4.5 Key code
See `validatePassword`, `validateRequiredShopFields`, `formatPeso`, and `formatDate`.

### 4.6 Screenshots
Pending browser screenshots.

### 4.7 Challenges and solutions
Backend validation remains the final source of truth.

## 5. Activity 3 — Web Application Design with MVC
### 5.1 Requirements checklist
Model, controller, base View, specialized views, and publisher-subscriber state notification.

### 5.2 What we built
The Model holds state and performs API operations. The Controller validates actions. Views render DOM output.

### 5.3 Folder structure
`public/js/views`, `model.js`, `controller.js`, `logic.js`, and `api.js`.

### 5.4 Classes and modules
`View` provides render and handler helpers; page-specific classes extend it.

### 5.5 Publisher–subscriber flow
View action -> View handler -> Controller -> Model API operation -> state update -> subscriber notification -> view update.

### 5.6 Key code
See `model.js`, `controller.js`, and `View.js`.

### 5.7 Screenshots
Pending.

### 5.8 Challenges and solutions
Direct DOM updates are limited to view classes and controller actions remain outside the views.

## 6. Activity 4 — Consolidation and Review
### 6.1 Requirements checklist
Review imports, responsibilities, duplicate code, error handling, responsive behavior, and unused dependencies.

### 6.2 What we built
The project is split into route, controller, middleware, model, view, and configuration modules.

### 6.3 Review findings (before and after)
This table must be completed only after actual review findings are confirmed. Initial implementation findings include correcting a typo in the CSS forms path and replacing an invalid Dashboard status expression.

### 6.4 Key code
No copy-paste only: keep concise responsibility boundaries.

### 6.5 Screenshots
Pending.

### 6.6 Challenges and solutions
The team must test the browser console and server logs before marking this activity complete.

## 7. Activity 5 — Node.js and Express
### 7.1 Requirements checklist
Express static files, REST API, async/await, parameterized SQL, logger, 404 and centralized errors, status codes, and Fetch.

### 7.2 What we built
Auth, shop, service, review, admin, customer, and cached map-tile proxy routes.

### 7.3 API endpoints
See `tests/requests.http` and the route/controller source files.

### 7.4 Middleware order
Helmet -> JSON parser -> request logger -> session -> login limiter -> routes -> static files -> 404 -> error handler.

### 7.5 Key code
See `server.js`.

### 7.6 Screenshots
Pending actual REST Client or browser network screenshots.

### 7.7 Challenges and solutions
MySQL and Node.js availability must be confirmed before endpoint tests.

## 8. Activity 6 — Database and Basic Auth
### 8.1 Requirements checklist
MySQL, password hashing, sessions, protected create/update/delete operations, ownership, and admin role checks.

### 8.2 What we built
Schema and seed script plus registration, login, logout, profile, ownership, and role middleware.

### 8.3 Database choice
MySQL with `mysql2/promise`.

### 8.4 Data model
Users own shops; shops have categories, services, reviews, map coordinates, opening hours, total chairs, and owner-reported available chairs. New and edited listings require administrator approval; chair availability can be updated independently.

### 8.5 Authentication and authorization flow
Registration hashes passwords; due to administrator approval, new Shop Owner accounts start pending while customers are active immediately. Login compares bcrypt hashes, checks the selected Customer or Shop Owner role, and stores a safe user in the Express session; the single administrator account signs in without being listed in the role selector. Protected routes check session and role; shop mutations verify ownership.

### 8.6 Key code
See `authController.js`, `ownershipMiddleware.js`, and `database/schema.sql`.

### 8.7 Screenshots
Pending database and session verification.

### 8.8 Challenges and solutions
Never commit real credentials. Use `.env` and `.env.example`.

## 9. Setup and Installation
### 9.1 Environment variables
PORT, DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, and SESSION_SECRET.

### 9.2 Sample accounts from the seed
Test customer, owner, and administrator accounts use `Test1234!` and are not real credentials.

### 9.3 Existing databases
Existing databases must apply `database/migrations/001_add_shop_locator_fields.sql` once to add map coordinates and chair counts. Fresh databases receive these fields from `database/schema.sql`. Map data uses OpenStreetMap tiles through the server tile proxy (`/api/map/tiles/{z}/{x}/{y}.png`) with a built-in local Mati City overview fallback when tiles or the map library cannot load.

## 10. AI Usage Summary
### 10.1 What the AI got wrong
No inaccurate test results are claimed. This entry should remain honest and be updated only after review.

# 1. Team Contributions
To be completed by the team with confirmed GitHub contributions.

# 2. References
Add actual APA references to technologies and required course materials.

# 3. Certification
Keep instructor evaluation pages blank if using the official template.
