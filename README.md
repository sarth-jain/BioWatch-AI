# BioWatch

BioWatch is a citizen-driven environmental monitoring platform designed for Pune. It allows residents to report ecological issues, track biodiversity hotspots, connect with volunteers, and support city-level environmental action through a clean, interactive web application.

The platform brings together public reporting, geotagged issue tracking, biodiversity awareness, and admin moderation in a single dashboard.

## Overview

BioWatch helps communities:

- report environmental problems such as illegal tree cutting, garbage dumping, landslides, wildlife concerns, and forest fires
- submit locations using GPS or manual coordinates
- upload photos for verification and visual documentation
- view incidents on an interactive map
- explore biodiversity data and local species information
- register and manage volunteers
- access official resources and public environmental guidance
- monitor reports and administrative actions through protected admin routes

## Key Features

### Public Features

- Environmental issue reporting form with category selection and location capture
- Map-based view of reported problems
- Photo upload support for evidence documentation
- Reverse geocoding using OpenStreetMap for location labeling
- Biodiversity information section with flora and fauna details
- Volunteer registration and participation flows
- High-priority report tracking and response visibility
- Official resource page with environmental and civic information

### Admin Features

- Protected admin login and route access
- Dashboard for monitoring reports and platform activity
- Biodiversity records management
- Volunteer management tools
- Official resource administration

## Tech Stack

- React + Vite
- React Router for navigation
- Tailwind CSS for styling
- Leaflet + React Leaflet for map interactions
- Chart.js + react-chartjs-2 for dashboard analytics
- Supabase for database and storage
- OpenStreetMap Nominatim for reverse geocoding

## Project Structure

```bash
.
├── public/
├── src/
│   ├── components/
│   ├── lib/
│   ├── pages/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── *.sql
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── eslint.config.js
└── README.md
```

## Prerequisites

Before running this project, make sure you have:

- Node.js 18+ installed
- npm or yarn installed
- a Supabase project configured with the required tables and storage bucket

## Environment Variables

Create a `.env.local` file in the project root and add the following values:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

These values are used in `src/lib/supabase.js` to initialize the Supabase client.

## Database Setup

This project includes SQL setup scripts in the root directory for database and schema configuration, including:

- `supabase-schema.sql`
- `official-resources-schema.sql`
- `add-proof-of-work.sql`
- `fix-biodiversity-images.sql`
- `fix-severity-columns.sql`
- `refresh-biodiversity.sql`

Run the relevant SQL files in your Supabase SQL editor to create tables, storage rules, and sample content as needed.

## Installation

```bash
npm install
```

## Running the Application

Development mode:

```bash
npm run dev
```

Production build:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## Available Scripts

```bash
npm run dev      # start the development server
npm run build    # create a production build
npm run preview  # preview the production build locally
npm run lint     # run ESLint checks
```

## Usage

1. Open the application in the browser.
2. Navigate to the reporting page to submit an environmental issue.
3. Add a category, description, location, and image evidence.
4. Track the report from the public dashboard or map view.
5. Explore biodiversity information and volunteer opportunities.
6. Use the admin routes to manage records and platform operations.

## Target Use Case

This project is ideal for:

- local civic tech applications
- environmental conservation initiatives
- smart-city reporting systems
- biodiversity awareness platforms
- community volunteer engagement dashboards

## License

This project is currently distributed without a formal license file. If you plan to use or distribute it publicly, it is recommended to add an appropriate open-source license such as MIT.

## Author / Project Context

BioWatch was created as a mini project focused on environmental awareness and citizen participation. It demonstrates how a modern web application can support public reporting, biodiversity advocacy, and local governance collaboration in a practical and accessible way.

## Future Enhancements

Potential next improvements include:

- role-based authentication for admins and staff
- notification and email alerts for urgent reports
- advanced analytics and filtering by severity and region
- integration with government service APIs
- multilingual support for wider public access
- enhanced data validation for biodiversity and report records

## Contributing

Contributions are welcome. If you want to improve the project:

1. fork the repository
2. create a feature branch
3. commit your changes
4. open a pull request with a clear description

## Support

For setup help or implementation questions, refer to the project documentation and the Supabase configuration files in the repository.
