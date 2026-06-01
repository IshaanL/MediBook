# MediBook — Patient-Doctor Appointment System

MediBook is a full-stack appointment booking system where patients can book appointments without logging in, while doctors can sign in to manage appointments from a dashboard. The project uses a Node.js and Express backend, MongoDB for data storage, and a plain HTML, CSS, and JavaScript frontend with jQuery.

## Project Structure

```bash
medibook/
├── .gitignore
├── README.md
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example           # committed template file
│   ├── .env                   # create locally, do not commit
│   ├── seed.js
│   ├── models/
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── appointments.js
│   └── middleware/
│       └── auth.js
└── frontend/
    ├── index.html
    ├── style.css
    └── app.js
```

## Features

- Patient appointment booking without login.
- Doctor login with JWT authentication.
- View, filter, update, add, and delete appointments.
- Available time slot selection based on booked appointments.
- Double-booking prevention at both application and database levels.

## Tech Stack

- Frontend: HTML, CSS, JavaScript, jQuery
- Backend: Node.js, Express.js
- Database: MongoDB with Mongoose
- Authentication: JWT
- Password hashing: bcrypt

## Prerequisites

Make sure these are installed before running the project:

- Node.js and npm
- MongoDB running locally
- A modern browser such as Chrome

## Setup

### 1. Install backend dependencies

```bash
cd backend
npm install
```

Only the `backend/` folder has a `package.json`. The `frontend/` is plain HTML, CSS, and JavaScript, so no npm setup is needed there.

### 2. Create the environment file

Create a local `.env` file inside the `backend/` folder.

A recommended approach is to copy `.env.example`:

```bash
cp .env.example .env
```

Then update `.env` with your local values:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/appointment_db
JWT_SECRET=your_super_secret_key_change_this
```

Do not commit the `.env` file to Git because it contains environment-specific or sensitive configuration. Commit only `.env.example` with placeholder values.

### 3. Start MongoDB

Run MongoDB locally before starting the server.

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu / WSL
sudo systemctl start mongod

# Or run directly
mongod
```

### 4. Seed the default doctor account

```bash
cd backend
node seed.js
```

This script connects to MongoDB and creates the default doctor account. If the database or collection does not already exist, MongoDB will usually create them when this script writes the doctor document.

Default doctor credentials:

- Email: `doctor@medibook.com`
- Password: `Doctor@123`

### 5. Start the server

From the `backend/` folder:

```bash
npm start
```

For development with auto restart:

```bash
npm run dev
```

Then open the app in your browser:

[http://localhost:3000]

## Usage

### Patient flow

1. Open `http://localhost:3000`
2. Enter patient details.
3. Select a date and an available time slot.
4. Submit the form to book the appointment.

### Doctor flow

1. Click **Doctor Login**.
2. Sign in using the seeded doctor credentials.
3. Open the dashboard to manage appointments.
4. Filter appointments by date or status.
5. Update status, add appointments, or delete appointments.

## API Reference

### Public routes

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Doctor login |
| `GET` | `/api/appointments/slots?date=YYYY-MM-DD` | Get booked or available slots for a date |
| `POST` | `/api/appointments/book` | Book a patient appointment |

### Protected doctor routes

Use `Authorization: Bearer <token>` in request headers. [web:447]

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/appointments` | Get all appointments, optional filters supported |
| `POST` | `/api/appointments` | Add a new appointment |
| `PATCH` | `/api/appointments/:id/status` | Update appointment status |
| `DELETE` | `/api/appointments/:id` | Delete an appointment |

## Double-Booking Prevention

Double-booking is prevented at two levels:

1. Application layer: the API checks whether an appointment already exists for the selected `date` and `time`.
2. Database layer: a compound unique index on `date + time` prevents duplicate bookings even during concurrent requests.

