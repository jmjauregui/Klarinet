"use client";

import SearchBar from "./SearchBar";
import ThemeToggle from "./ThemeToggle";
import { CarIcon } from "./icons";

interface MainContentProps {
  onSearch: (query: string) => void;
  children: React.ReactNode;
  themeMode: "light" | "dark";
  onThemeToggle: () => void;
  onOpenCarMode: () => void;
}

export default function MainContent({ onSearch, children, themeMode, onThemeToggle, onOpenCarMode }: MainContentProps) {
  return (
    <main
      id="main-scroll"
      className="md:ml-[var(--sidebar-width)] h-screen h-dvh overflow-y-auto"
      style={{ paddingBottom: "calc(var(--player-height) + var(--bottom-nav-height) + env(safe-area-inset-bottom, 0px) + 16px)" }}
    >
      {/* Header con búsqueda */}
      <header
        className="sticky top-0 z-10 backdrop-blur-2xl bg-background/75 border-b border-border/60 px-4 md:px-8 py-3 flex items-center gap-2"
        style={{ paddingTop: "max(env(safe-area-inset-top), 12px)" }}
      >
        <div className="flex-1 min-w-0">
          <SearchBar onSearch={onSearch} />
        </div>
        <button
          onClick={onOpenCarMode}
          className="flex items-center justify-center gap-2 h-9 px-3 rounded-full bg-input hover:bg-hover transition-colors cursor-pointer shrink-0 text-sm font-medium"
          title="Modo auto: botones grandes para usar mientras manejas"
          aria-label="Modo auto"
        >
          <CarIcon size={18} />
          <span className="hidden sm:inline">Modo auto</span>
        </button>
        <div className="shrink-0">
          <ThemeToggle mode={themeMode} onToggle={onThemeToggle} />
        </div>
      </header>
      <div className="p-4 md:p-8">{children}</div>
    </main>
  );
}
