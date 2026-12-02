import ThemeToggle from "../ThemeToggle";

/**
 * Page chrome for auth screens: a header row pinned to the top-right of the page
 * (absolute, so it scrolls away with the page and never follows the on-screen keyboard).
 * The page itself reserves the space with `auth-page`, so the toggle can never overlap the card.
 */
export default function AuthChrome() {
  return (
    <header className="auth-chrome">
      <ThemeToggle />
    </header>
  );
}
