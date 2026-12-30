const test = require("node:test");
const assert = require("node:assert/strict");

const {
    toUserResponseDto
} = require("./user/user.mapper");
const {
    toPaginatedExamResponseDto,
    toStudentQuestionsResponseDto
} = require("./exam/exam.mapper");
const {
    toQuestionResponseDto
} = require("./question/question.mapper");
const {
    toSubmitAnswerInputDto
} = require("./answer/answer.input.dto");
const {
    toLastExamResponseDto
} = require("./exam-data/exam-data.mapper");
const {
    toAuthUserResponseDto,
    toAuthProfileResponseDto
} = require("./auth/auth.mapper");
const { normalizePagination } = require("../helpers/pagination");

test("user response DTO excludes password and internal fields", () => {
    const user = toUserResponseDto({
        id: 7,
        name: "Ada",
        last_name: "Lovelace",
        password: "hashed-password",
        internal_flag: true,
        groups: [
            {
                group_id: 3,
                group_name: "A1",
                internal_id: 55
            }
        ]
    });

    assert.deepEqual(user, {
        id: 7,
        name: "Ada",
        last_name: "Lovelace",
        groups: [{ group_id: 3, group_name: "A1" }]
    });
});

test("paginated exam DTO keeps the existing top-level response shape", () => {
    const response = toPaginatedExamResponseDto({
        success: true,
        data: [{ id: 12, title: "English", language: "en", password: "hidden" }],
        page: 2,
        itemsPerPage: 10,
        totalItems: 11,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
        unrelated: "hidden"
    });

    assert.deepEqual(response, {
        success: true,
        data: [{ id: 12, title: "English", language: "en" }],
        page: 2,
        itemsPerPage: 10,
        totalItems: 11,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true
    });
});

test("student question DTO excludes answer and correctness data", () => {
    const response = toStudentQuestionsResponseDto({
        success: true,
        data: [{
            question_id: 4,
            question: "Choose an answer",
            section: 2,
            options: [
                { option_id: 1, text: "A", is_correct: true },
                { option_id: 2, text: "B", is_correct: false }
            ],
            correct_answer: 1,
            answer_text: "private"
        }],
        page: 1,
        itemsPerPage: 10,
        finishLimit: "2026-11-16T21:00:00.000Z",
        unrelated: "hidden"
    });

    assert.deepEqual(response, {
        success: true,
        data: [{
            question_id: 4,
            question: "Choose an answer",
            section: 2,
            options: [
                { option_id: 1, text: "A" },
                { option_id: 2, text: "B" }
            ]
        }],
        page: 1,
        itemsPerPage: 10,
        finishLimit: "2026-11-16T21:00:00.000Z"
    });
});

test("review question DTO retains grading data for authorized reviewers", () => {
    const question = toQuestionResponseDto({
        question_id: 8,
        correct_answer: 2,
        options: [{ option_id: 2, text: "Correct", is_correct: true }],
        internal_note: "hidden"
    });

    assert.deepEqual(question, {
        question_id: 8,
        correct_answer: 2,
        options: [{ option_id: 2, text: "Correct", is_correct: true }]
    });
});

test("answer input DTO only forwards the fields this endpoint accepts", () => {
    assert.deepEqual(toSubmitAnswerInputDto({
        attemptId: 1,
        questionId: 2,
        answerId: 3,
        text: "answer",
        score: 10,
        studentId: 99
    }), {
        attemptId: 1,
        questionId: 2,
        answerId: 3,
        text: "answer"
    });
});

test("authentication DTOs preserve login and profile response contracts", () => {
    assert.deepEqual(toAuthUserResponseDto({
        plate: "S001",
        name: "Ada",
        lastName: "Lovelace",
        email: "ada@example.test",
        role: "student",
        enLevel: "B2",
        frLevel: "A2",
        password: "hidden"
    }), {
        plate: "S001",
        name: "Ada",
        lastName: "Lovelace",
        email: "ada@example.test",
        role: "student",
        enLevel: "B2",
        frLevel: "A2"
    });

    test("authentication DTO does not invent an institution role before membership selection", () => {
        assert.deepEqual(toAuthUserResponseDto({
            name: "Ada",
            last_name: "Lovelace",
            email: "ada@example.test",
            globalRole: "super_admin"
        }), {
            name: "Ada",
            lastName: "Lovelace",
            email: "ada@example.test",
            globalRole: "super_admin"
        });

        assert.deepEqual(toAuthProfileResponseDto({
            name: "Ada",
            last_name: "Lovelace",
            email: "ada@example.test"
        }), {
            name: "Ada",
            lastName: "Lovelace",
            email: "ada@example.test"
        });
    });

    assert.deepEqual(toAuthProfileResponseDto({
        name: "Ada",
        last_name: "Lovelace",
        email: "ada@example.test",
        role: "student",
        en_level: "B2",
        fr_level: "A2"
    }), {
        name: "Ada",
        lastName: "Lovelace",
        email: "ada@example.test",
        role: "student",
        enLevel: "B2",
        frLevel: "A2"
    });
});

test("last exam DTO keeps the language-specific score and section fields", () => {
    assert.deepEqual(toLastExamResponseDto({
        english: {
            language: "en",
            title: "English exam",
            section_scores: { 1: 8 },
            sections: [{ section: 1 }],
            password: "not applicable"
        },
        french: undefined
    }), {
        english: {
            language: "en",
            title: "English exam",
            section_scores: { 1: 8 },
            sections: [{ section: 1 }]
        },
        french: undefined
    });
});

test("pagination normalization enforces the shared page and size bounds", () => {
    assert.deepEqual(normalizePagination({
        page: "0",
        itemsPerPage: "500"
    }), {
        page: 1,
        itemsPerPage: 100,
        offset: 0
    });

    assert.deepEqual(normalizePagination({
        page: "3",
        itemsPerPage: "20"
    }), {
        page: 3,
        itemsPerPage: 20,
        offset: 40
    });
});
