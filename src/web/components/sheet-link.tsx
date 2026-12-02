import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';

/** The sheets the shell opens over any tab, each by its search parameter. */
export type ShellSheet = 'declarer' | 'ranks' | 'regles' | 'avent';

/** A link that opens one of the shell's sheets over the page it is on. */
export function SheetLink({
  sheet,
  children,
  className,
  onClick,
  'aria-label': label,
}: {
  sheet: ShellSheet;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  'aria-label'?: string;
}) {
  const { pathname } = useLocation();
  return (
    // Every tab lives in the shell, which owns the sheets: the current tab's address keeps its own path, and the
    // page stays where it was scrolled, behind the sheet and once it closes.
    <Link
      to={pathname as '/'}
      search={{ [sheet]: true }}
      resetScroll={false}
      className={className}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

/** Closes one of the shell's sheets: the tab's address without its search parameter. */
export function useCloseSheet() {
  const navigate = useNavigate();
  return (sheet: ShellSheet) =>
    void navigate({
      to: '.',
      search: (previous) => ({
        ...previous,
        [sheet]: undefined,
        ...(sheet === 'avent' && { caseAvent: undefined, archiveAvent: undefined }),
      }),
      resetScroll: false,
    });
}
