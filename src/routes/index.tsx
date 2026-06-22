import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aditya Sharma | MCA Student Portfolio" },
      {
        name: "description",
        content:
          "Portfolio of an MCA student showcasing skills, projects, education and certifications.",
      },
      { property: "og:title", content: "Aditya Sharma | MCA Student Portfolio" },
      {
        property: "og:description",
        content:
          "Portfolio of an MCA student showcasing skills, projects, education and certifications.",
      },
    ],
  }),
  component: Index,
});

// The portfolio is a standalone HTML5/CSS3/JS + Bootstrap 5 site served from
// /public/portfolio. Redirect the app root to it so the preview shows the portfolio.
function Index() {
  useEffect(() => {
    window.location.replace("/portfolio/index.html");
  }, []);

  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{ backgroundColor: "#f1f5f9" }}
    >
      <a
        href="/portfolio/index.html"
        className="rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground"
      >
        Open Portfolio
      </a>
    </div>
  );
}
