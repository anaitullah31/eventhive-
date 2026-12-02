# EventHive - Event & Ticket Booking Platform

EventHive is a RESTful backend application for managing events and booking tickets. Organizers can create, update, and delete their own events, while authenticated users can book tickets, view their bookings, and cancel reservations.

## Live URL

**Production:** https://eventhive-xi.vercel.app/

**API Base URL:** `https://eventhive-xi.vercel.app/api/v1`

## Features

- User registration and login with JWT authentication.
- Secure password hashing using bcrypt.
- Role-based access control for organizers and attendees.
- Event creation, retrieval, search, update, and deletion.
- Ticket booking with automatic price calculation and seat validation.
- Booking history with nested event details.
- Booking cancellation with automatic seat restoration.
- Ownership validation for protected resources.
- PostgreSQL transactions and row locking for booking consistency.
- Parameterized SQL queries to prevent SQL injection.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| Node.js | Runtime environment |
| Express.js | REST API framework |
| TypeScript | Type-safe development |
| PostgreSQL | Relational database |
| Neon | Cloud database hosting |
| pg | PostgreSQL client |
| JWT | Authentication |
| bcrypt | Password hashing |
| dotenv | Environment variables |
| CORS | Cross-origin request configuration |
| tsup | TypeScript bundling |
| Vercel | Production deployment |

## User Roles

| Permission | Organizer | Attendee |
| --- | --- | --- |
| Browse and search events | Yes | Yes |
| Create events | Yes | No |
| Update or delete own events | Yes | No |
| Book tickets | Yes, except own events | Yes |
| View own bookings | Yes | Yes |
| Cancel own bookings | Yes | Yes |

## Project Structure

```text
src/
├── config/
│   ├── db.ts
│   └── env.ts
├── middleware/
│   └── auth.middleware.ts
├── modules/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.route.ts
│   ├── events/
│   │   ├── event.controller.ts
│   │   ├── event.service.ts
│   │   └── event.route.ts
│   └── booking/
│       ├── booking.controller.ts
│       ├── booking.service.ts
│       └── booking.route.ts
├── types/
│   └── express.d.ts
├── app.ts
└── server.ts
```

The application follows a modular Route → Controller → Service → Database architecture.

## Getting Started

### Prerequisites

- Node.js 22 or a compatible LTS version
- npm
- PostgreSQL database (local or Neon)
- Git

### Installation

1. Clone this repository using its GitHub clone URL and open the project directory.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the project root:

   ```env
   PORT=5000
   DATABASE_URL=postgresql://USERNAME:PASSWORD@HOST/DATABASE?sslmode=require
   JWT_SECRET=your_secure_random_secret
   JWT_EXPIRES_IN=7d
   ```

   Generate a secure JWT secret using:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Never commit your `.env` file or real credentials.

4. Start the development server:

   ```bash
   npm run dev
   ```

   The local server is available at `http://localhost:5000`.
   Database initialization runs through the local server entry point.

### Type Checking

```bash
npx tsc --noEmit
```

## API Endpoints

| Method | Endpoint | Access | Success |
| --- | --- | --- | --- |
| GET | `/` | Public | 200 |
| POST | `/api/v1/auth/signup` | Public | 201 |
| POST | `/api/v1/auth/login` | Public | 200 |
| POST | `/api/v1/events` | Organizer | 201 |
| GET | `/api/v1/events` | Public | 200 |
| GET | `/api/v1/events/:id` | Public | 200 |
| PATCH | `/api/v1/events/:id` | Event owner (organizer) | 200 |
| DELETE | `/api/v1/events/:id` | Event owner (organizer) | 200 |
| POST | `/api/v1/bookings` | Authenticated | 201 |
| GET | `/api/v1/bookings` | Authenticated | 200 |
| PATCH | `/api/v1/bookings/:id/cancel` | Booking owner | 200 |

## Authentication

After logging in, the server returns a signed JWT containing the user's ID and role, along with standard token timestamps. Protected routes verify the token signature and expiration before granting access.

