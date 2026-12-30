const nodemailer = require("nodemailer");
const { smtp } = require("../config");
const { ServiceUnavailableError } = require("../utils/errors");

const sendInvitationEmail = async ({ email, name, link, expiresAt }) => {
    if (!smtp.host || !smtp.from) {
        throw new ServiceUnavailableError("Email delivery is not configured");
    }

    const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        ...(smtp.user
            ? { auth: { user: smtp.user, pass: smtp.password } }
            : {})
    });
    const expiration = new Date(expiresAt).toLocaleString();

    await transporter.sendMail({
        from: smtp.from,
        to: email,
        subject: "Activa tu cuenta",
        text: `Hola ${name},\n\nActiva tu cuenta desde este enlace:\n${link}\n\nEl enlace vence el ${expiration}. Si tus datos académicos son incorrectos, solicita una corrección a tu institución antes de activar la cuenta.`,
        html: `<p>Hola ${escapeHtml(name)},</p>
            <p>Activa tu cuenta mediante este enlace:</p>
            <p><a href="${escapeHtml(link)}">Activar cuenta</a></p>
            <p>El enlace vence el ${escapeHtml(expiration)}. Si tus datos académicos son incorrectos, solicita una corrección a tu institución antes de activar la cuenta.</p>`
    });
};

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
})[character]);

module.exports = { sendInvitationEmail };
