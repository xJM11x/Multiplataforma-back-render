const { questionsRepository, groupsRepository, usersRepository, levelsRepository, examRepository, examsDataRepository, careerRepository, institutionsRepository } = require("../repositories");
const { NotFoundError, BadRequestError } = require("../utils/errors");

/**
 * 
 * sections: { 1: 3, 2: 4, 5: 2 }
 * title: "Example"
 * teacher_id
 * language
 * @returns exam
 */
const createExam = async ( sections, title, language, teacherId, institutionId ) => {
    
    const teacher = await usersRepository.getById(teacherId);

    if(!teacher){
        throw new NotFoundError("Teacher not found!");
    }

    if( !sections || !title || !language ){
        throw new BadRequestError("Not enought data!");
    }

    const exam = await examRepository.createExam(sections, title, language, teacherId, institutionId);

    return exam;
}          

const generateToStudent = async (studentId, groupExamId, institutionId) => {

    const exam = await examRepository.searchExamByStudentAndExam(
        studentId,
        groupExamId,
        institutionId
    );
    
    if (!exam) {
        throw new NotFoundError("Exam not found!");
    }

    let examAttempt = await examRepository.getExamAttemptForStudent(
        groupExamId,
        studentId
    );

    // Ya existe un intento
    if (examAttempt) {

        if (examAttempt.is_completed) {
            return examAttempt;
        }

        const haveQuestions =
            await examRepository.checkQuestionsByAttemptId(examAttempt.id);

        if (haveQuestions && haveQuestions !== 0) {
            return examAttempt;
        }
    }

    // Crear nuevo intento
    else {
        examAttempt = await examRepository.createAttempt(
            groupExamId,
            studentId
        );
    }

    if (!examAttempt) {
        throw new BadRequestError("Internal server error");
    }

    const sections = exam.sections;

    if (!sections || sections.length === 0) {
        throw new BadRequestError("Exam has no sections");
    }

    // Crear las secciones del intento
    await examRepository.createAttemptSections(
        examAttempt.id,
        sections
    );

    let questions = [];

    for (const section of sections) {

        const sectionNumber = Number(section.section);
        const limit = Number(section.numQuestions);

        // Listening y Reading trabajan con sets
        const usesSets = [1, 5].includes(sectionNumber);

        let res;

        if (usesSets) {
            res = await questionsRepository.getQuestionsBySectionAndSet(
                sectionNumber,
                exam.language,
                limit
            );
        } else {
            res = await questionsRepository.getQuestionsBySection(
                sectionNumber,
                exam.language,
                limit
            );
        }

        questions.push(...res);
    }

    if (questions.length <= 0) {
        throw new BadRequestError("Not enough questions");
    }

    let sortOrder = 0;

    const placeholders = [];
    const values = [];

    for (const question of questions) {

        sortOrder++;

        placeholders.push(
            `($1, $2, $${values.length + 3}, $${values.length + 4})`
        );

        values.push(
            question.id,
            sortOrder
        );
    }

    const newQuestions =
        await questionsRepository.addQuestionToStudentExam(
            exam.id,
            examAttempt.id,
            placeholders,
            values
        );

    if (!newQuestions) {
        throw new BadRequestError("Internal server error");
    }

    return examAttempt;
};


const assignTo = async ( examId, id, availableUntil, type, institutionId ) => {
    const exam = await examRepository.getExamById(examId, institutionId);

    if(!exam) throw new NotFoundError('Exam not found');
    
    let result;

    if(type === "student"){
        const student = await usersRepository.getByPlate(id, institutionId);

        if(!student) throw new NotFoundError('Student not found');

        result = await examRepository.assignToStudent(examId, student.id, availableUntil, institutionId);
    }
    else if(type === "group"){
        const group = await groupsRepository.getById(id, institutionId);

        if(!group) throw new NotFoundError('Group not found');    

        result = await examRepository.assignToGroup(examId, id, availableUntil, institutionId);
    }
    else if(type === "career"){
        const career = await careerRepository.getById(id, institutionId);

        if(!career) throw new NotFoundError('Career not found');

        result = await examRepository.assignToCareer(examId, id, availableUntil, institutionId);
    }
    else if(type === "global"){
        result = await examRepository.assignToAll(examId, availableUntil, institutionId);
    }
    else{
        throw new BadRequestError('Select a valid type')
    }    

    return result;
}


