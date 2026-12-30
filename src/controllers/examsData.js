const { examsDataService } = require("../services");
const { BadRequestError } = require("../utils/errors");
const {
    toPendingReviewsResultDto,
    toAssignedExamsResultDto,
    toExamDataResultDto,
    toLastExamResponseDto
} = require("../dtos/exam-data/exam-data.mapper");
const { toStudentLevelsResponseDto } = require("../dtos/exam-data/student-levels.mapper");

const parseOptionalId = (value, fieldName) => {
    if (value === undefined || value === "") {
        return null;
    }

    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
        throw new BadRequestError(`${fieldName} must be a positive integer`);
    }

    const parsedValue = Number(value);
    if (!Number.isSafeInteger(parsedValue)) {
        throw new BadRequestError(`${fieldName} must be a positive integer`);
    }

    return parsedValue;
};

const getLastExam = async (req, res, next) => {
  const {id} = req.user;

  try {
    const exam = await examsDataService.getLastExam(id, req.institutionId);

    return res.status(200).json(toLastExamResponseDto(exam));
  } 
  catch (error) {
    next(error);
  }
}

const getPendingReviews = async (req, res, next) => {
    try {
        const { id } = req.user;
        const role = req.institutionRole;

        const page = req.query.page ?? 1;
        const itemsPerPage = req.query.itemsPerPage ?? 10;

        const result = await examsDataService.getPendingReviews(
            id,
            role,
            req.institutionId,
            page,
            itemsPerPage
        );

        return res.status(200).json({
            success: true,
            ...toPendingReviewsResultDto(result)
        });

    } catch (error) {        
        next(error);        
    }
};


const getAssignedExams = async (req, res, next) => {
    try {
        const { id } = req.user;
        const role = req.institutionRole;

        const {groupId, search, onlyPending} = req.body

        const { page = 1, orderBy = "name", itemsPerPage = 10 } = req.query;        

        const result = await examsDataService.getAssignedExams(
            id,
            role,
            itemsPerPage,
            page,
            orderBy,
            groupId,
            search,
            onlyPending,
            req.institutionId
        );

        if(result){
            return res.status(200).json({
                success: true,
                ...toAssignedExamsResultDto(result)
            });
        }
        else{
            throw new BadRequestError("Internal server error");
        }
        

    } catch (error) {        
        next(error);        
    }
};


const getExamDataByAttempt = async (req,res,next) => {    
    try{
        const { attemptId } = req.params;

        const result = await examsDataService.getExamDataByAttempt(attemptId, req.institutionId);

        if(result){
            return res.status(200).json({
                success: true,
                ...toExamDataResultDto({ success: true, data: result })
            });
        }
    }
    catch(error){
        next(error);
    }
}

const getStudentLevels = async (req, res, next) => {
    try {
        const { id } = req.user;
        const role = req.institutionRole;
        const groupId = parseOptionalId(req.query.groupId, "groupId");
        const careerId = parseOptionalId(req.query.careerId, "careerId");

        const result = await examsDataService.getStudentLevels(id, role, {
            groupId,
            careerId
        }, req.institutionId);

        return res.status(200).json(toStudentLevelsResponseDto(result));
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLastExam,
    getPendingReviews,
    getAssignedExams,
    getExamDataByAttempt,
    getStudentLevels
}
