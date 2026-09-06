const { examsDataService } = require("../services");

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

module.exports = {
    getLastExam
}