const assignToGroup = async ( examId, groupId, availableUntil, teacherId, institutionId ) => {
    const group = await groupsRepository.getByIdAndTeacher(groupId, teacherId, institutionId);

    if(!group) throw new NotFoundError('Group not found');
    
    const exam = await examRepository.getExamById(examId, institutionId);

    if(!exam) throw new NotFoundError('Exam not found');

    const result = await examRepository.assignToGroup(examId, groupId, availableUntil, institutionId);

    return result;
}

const assignToStudent = async ( examId, plate, availableUntil, institutionId ) => {
    const student = await usersRepository.getByPlate(plate, institutionId);

    if(!student) throw new NotFoundError('Student not found');

    const exam = await examRepository.getExamById(examId, institutionId);
    
    if(!exam) throw new NotFoundError('Exam not found');


    const membership = await institutionsRepository.getMembership(student.id, institutionId);
    if (!membership || membership.role !== "student") {
        throw new NotFoundError('Student not found in this institution');
    }

    const result = await examRepository.assignToStudent(examId, student.id, availableUntil, institutionId);

    return result;
}

const getAll = async (institutionId) => {
    return await examRepository.getAll(institutionId);
}

const getById = async (id, institutionId) => {
    return await examRepository.getExamById(id, institutionId);
}

const updateExam = async (id, institutionId, data) => {
    const exam = await examRepository.updateExam(id, institutionId, data);
    if (!exam) {
        throw new NotFoundError("Exam not found");
    }
    return exam;
}

const deactivateExam = async (id, institutionId) => {
    const exam = await examRepository.deactivateExam(id, institutionId);
    if (!exam) {
        throw new NotFoundError("Exam not found");
    }
    return exam;
}

const getAllForTeacher = async (teacherId, institutionId) => {
    const exams = await examRepository.getAllForTeacher(teacherId, institutionId);

    return exams;
}

const getAllForStudent = async  (
    studentId,
    page = 1,
    itemsPerPage = 10,
    institutionId
) => {    
    const exams = await examRepository.getAllForStudent(studentId, page, itemsPerPage, institutionId);

    return exams;
}

const getCompletedExams = async (id, institutionId) => {
    const exams = await examRepository.getCompletedExams(id, institutionId);
    
    return exams;
}

const getByGroup = async  (groupId, institutionId) => {
    const exams = await examRepository.getByGroup(groupId, institutionId);

    return exams;
}

const getQuestionsForStudent = async (studentId, attemptId, itemsPerPage, institutionId) => {
    const examAttempt = await examRepository.getExamAttempt(attemptId, studentId, institutionId);

    if(!examAttempt) throw new NotFoundError("ExamAttempt not found");

    const questions = await examRepository.getQuestionsForStudent(attemptId, itemsPerPage, examAttempt.last_answered);    
    if(!questions){
        throw new BadRequestError("Exam finished");
    }

    const data = {
        ...questions,
        finishLimit: examAttempt?.finish_limit
    }

    return data;
}

const answerQuestion = async (
    studentId,
    attemptId,
    questionId,
    answerId,
    text,
    file,
    institutionId
) => {

    const examAttempt = await examRepository.getExamAttempt(
        attemptId,
        studentId,
        institutionId
    );

    if (!examAttempt) {
        throw new NotFoundError("ExamAttempt not found");
    }

    if (examAttempt.is_completed) {
        throw new BadRequestError("Exam already completed");
    }


    // Obtener la pregunta
    const question = await examRepository.getExamQuestion(
        attemptId,
        questionId
    );

    if (!question) {
        throw new NotFoundError("Question not found");
    }

    const section = question.section;


    // Obtener la sección actual
    const attemptSection =
        await examRepository.getAttemptSection(
            attemptId,
            section
        );

    if (!attemptSection) {
        throw new NotFoundError("Exam section not found");
    }

    if (attemptSection.is_completed) {
        throw new BadRequestError("Section already completed");
    }


    const now = new Date();


    // Verificar tiempo de la sección
    if (
        attemptSection.finish_limit &&
        now >= new Date(attemptSection.finish_limit)
    ) {

        await examRepository.completeAttemptSection(
            attemptId,
            section
        );

        // Buscar la siguiente sección
        const nextSection =
            await examRepository.getNextSection(
                attemptId,
                section
            );

        if (nextSection) {

            await examRepository.startAttemptSection(
                attemptId,
                nextSection.section
            );

        } else {

            // No hay más secciones
            await finish(examAttempt);
        }

        throw new BadRequestError("Section time's up");
    }


    // Verificar disponibilidad global del examen
    const examGroup =
        await examRepository.getExamGroup(
            examAttempt.group_exam_id
        );

    if (
        examGroup?.available_until &&
        now >= new Date(examGroup.available_until)
    ) {

        await finish(examAttempt);

        throw new BadRequestError(
            "Exam availability has expired"
        );
    }

    let audioUrl = "";

    // Verificar si se envio el audio
    if (section == 4) {
        if (file) {
            audioUrl = `/audio/${file.filename}`;
        }        
        else{
            throw NotFoundError("You need to send an audio")
        }
    }

    // Guardar respuesta
    const answer =
        await examRepository.answerQuestion(
            attemptId,
            questionId,
            answerId,
            text,
            audioUrl
        );


    // Actualizar última pregunta contestada
    if (question.sort_order) {

        await examRepository.updateLastAnswered(
            question.sort_order,
            attemptId
        );
    }

    // Verificar si esta era la última pregunta
    // de la sección actual
    const isLastQuestion =
        await examRepository.isLastQuestionOfSection(
            attemptId,
            questionId,
            section
        );


    if (isLastQuestion) {

        // Terminar sección actual
        await examRepository.completeAttemptSection(
            attemptId,
            section
        );


        // Buscar siguiente sección
        const nextSection =
            await examRepository.getNextSection(
                attemptId,
                section
            );


        if (nextSection) {

            // Iniciar inmediatamente la siguiente
            await examRepository.startAttemptSection(
                attemptId,
                nextSection.section
            );

        } else {

            // Ya no hay más secciones
            await finish(examAttempt);
        }
    }
     
    answer.lastQuestion = isLastQuestion;

    return answer;
};