Send the token in the Authorization header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Raw JWT tokens in the Authorization header are also supported.

## API Request Examples

### Register a User

`POST /api/v1/auth/signup`

```json
{
  "name": "Sarah Connor",
  "email": "sarah@example.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

The default role is `attendee` when no role is supplied.

### Login

`POST /api/v1/auth/login`

```json
{
  "email": "sarah@example.com",
  "password": "securePassword123"
}
```

Copy the returned token for protected requests.

### Create an Event

`POST /api/v1/events` — organizer token required.

```json
{
  "title": "TypeScript Masterclass",
  "description": "Learn advanced TypeScript concepts.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

The organizer ID is taken from the authenticated user, and available seats are initialized to total seats.

### Search Events

`GET /api/v1/events?search=TypeScript`

Search is case-insensitive and matches event titles or descriptions. Results are ordered newest first.

### Update an Event

`PATCH /api/v1/events/1` — event owner token required.

```json
{
  "title": "Advanced TypeScript Masterclass",
  "total_seats": 60
}
```

Only supplied fields are updated. Total seats cannot be reduced below the number of confirmed tickets sold.

### Book Tickets

`POST /api/v1/bookings` — authenticated user token required.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Example success response:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-12-02T10:00:00.000Z",
    "updated_at": "2026-12-02T10:00:00.000Z"
  }
}
```

### View My Bookings

`GET /api/v1/bookings` — returns only the authenticated user's bookings, newest first, including nested event details. No bookings returns an empty array.

### Cancel a Booking

`PATCH /api/v1/bookings/1/cancel` — booking owner token required. No request body is needed.

### Delete an Event

`DELETE /api/v1/events/1` — event owner token required. Events with confirmed bookings cannot be deleted.

## Database Design

The core database contains three related tables:

| Table | Main columns |
| --- | --- |
| `users` | id, name, email, password, role, created_at, updated_at |
| `events` | id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at |
| `bookings` | id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at |

### Relationships

- One user (organizer) can create many events.
- One user can have many bookings.
- One event can have many bookings.
- Cancelled bookings are removed by cascade when their event is deleted.

## Business Rules

- Organizers cannot book their own events.
- Tickets cannot be booked for events that have already started or passed.
- Users cannot book more tickets than the available seats.
- Total booking price is calculated from the event price multiplied by the number of tickets.
- Existing booking prices remain unchanged when event prices change.
- Confirmed bookings prevent event deletion.
- Users can cancel only their own bookings before the event starts.
- A cancelled booking cannot be cancelled again.
- Booking and cancellation operations update seats and booking records together in a transaction.

## Response Format and Error Handling

Successful responses use the following structure (the home route may differ):

```json
{
  "success": true,
  "message": "Operation successful",
  "data": null
}
```

Error response example:

```json
{
  "success": false,
  "message": "Event not found"
}
```

| Status Code | Meaning |
| --- | --- |
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input or business rule violation |
| 401 | Missing, invalid, or expired authentication token |
| 403 | Insufficient permissions or ownership violation |
| 404 | Resource not found |
| 409 | Conflict, such as duplicate email or already cancelled booking |
| 500 | Internal server error |

## Deployment

The backend is hosted on Vercel and uses Neon PostgreSQL for the database.

Configure `DATABASE_URL`, `JWT_SECRET`, and `JWT_EXPIRES_IN` in the Vercel production environment. Mark database credentials and JWT secrets as sensitive. Ensure database tables are initialized before deploying.

To deploy or redeploy from the linked project directory:

```bash
vercel --prod
```

Vercel uses `src/app.ts` as the Express application entry point, while `src/server.ts` handles local server startup.

## Testing

Use Postman to test the API endpoints with both organizer and attendee accounts. Verify successful requests, invalid inputs, authentication failures, ownership restrictions, insufficient seats, and duplicate cancellation attempts.

## Author

Developed as part of a backend development assignment.
