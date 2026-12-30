const pool = require("../db");
const { BadRequestError } = require("../utils/errors");

const create = async (invitation) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const existingUser = await client.query(
            "SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
            [invitation.email]
        );
        if (existingUser.rows.length) {
            throw new BadRequestError("An account already exists for this email");
        }

        await client.query(
            `DELETE FROM user_invitations
             WHERE LOWER(email) = LOWER($1) AND accepted_at IS NULL`,
            [invitation.email]
        );

        await client.query(
            `INSERT INTO user_invitations
                (token_hash, email, name, last_name, plate, institution_id,
                 role, global_role, career_id, created_by, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
                invitation.tokenHash,
                invitation.email,
                invitation.name,
                invitation.lastName,
                invitation.plate,
                invitation.institutionId,
                invitation.role,
                invitation.globalRole,
                invitation.careerId,
                invitation.createdBy,
                invitation.expiresAt
            ]
        );

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getByTokenHash = async (tokenHash) => {
    const result = await pool.query(
        `SELECT invitation.email, invitation.name, invitation.last_name,
                invitation.plate, invitation.role,
                invitation.global_role AS "globalRole",
                invitation.career_id AS "careerId",
                institution.name AS "institutionName",
                career.name AS "careerName",
                invitation.expires_at AS "expiresAt"
         FROM user_invitations invitation
         LEFT JOIN institutions institution
           ON institution.id = invitation.institution_id
         LEFT JOIN careers career
           ON career.id = invitation.career_id
          AND career.institution_id = invitation.institution_id
         WHERE invitation.token_hash = $1
           AND invitation.accepted_at IS NULL
           AND invitation.expires_at > NOW()
           AND (institution.id IS NULL OR institution.is_active = TRUE)`,
        [tokenHash]
    );

    return result.rows[0] || null;
};

const accept = async (tokenHash, passwordHash) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        const invitationResult = await client.query(
            `SELECT id, email, name, last_name, plate, institution_id,
                    role, global_role, career_id
             FROM user_invitations
             WHERE token_hash = $1
               AND accepted_at IS NULL
               AND expires_at > NOW()
             FOR UPDATE`,
            [tokenHash]
        );
        const invitation = invitationResult.rows[0];
        if (!invitation) {
            await client.query("ROLLBACK");
            return null;
        }

        const activeInstitution = invitation.institution_id
            ? await client.query(
                "SELECT id FROM institutions WHERE id = $1 AND is_active = TRUE",
                [invitation.institution_id]
            )
            : null;
        if (invitation.institution_id && !activeInstitution.rows.length) {
            throw new BadRequestError("The invited institution is no longer active");
        }

        const userResult = await client.query(
            `INSERT INTO users (plate, name, email, password, last_name)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, email`,
            [
                invitation.plate,
                invitation.name,
                invitation.email,
                passwordHash,
                invitation.last_name
            ]
        );
        const user = userResult.rows[0];

        if (invitation.global_role) {
            await client.query(
                "INSERT INTO user_global_roles (user_id, role) VALUES ($1, $2)",
                [user.id, invitation.global_role]
            );
        } else {
            await client.query(
                `INSERT INTO user_institutions
                    (user_id, institution_id, role, career_id)
                 VALUES ($1, $2, $3, $4)`,
                [
                    user.id,
                    invitation.institution_id,
                    invitation.role,
                    invitation.career_id
                ]
            );
        }

        await client.query(
            "UPDATE user_invitations SET accepted_at = NOW() WHERE id = $1",
            [invitation.id]
        );
        await client.query("COMMIT");
        return user;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const deleteByTokenHash = async (tokenHash) => {
    await pool.query(
        "DELETE FROM user_invitations WHERE token_hash = $1 AND accepted_at IS NULL",
        [tokenHash]
    );
};

module.exports = {
    create,
    getByTokenHash,
    accept,
    deleteByTokenHash
};
