const pool = require("../db");

const getLastExam = async (userId) => {
    const query = `
        SELECT 
            e.language,
            e.title,
            ea.section_scores,
            e.sections            
        FROM 
        exam_attempts ea
        
        JOIN group_exams ge
            ON ge.id = ea.group_exam_id

        JOIN exams e
            ON e.id = ge.exam_id

        WHERE ea.student_id = $1
        AND ea.is_completed = TRUE
        AND e.is_active = TRUE
        AND e.language = $2

        ORDER BY ea.finished_at DESC
        LIMIT 1    
    `;

    
    
    const resultEnglish = await pool.query(
        query,
        [userId, "en"]
    )

    const resultFrench = await pool.query(
        query,
        [userId, "fr"]
    )

    return {
        english: resultEnglish.rows[0],
        french: resultFrench.rows[0]
    };
}    

module.exports = {
    getLastExam
}