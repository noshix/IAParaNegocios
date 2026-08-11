
const CONFIG = {
  whatsapp: "5565992535039", // WhatsApp comercial
  email: "iaparanegocios1500@gmail.com", // E-mail comercial
  domain: "https://iaparanegocios.shop"
};

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector("[data-menu]");
  const nav = document.querySelector(".mobile-nav");
  if (btn && nav) btn.addEventListener("click", () => nav.classList.toggle("open"));

  document.querySelectorAll("[data-whatsapp]").forEach(el => {
    el.addEventListener("click", (e) => {
      if (!CONFIG.whatsapp) {
        e.preventDefault();
        alert("WhatsApp ainda não configurado. Edite assets/js/main.js e informe o número em CONFIG.whatsapp.");
        return;
      }
      const text = encodeURIComponent(el.dataset.message || "Olá! Quero saber mais sobre automação e IA para meu negócio.");
      window.open(`https://wa.me/${CONFIG.whatsapp}?text=${text}`, "_blank", "noopener");
    });
  });

  const form = document.querySelector("#contactForm");
  const notice = document.querySelector("#formNotice");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const required = ["nome","whatsapp","email","tipo","mensagem"];
      const missing = required.filter(k => !String(fd.get(k) || "").trim());
      if (missing.length) {
        alert("Preencha os campos obrigatórios.");
        return;
      }
      if (CONFIG.whatsapp) {
        const msg = [
          "Olá! Vim pelo site IA Para Pequenos.",
          `Nome: ${fd.get("nome")}`,
          `Empresa: ${fd.get("empresa") || "-"}`,
          `WhatsApp: ${fd.get("whatsapp")}`,
          `E-mail: ${fd.get("email")}`,
          `Tipo de negócio: ${fd.get("tipo")}`,
          `O que quero automatizar: ${fd.get("mensagem")}`
        ].join("\n");
        window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      } else if (notice) {
        notice.classList.add("show");
        notice.textContent = "Formulário validado. Para receber os contatos, configure seu WhatsApp em assets/js/main.js.";
      }
    });
  }

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
});
