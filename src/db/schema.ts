export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nim VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    prodi VARCHAR(80) NOT NULL DEFAULT 'Teknik Komputer',
    class_name VARCHAR(40) NULL,
    angkatan INT NOT NULL DEFAULT 2025,
    semester INT NOT NULL DEFAULT 4,
    password_hash VARCHAR(255) NOT NULL,
    has_seen_onboarding TINYINT(1) NOT NULL DEFAULT 0,
    preferred_specialization_code VARCHAR(16) NULL,
    workflow_status ENUM('NOT_STARTED', 'GRADES_READY', 'TESTING', 'COMPLETED') NOT NULL DEFAULT 'NOT_STARTED',
    test_locked TINYINT(1) NOT NULL DEFAULT 0,
    test_started_at DATETIME NULL,
    test_completed_at DATETIME NULL,
    last_calculated_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS student_grades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    course_code VARCHAR(20) NOT NULL,
    letter_grade VARCHAR(4) NOT NULL,
    grade_points DECIMAL(4,2) NOT NULL,
    normalized_score DECIMAL(6,2) NOT NULL,
    source ENUM('MANUAL', 'EXCEL', 'PDF') NOT NULL DEFAULT 'MANUAL',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_course (student_id, course_code),
    CONSTRAINT fk_grades_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS student_test_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    order_no INT NOT NULL,
    question_code VARCHAR(32) NOT NULL,
    specialization_code VARCHAR(16) NOT NULL,
    option_order_json VARCHAR(32) NOT NULL,
    selected_display_index INT NULL,
    is_correct TINYINT(1) NULL,
    answered_at DATETIME NULL,
    UNIQUE KEY uq_student_order (student_id, order_no),
    UNIQUE KEY uq_student_question (student_id, question_code),
    CONSTRAINT fk_test_items_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS student_test_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    specialization_code VARCHAR(16) NOT NULL,
    correct_count INT NOT NULL,
    total_questions INT NOT NULL DEFAULT 10,
    competency_score DECIMAL(6,2) NOT NULL,
    locked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_spec_score (student_id, specialization_code),
    CONSTRAINT fk_test_scores_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS student_recommendations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    specialization_code VARCHAR(16) NOT NULL,
    academic_score DECIMAL(6,2) NOT NULL,
    competency_score DECIMAL(6,2) NOT NULL,
    suitability_score DECIMAL(6,2) NOT NULL,
    rank_position INT NOT NULL,
    reason TEXT NOT NULL,
    advice TEXT NOT NULL,
    trace_json LONGTEXT NOT NULL,
    calculated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_spec_rec (student_id, specialization_code),
    CONSTRAINT fk_rec_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];
