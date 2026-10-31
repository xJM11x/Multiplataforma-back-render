const { examsDataRepository } = require("../Repositories");
const { examsDataService } = require("../services");
const { BadRequestError } = require("../utils/errors");

const getLastExam = async (req, res, next) => {
  const {id} = req.user;

  try {
    const exam = await examsDataService.getLastExam(id);

    return res.status(200).json(exam);
  } 
  catch (error) {
    next(error);
  }
}

const getPendingReviews = async (req, res, next) => {
    try {
        const { id, role } = req.user;

        const page = req.query.page ?? 1;
        const itemsPerPage = req.query.itemsPerPage ?? 10;

        const result = await examsDataRepository.getPendingReviews(
            id,
            role,
            page,
            itemsPerPage
        );

        return res.status(200).json({
            success: true,
            ...result
        });

    } catch (error) {        
        next(error);        
    }
};


const getAssignedExams = async (req, res, next) => {
    try {
        const { id, role } = req.user;

        const {groupId, search, onlyPending} = req.body

        const { page = 1, orderBy = "name", itemsPerPage = 10 } = req.query;        

        const result = await examsDataRepository.getAssignedExams(
            id,
            role,
            itemsPerPage,
            page,
            orderBy,
            groupId,
            search,
            onlyPending
        );

        if(result){
            return res.status(200).json({
                success: true,
                ...result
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

        const result = await examsDataService.getExamDataByAttempt(attemptId);

        if(result){
            return res.status(200).json({
                success: true,
                data: result
            });
        }
    }
    catch(error){
        next(error);
    }
}

module.exports = {
    getLastExam,
    getPendingReviews,
    getAssignedExams,
    getExamDataByAttempt
}