const finish = async (attempt) => {
    if (!attempt) {
        throw new NotFoundError("Student exam not found");
    }

    if (attempt.is_completed) {
        throw new BadRequestError("Exam already completed");
    }

    // Calificar cada sección
    const sectionScores =
        await examRepository.qualifyExam(attempt.id);

    // Guardar score de cada sección
    const sections = await examRepository.updateSectionScores(
        attempt.id,
        sectionScores
    );

    const pendingSections = await qualifyPendingSections(attempt);


    const totalSections = [...sections, ...pendingSections.sections];

    const exam = await examRepository.getExamByGroupExam(attempt.group_exam_id);    

    // Obtener score total
    const totalScore =
        await examRepository.getAttemptTotalScore(
            attempt.id
        );    

    // De las secciones 3 y 4
    const totalScoreOther =
        await examRepository.getAttemptTotalScoreManualAns(
            attempt.id
        ) | 0;

    let levels = await levelsRepository.getAll();

    if(exam.language === "fr"){
        if(levels?.french?.length > 0){
            levels = levels.french;
        }
        else{            
            throw new NotFoundError("No levels found for French");

        }                
    }    
    else if(exam.language === "en"){
        if(levels?.english?.length > 0){
            levels = levels.english;
        }
        else{
            throw new NotFoundError("No levels found for English");
                    

        }
    }


    const sectionLevels = {};

    let totalPercentage = 0;
 
    let totalLevel = "A1";

    if (levels?.length > 0 && totalSections?.length > 0) {

        for (const section of totalSections) {

            let scorePercentage = 0;

            if(section.total_questions != 0){
                scorePercentage = (section.score * 100) / section.total_questions;                
            }
            else{
                throw new BadRequestError("Total questions is undefined, contact the support team");
            }            


            const level = levels.find(level =>

                Number(scorePercentage) >= Number(level.min_percentage) &&
                Number(scorePercentage) <= Number(level.max_percentage)
            );            
            totalPercentage = totalPercentage + scorePercentage; 
            sectionLevels[section.section] = level?.level
        }
        totalPercentage = totalPercentage / levels.length;

        totalLevel = levels.find(level =>
            Number(totalPercentage) >= Number(level.min_percentage) &&
            Number(totalPercentage) <= Number(level.max_percentage)
        );    
    }

    // Marcar examen como terminado
    const result =
        await examRepository.updateAttempt(
            [...sectionScores, ...pendingSections?.sectionScores],
            attempt.id,
            attempt.totalQuestions,
            totalScore + totalScoreOther,
            sectionLevels                       
        );
    
    if(totalLevel?.level){
        await usersRepository.updateLevel(
            attempt.student_id,
            exam.language,
            totalLevel?.level,
            attempt.institution_id
        );
    }    

    return {finished: true};
};

