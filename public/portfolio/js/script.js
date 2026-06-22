/* ============================================================
   MCA Student Portfolio - Main JavaScript
   Handles: theme toggle, scroll reveal, skill bars, nav state,
            project filtering, back-to-top, contact form, year.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  /* ---------- 1. Dynamic copyright year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- 2. Dark / Light mode toggle ---------- */
  const html = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = themeToggle.querySelector("i");

  // Restore saved preference
  const savedTheme = localStorage.getItem("theme") || "light";
  applyTheme(savedTheme);

  themeToggle.addEventListener("click", () => {
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("theme", next);
  });

  function applyTheme(theme) {
    html.setAttribute("data-theme", theme);
    themeIcon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
  }

  /* ---------- 3. Navbar shadow + active link on scroll ---------- */
  const navbar = document.getElementById("navbar");
  const sections = document.querySelectorAll("section[id], header[id]");
  const navLinks = document.querySelectorAll(".custom-navbar .nav-link");

  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 20);

    // Highlight the nav link of the section currently in view
    let current = "";
    sections.forEach((sec) => {
      if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${current}`);
    });
  });

  /* ---------- 4. Scroll-reveal animations (IntersectionObserver) ---------- */
  const animated = document.querySelectorAll("[data-animate]");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  animated.forEach((el) => revealObserver.observe(el));

  /* ---------- 5. Animated skill bars ---------- */
  const skillFills = document.querySelectorAll(".skill-fill");
  const skillObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const fill = entry.target;
          fill.style.width = fill.dataset.level + "%";
          skillObserver.unobserve(fill);
        }
      });
    },
    { threshold: 0.4 }
  );
  skillFills.forEach((fill) => skillObserver.observe(fill));

  /* ---------- 6. Project filtering ---------- */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const projectCols = document.querySelectorAll(".project-col");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;

      projectCols.forEach((col) => {
        const show = filter === "all" || col.dataset.category === filter;
        col.classList.toggle("hide", !show);
      });
    });
  });

  /* ---------- 7. Back-to-top button ---------- */
  const backToTop = document.getElementById("backToTop");
  window.addEventListener("scroll", () => {
    backToTop.classList.toggle("show", window.scrollY > 400);
  });
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- 8. Collapse mobile menu after clicking a link ---------- */
  const navCollapse = document.getElementById("navLinks");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navCollapse.classList.contains("show")) {
        new bootstrap.Collapse(navCollapse).hide();
      }
    });
  });

  /* ---------- 9. Contact form validation (front-end only) ---------- */
  const form = document.getElementById("contactForm");
  const formMsg = document.getElementById("formMsg");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const subject = document.getElementById("subject").value.trim();
    const message = document.getElementById("message").value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!name || !email || !subject || !message) {
      showMsg("Please fill in all fields.", "error");
      return;
    }
    if (!emailOk) {
      showMsg("Please enter a valid email address.", "error");
      return;
    }

    // Demo behaviour: no backend, just confirm to the user.
    showMsg(`Thank you, ${name}! Your message has been received.`, "success");
    form.reset();
  });

  function showMsg(text, type) {
    formMsg.textContent = text;
    formMsg.className = "form-msg " + type;
  }
});
