import nodemailer from "nodemailer"



type OrganizationInvitationEmail = {
    email: string
    organizationName: string
    role: string
    token: string
}


function requiredEnvironmentVariable(name:string):string{
    const value = process.env[name]?.trim()

    if(!value){
        throw new Error(`${name} is required to send invitation emails`)
    }

    return value
}

function escapeHtml(value: string):string{
    return value.replace(/[&<>"']/g, (character)=>{
        const entities: Record<string, string>={
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        }

        return entities[character]
    })
}

export const emailService = {
    async sendOrganizationInvitation(input: OrganizationInvitationEmail){
        const host = requiredEnvironmentVariable('SMTP_HOST')
        const user = requiredEnvironmentVariable('SMTP_USER')
        const password = requiredEnvironmentVariable('SMTP_PASSWORD')
        const from = requiredEnvironmentVariable('SMTP_FROM')
        const acceptUrl = new URL(
            requiredEnvironmentVariable('INVITATION_ACCEPT_URL')
        )
        const port = Number(process.env.SMTP_PORT ?? '587')

        if(!Number.isInteger(port) || port < 1 || port > 65535){
            throw new Error('SMTP_PORT must be a valid port number')
        }

        acceptUrl.searchParams.set('token', input.token)

        const transporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass: password }
        })

        const invitationLink = acceptUrl.toString()
        const organizationName = escapeHtml(input.organizationName)
        const roleLabels: Record<string, string> = {
            ADMIN: "Administrador",
            INSPECTOR: "Inspetor",
            VIEWER: "Visualizador",
        }
        const role = escapeHtml(roleLabels[input.role] ?? input.role)
        const escapedInvitationLink = escapeHtml(invitationLink)

        await transporter.sendMail({
            from,
            to: input.email,
            subject: `Convite para participar de ${input.organizationName} no FieldPulse`,
            text: [
                `Você recebeu um convite para participar de ${input.organizationName} no FieldPulse.`,
                `Perfil atribuído: ${roleLabels[input.role] ?? input.role}`,
                `Aceite o convite: ${invitationLink}`,
                "Este link de convite só pode ser usado uma vez e tem prazo de validade."
            ].join('\n\n'),
            html: `
                <p>Você recebeu um convite para participar de <strong>${organizationName}</strong> no FieldPulse.</p>
                <p>Perfil atribuído: <strong>${role}</strong></p>
                <p>
                    <a href="${escapedInvitationLink}">Aceitar convite</a>
                </p>
                <p>
                    Se o botão não funcionar, copie este link para o navegador ou aplicativo:
                    <br />
                    <a href="${escapedInvitationLink}">${escapedInvitationLink}</a>
                </p>
                <p>Este link de convite só pode ser usado uma vez e tem prazo de validade.</p>
            `
        })
    }
}

