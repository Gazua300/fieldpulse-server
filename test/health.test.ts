import { describe, expect, it } from "vitest"
import { buildApp } from "../src/app.js"



describe('health route', ()=>{
    it('returns application status', async()=>{
        const app = buildApp()

        const response = await app.inject({
            method: 'GET',
            url: '/health'
        })

        expect(response.statusCode).toBe(200)
        expect(response.json()).toEqual({
            status: 'ok'
        })

        await app.close()
    })
})

describe("API error messages", () => {
    it("returns Portuguese validation messages for registration input", async () => {
        const app = buildApp()

        const response = await app.inject({
            method: "POST",
            url: "/api/v1/auth/register",
            payload: {
                name: "Test User",
                email: "invalid-email",
                password: "StrongPassword123!",
                organizationName: "Test Organization",
            },
        })

        expect(response.statusCode).toBe(400)
        expect(response.json().error).toBe("Informe um endereço de e-mail válido")

        await app.close()
    })
})