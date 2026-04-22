import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { Resend } from "resend";

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  // Initialize Resend lazily (fails only if used without key)
  let resendInstance: Resend | null = null;
  const getResend = () => {
    const key = process.env.RESEND_API_KEY;
    if (!key && process.env.NODE_ENV === "production") {
      throw new Error("RESEND_API_KEY is required in production");
    }
    if (!resendInstance && key) {
      resendInstance = new Resend(key);
    }
    return resendInstance;
  };

  app.use(express.json());

  // API Route for Contact Form
  app.post("/api/contact", async (req, res) => {
    const { name, email, service, message } = req.body;
    const targetEmail = "RICHARDM690211@GMAIL.COM";
    
    console.log(`[Contact Form] Submission from ${name} (${email}) for ${service}`);

    try {
      const resend = getResend();
      
      if (resend) {
        await resend.emails.send({
          from: "Richti Media <onboarding@resend.dev>",
          to: targetEmail,
          replyTo: email,
          subject: `LEAD: ${name} | ${service}`,
          html: `
            <div style="background-color: #080B14; color: #ffffff; padding: 40px; font-family: sans-serif; border-radius: 8px;">
              <h1 style="color: #38bdf8; font-size: 24px;">New Growth Transmission</h1>
              <hr style="border: 0; border-top: 1px solid rgba(255,255,255,0.1); margin: 20px 0;" />
              <p><strong>Name:</strong> ${name}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Service:</strong> ${service}</p>
              <div style="background-color: rgba(255,255,255,0.05); padding: 20px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.1); margin-top: 20px;">
                ${message}
              </div>
            </div>
          `,
        });
        console.log(`SUCCESS: Relay complete to ${targetEmail}`);
      } else {
        console.warn("[MAIL SIMULATION MODE] Active");
        console.log(`Payload: { name: "${name}", email: "${email}", service: "${service}" }`);
        console.warn("[ACTION REQUIRED] Set RESEND_API_KEY in environment variables for real delivery.");
      }

      res.status(200).json({ 
        success: true, 
        message: "Information received.",
        apiKeyMissing: !process.env.RESEND_API_KEY
      });
    } catch (error) {
      console.error("Error sending email:", error);
      res.status(500).json({ success: false, error: "Failed to process transmission." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Contact submissions will be logged and targeted to RICHARDM690211@GMAIL.COM`);
  });
}

startServer();
