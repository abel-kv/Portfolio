import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Clock, Copy, Github, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { PROFILE } from "@/data/portfolio";
import { ScrollReveal } from "@/components/portfolio/ScrollEffects";

interface ContactStudioProps {
  onCopyEmail: () => void;
  emailCopied: boolean;
}

export function ContactStudio({ onCopyEmail, emailCopied }: ContactStudioProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ type: "idle" | "error" | "success"; text: string }>({
    type: "idle",
    text: "",
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setStatus({ type: "error", text: "Please complete all required fields before sending." });
      return;
    }

    const mailtoUrl = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
      `[Portfolio] ${subject.trim() || "Project Inquiry"} — from ${name.trim()}`,
    )}&body=${encodeURIComponent(
      `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`,
    )}`;

    window.location.href = mailtoUrl;
    setStatus({
      type: "success",
      text: "Opening your email client with the pre-filled message.",
    });
  };

  return (
    <footer id="contact" className="pt-20 pb-10 border-t border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <ScrollReveal>
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start pb-16 border-b border-border/60">
            {/* Left Heading */}
            <div className="lg:col-span-4 space-y-4">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary font-semibold">
                Get In Touch
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-tight">
                Let&apos;s Build Something Amazing Together
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Have a project, internship, or engineering role in mind? Let&apos;s
                discuss how we can bring intelligent systems and modern web
                products to life.
              </p>
            </div>

            {/* Middle Form */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-2xl border border-border bg-card/85 p-5 sm:p-6 space-y-3.5"
              >
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full rounded-xl border border-border bg-background/75 px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your Email"
                    className="w-full rounded-xl border border-border bg-background/75 px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                  />
                </div>

                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Project Type / Opportunity"
                  className="w-full rounded-xl border border-border bg-background/75 px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                />

                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me about your project or role..."
                  className="w-full rounded-xl border border-border bg-background/75 px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none resize-none"
                />

                {status.type !== "idle" && (
                  <p
                    className={`font-mono text-[11px] ${
                      status.type === "error" ? "text-destructive" : "text-primary"
                    }`}
                  >
                    {status.text}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-lg shadow-primary/25 hover:opacity-95 transition-opacity cursor-pointer"
                >
                  <span>Send Message</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            {/* Right Contact Details Card */}
            <div className="lg:col-span-3 rounded-2xl border border-border bg-card/85 p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase text-muted-foreground">
                      Email
                    </div>
                    <a
                      href={`mailto:${PROFILE.email}`}
                      className="text-xs font-medium text-foreground hover:text-primary truncate block"
                    >
                      {PROFILE.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCopyEmail}
                  aria-label="Copy email"
                  className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                >
                  {emailCopied ? (
                    <Check className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-start gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Phone className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-[10px] uppercase text-muted-foreground">
                    Phone
                  </div>
                  <a
                    href={`tel:${PROFILE.phone.replace(/\s+/g, "")}`}
                    className="text-xs font-medium text-foreground hover:text-primary"
                  >
                    {PROFILE.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-[10px] uppercase text-muted-foreground">
                    Location
                  </div>
                  <span className="text-xs font-medium text-foreground">
                    {PROFILE.location}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-[10px] uppercase text-muted-foreground">
                    Response Time
                  </div>
                  <span className="text-xs font-medium text-foreground">
                    Within 24 hours
                  </span>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Bottom 4-Column Footer */}
        <div className="py-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary font-display text-[11px] font-bold text-primary-foreground">
                {PROFILE.monogram}
              </span>
              <span className="font-display text-sm font-bold tracking-wider uppercase text-foreground">
                ABEL<span className="text-primary">.DEV</span>
              </span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Integrated MCA student building AI/ML pipelines, data dashboards, and
              modern full-stack applications.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-foreground font-semibold">
              Quick Links
            </div>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><a href="#about" className="hover:text-primary transition-colors">About</a></li>
              <li><a href="#technologies" className="hover:text-primary transition-colors">Technologies</a></li>
              <li><a href="#skills" className="hover:text-primary transition-colors">Skills</a></li>
              <li><a href="#projects" className="hover:text-primary transition-colors">Projects</a></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-foreground font-semibold">
              Focus Areas
            </div>
            <ul className="space-y-1.5 text-muted-foreground">
              <li><a href="#technologies" className="hover:text-primary transition-colors">AI &amp; Machine Learning</a></li>
              <li><a href="#technologies" className="hover:text-primary transition-colors">Full-Stack Development</a></li>
              <li><a href="#technologies" className="hover:text-primary transition-colors">Data Science &amp; BI</a></li>
              <li><a href="#experience" className="hover:text-primary transition-colors">Internships &amp; Certs</a></li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-foreground font-semibold">
              Follow Me
            </div>
            <div className="flex items-center gap-2.5">
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors"
              >
                <Github className="h-3.5 w-3.5" />
              </a>
              <a
                href={PROFILE.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors"
              >
                <Linkedin className="h-3.5 w-3.5" />
              </a>
              <a
                href={`mailto:${PROFILE.email}`}
                aria-label="Email"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-muted-foreground">
          <span>
            © {new Date().getFullYear()} {PROFILE.name}. All rights reserved.
          </span>
          <span>Press ⌘K anywhere to navigate</span>
        </div>
      </div>
    </footer>
  );
}
