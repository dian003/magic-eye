import React, { useRef } from 'react';
import { useSlidingIndicator } from '../motion/orchestrator';

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface SlidingTabsProps<T extends string> {
  tabs: ReadonlyArray<TabOption<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  reduced: boolean;
  ariaLabel: string;
}

export function SlidingTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  reduced,
  ariaLabel,
}: SlidingTabsProps<T>) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);

  useSlidingIndicator(listRef, indicatorRef, activeTab, 'x', reduced);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = tabs.findIndex((t) => t.id === activeTab);
    if (idx === -1) return;
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;

    e.preventDefault();
    const targetTab = tabs[next];
    onChange(targetTab.id);
    const btn = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-active-key="${CSS.escape(targetTab.id)}"]`
    );
    btn?.focus();
  };

  return (
    <div className="sliding-tabs-wrap">
      <div
        ref={listRef}
        className="sliding-tabs-list"
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={handleKeyDown}
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              data-active-key={tab.id}
              className="sliding-tab-btn"
              onClick={() => onChange(tab.id)}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="sliding-tab-count">{tab.count.toLocaleString('id-ID')}</span>
              )}
            </button>
          );
        })}
        <span ref={indicatorRef} className="sliding-tab-indicator" aria-hidden="true" style={{ opacity: 0 }} />
      </div>
    </div>
  );
}
