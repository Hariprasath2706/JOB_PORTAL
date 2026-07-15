USE job_recommendation_db;

-- ---------- Skills ----------
INSERT INTO skills (skill_name) VALUES
('HTML'),('CSS'),('JavaScript'),('React'),('Node.js'),('Express.js'),
('MySQL'),('MongoDB'),('Python'),('Java'),('Spring Boot'),('Django'),
('REST API'),('Git'),('Docker'),('AWS'),('TypeScript'),('Vue.js'),
('Angular'),('PHP'),('C++'),('Data Analysis'),('Machine Learning'),
('UI/UX Design'),('Figma'),('SQL'),('Communication'),('Project Management');

-- ---------- Job Categories ----------
INSERT INTO job_categories (category_name) VALUES
('Software Development'),('Web Development'),('Data Science'),
('UI/UX Design'),('DevOps'),('Mobile Development'),
('Quality Assurance'),('Project Management');

-- ---------- Companies ----------
INSERT INTO companies (company_name, logo_url, website, location) VALUES
('TechNova Solutions', '', 'https://technova.example.com', 'Chennai, TN'),
('CodeCraft Labs', '', 'https://codecraft.example.com', 'Coimbatore, TN'),
('DataSphere Analytics', '', 'https://datasphere.example.com', 'Bengaluru, KA'),
('PixelForge Studio', '', 'https://pixelforge.example.com', 'Erode, TN'),
('CloudEdge Systems', '', 'https://cloudedge.example.com', 'Remote');

-- ---------- Sample Jobs ----------
INSERT INTO jobs (title, company_id, category_id, description, location, job_type, experience_level, salary_min, salary_max, status) VALUES
('Frontend Developer', 1, 2, 'Build responsive UI using HTML, CSS, JavaScript and React.', 'Chennai, TN', 'full-time', 'junior', 300000, 500000, 'open'),
('Backend Developer (Node.js)', 2, 1, 'Design REST APIs using Node.js, Express and MySQL.', 'Coimbatore, TN', 'full-time', 'mid', 500000, 800000, 'open'),
('Full Stack Developer', 1, 2, 'Work across the stack: React frontend + Node/Express/MySQL backend.', 'Erode, TN', 'full-time', 'mid', 600000, 900000, 'open'),
('Data Analyst', 3, 3, 'Analyze datasets using Python, SQL and visualization tools.', 'Bengaluru, KA', 'full-time', 'entry', 350000, 550000, 'open'),
('UI/UX Designer', 4, 4, 'Design user interfaces using Figma, focused on usability.', 'Erode, TN', 'full-time', 'junior', 300000, 450000, 'open'),
('DevOps Engineer', 5, 5, 'Manage CI/CD pipelines, Docker and AWS infrastructure.', 'Remote', 'remote', 'senior', 900000, 1400000, 'open'),
('Junior React Developer', 4, 2, 'Build UI components in React and TypeScript.', 'Coimbatore, TN', 'full-time', 'entry', 280000, 420000, 'open'),
('Machine Learning Intern', 3, 3, 'Assist in building ML models using Python and scikit-learn.', 'Bengaluru, KA', 'internship', 'entry', 120000, 180000, 'open');

-- ---------- Job Skills ----------
-- Frontend Developer (job_id 1)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(1,1,'required'),(1,2,'required'),(1,3,'required'),(1,4,'preferred');

-- Backend Developer (job_id 2)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(2,5,'required'),(2,6,'required'),(2,7,'required'),(2,13,'preferred');

-- Full Stack Developer (job_id 3)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(3,1,'required'),(3,3,'required'),(3,4,'required'),(3,5,'required'),(3,6,'required'),(3,7,'required');

-- Data Analyst (job_id 4)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(4,9,'required'),(4,26,'required'),(4,22,'preferred');

-- UI/UX Designer (job_id 5)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(5,24,'required'),(5,25,'required'),(5,2,'preferred');

-- DevOps Engineer (job_id 6)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(6,15,'required'),(6,16,'required'),(6,5,'preferred');

-- Junior React Developer (job_id 7)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(7,3,'required'),(7,4,'required'),(7,17,'preferred');

-- ML Intern (job_id 8)
INSERT INTO job_skills (job_id, skill_id, importance) VALUES
(8,9,'required'),(8,23,'required');
