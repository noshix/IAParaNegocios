const WHATSAPP_NUMBER = "5565992535039";

document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector("[data-menu]");
  const mobileNav = document.querySelector(".mobile-nav");

  const setMenuOpen = (open) => {
    if (!menuButton || !mobileNav) return;
    mobileNav.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  };

  if (menuButton && mobileNav) {
    menuButton.addEventListener("click", () => {
      setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        menuButton.focus();
      }
    });
  }

  const currentPath = window.location.pathname.endsWith("/")
    ? `${window.location.pathname}index.html`
    : window.location.pathname;
  const articleSections = {
    "/artigos/automacoes-para-mei.html": "/automacao.html",
    "/artigos/automatizar-atendimento-whatsapp-ia.html": "/whatsapp-ia.html",
    "/artigos/chatgpt-para-mei.html": "/comece-aqui.html",
    "/artigos/chatgpt-pequena-empresa.html": "/comece-aqui.html",
    "/artigos/melhores-ferramentas-ia-pequenas-empresas.html": "/ferramentas.html",
    "/artigos/prompts-responder-clientes.html": "/vendas.html"
  };
  const activePath = currentPath.startsWith("/ia-para/")
    ? "/ia-para-negocios.html"
    : articleSections[currentPath] || currentPath;

  document.querySelectorAll(".nav-links a, .mobile-nav a, .footer-grid a").forEach((link) => {
    if (new URL(link.href, window.location.href).pathname === activePath) {
      link.setAttribute("aria-current", "page");
    }
  });

  if (currentPath.endsWith("/index.html")) {
    document.querySelectorAll(".brand").forEach((link) => link.setAttribute("aria-current", "page"));
  }

  const form = document.querySelector("#contactForm");
  const notice = document.querySelector("#formNotice");
  const fallbackLink = document.querySelector("#formFallback");

  const showFeedback = (message, state) => {
    if (!notice) return;
    notice.className = `notice show notice-${state}`;
    notice.textContent = message;
  };

  const validateField = (field) => {
    field.setCustomValidity("");
    let message = "";

    if (field.validity.valueMissing) {
      message = "Preencha este campo obrigatório.";
    } else if (field.type === "email" && field.validity.typeMismatch) {
      message = "Digite um e-mail válido, como nome@empresa.com.br.";
    } else if (field.name === "whatsapp" && field.value.trim()) {
      const digits = field.value.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 13) {
        message = "Informe um WhatsApp válido com DDD.";
      }
    }

    field.setCustomValidity(message);
    field.setAttribute("aria-invalid", String(Boolean(message)));
    const error = document.querySelector(`#${field.id}-error`);
    if (error) error.textContent = message;
    return !message;
  };

  if (form) {
    const fields = Array.from(form.querySelectorAll("input, select, textarea"));

    fields.forEach((field) => {
      field.addEventListener("blur", () => validateField(field));
      field.addEventListener("input", () => {
        if (field.getAttribute("aria-invalid") === "true") validateField(field);
      });
      field.addEventListener("change", () => validateField(field));
    });

    form.addEventListener("invalid", (event) => {
      validateField(event.target);
      showFeedback("Revise os campos destacados antes de continuar.", "error");
    }, true);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const valid = fields.map(validateField).every(Boolean);
      if (!valid || !form.checkValidity()) {
        showFeedback("Revise os campos destacados antes de continuar.", "error");
        form.querySelector(":invalid")?.focus();
        return;
      }

      const data = new FormData(form);
      const message = [
        "Olá! Vim pelo site IA Para Negócios.",
        `Nome: ${data.get("nome")}`,
        `Empresa: ${data.get("empresa") || "-"}`,
        `WhatsApp: ${data.get("whatsapp")}`,
        `E-mail: ${data.get("email")}`,
        `Tipo de negócio: ${data.get("tipo")}`,
        `O que quero automatizar: ${data.get("mensagem")}`
      ].join("\n");
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
      const popup = window.open("", "_blank");

      if (popup) {
        popup.opener = null;
        popup.location.href = whatsappUrl;
        form.dataset.state = "success";
        if (fallbackLink) fallbackLink.hidden = true;
        showFeedback("Mensagem preparada com sucesso. Conclua o envio no WhatsApp.", "success");
      } else if (fallbackLink) {
        fallbackLink.href = whatsappUrl;
        fallbackLink.hidden = false;
        showFeedback("O navegador bloqueou a nova janela. Use o link abaixo para abrir o WhatsApp.", "warning");
        fallbackLink.focus();
      }
    });
  }

  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();
});
