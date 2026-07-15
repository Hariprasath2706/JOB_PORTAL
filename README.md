# JobMatch — Job Recommendation System

Full-stack job recommendation system.

- **Frontend:** vanilla HTML, CSS, JavaScript (no framework/build step)
- **Backend:** Node.js + Express
- **Database:** MySQL
- **Recommendation engine:** content-based filtering (skill overlap, experience fit, location fit, category affinity from past applications/saves/views, salary fit) — pure JS, no external ML library required

## Project structure

```
job-recommendation-system/
├── backend/
│   ├── config/db.js               # MySQL connection pool
│   ├── middleware/auth.js         # JWT auth middleware
│   ├── routes/                    # auth, users, jobs, skills, applications, recommendations
│   ├── utils/recommendationEngine.js   # scoring algorithm
│   ├── database/schema.sql        # table definitions
│   ├── database/seed.sql          # sample skills/companies/jobs
│   ├── server.js                  # Express entry point
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── css/style.css
    ├── js/
    │   ├── api.js          # central API/data layer (fetch + localStorage)
    │   ├── main.js         # navbar, job-card rendering, shared helpers
    │   ├── auth.js         # login/register handlers
    │   ├── dashboard.js    # recommendations page
    │   ├── jobs.js         # browse/search/filter page
    │   ├── job-details.js  # job detail + apply/save + similar jobs
    │   └── profile.js      # profile + skills chip picker
    ├── index.html
    ├── login.html
    ├── register.html
    ├── dashboard.html
    ├── jobs.html
    ├── job-details.html
    └── profile.html
```

## 1. Database setup

```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p < backend/database/seed.sql
```

This creates the `job_recommendation_db` database with all tables, plus sample skills, companies and jobs so recommendations work out of the box.

## 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set DB_PASSWORD and a real JWT_SECRET
npm run dev        # nodemon, auto-restarts on changes
# or: npm start
```

The API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health` to confirm it's up.

## 3. Frontend setup

No build step needed. Just serve the `frontend/` folder as static files, e.g.:

```bash
cd frontend
npx serve .
# or open index.html directly in a browser, or use the VS Code "Live Server" extension
```

If your frontend runs on a different port than expected, it still works — `js/api.js` points directly at `http://localhost:5000/api`. Update `API_BASE_URL` in `frontend/js/api.js` if you deploy the backend elsewhere.

## 4. Try it out

1. Open the frontend, click **Sign up**, create a candidate account.
2. Go to **My Profile** → add skills (e.g. HTML, CSS, JavaScript, React), set experience level and preferred location, save.
3. Go to **Recommended** — you'll see jobs ranked by match score, highest first.
4. Open a job to see the full skill list, apply, save it, or view similar jobs.

## How the recommendation engine works

For each open job not yet applied to, `utils/recommendationEngine.js` computes a 0–100 match score as a weighted blend of:

| Factor | Weight | Logic |
|---|---|---|
| Skill match | 55% | Overlap between the candidate's skills and the job's required/preferred skills (required skills weigh more) |
| Experience fit | 15% | How close the candidate's experience level is to the job's level (over-qualified scores better than under-qualified) |
| Location fit | 10% | Exact match > same city mentioned > same state > remote jobs always score 100% |
| Category affinity | 15% | Learned from the candidate's history: applied jobs' categories count 3x, saved jobs 2x, viewed jobs 1x |
| Salary fit | 5% | Overlap between the candidate's expected range and the job's offered range |

The weights live in the `WEIGHTS` object at the top of that file — tune them to change the ranking behavior. The `/api/recommendations/similar/:jobId` endpoint also does simple skill-based Jaccard similarity to power "similar jobs."

## Extending this project

- Add an employer-facing UI for posting jobs (the `POST /api/jobs` endpoint already supports it, role `employer`)
- Add pagination controls on the jobs listing page
- Swap the category-affinity signal for a proper collaborative-filtering pass across users once you have more usage data
- Add resume upload + skill extraction to auto-populate the profile
