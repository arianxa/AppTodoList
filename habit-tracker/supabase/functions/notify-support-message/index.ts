//el comentario de ts es para quitar los subrayados en rojo..
// @ts-nocheck
import { Resend } from "npm:resend@^2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));
const TO_EMAIL = "pro.arantxa.ordoyo@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { name, email, category, message, user_id } = await req.json();

    if (!message || typeof message !== "string" || !message.trim()) {
      return new Response(
        JSON.stringify({ error: "El mensaje es obligatorio." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validar si el email introducido es válido para usarlo como Responder a (replyTo)
    const validEmail = email && typeof email === "string" && email.includes("@") ? email.trim() : undefined;

    const { data, error } = await resend.emails.send({
      from: "Luzara <onboarding@resend.dev>",
      to: [TO_EMAIL],
      replyTo: validEmail,
      subject: `[Soporte] ${category ?? "Consulta"}: de ${name || "Usuario"}`,
      html: `
        <h2>Nuevo mensaje de soporte recibido</h2>
        <p><strong>Nombre:</strong> ${name || "No especificado"}</p>
        <p><strong>Email de contacto:</strong> ${validEmail ? `<a href="mailto:${validEmail}">${validEmail}</a>` : "<em>No proporcionado</em>"}</p>
        <p><strong>Categoría:</strong> ${category || "Sin categoría"}</p>
        ${user_id ? `<p><strong>ID de usuario (Supabase):</strong> <code>${user_id}</code></p>` : ""}
        <hr />
        <h3>Mensaje:</h3>
        <p style="white-space: pre-wrap; background-color: #f4f4f4; padding: 12px; border-radius: 6px;">${message}</p>
      `,
    });

    if (error) {
      console.error("Error enviando email con Resend:", error);
      return new Response(
        JSON.stringify({ error: "No se pudo enviar el correo.", detail: error }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, data }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Excepción en notify-support-message:", err);
    return new Response(
      JSON.stringify({ error: "Error inesperado.", detail: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});