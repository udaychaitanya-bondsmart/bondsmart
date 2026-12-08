
export function otpEmailTemplate(otp: string): string {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>BondSmart OTP Verification</title>
      </head>
      <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 30px;">
        <div style="max-width: 500px; margin: auto; background: white; padding: 30px; border-radius: 10px;">
          <h2 style="color: #1e3a8a;">BondSmart</h2>

          <h3>Email Verification</h3>

          <p>Hello,</p>

          <p>Your One-Time Password (OTP) for BondSmart verification is:</p>

          <h1 style="letter-spacing: 8px; color: #1e3a8a;">
            ${otp}
          </h1>

          <p>Please do not share this code with anyone.</p>

          <p>If you did not request this OTP, please ignore this email.</p>

          <hr />

          <p style="color: gray; font-size: 12px;">
            This is an automated email from BondSmart. Please do not reply.
          </p>
        </div>
      </body>
    </html>
  `;
}