const studentsByExam = async (examId, itemsPerPage, page, orderBy, completed, search, institutionId) => {
    const students = await examRepository.getStudentsByExam(examId, itemsPerPage, page, orderBy, completed, search, institutionId);

    return students;
}

const studentsByExamAndGroup = async (examId, groupId, itemsPerPage, page, orderBy) => {
    const group = await groupsRepository.getById(groupId);

    if(!group) throw new NotFoundError("Group not found");

    const students = await examRepository.getStudentsByExam(examId, groupId, itemsPerPage, page, orderBy);    

    return students;
}

const getExamAttempt = async (examId, studentId) => {
    const exam = await examRepository.getExamById(examId);

    if(!exam) throw new NotFoundError("Exam not found");

    const examAttempt = await examRepository.getExamAttempt(examId, studentId);

    if(!examAttempt) throw new NotFoundError("ExamAttempt not found");

    return examAttempt;    
}

const checkExpiredAttempts = async () => {    
    const attempts = await examRepository.getExpiredAttempts();
    for (const attempt of attempts) {
        console.log(`Attempt ${attempt.id} expiró`);
        await finish(attempt);
    }
};

const checkExpiredSections = async () => {

    try{
        const sections =
            await examRepository.getExpiredSections();
        
        for (const section of sections) {
            
            if(!section.is_completed){
                console.log(
                    `Section ${section.section} del attempt ${section.attempt_id} expiró`
                );
                // Marcar sección como terminada
                await examRepository.completeAttemptSection(
                    section.attempt_id,
                    section.section
                );

            }

            // Verificar si existe otra sección
            const nextSection =
                await examRepository.getNextSection(
                    section.attempt_id,
                    section.section
                );

            if (nextSection) {
                if(!nextSection.started_at){
                    await examRepository.startAttemptSection(
                        section.attempt_id,
                        nextSection.section
                    );

                    console.log(
                        `Section ${nextSection.section} iniciada`
                    );

                }

            } else {

                // Ya no hay más secciones
                const attempt =
                    await examRepository.getExamAttempt(                    
                        section.attempt_id,
                        section.student_id
                    );

                await finish(attempt);

                console.log(
                    `Attempt ${section.attempt_id} finalizado`
                );
            }
        }
    }
    catch(error){
        console.log(error);
    }
   
};

const startSection = async (attemptId, studentId, section, institutionId) => {

    const attempt = await examRepository.getExamAttempt(
        attemptId,
        studentId,
        institutionId
    );

    if (!attempt) {
        throw new NotFoundError("Exam attempt not found");
    }

    if (attempt.is_completed) {
        throw new BadRequestError("Exam already completed");
    }

    const attemptSection =
        await examRepository.startAttemptSection(
            attemptId,
            section
        );

    if (!attemptSection) {
        throw new NotFoundError("Section not found");
    }

    if (
        attemptSection.is_completed ||
        (
            attemptSection.finish_limit &&
            new Date(attemptSection.finish_limit) <= new Date()
        )
    ) {
        throw new BadRequestError("Section time expired");
    }

    return attemptSection;
};


const qualifyPendingSections = async (attempt) => {
    // Calificar cada sección
    const sectionScores =
        await examRepository.qualifyPendingSections(attempt.id);

    // Guardar score de cada sección
    const sections = await examRepository.updateSectionScores(
        attempt.id,
        sectionScores
    );

    return {
        sections,
        sectionScores
    };
}



const qualifyQuestion = async (score, questionId, attemptId, institutionId) => {
    const attempt = await examRepository.getExamAttemptById(attemptId, institutionId);
    
    if (!attempt) {
        throw new NotFoundError("Exam attempt not found");
    }

    const totalPending = await questionsRepository.getPendingAnswers(attemptId);

    const qualified = await examRepository.qualifyQuestion(score, questionId, attemptId);
        
    if(totalPending < 1){
        try{            
            attempt.is_completed = false;
            await finish(attempt);
        }
        catch(error){            
            throw new NotFoundError(error);
        }        
    }
    
    return qualified;
}

module.exports = {
  generateToStudent,
  assignToGroup,
  assignToStudent,
  createExam,
  getAll,
  getById,
  updateExam,
  deactivateExam,
  getAllForTeacher,
  getAllForStudent,
  getExamAttempt,
  getQuestionsForStudent,
  finish,
  answerQuestion,
  studentsByExam,
  studentsByExamAndGroup,
  getByGroup,
  getCompletedExams,
  checkExpiredAttempts,
  checkExpiredSections,
  startSection,
  assignTo,
  qualifyQuestion
}
