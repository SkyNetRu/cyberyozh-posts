export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-muted sm:px-6">
        Data from{" "}
        <a
          href="https://jsonplaceholder.typicode.com/"
          className="underline underline-offset-4 hover:text-foreground"
          target="_blank"
          rel="noreferrer"
        >
          JSONPlaceholder
        </a>
        . Built with Next.js App Router &amp; Cache Components.
      </div>
    </footer>
  );
}
