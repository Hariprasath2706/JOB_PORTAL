-- ============================================================
-- Job Recommendation System - MySQL Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS job_recommendation_db;
USE job_recommendation_db;

-- ------------------------------------------------------------
-- USERS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id         INT AUTO_INCREMENT PRIMARY KEY,
    full_name       VARCHAR(120)  NOT NULL,
    email           VARCHAR(150)  NOT NULL UNIQUE,
    password_hash   VARCHAR(255)  NOT NULL,
    role            ENUM('candidate','employer','admin') DEFAULT 'candidate',
    experience_level ENUM('entry','junior','mid','senior','lead') DEFAULT 'entry',
    preferred_location VARCHAR(120) DEFAULT NULL,
    preferred_job_type ENUM('full-time','part-time','internship','remote','contract') DEFAULT 'full-time',
    expected_salary_min INT DEFAULT NULL,
    expected_salary_max INT DEFAULT NULL,
    bio             TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- SKILLS (master list)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
    skill_id    INT AUTO_INCREMENT PRIMARY KEY,
    skill_name  VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- USER SKILLS (many-to-many, with proficiency)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_skills (
    user_id     INT NOT NULL,
    skill_id    INT NOT NULL,
    proficiency ENUM('beginner','intermediate','advanced','expert') DEFAULT 'intermediate',
    PRIMARY KEY (user_id, skill_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- COMPANIES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS companies (
    company_id   INT AUTO_INCREMENT PRIMARY KEY,
    company_name VARCHAR(150) NOT NULL,
    logo_url     VARCHAR(255),
    website      VARCHAR(255),
    location     VARCHAR(120)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- JOB CATEGORIES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_categories (
    category_id   INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- JOBS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS jobs (
    job_id          INT AUTO_INCREMENT PRIMARY KEY,
    title           VARCHAR(150) NOT NULL,
    company_id      INT NOT NULL,
    category_id     INT NOT NULL,
    description     TEXT,
    location        VARCHAR(120),
    job_type        ENUM('full-time','part-time','internship','remote','contract') DEFAULT 'full-time',
    experience_level ENUM('entry','junior','mid','senior','lead') DEFAULT 'entry',
    salary_min      INT,
    salary_max      INT,
    posted_by       INT,                     -- employer user_id
    status          ENUM('open','closed') DEFAULT 'open',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(company_id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES job_categories(category_id) ON DELETE CASCADE,
    FOREIGN KEY (posted_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- JOB SKILLS REQUIRED (many-to-many, with weight/importance)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_skills (
    job_id      INT NOT NULL,
    skill_id    INT NOT NULL,
    importance  ENUM('required','preferred') DEFAULT 'required',
    PRIMARY KEY (job_id, skill_id),
    FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE,
    FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- APPLICATIONS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS applications (
    application_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id        INT NOT NULL,
    job_id         INT NOT NULL,
    status         ENUM('applied','shortlisted','rejected','hired') DEFAULT 'applied',
    applied_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_application (user_id, job_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- SAVED / BOOKMARKED JOBS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS saved_jobs (
    user_id     INT NOT NULL,
    job_id      INT NOT NULL,
    saved_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, job_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- JOB VIEWS (implicit feedback signal, used by recommender)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_views (
    view_id     INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL,
    job_id      INT NOT NULL,
    viewed_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(job_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Helpful indexes
-- ------------------------------------------------------------
CREATE INDEX idx_jobs_category ON jobs(category_id);
CREATE INDEX idx_jobs_location ON jobs(location);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_job_views_user ON job_views(user_id);
